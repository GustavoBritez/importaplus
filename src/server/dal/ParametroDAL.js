import 'server-only';
import { getCachedOrFetch, supabaseSelect, isSupabaseConfigured } from './supabaseClient';

/**
 * Capa DAL: Parámetros públicos de configuración (tabla public.parametros_sistema).
 * El número de "Trabaja con nosotros" lo administra AdminImportaPlus (permiso btnGuardarWhatsappTrabajo).
 */
export const CLAVE_WHATSAPP_TRABAJA_CON_NOSOTROS = 'WhatsappTrabajaConNosotros';

// Respaldo si Supabase no responde o el parámetro aún no fue cargado.
export const WHATSAPP_TRABAJA_CON_NOSOTROS_DEFAULT = '+5491143218800';

export function normalizarWhatsapp(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  // E.164: entre 8 y 15 dígitos (sin el "+")
  return digits.length >= 8 && digits.length <= 15 ? digits : '';
}

export class ParametroDAL {
  static async obtenerWhatsappTrabajaConNosotros() {
    if (isSupabaseConfigured()) {
      const rows = await getCachedOrFetch(`param:${CLAVE_WHATSAPP_TRABAJA_CON_NOSOTROS}`, 60 * 1000, () =>
        supabaseSelect(
          'parametros_sistema',
          `select=clave,valor&clave=eq.${CLAVE_WHATSAPP_TRABAJA_CON_NOSOTROS}&limit=1`
        )
      );
      const valor = Array.isArray(rows) && rows[0] ? normalizarWhatsapp(rows[0].valor) : '';
      if (valor) return valor;
    }
    return normalizarWhatsapp(WHATSAPP_TRABAJA_CON_NOSOTROS_DEFAULT);
  }
}
