using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace AdminImportaPlus.DAL;

/// <summary>
/// Capa DAL: Parámetros públicos del sitio web (tabla public.parametros_sistema).
/// - Lectura: pública con Publishable Key (RLS "Lectura pública Parámetros").
/// - Escritura: con Secret Key (upsert directo) o vía RPC segura admin_rpc_guardar_whatsapp_trabajo
///   (valida credenciales y que el perfil del usuario posea el botón btnGuardarWhatsappTrabajo).
/// </summary>
public sealed partial class RepositorioDatosDAL
{
    public const string ClaveParametroWhatsappTrabajo = "WhatsappTrabajaConNosotros";
    private static string _whatsappTrabajaConNosotrosCache = "+5491143218800";

    public static string ObtenerWhatsappTrabajaConNosotrosEnMemoria() => _whatsappTrabajaConNosotrosCache;
    public static void ActualizarWhatsappTrabajaConNosotrosEnMemoria(string valor) => _whatsappTrabajaConNosotrosCache = valor;

    /// <summary>Devuelve solo dígitos (E.164 sin '+'), o vacío si el número no es válido (8 a 15 dígitos).</summary>
    public static string NormalizarNumeroWhatsapp(string? raw)
    {
        string digits = new string((raw ?? string.Empty).Where(char.IsDigit).ToArray());
        return digits.Length is >= 8 and <= 15 ? digits : string.Empty;
    }

    public async Task<string?> ObtenerWhatsappTrabajaConNosotrosAsync()
    {
        try
        {
            string urlBase = string.IsNullOrWhiteSpace(Config.SupabaseUrl)
                ? BE.SupabaseConfigBE.DefaultProjectUrl
                : Config.SupabaseUrl.TrimEnd('/');
            string pubKey = string.IsNullOrWhiteSpace(Config.AnonKey)
                ? BE.SupabaseConfigBE.DefaultPublishableKey
                : Config.AnonKey.Trim();

            using var req = new HttpRequestMessage(HttpMethod.Get,
                $"{urlBase}/rest/v1/parametros_sistema?select=clave,valor&clave=eq.{ClaveParametroWhatsappTrabajo}&limit=1");
            req.Headers.Add("apikey", pubKey);
            if (pubKey.StartsWith("eyJ", StringComparison.Ordinal))
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", pubKey);
            req.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

            using var res = await Http.SendAsync(req);
            if (!res.IsSuccessStatusCode) return _whatsappTrabajaConNosotrosCache;

            var filas = JsonSerializer.Deserialize<List<ParametroSistemaRow>>(await res.Content.ReadAsStringAsync(), JsonOpts);
            if (filas is { Count: > 0 } && !string.IsNullOrWhiteSpace(filas[0].valor))
            {
                _whatsappTrabajaConNosotrosCache = filas[0].valor!;
                return _whatsappTrabajaConNosotrosCache;
            }
            return _whatsappTrabajaConNosotrosCache;
        }
        catch
        {
            return _whatsappTrabajaConNosotrosCache;
        }
    }

    public async Task<(bool Ok, string Detalle)> GuardarWhatsappTrabajaConNosotrosAsync(string numero)
    {
        string digits = NormalizarNumeroWhatsapp(numero);
        if (string.IsNullOrEmpty(digits))
            return (false, "Ingresá un número de WhatsApp válido en formato internacional (8 a 15 dígitos, ej: +54 9 11 4321-8800).");

        string valor = "+" + digits;
        _whatsappTrabajaConNosotrosCache = valor;

        try
        {
            if (File.Exists(LocalDbFilePath))
            {
                var local = JsonSerializer.Deserialize<BE.BaseDatosCompletaBE>(File.ReadAllText(LocalDbFilePath, Encoding.UTF8), JsonOpts);
                if (local != null)
                {
                    GuardarEspejoLocalYSincronizarWeb(local);
                }
            }
        }
        catch { }

        if (Config.EstaConfiguradoEnNube)
        {
            try
            {
                var dto = new List<object>
                {
                    new
                    {
                        clave = ClaveParametroWhatsappTrabajo,
                        valor,
                        descripcion = "Número de WhatsApp del botón \"Trabaja con nosotros\" del sitio web",
                        updated_at = DateTimeOffset.UtcNow
                    }
                };
                await UpsertSupabaseAsync("parametros_sistema?on_conflict=clave", dto);
                return (true, $"✔ Número \"Trabaja con nosotros\" actualizado a {valor} en Supabase Cloud.");
            }
            catch (Exception ex)
            {
                return (false, $"⚠ Supabase rechazó la actualización del número: {ex.Message}");
            }
        }

        if (TieneSesionRpcActiva)
        {
            try
            {
                using var req = CrearRequestPublishableRpc("/rest/v1/rpc/admin_rpc_guardar_whatsapp_trabajo");
                string body = JsonSerializer.Serialize(new
                {
                    p_username = _rpcUsername,
                    p_password = _rpcPassword,
                    p_whatsapp = valor
                }, JsonOpts);
                req.Content = new StringContent(body, Encoding.UTF8, "application/json");

                using var res = await Http.SendAsync(req);
                if (res.IsSuccessStatusCode)
                    return (true, $"✔ Número \"Trabaja con nosotros\" actualizado a {valor} en Supabase Cloud.");

                string err = await res.Content.ReadAsStringAsync();
                if ((int)res.StatusCode == 404 || err.Contains("admin_rpc_guardar_whatsapp_trabajo", StringComparison.OrdinalIgnoreCase))
                    return (false, "⚠ Falta ejecutar el script 'Base_ImportaPlus.sql' actualizado en el SQL Editor de Supabase (RPC admin_rpc_guardar_whatsapp_trabajo).");

                return (false, $"⚠ Supabase rechazó la operación (HTTP {(int)res.StatusCode}): {err}");
            }
            catch (Exception ex)
            {
                return (false, $"⚠ No se pudo conectar con Supabase Cloud: {ex.Message}");
            }
        }

        return (false, "⚠ No hay conexión activa con Supabase Cloud. Iniciá sesión nuevamente o configurá la conexión en 'RestoreBackup y Nube'.");
    }
}
