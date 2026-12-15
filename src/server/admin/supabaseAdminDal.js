import 'server-only';
import {
  DEFAULT_PUBLIC_SUPABASE_URL,
  DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  invalidateSupabaseCache
} from '@/server/dal/supabaseClient';
import { normalizarRbacStore } from './rbacEngine';
import { normalizarLinkGoogleMaps } from './dvEngine';

function getAdminSupabaseConfig() {
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const rawAnon = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const rawService = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  const url = rawUrl && rawUrl.startsWith('https://') && !rawUrl.includes('TU_PROJECT_REF')
    ? rawUrl
    : DEFAULT_PUBLIC_SUPABASE_URL;

  const anonKey = rawAnon && !rawAnon.endsWith('...') && rawAnon !== 'tu-anon-key'
    ? rawAnon
    : DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const serviceKey =
    rawService && !rawService.startsWith('sb_publishable_') && !rawService.includes('tu-service-role-key')
      ? rawService
      : '';

  return { url, anonKey, serviceKey };
}

function buildHeaders(apiKey, extra = {}) {
  const headers = {
    apikey: apiKey,
    Accept: 'application/json',
    ...extra
  };
  if (apiKey && apiKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

export async function rpcObtenerEstado(username, password) {
  const { url, anonKey } = getAdminSupabaseConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${url}/rest/v1/rpc/admin_rpc_obtener_estado`, {
      method: 'POST',
      headers: buildHeaders(anonKey, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_username: username, p_password: password }),
      cache: 'no-store',
      signal: controller.signal
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        status: 'RPC_ERROR',
        error: `Supabase RPC respondió HTTP ${res.status}: ${text.slice(0, 220)}`
      };
    }

    const data = JSON.parse(text);
    const status = String(data?.status || 'ERROR');
    if (status !== 'OK') {
      return { ok: false, status, data };
    }

    const rbacStore = normalizarRbacStore(data.rbac_store);
    const puertos = (Array.isArray(data.puertos_aduanas) ? data.puertos_aduanas : []).map((p) => ({
      ...p,
      google_maps_url: normalizarLinkGoogleMaps(p.google_maps_url, p.nombre, p.latitud, p.longitud)
    }));

    return {
      ok: true,
      status: 'OK',
      db: {
        admin_usuarios: Array.isArray(data.admin_usuarios) ? data.admin_usuarios : [],
        forwarders: Array.isArray(data.forwarders) ? data.forwarders : [],
        despachantes: Array.isArray(data.despachantes) ? data.despachantes : [],
        puertos_aduanas: puertos,
        digito_verificador: Array.isArray(data.digito_verificador) ? data.digito_verificador : [],
        total_paises: typeof data.total_paises === 'number' ? data.total_paises : 0,
        total_ncm: typeof data.total_ncm === 'number' ? data.total_ncm : 0,
        whatsapp_trabaja_con_nosotros: String(data.whatsapp_trabaja_con_nosotros || '+5491143218800')
      },
      rbacStore
    };
  } catch (err) {
    return {
      ok: false,
      status: 'NETWORK_ERROR',
      error: `Error conectando con Supabase: ${err.message}`
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function rpcSincronizarEstado(username, password, payload) {
  const { url, anonKey } = getAdminSupabaseConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(`${url}/rest/v1/rpc/admin_rpc_sincronizar_estado`, {
      method: 'POST',
      headers: buildHeaders(anonKey, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_username: username,
        p_password: password,
        p_payload: payload
      }),
      cache: 'no-store',
      signal: controller.signal
    });

    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 240);
      try {
        const parsed = JSON.parse(text);
        if (parsed?.message) detail = parsed.message;
      } catch {}
      return { ok: false, error: `Supabase rechazó la sincronización (${res.status}): ${detail}` };
    }

    invalidateSupabaseCache();
    return { ok: true, detalle: 'Sincronizado en tiempo real con Supabase Cloud.' };
  } catch (err) {
    return { ok: false, error: `Error de red sincronizando con Supabase: ${err.message}` };
  } finally {
    clearTimeout(timer);
  }
}

export async function rpcGuardarWhatsappTrabajo(username, password, whatsapp) {
  const { url, anonKey } = getAdminSupabaseConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${url}/rest/v1/rpc/admin_rpc_guardar_whatsapp_trabajo`, {
      method: 'POST',
      headers: buildHeaders(anonKey, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_username: username,
        p_password: password,
        p_whatsapp: String(whatsapp || '').trim()
      }),
      cache: 'no-store',
      signal: controller.signal
    });

    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 200);
      try {
        const parsed = JSON.parse(text);
        if (parsed?.message) detail = parsed.message;
      } catch {}
      return { ok: false, error: `No se pudo guardar WhatsApp (${res.status}): ${detail}` };
    }

    invalidateSupabaseCache();
    return { ok: true, detalle: 'Número de WhatsApp actualizado en Supabase Cloud.' };
  } catch (err) {
    return { ok: false, error: `Error de red guardando WhatsApp: ${err.message}` };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Si el entorno tiene SUPABASE_SERVICE_ROLE_KEY, sube la imagen al bucket público `forwarders`;
 * si no, devuelve el data URI optimizado (idéntico al fallback de RepositorioDatosDAL.cs).
 */
export async function subirImagenOperadorSiPosible(dataUri, prefijo, entidadId) {
  const { url, serviceKey } = getAdminSupabaseConfig();
  if (!serviceKey || !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(dataUri)) {
    return dataUri;
  }

  try {
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUri);
    if (!match) return dataUri;
    const ext = match[1].toLowerCase() === 'png' ? 'png' : match[1].toLowerCase() === 'webp' ? 'webp' : 'jpg';
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const bytes = Buffer.from(match[2], 'base64');
    const cleanId = String(entidadId || 'img').replace(/[^a-zA-Z0-9]/g, '');
    const nombreArchivo = `${prefijo}_${cleanId}_${Math.floor(Date.now() / 1000)}.${ext}`;

    const res = await fetch(`${url}/storage/v1/object/forwarders/${nombreArchivo}`, {
      method: 'POST',
      headers: buildHeaders(serviceKey, {
        'Content-Type': mime,
        'x-upsert': 'true',
        'Cache-Control': 'max-age=31536000'
      }),
      body: bytes
    });

    if (res.ok) {
      return `${url}/storage/v1/object/public/forwarders/${nombreArchivo}`;
    }
  } catch {}

  return dataUri;
}

export async function obtenerCatalogoPublicoParaBackup(tabla, orderCol) {
  const { url, anonKey } = getAdminSupabaseConfig();
  const acumulado = [];
  const pageSize = 1000;
  let offset = 0;

  try {
    while (offset < 20000) {
      const res = await fetch(`${url}/rest/v1/${tabla}?select=*&order=${orderCol}.asc`, {
        method: 'GET',
        headers: buildHeaders(anonKey, {
          Range: `${offset}-${offset + pageSize - 1}`,
          'Range-Unit': 'items'
        }),
        cache: 'no-store'
      });
      if (!res.ok) break;
      const lote = await res.json();
      if (!Array.isArray(lote) || lote.length === 0) break;
      acumulado.push(...lote);
      if (lote.length < pageSize) break;
      offset += pageSize;
    }
  } catch {}

  return acumulado;
}

export function getSupabaseDisplayInfo() {
  const { url, serviceKey } = getAdminSupabaseConfig();
  return {
    supabaseUrl: url,
    modoConexion: serviceKey ? 'RPC + Storage Directo (Cloud)' : 'RPC Directo Autenticado (Publishable Key)',
    conectado: true
  };
}
