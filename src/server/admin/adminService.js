import 'server-only';
import crypto from 'node:crypto';
import { hashPasswordBcrypt, verifyPasswordBcrypt } from './bcryptPure';
import {
  sha256Hex,
  validarFortalezaPassword,
  esUrlImagenSegura,
  normalizarLinkGoogleMaps,
  verificarBaseCompleta,
  recalcularTodoEnMemoria
} from './dvEngine';
import {
  obtenerPerfilDeUsuario,
  esAdministradorUsuario,
  obtenerBotonesEfectivosUsuario,
  usuarioTieneBoton,
  asignarPerfilAUsuarioEnStore,
  crearFamiliaEnStore,
  renombrarFamiliaEnStore,
  eliminarFamiliaEnStore,
  agregarHijoAFamiliaEnStore,
  quitarHijoDeFamiliaEnStore,
  crearPerfilEnStore,
  actualizarPerfilEnStore,
  eliminarPerfilEnStore,
  asignarComponenteAPerfilEnStore,
  quitarComponenteDePerfilEnStore
} from './rbacEngine';
import {
  rpcObtenerEstado,
  rpcSincronizarEstado,
  rpcGuardarWhatsappTrabajo,
  subirImagenOperadorSiPosible,
  obtenerCatalogoPublicoParaBackup,
  getSupabaseDisplayInfo
} from './supabaseAdminDal';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function buildSanitizedClientState(db, rbacStore, currentUser) {
  const dv = verificarBaseCompleta(db);
  const perfil = obtenerPerfilDeUsuario(rbacStore, currentUser.username, currentUser.perfil_id);
  const esAdmin = esAdministradorUsuario(rbacStore, currentUser.username, currentUser.perfil_id);
  const permisosBotones = obtenerBotonesEfectivosUsuario(rbacStore, currentUser.username, currentUser.perfil_id);

  const usuariosPublicos = (db.admin_usuarios || []).map((u) => {
    const p = obtenerPerfilDeUsuario(rbacStore, u.username, u.perfil_id);
    return {
      id: u.id,
      dni: u.dni ?? 11111111,
      nombre: u.nombre || 'Usuario',
      apellido: u.apellido || '',
      username: u.username,
      bloqueado: Boolean(u.bloqueado),
      activo: Boolean(u.activo),
      perfil_id: u.perfil_id || p?.Id || null,
      perfil_nombre: p?.Nombre || 'Sin perfil',
      ultimo_acceso: u.ultimo_acceso || null,
      password_updated_at: u.password_updated_at || null,
      dvh: u.dvh || ''
    };
  });

  return {
    session: {
      id: currentUser.id,
      username: currentUser.username,
      nombre: currentUser.nombre || 'Administrador',
      apellido: currentUser.apellido || '',
      dni: currentUser.dni ?? 11111111,
      perfilId: perfil?.Id || currentUser.perfil_id || null,
      perfilNombre: perfil?.Nombre || (esAdmin ? 'Administrador' : 'Operador'),
      esAdmin,
      permisosBotones
    },
    data: {
      forwarders: [...(db.forwarders || [])].sort((a, b) => Number(a.orden ?? 1) - Number(b.orden ?? 1)),
      despachantes: [...(db.despachantes || [])].sort((a, b) => Number(a.orden ?? 1) - Number(b.orden ?? 1)),
      puertos_aduanas: [...(db.puertos_aduanas || [])].sort((a, b) =>
        String(a.nombre || '').localeCompare(String(b.nombre || ''))
      ),
      admin_usuarios: usuariosPublicos,
      digito_verificador: (db.digito_verificador || []).map((row) => ({
        tabla_nombre: row.tabla_nombre,
        dvv: row.dvv,
        cantidad_registros: row.cantidad_registros,
        updated_at: row.updated_at,
        updated_by: row.updated_by
      })),
      total_paises: db.total_paises ?? 0,
      total_ncm: db.total_ncm ?? 0,
      whatsapp_trabaja_con_nosotros: db.whatsapp_trabaja_con_nosotros || '+5491143218800',
      rbac_store: rbacStore
    },
    dv,
    supabase: getSupabaseDisplayInfo()
  };
}

function buildRpcSyncPayload(db, rbacStore) {
  return {
    forwarders: db.forwarders,
    despachantes: db.despachantes,
    puertos_aduanas: db.puertos_aduanas,
    admin_usuarios: db.admin_usuarios,
    rbac_store: rbacStore,
    digito_verificador: (db.digito_verificador || []).filter(
      (d) => !['paises', 'ncm_catalogo'].includes(String(d.tabla_nombre || '').toLowerCase())
    )
  };
}

function checkButtonPerm(rbacStore, currentUser, codigoBoton) {
  if (!usuarioTieneBoton(rbacStore, currentUser.username, codigoBoton, currentUser.perfil_id)) {
    return {
      ok: false,
      mensaje: `Acceso denegado: tu perfil no tiene habilitado el permiso '${codigoBoton}'.`
    };
  }
  return { ok: true };
}

function extractRawJsonObjectAfterKey(rawText, keyName) {
  const keyPattern = `"${keyName}"`;
  const keyIdx = rawText.indexOf(keyPattern);
  if (keyIdx < 0) return null;
  const braceStart = rawText.indexOf('{', keyIdx + keyPattern.length);
  if (braceStart < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = braceStart; i < rawText.length; i++) {
    const ch = rawText[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return rawText.slice(braceStart, i + 1);
      }
    }
  }
  return null;
}

function unindentJsonBlock(block, spaces = 2) {
  const prefix = ' '.repeat(spaces);
  return block
    .split('\n')
    .map((line, idx) => (idx > 0 && line.startsWith(prefix) ? line.slice(spaces) : line))
    .join('\n');
}

export function inspeccionarBackupTexto(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { valido: false, firmaIntegra: false, resumen: 'Archivo de backup vacío o ilegible.' };
  }

  const cleanText = rawText.replace(/^\uFEFF/, '');
  let paquete;
  try {
    paquete = JSON.parse(cleanText);
  } catch (err) {
    return { valido: false, firmaIntegra: false, resumen: `JSON inválido en el backup: ${err.message}` };
  }

  if (!paquete || !paquete.Datos || typeof paquete.Datos !== 'object') {
    return {
      valido: false,
      firmaIntegra: false,
      resumen: 'El archivo no posee el formato válido de Backup IMPORTA+ (.ipbak.json).'
    };
  }

  const expected = String(paquete.FirmaIntegridadSha256 || '').trim().toLowerCase();
  const lfJson = JSON.stringify(paquete.Datos, null, 2);
  const crlfJson = lfJson.replace(/\n/g, '\r\n');

  const candidates = [sha256Hex(lfJson), sha256Hex(crlfJson)];

  // Compatibilidad con backups generados desde C# .NET 9 en Windows (formato exacto de JsonSerializer)
  const rawDatosBlock = extractRawJsonObjectAfterKey(cleanText, 'Datos');
  if (rawDatosBlock) {
    const unindentedLf = unindentJsonBlock(rawDatosBlock.replace(/\r\n/g, '\n'), 2);
    candidates.push(sha256Hex(unindentedLf));
    candidates.push(sha256Hex(unindentedLf.replace(/\n/g, '\r\n')));
  }

  const firmaIntegra = Boolean(expected) && candidates.some((h) => h.toLowerCase() === expected);
  const d = paquete.Datos;
  const fwds = Array.isArray(d.Forwarders) ? d.Forwarders : [];
  const desps = Array.isArray(d.Despachantes) ? d.Despachantes : [];
  const ptos = Array.isArray(d.PuertosAduanas) ? d.PuertosAduanas : [];
  const paises = Array.isArray(d.Paises) ? d.Paises : [];
  const ncms = Array.isArray(d.NcmCatalogo) ? d.NcmCatalogo : [];
  const users = Array.isArray(d.AdminUsuarios) ? d.AdminUsuarios : [];

  const fechaTexto = paquete.FechaBackup ? new Date(paquete.FechaBackup).toLocaleString('es-AR') : 'Sin fecha';
  const firmaDisplay = expected ? `${expected.slice(0, 14)}...` : 'SIN FIRMA';

  const resumen = [
    `Sistema: ${paquete.Sistema || 'IMPORTA+'} (v${paquete.Version || '1.0'})`,
    `Fecha del Backup: ${fechaTexto} | Autor: ${paquete.GeneradoPor || 'Admin'}`,
    `Tablas incluidas: ${fwds.length} Forwarders, ${desps.length} Despachantes, ${ptos.length} Puertos, ${paises.length} Países, ${ncms.length} NCM, ${users.length} Usuarios.`,
    `Firma Criptográfica SHA-256: ${firmaIntegra ? `VÁLIDA (${firmaDisplay})` : 'INVÁLIDA - Archivo alterado externamente'}`
  ].join('\n');

  return {
    valido: true,
    firmaIntegra,
    paquete,
    resumen,
    conteos: {
      forwarders: fwds.length,
      despachantes: desps.length,
      puertos: ptos.length,
      paises: paises.length,
      ncm: ncms.length,
      usuarios: users.length
    }
  };
}

export async function executeAdminAction({ session, action, payload = {} }) {
  const loaded = await rpcObtenerEstado(session.username, session.password);
  if (!loaded.ok) {
    return {
      ok: false,
      httpStatus: loaded.status === 'BAD_PASSWORD' || loaded.status === 'LOCKED' || loaded.status === 'INACTIVE' ? 401 : 502,
      mensaje: loaded.error || 'Tu sesión administrativa expiró o perdió validez. Iniciá sesión nuevamente.',
      sessionInvalid: true
    };
  }

  const { db, rbacStore } = loaded;
  const currentUser = (db.admin_usuarios || []).find(
    (u) => String(u.username || '').trim().toLowerCase() === session.username.trim().toLowerCase()
  );
  if (!currentUser || !currentUser.activo || currentUser.bloqueado) {
    return { ok: false, httpStatus: 401, mensaje: 'Cuenta inválida o bloqueada.', sessionInvalid: true };
  }

  const esAdmin = esAdministradorUsuario(rbacStore, currentUser.username, currentUser.perfil_id);

  const persistAndReturn = async (mensaje, extra = {}) => {
    recalcularTodoEnMemoria(db, currentUser.username);
    const syncRes = await rpcSincronizarEstado(session.username, session.password, buildRpcSyncPayload(db, rbacStore));
    if (!syncRes.ok) {
      return { ok: false, httpStatus: 502, mensaje: syncRes.error };
    }
    const nextCreds = extra.newPasswordForSession
      ? { username: extra.newUsernameForSession || session.username, password: extra.newPasswordForSession }
      : extra.newUsernameForSession
        ? { username: extra.newUsernameForSession, password: session.password }
        : null;

    const verifyCreds = nextCreds || session;
    const fresh = await rpcObtenerEstado(verifyCreds.username, verifyCreds.password);
    const finalDb = fresh.ok ? fresh.db : db;
    const finalRbac = fresh.ok ? fresh.rbacStore : rbacStore;
    const finalUser =
      (finalDb.admin_usuarios || []).find(
        (u) => String(u.username || '').toLowerCase() === verifyCreds.username.toLowerCase()
      ) || currentUser;

    return {
      ok: true,
      httpStatus: 200,
      mensaje: `${mensaje} ${syncRes.detalle}`,
      state: buildSanitizedClientState(finalDb, finalRbac, finalUser),
      updatedSessionCreds: nextCreds,
      ...extra.clientExtra
    };
  };

  switch (action) {
    case 'refresh_state': {
      return {
        ok: true,
        httpStatus: 200,
        mensaje: 'Datos actualizados desde Supabase Cloud.',
        state: buildSanitizedClientState(db, rbacStore, currentUser)
      };
    }

    // --- FORWARDERS ---
    case 'save_forwarder': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnGuardarFwd');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const id = String(payload.id || '').trim() || crypto.randomUUID();
      const nombre = String(payload.nombre || '').trim();
      const whatsapp = String(payload.whatsapp || '').trim();
      const email = String(payload.email || '').trim();
      const orden = Number.parseInt(String(payload.orden ?? 1), 10);
      const activo = payload.activo !== false;
      let imagen_url = String(payload.imagen_url || '').trim();

      if (!nombre) return { ok: false, httpStatus: 400, mensaje: 'El nombre del Forwarder es obligatorio.' };
      if (nombre.length > 120) return { ok: false, httpStatus: 400, mensaje: 'El nombre no puede superar los 120 caracteres.' };
      if (Number.isNaN(orden) || orden < 1 || orden > 999) {
        return { ok: false, httpStatus: 400, mensaje: 'El número de orden debe estar entre 1 y 999.' };
      }
      if (!whatsapp || whatsapp.replace(/[^0-9]/g, '').length < 6) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá un número de WhatsApp válido con código de país (ej: +5491143218800).' };
      }
      if (!EMAIL_RE.test(email)) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá una dirección de Mail válida.' };
      }

      const conflicto = (db.forwarders || []).find(
        (f) => String(f.id).toLowerCase() !== id.toLowerCase() && Number(f.orden) === orden
      );
      if (conflicto) {
        const sugerido = (db.forwarders || []).reduce((max, f) => Math.max(max, Number(f.orden || 0)), 0) + 1;
        return {
          ok: false,
          httpStatus: 409,
          mensaje: `Orden duplicado: el orden ${orden} ya está ocupado por '${conflicto.nombre}'. Elegí otro orden (sugerido: ${sugerido}).`
        };
      }

      if (!imagen_url) {
        return { ok: false, httpStatus: 400, mensaje: 'Seleccioná una imagen o ingresá una URL HTTPS válida.' };
      }
      if (!esUrlImagenSegura(imagen_url)) {
        return { ok: false, httpStatus: 400, mensaje: 'La URL de imagen debe comenzar con https:// o ser una imagen subida desde el equipo.' };
      }

      imagen_url = await subirImagenOperadorSiPosible(imagen_url, 'fwd', id);

      const item = { id, nombre, imagen_url, whatsapp, email, orden, activo, dvh: '' };
      const idx = db.forwarders.findIndex((f) => String(f.id).toLowerCase() === id.toLowerCase());
      if (idx >= 0) db.forwarders[idx] = item;
      else db.forwarders.push(item);

      return persistAndReturn(`Forwarder '${nombre}' (Orden #${orden}) guardado.`);
    }

    case 'delete_forwarder': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnEliminarFwd');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const existing = db.forwarders.find((f) => String(f.id).toLowerCase() === id);
      if (!existing) return { ok: false, httpStatus: 404, mensaje: 'Forwarder no encontrado.' };
      db.forwarders = db.forwarders.filter((f) => String(f.id).toLowerCase() !== id);
      return persistAndReturn(`Forwarder '${existing.nombre}' eliminado.`);
    }

    // --- DESPACHANTES ---
    case 'save_despachante': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnGuardarDesp');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const id = String(payload.id || '').trim() || crypto.randomUUID();
      const nombre = String(payload.nombre || '').trim();
      const whatsapp = String(payload.whatsapp || '').trim();
      const email = String(payload.email || '').trim();
      const orden = Number.parseInt(String(payload.orden ?? 1), 10);
      const activo = payload.activo !== false;
      let imagen_url = String(payload.imagen_url || '').trim();

      if (!nombre) return { ok: false, httpStatus: 400, mensaje: 'El nombre del Despachante es obligatorio.' };
      if (nombre.length > 120) return { ok: false, httpStatus: 400, mensaje: 'El nombre no puede superar los 120 caracteres.' };
      if (Number.isNaN(orden) || orden < 1 || orden > 999) {
        return { ok: false, httpStatus: 400, mensaje: 'El número de orden debe estar entre 1 y 999.' };
      }
      if (!whatsapp || whatsapp.replace(/[^0-9]/g, '').length < 6) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá un número de WhatsApp válido con código de país.' };
      }
      if (!EMAIL_RE.test(email)) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá una dirección de Mail válida.' };
      }

      const conflicto = (db.despachantes || []).find(
        (d) => String(d.id).toLowerCase() !== id.toLowerCase() && Number(d.orden) === orden
      );
      if (conflicto) {
        const sugerido = (db.despachantes || []).reduce((max, d) => Math.max(max, Number(d.orden || 0)), 0) + 1;
        return {
          ok: false,
          httpStatus: 409,
          mensaje: `Orden duplicado: el orden ${orden} ya está ocupado por '${conflicto.nombre}'. Sugerido: ${sugerido}.`
        };
      }

      if (!imagen_url) {
        return { ok: false, httpStatus: 400, mensaje: 'Seleccioná una imagen o ingresá una URL HTTPS válida.' };
      }
      if (!esUrlImagenSegura(imagen_url)) {
        return { ok: false, httpStatus: 400, mensaje: 'La URL de imagen debe comenzar con https:// o ser una imagen subida desde el equipo.' };
      }

      imagen_url = await subirImagenOperadorSiPosible(imagen_url, 'desp', id);

      const item = { id, nombre, imagen_url, whatsapp, email, orden, activo, dvh: '' };
      const idx = db.despachantes.findIndex((d) => String(d.id).toLowerCase() === id.toLowerCase());
      if (idx >= 0) db.despachantes[idx] = item;
      else db.despachantes.push(item);

      return persistAndReturn(`Despachante '${nombre}' (Orden #${orden}) guardado.`);
    }

    case 'delete_despachante': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnEliminarDesp');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const existing = db.despachantes.find((d) => String(d.id).toLowerCase() === id);
      if (!existing) return { ok: false, httpStatus: 404, mensaje: 'Despachante no encontrado.' };
      db.despachantes = db.despachantes.filter((d) => String(d.id).toLowerCase() !== id);
      return persistAndReturn(`Despachante '${existing.nombre}' eliminado.`);
    }

    // --- PUERTOS Y ADUANAS ---
    case 'save_puerto': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnGuardarPto');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const id = String(payload.id || '').trim() || crypto.randomUUID();
      const nombre = String(payload.nombre || '').trim();
      const via_ingreso = String(payload.via_ingreso || 'MARITIMA_FLUVIAL').trim();
      const provincia = String(payload.provincia || '').trim();
      const codigo_sim = String(payload.codigo_sim || '').trim();
      const operador = String(payload.operador || '').trim();
      const infraestructura = String(payload.infraestructura || '').trim();
      const latitud = payload.latitud === '' || payload.latitud === null || payload.latitud === undefined ? null : Number(payload.latitud);
      const longitud = payload.longitud === '' || payload.longitud === null || payload.longitud === undefined ? null : Number(payload.longitud);

      if (!nombre || !provincia) {
        return { ok: false, httpStatus: 400, mensaje: 'El nombre del puerto/aduana y la provincia son obligatorios.' };
      }
      if (latitud !== null && (Number.isNaN(latitud) || latitud < -90 || latitud > 90)) {
        return { ok: false, httpStatus: 400, mensaje: 'La latitud debe estar entre -90 y 90 grados.' };
      }
      if (longitud !== null && (Number.isNaN(longitud) || longitud < -180 || longitud > 180)) {
        return { ok: false, httpStatus: 400, mensaje: 'La longitud debe estar entre -180 y 180 grados.' };
      }

      const google_maps_url = normalizarLinkGoogleMaps(payload.google_maps_url, nombre, latitud, longitud);
      if (!/^https?:\/\//i.test(google_maps_url)) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá un link válido de Google Maps.' };
      }

      const item = {
        id,
        nombre,
        via_ingreso,
        provincia,
        codigo_sim,
        operador,
        infraestructura,
        latitud,
        longitud,
        google_maps_url,
        dvh: ''
      };
      const idx = db.puertos_aduanas.findIndex((x) => String(x.id).toLowerCase() === id.toLowerCase());
      if (idx >= 0) db.puertos_aduanas[idx] = item;
      else db.puertos_aduanas.push(item);

      return persistAndReturn(`Puerto/Aduana '${nombre}' guardado.`);
    }

    case 'update_puerto_maps': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnActualizarLinkMapsPto');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const rawUrl = String(payload.google_maps_url || '').trim();
      const norm = normalizarLinkGoogleMaps(rawUrl);
      if (!rawUrl || !/^https?:\/\//i.test(norm)) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá un link válido de Google Maps.' };
      }
      const existing = db.puertos_aduanas.find((x) => String(x.id).toLowerCase() === id);
      if (!existing) return { ok: false, httpStatus: 404, mensaje: 'Seleccioná un puerto existente primero.' };
      existing.google_maps_url = norm;
      return persistAndReturn(`Link de Google Maps actualizado para '${existing.nombre}'.`);
    }

    case 'delete_puerto': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnBorrarPto');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const existing = db.puertos_aduanas.find((x) => String(x.id).toLowerCase() === id);
      if (!existing) return { ok: false, httpStatus: 404, mensaje: 'Puerto/Aduana no encontrado.' };
      db.puertos_aduanas = db.puertos_aduanas.filter((x) => String(x.id).toLowerCase() !== id);
      return persistAndReturn(`Puerto '${existing.nombre}' eliminado.`);
    }

    // --- USUARIOS ---
    case 'create_user': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnCrearUsuario');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const dni = Number.parseInt(String(payload.dni ?? ''), 10);
      const nombre = String(payload.nombre || '').trim();
      const apellido = String(payload.apellido || '').trim();
      const username = String(payload.username || '').trim();
      const perfilId = String(payload.perfil_id || '').trim();

      if (Number.isNaN(dni) || dni < 10000000 || dni > 99999999) {
        return { ok: false, httpStatus: 400, mensaje: 'El DNI debe ser un número válido de 8 dígitos.' };
      }
      if (!nombre || !apellido) {
        return { ok: false, httpStatus: 400, mensaje: 'Nombre y Apellido son obligatorios.' };
      }
      if (!username || username.length < 3) {
        return { ok: false, httpStatus: 400, mensaje: 'El Nombre de Usuario debe tener al menos 3 caracteres.' };
      }
      const perfil = rbacStore.Perfiles.find((x) => String(x.Id).toLowerCase() === perfilId.toLowerCase());
      if (!perfil) return { ok: false, httpStatus: 400, mensaje: 'Seleccioná un Perfil válido.' };

      if (db.admin_usuarios.some((u) => String(u.username).toLowerCase() === username.toLowerCase())) {
        return { ok: false, httpStatus: 409, mensaje: `El nombre de usuario '${username}' ya existe.` };
      }
      if (db.admin_usuarios.some((u) => Number(u.dni) === dni)) {
        return { ok: false, httpStatus: 409, mensaje: `El DNI '${dni}' ya está registrado con otro usuario.` };
      }

      const passwordInicial = `${nombre.replace(/\s+/g, '')}${dni}`;
      const nuevo = {
        id: crypto.randomUUID(),
        dni,
        nombre,
        apellido,
        username,
        password_hash: hashPasswordBcrypt(passwordInicial, 11),
        bloqueado: false,
        activo: true,
        perfil_id: perfil.Id,
        password_updated_at: new Date().toISOString(),
        dvh: ''
      };

      db.admin_usuarios.push(nuevo);
      asignarPerfilAUsuarioEnStore(rbacStore, username, perfil.Id, dni, nombre, apellido, false);
      return persistAndReturn(`Usuario '${username}' creado exitosamente. Contraseña inicial: ${passwordInicial}.`, {
        clientExtra: { passwordGenerada: passwordInicial }
      });
    }

    case 'update_user': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnModificarUsuario');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const id = String(payload.id || '').trim().toLowerCase();
      const nombre = String(payload.nombre || '').trim();
      const apellido = String(payload.apellido || '').trim();
      const nuevoUsername = String(payload.username || '').trim();
      const perfilId = String(payload.perfil_id || '').trim();

      if (!nombre || !apellido || !nuevoUsername) {
        return { ok: false, httpStatus: 400, mensaje: 'Nombre, Apellido y Nombre de Usuario son obligatorios.' };
      }
      const perfil = rbacStore.Perfiles.find((x) => String(x.Id).toLowerCase() === perfilId.toLowerCase());
      if (!perfil) return { ok: false, httpStatus: 400, mensaje: 'Seleccioná un Perfil válido.' };

      const u = db.admin_usuarios.find((x) => String(x.id).toLowerCase() === id);
      if (!u) return { ok: false, httpStatus: 404, mensaje: 'Usuario no encontrado.' };

      if (
        db.admin_usuarios.some(
          (x) => String(x.id).toLowerCase() !== id && String(x.username).toLowerCase() === nuevoUsername.toLowerCase()
        )
      ) {
        return { ok: false, httpStatus: 409, mensaje: `Ya existe otro usuario con el nombre '${nuevoUsername}'.` };
      }

      const usernameAnterior = u.username;
      u.nombre = nombre;
      u.apellido = apellido;
      u.username = nuevoUsername;
      u.perfil_id = perfil.Id;

      if (usernameAnterior.toLowerCase() !== nuevoUsername.toLowerCase()) {
        const oldKey = Object.keys(rbacStore.PerfilPorUsuario || {}).find(
          (k) => k.toLowerCase() === usernameAnterior.toLowerCase()
        );
        if (oldKey) delete rbacStore.PerfilPorUsuario[oldKey];
        rbacStore.FichasUsuarios = (rbacStore.FichasUsuarios || []).filter(
          (f) => String(f.Username || '').toLowerCase() !== usernameAnterior.toLowerCase()
        );
      }

      asignarPerfilAUsuarioEnStore(rbacStore, u.username, perfil.Id, u.dni, u.nombre, u.apellido, u.bloqueado);
      const isSelf = String(u.id).toLowerCase() === String(currentUser.id).toLowerCase();
      return persistAndReturn(`Usuario '${u.username}' modificado correctamente.`, {
        newUsernameForSession: isSelf ? u.username : null
      });
    }

    case 'unlock_user': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnDesbloquearUsuario');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const u = db.admin_usuarios.find((x) => String(x.id).toLowerCase() === id);
      if (!u) return { ok: false, httpStatus: 404, mensaje: 'Usuario no encontrado.' };
      if (!u.bloqueado) return { ok: false, httpStatus: 400, mensaje: `El usuario '${u.username}' no se encuentra bloqueado.` };
      u.bloqueado = false;
      const perf = obtenerPerfilDeUsuario(rbacStore, u.username, u.perfil_id) || rbacStore.Perfiles[0];
      if (perf) asignarPerfilAUsuarioEnStore(rbacStore, u.username, perf.Id, u.dni, u.nombre, u.apellido, false);
      return persistAndReturn(`Usuario '${u.username}' desbloqueado correctamente.`);
    }

    case 'toggle_user_active': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnActDesactUsuario');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const u = db.admin_usuarios.find((x) => String(x.id).toLowerCase() === id);
      if (!u) return { ok: false, httpStatus: 404, mensaje: 'Usuario no encontrado.' };
      if (u.activo && String(u.username).toLowerCase() === 'admin') {
        return { ok: false, httpStatus: 400, mensaje: 'No se puede desactivar al usuario Administrador raíz.' };
      }
      if (u.activo && String(u.id).toLowerCase() === String(currentUser.id).toLowerCase()) {
        return { ok: false, httpStatus: 400, mensaje: 'No podés desactivar tu propia cuenta en sesión activa.' };
      }
      u.activo = !u.activo;
      return persistAndReturn(`Usuario '${u.username}' ${u.activo ? 'ACTIVADO' : 'DESACTIVADO'} correctamente.`);
    }

    case 'reset_user_password': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnResetPassUsuario');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const id = String(payload.id || '').trim().toLowerCase();
      const nuevaPassword = String(payload.nuevaPassword || '');
      const valid = validarFortalezaPassword(nuevaPassword);
      if (!valid.ok) return { ok: false, httpStatus: 400, mensaje: valid.mensaje };

      const u = db.admin_usuarios.find((x) => String(x.id).toLowerCase() === id);
      if (!u) return { ok: false, httpStatus: 404, mensaje: 'Usuario no encontrado.' };

      u.password_hash = hashPasswordBcrypt(nuevaPassword, 11);
      u.password_updated_at = new Date().toISOString();
      u.bloqueado = false;
      const perf = obtenerPerfilDeUsuario(rbacStore, u.username, u.perfil_id) || rbacStore.Perfiles[0];
      if (perf) asignarPerfilAUsuarioEnStore(rbacStore, u.username, perf.Id, u.dni, u.nombre, u.apellido, false);

      const isSelf = String(u.id).toLowerCase() === String(currentUser.id).toLowerCase();
      return persistAndReturn(`Contraseña de '${u.username}' actualizada correctamente.`, {
        newPasswordForSession: isSelf ? nuevaPassword : null
      });
    }

    case 'change_own_password': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnCambiarPassword');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const passwordActual = String(payload.passwordActual || '');
      const nuevaPassword = String(payload.nuevaPassword || '');
      const confirmarPassword = String(payload.confirmarPassword || '');

      if (!passwordActual) return { ok: false, httpStatus: 400, mensaje: 'Ingresá tu contraseña actual.' };
      const valid = validarFortalezaPassword(nuevaPassword);
      if (!valid.ok) return { ok: false, httpStatus: 400, mensaje: valid.mensaje };
      if (nuevaPassword !== confirmarPassword) {
        return { ok: false, httpStatus: 400, mensaje: 'Las nuevas contraseñas no coinciden.' };
      }
      if (passwordActual === nuevaPassword) {
        return { ok: false, httpStatus: 400, mensaje: 'La nueva contraseña debe ser diferente a la actual.' };
      }
      if (!verifyPasswordBcrypt(passwordActual, currentUser.password_hash)) {
        return { ok: false, httpStatus: 400, mensaje: 'La contraseña actual es incorrecta.' };
      }

      currentUser.password_hash = hashPasswordBcrypt(nuevaPassword, 11);
      currentUser.password_updated_at = new Date().toISOString();

      return persistAndReturn('Tu contraseña se actualizó exitosamente.', {
        newPasswordForSession: nuevaPassword
      });
    }

    // --- RBAC COMPOSITE (FAMILIAS Y PERFILES) ---
    case 'rbac_create_family':
    case 'rbac_rename_family':
    case 'rbac_delete_family':
    case 'rbac_add_family_child':
    case 'rbac_remove_family_child':
    case 'rbac_create_profile':
    case 'rbac_update_profile':
    case 'rbac_delete_profile':
    case 'rbac_add_profile_component':
    case 'rbac_remove_profile_component': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnNavRoles');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      let res;
      if (action === 'rbac_create_family') res = crearFamiliaEnStore(rbacStore, payload.nombre);
      else if (action === 'rbac_rename_family') res = renombrarFamiliaEnStore(rbacStore, payload.familiaId, payload.nombre);
      else if (action === 'rbac_delete_family') res = eliminarFamiliaEnStore(rbacStore, payload.familiaId);
      else if (action === 'rbac_add_family_child') res = agregarHijoAFamiliaEnStore(rbacStore, payload.familiaId, payload.hijoId);
      else if (action === 'rbac_remove_family_child') res = quitarHijoDeFamiliaEnStore(rbacStore, payload.familiaId, payload.hijoId);
      else if (action === 'rbac_create_profile') res = crearPerfilEnStore(rbacStore, payload.nombre, payload.descripcion);
      else if (action === 'rbac_update_profile') res = actualizarPerfilEnStore(rbacStore, payload.perfilId, payload.nombre, payload.descripcion);
      else if (action === 'rbac_delete_profile') res = eliminarPerfilEnStore(rbacStore, payload.perfilId, db.admin_usuarios);
      else if (action === 'rbac_add_profile_component') res = asignarComponenteAPerfilEnStore(rbacStore, payload.perfilId, payload.componenteId);
      else if (action === 'rbac_remove_profile_component') res = quitarComponenteDePerfilEnStore(rbacStore, payload.perfilId, payload.componenteId);

      if (!res?.ok) return { ok: false, httpStatus: 400, mensaje: res?.mensaje || 'Operación RBAC rechazada.' };
      return persistAndReturn(res.mensaje);
    }

    // --- DÍGITO VERIFICADOR ---
    case 'dv_verify': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnVerificarDv');
      if (!p.ok && !esAdmin) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const state = buildSanitizedClientState(db, rbacStore, currentUser);
      return {
        ok: true,
        httpStatus: 200,
        mensaje: state.dv.saltoDetectado
          ? `Se detectaron ${state.dv.alteraciones.length} alteración(es) de integridad.`
          : 'Integridad verificada correctamente (DVH y DVV sin alteraciones).',
        state
      };
    }

    case 'dv_recalculate': {
      if (!esAdmin) {
        const p = checkButtonPerm(rbacStore, currentUser, 'btnRecalcularDv');
        if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      }
      return persistAndReturn('Dígitos Verificadores (DVH y DVV) recalculados correctamente.');
    }

    // --- WHATSAPP Y NUBE ---
    case 'save_whatsapp': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnGuardarWhatsappTrabajo');
      if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      const numero = String(payload.whatsapp || '').trim();
      if (!numero || numero.replace(/[^0-9]/g, '').length < 6) {
        return { ok: false, httpStatus: 400, mensaje: 'Ingresá un número de WhatsApp válido con código de país (ej: +5491143218800).' };
      }
      const waRes = await rpcGuardarWhatsappTrabajo(session.username, session.password, numero);
      if (!waRes.ok) return { ok: false, httpStatus: 502, mensaje: waRes.error };
      db.whatsapp_trabaja_con_nosotros = numero;
      return {
        ok: true,
        httpStatus: 200,
        mensaje: waRes.detalle,
        state: buildSanitizedClientState(db, rbacStore, currentUser)
      };
    }

    case 'test_connection': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnGuardarSupa');
      if (!p.ok && !esAdmin) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      return {
        ok: true,
        httpStatus: 200,
        mensaje: 'Conexión directa autenticada con Supabase Cloud activa y operativa.',
        state: buildSanitizedClientState(db, rbacStore, currentUser)
      };
    }

    case 'force_sync': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnEmpujarNube');
      if (!p.ok && !esAdmin) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      return persistAndReturn('Sincronización completa ejecutada.');
    }

    // --- BACKUP & RESTORE (.ipbak.json firmado SHA-256) ---
    case 'backup_generate': {
      const p = checkButtonPerm(rbacStore, currentUser, 'btnCrearBackup');
      if (!p.ok && !esAdmin) return { ok: false, httpStatus: 403, mensaje: p.mensaje };

      const [paises, ncm] = await Promise.all([
        obtenerCatalogoPublicoParaBackup('paises', 'codigo_iso'),
        obtenerCatalogoPublicoParaBackup('ncm_catalogo', 'codigo_ncm')
      ]);

      const datosBackup = {
        AdminUsuarios: db.admin_usuarios,
        Forwarders: db.forwarders,
        Despachantes: db.despachantes,
        PuertosAduanas: db.puertos_aduanas,
        Paises: paises,
        NcmCatalogo: ncm,
        DigitosVerificadores: db.digito_verificador
      };

      const firmaSha256 = sha256Hex(JSON.stringify(datosBackup, null, 2));
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const filename = `ImportaPlus_Backup_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.ipbak.json`;

      const paquete = {
        Sistema: 'IMPORTA+ ADMIN (Web PWA)',
        Version: '1.2.0',
        FechaBackup: now.toISOString(),
        GeneradoPor: currentUser.username,
        FirmaIntegridadSha256: firmaSha256,
        Datos: datosBackup
      };

      return {
        ok: true,
        httpStatus: 200,
        mensaje: `Backup generado exitosamente con firma SHA-256 (${firmaSha256.slice(0, 12)}...).`,
        backupFile: {
          filename,
          content: JSON.stringify(paquete, null, 2)
        }
      };
    }

    case 'backup_inspect': {
      const inspeccion = inspeccionarBackupTexto(payload.rawText);
      return {
        ok: inspeccion.valido,
        httpStatus: inspeccion.valido ? 200 : 400,
        mensaje: inspeccion.firmaIntegra ? 'Backup verificado: firma SHA-256 válida.' : inspeccion.resumen,
        inspeccion: {
          valido: inspeccion.valido,
          firmaIntegra: inspeccion.firmaIntegra,
          resumen: inspeccion.resumen,
          conteos: inspeccion.conteos || null
        }
      };
    }

    case 'backup_restore': {
      if (!esAdmin) {
        const p = checkButtonPerm(rbacStore, currentUser, 'btnEjecutarRestore');
        if (!p.ok) return { ok: false, httpStatus: 403, mensaje: p.mensaje };
      }

      const inspeccion = inspeccionarBackupTexto(payload.rawText);
      if (!inspeccion.valido || !inspeccion.paquete) {
        return { ok: false, httpStatus: 400, mensaje: inspeccion.resumen };
      }
      if (!inspeccion.firmaIntegra) {
        return {
          ok: false,
          httpStatus: 400,
          mensaje: 'Operación bloqueada por seguridad: la firma criptográfica SHA-256 del archivo de backup no coincide con su contenido.'
        };
      }

      const d = inspeccion.paquete.Datos;
      if (Array.isArray(d.Forwarders)) db.forwarders = d.Forwarders;
      if (Array.isArray(d.Despachantes) && d.Despachantes.length > 0) db.despachantes = d.Despachantes;
      if (Array.isArray(d.PuertosAduanas)) db.puertos_aduanas = d.PuertosAduanas;
      if (Array.isArray(d.AdminUsuarios) && d.AdminUsuarios.length > 0) db.admin_usuarios = d.AdminUsuarios;

      return persistAndReturn('RestoreBackup completado exitosamente: base de datos restaurada y DVH/DVV recalculados.');
    }

    default:
      return { ok: false, httpStatus: 400, mensaje: `Acción administrativa desconocida: '${action}'.` };
  }
}
