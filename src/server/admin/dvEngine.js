import 'server-only';
import crypto from 'node:crypto';
import net from 'node:net';

/**
 * Motor de Integridad DVH / DVV y Validaciones de Seguridad
 * Compatible bit a bit con SeguridadYDigitoVerificadorBLL.cs y Base_ImportaPlus.sql.
 */

export const DUMMY_BCRYPT_HASH = '$2a$11$2JNMl4BJq3luXja8OugiIOywkepWfFi9sX6lccOFiayFaljaei5fS';

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input ?? ''), 'utf8').digest('hex');
}

export function validarFortalezaPassword(passwordPlano) {
  if (typeof passwordPlano !== 'string' || passwordPlano.trim().length < 4) {
    return { ok: false, mensaje: 'La contraseña debe tener al menos 4 caracteres.' };
  }
  if (passwordPlano.length > 72) {
    return {
      ok: false,
      mensaje: 'La contraseña no debe superar los 72 caracteres (límite criptográfico BCrypt).'
    };
  }
  return { ok: true, mensaje: '' };
}

export function esUrlImagenSegura(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 200000) return false;

  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host === '::1' || host.endsWith('.local') || host.endsWith('.internal')) {
    return false;
  }

  const ipType = net.isIP(host);
  if (ipType === 4) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return false;
    if (parts[0] === 169 && parts[1] === 254) return false;
    if (parts[0] === 192 && parts[1] === 168) return false;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return false;
  } else if (ipType === 6) {
    if (host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
      return false;
    }
  }

  return true;
}

export function obtenerLinkMapsOficialPorNombre(nombrePuerto) {
  const key = String(nombrePuerto || '').trim().toLowerCase();
  const map = {
    'puerto de buenos aires':
      'https://www.google.com/maps/place/Encarnaci%C3%B3n+Ezcurra+320,+C1107+Cdad.+Aut%C3%B3noma+de+Buenos+Aires/@-34.5908026,-58.3704644,16.79z/data=!4m6!3m5!1s0x95a334d72473ee5b:0x11b42bbb998547cc!8m2!3d-34.6160181!4d-58.362668!16s%2Fg%2F11r_wsrldj?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D',
    'aduana de ezeiza':
      'https://www.google.com/maps?rlz=1C1CHBF_esAR1044AR1044&fvr=1&pvq=CgkvbS8wMWt5M2Q&vet=10CAAQoqAOahcKEwjA8MSXjKmYAxUAAAAAHQAAAAAQDQ..i&cs=0&um=1&ie=UTF-8&fb=1&gl=ar&sa=X&ftid=0x95bcd0f4e2dea557:0xf19b6f81d441cc3b',
    'puerto de rosario':
      'https://www.google.com/maps/place/Puerto+Rosario/data=!4m2!3m1!1s0x0:0x7e1e8c154b58d906?sa=X&ved=1t:2428&ictx=111',
    'puerto de mar del plata':
      'https://www.google.com/maps/place/Puerto+de+Mar+del+Plata/@-38.050254,-57.5463923,16z/data=!4m10!1m2!2m1!1sPuerto+de+Mar+del+Plata!3m6!1s0x9584ddf29129483b:0x4d4bf245aff78945!8m2!3d-38.050254!4d-57.5381526!15sChdQdWVydG8gZGUgTWFyIGRlbCBQbGF0YVoZIhdwdWVydG8gZGUgbWFyIGRlbCBwbGF0YZIBDGZpc2hpbmdfcGllcpoBJENoZERTVWhOTUc5blMwVkpRMEZuU1VSMGEweHFlbTlCUlJBQuABAPoBBAgAED4!16s%2Fg%2F120mbqxd?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D',
    'paso cristo redentor':
      'https://www.google.com/maps/place/Paso+Cristo+Redentor/data=!4m2!3m1!1s0x9687f4f987c60a21:0x85b25d9333d7e10b?sa=X&ved=1t:155783&ictx=111'
  };
  return map[key] || '';
}

export function normalizarLinkGoogleMaps(rawUrl, nombrePuerto = '', lat = null, lng = null) {
  let url = String(rawUrl || '').trim();
  if (url) {
    if (/^google\./i.test(url)) {
      url = 'https://www.' + url;
    } else if (/^(www\.google\.|maps\.google\.|maps\.app\.goo\.gl)/i.test(url)) {
      url = 'https://' + url;
    }
    return url;
  }

  const oficial = obtenerLinkMapsOficialPorNombre(nombrePuerto);
  if (oficial) return oficial;

  if (lat !== null && lat !== undefined && lat !== '' && lng !== null && lng !== undefined && lng !== '') {
    const coords = `${Number(lat)},${Number(lng)}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`;
  }

  if (String(nombrePuerto || '').trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(nombrePuerto).trim())}`;
  }

  return 'https://www.google.com/maps';
}

// --- FÓRMULAS CANÓNICAS DVH (Idénticas a Base_ImportaPlus.sql y C#) ---

export function calcularDvhAdmin(u) {
  const username = String(u?.username ?? '').trim().toLowerCase();
  const hash = String(u?.password_hash ?? '').trim();
  const activo = u?.activo ? '1' : '0';
  return sha256Hex(`${username}|${hash}|${activo}`);
}

export function calcularDvhForwarder(f) {
  const id = String(f?.id ?? '').toLowerCase();
  const nombre = String(f?.nombre ?? '').trim();
  const imagenUrl = String(f?.imagen_url ?? '').trim();
  const whatsapp = String(f?.whatsapp ?? '').trim();
  const email = String(f?.email ?? '').trim();
  const orden = Number(f?.orden ?? 1);
  const activo = f?.activo ? '1' : '0';
  return sha256Hex(`${id}|${nombre}|${imagenUrl}|${whatsapp}|${email}|${orden}|${activo}`);
}

export function calcularDvhDespachante(d) {
  return calcularDvhForwarder(d);
}

export function calcularDvhPuerto(p) {
  const id = String(p?.id ?? '').toLowerCase();
  const nombre = String(p?.nombre ?? '').trim();
  const via = String(p?.via_ingreso ?? '').trim();
  const prov = String(p?.provincia ?? '').trim();
  const sim = String(p?.codigo_sim ?? '').trim();
  const op = String(p?.operador ?? '').trim();
  return sha256Hex(`${id}|${nombre}|${via}|${prov}|${sim}|${op}`);
}

export function calcularDvhPais(p) {
  const iso = String(p?.codigo_iso ?? '').trim().toUpperCase();
  const nombre = String(p?.nombre ?? '').trim();
  const mercosur = p?.es_mercosur ? '1' : '0';
  const flete = Number(p?.flete_estimado_pct ?? 8).toFixed(2);
  return sha256Hex(`${iso}|${nombre}|${mercosur}|${flete}`);
}

export function calcularDvhNcm(n) {
  const cod = String(n?.codigo_ncm ?? '').trim();
  const desc = String(n?.descripcion ?? '').trim();
  const tipo = String(n?.tipo_bien ?? '').trim().toUpperCase();
  const aec = Number(n?.aec ?? 0).toFixed(2);
  const iva = Number(n?.iva_alicuota ?? 21).toFixed(2);
  const anexo = String(n?.anexo_excepcion ?? '').trim();
  const hasArancel = n?.arancel_excepcion !== null && n?.arancel_excepcion !== undefined && n?.arancel_excepcion !== '';
  const arancel = hasArancel ? Number(n.arancel_excepcion).toFixed(2) : '';
  return sha256Hex(`${cod}|${desc}|${tipo}|${aec}|${iva}|${anexo}|${arancel}`);
}

export function calcularDvvDesdeDvhs(dvhs) {
  const ordenados = (dvhs || [])
    .map((h) => String(h ?? '').trim())
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const concatenado = ordenados.length === 0 ? 'EMPTY' : ordenados.join('|');
  return sha256Hex(concatenado);
}

function cortarHash(hash) {
  if (!hash || !String(hash).trim()) return 'VACÍO';
  const s = String(hash).trim();
  return s.length > 12 ? `${s.slice(0, 12)}...` : s;
}

function describirDiferenciasCampos(antes, ahora) {
  if (!antes || typeof antes !== 'object' || Object.keys(antes).length === 0) {
    const actual = Object.entries(ahora)
      .slice(0, 3)
      .map(([k, v]) => `${k}='${v}'`)
      .join(', ');
    return `Dato alterado externamente (valores actuales: ${actual})`;
  }

  const cambios = [];
  for (const [k, vAhora] of Object.entries(ahora)) {
    if (Object.prototype.hasOwnProperty.call(antes, k)) {
      const vAntes = antes[k] === null || antes[k] === undefined ? '' : String(antes[k]);
      if (vAntes.trim().toLowerCase() !== String(vAhora ?? '').trim().toLowerCase()) {
        cambios.push(`campo '${k}' modificado ('${vAntes}' → '${vAhora}')`);
      }
    }
  }

  return cambios.length > 0 ? cambios.join('; ') : 'contenido del registro alterado externamente';
}

function verificarTablaGenerica(alteraciones, nombreTabla, filasActuales, getPk, getDvhGuardado, calcularDvhReal, extraerCampos, mapaDvv) {
  const registroDvv = mapaDvv.get(nombreTabla.toLowerCase()) || null;
  const snapshotPorPk = new Map();
  if (registroDvv && Array.isArray(registroDvv.snapshot_control)) {
    for (const s of registroDvv.snapshot_control) {
      const pkKey = String(s?.pk ?? '').toLowerCase();
      if (pkKey && !snapshotPorPk.has(pkKey)) {
        snapshotPorPk.set(pkKey, s);
      }
    }
  }

  const pksActuales = new Set();
  const dvhsReales = [];

  for (const fila of filasActuales || []) {
    const pk = String(getPk(fila));
    const pkLower = pk.toLowerCase();
    pksActuales.add(pkLower);

    const dvhGuardado = String(getDvhGuardado(fila) ?? '').trim();
    const dvhCalculado = calcularDvhReal(fila);
    dvhsReales.push(dvhCalculado);

    const camposActuales = extraerCampos(fila);
    const snapAnterior = snapshotPorPk.get(pkLower) || null;

    if (dvhGuardado.toLowerCase() !== dvhCalculado.toLowerCase()) {
      const detalle = describirDiferenciasCampos(snapAnterior?.campos, camposActuales);
      alteraciones.push(
        `⚠ [DVH HORIZONTAL SALTÓ] Tabla '${nombreTabla}' · Registro [${pk}]: ${detalle} ` +
          `(DVH almacenado: ${cortarHash(dvhGuardado)} ≠ DVH calculado: ${cortarHash(dvhCalculado)}).`
      );
    } else if (snapAnterior && String(snapAnterior.dvh ?? '').toLowerCase() !== dvhCalculado.toLowerCase()) {
      const detalle = describirDiferenciasCampos(snapAnterior.campos, camposActuales);
      alteraciones.push(`⚠ [ALTERACIÓN CON DVH REESCRITO] Tabla '${nombreTabla}' · Registro [${pk}]: ${detalle}`);
    } else if (registroDvv && !snapAnterior) {
      const resumenNuevo = Object.entries(camposActuales)
        .map(([k, v]) => `${k}='${v}'`)
        .join(', ');
      alteraciones.push(
        `⚠ [INSERCIÓN EXTERNA DETECTADA] Tabla '${nombreTabla}': Se agregó el registro [${pk}] fuera del sistema (${resumenNuevo}).`
      );
    }
  }

  if (registroDvv) {
    for (const snap of snapshotPorPk.values()) {
      const snapPkLower = String(snap?.pk ?? '').toLowerCase();
      if (!pksActuales.has(snapPkLower)) {
        const infoElim =
          snap?.campos && Object.keys(snap.campos).length > 0
            ? Object.entries(snap.campos)
                .slice(0, 3)
                .map(([k, v]) => `${k}='${v}'`)
                .join(', ')
            : snap?.pk;
        alteraciones.push(
          `⚠ [ELIMINACIÓN EXTERNA - DVV SALTÓ] Tabla '${nombreTabla}': El registro [${snap?.pk}] (${infoElim}) fue borrado directamente en la base de datos.`
        );
      }
    }

    const dvvCalculadoReal = calcularDvvDesdeDvhs(dvhsReales);
    const dvvGuardado = String(registroDvv.dvv ?? '').trim();
    const cantEsperada = Number(registroDvv.cantidad_registros ?? 0);
    if (dvvGuardado.toLowerCase() !== dvvCalculadoReal.toLowerCase() || cantEsperada !== (filasActuales || []).length) {
      alteraciones.push(
        `⚠ [DVV VERTICAL SALTÓ] Tabla '${nombreTabla}': El Dígito Verificador Vertical no coincide ` +
          `(Filas esperadas: ${cantEsperada}, Filas actuales: ${(filasActuales || []).length} | ` +
          `DVV guardado: ${cortarHash(dvvGuardado)} ≠ DVV real: ${cortarHash(dvhsReales.length > 0 ? dvvCalculadoReal : 'EMPTY')}).`
      );
    }
  } else {
    alteraciones.push(
      `⚠ [DVV FALTANTE] Tabla '${nombreTabla}': No existe registro de Dígito Verificador Vertical en 'digito_verificador'.`
    );
  }
}

function verificarConteoTablaNube(alteraciones, nombreTabla, conteoReal, mapaDvv) {
  const reg = mapaDvv.get(nombreTabla.toLowerCase());
  if (!reg) {
    alteraciones.push(
      `⚠ [DVV FALTANTE] Tabla '${nombreTabla}': No existe registro de Dígito Verificador Vertical en 'digito_verificador' (filas actuales en Supabase: ${conteoReal}).`
    );
    return;
  }
  if (Number(reg.cantidad_registros ?? 0) !== Number(conteoReal)) {
    alteraciones.push(
      `⚠ [DVV VERTICAL SALTÓ] Tabla '${nombreTabla}': Cantidad esperada ${reg.cantidad_registros} ≠ Cantidad actual en Supabase ${conteoReal}.`
    );
  }
}

export function verificarBaseCompleta(db) {
  const alteraciones = [];
  const mapaDvv = new Map();
  for (const d of db.digito_verificador || []) {
    if (d?.tabla_nombre) {
      mapaDvv.set(String(d.tabla_nombre).toLowerCase(), d);
    }
  }

  verificarTablaGenerica(
    alteraciones,
    'admin_usuarios',
    db.admin_usuarios || [],
    (u) => u.username,
    (u) => u.dvh,
    calcularDvhAdmin,
    (u) => ({
      username: String(u.username || ''),
      password_hash:
        String(u.password_hash || '').length > 15
          ? `${String(u.password_hash).slice(0, 15)}...`
          : String(u.password_hash || ''),
      activo: String(Boolean(u.activo))
    }),
    mapaDvv
  );

  verificarTablaGenerica(
    alteraciones,
    'forwarders',
    db.forwarders || [],
    (f) => String(f.id || '').toLowerCase(),
    (f) => f.dvh,
    calcularDvhForwarder,
    (f) => ({
      nombre: String(f.nombre || ''),
      imagen_url: String(f.imagen_url || ''),
      whatsapp: String(f.whatsapp || ''),
      email: String(f.email || ''),
      orden: String(Number(f.orden ?? 1)),
      activo: String(Boolean(f.activo))
    }),
    mapaDvv
  );

  if (mapaDvv.has('despachantes')) {
    verificarTablaGenerica(
      alteraciones,
      'despachantes',
      db.despachantes || [],
      (d) => String(d.id || '').toLowerCase(),
      (d) => d.dvh,
      calcularDvhDespachante,
      (d) => ({
        nombre: String(d.nombre || ''),
        imagen_url: String(d.imagen_url || ''),
        whatsapp: String(d.whatsapp || ''),
        email: String(d.email || ''),
        orden: String(Number(d.orden ?? 1)),
        activo: String(Boolean(d.activo))
      }),
      mapaDvv
    );
  }

  verificarTablaGenerica(
    alteraciones,
    'puertos_aduanas',
    db.puertos_aduanas || [],
    (p) => String(p.id || '').toLowerCase(),
    (p) => p.dvh,
    calcularDvhPuerto,
    (p) => ({
      nombre: String(p.nombre || ''),
      via_ingreso: String(p.via_ingreso || ''),
      provincia: String(p.provincia || ''),
      codigo_sim: String(p.codigo_sim || ''),
      operador: String(p.operador || '')
    }),
    mapaDvv
  );

  if (typeof db.total_paises === 'number') {
    verificarConteoTablaNube(alteraciones, 'paises', db.total_paises, mapaDvv);
  }

  if (typeof db.total_ncm === 'number') {
    verificarConteoTablaNube(alteraciones, 'ncm_catalogo', db.total_ncm, mapaDvv);
  }

  const saltoDetectado = alteraciones.length > 0;
  return {
    saltoDetectado,
    alteraciones,
    fechaVerificacion: new Date().toISOString(),
    resumenTexto: saltoDetectado
      ? alteraciones.join('\n\n')
      : 'Integridad verificada correctamente: los Dígitos Verificadores Horizontales (DVH) y Verticales (DVV) coinciden con la base de datos.'
  };
}

export function recalcularTodoEnMemoria(db, usuario = 'Admin') {
  const admins = db.admin_usuarios || [];
  const forwarders = db.forwarders || [];
  const despachantes = db.despachantes || [];
  const puertos = db.puertos_aduanas || [];

  for (const u of admins) u.dvh = calcularDvhAdmin(u);
  for (const f of forwarders) f.dvh = calcularDvhForwarder(f);
  for (const d of despachantes) d.dvh = calcularDvhDespachante(d);
  for (const p of puertos) p.dvh = calcularDvhPuerto(p);

  const ahora = new Date().toISOString();

  // Preservar registros DVV de tablas de catálogo nube (paises, ncm_catalogo)
  const existentesNube = (db.digito_verificador || []).filter((x) =>
    ['paises', 'ncm_catalogo'].includes(String(x?.tabla_nombre || '').toLowerCase())
  );

  const nuevosDv = [
    {
      tabla_nombre: 'admin_usuarios',
      dvv: calcularDvvDesdeDvhs(admins.map((x) => x.dvh)),
      cantidad_registros: admins.length,
      updated_at: ahora,
      updated_by: usuario,
      snapshot_control: [...admins]
        .sort((a, b) => String(a.username || '').localeCompare(String(b.username || '')))
        .map((u) => ({
          pk: u.username,
          dvh: u.dvh,
          campos: {
            username: u.username,
            password_hash:
              String(u.password_hash || '').length > 15
                ? `${String(u.password_hash).slice(0, 15)}...`
                : String(u.password_hash || ''),
            activo: String(Boolean(u.activo))
          }
        }))
    },
    {
      tabla_nombre: 'forwarders',
      dvv: calcularDvvDesdeDvhs(forwarders.map((x) => x.dvh)),
      cantidad_registros: forwarders.length,
      updated_at: ahora,
      updated_by: usuario,
      snapshot_control: [...forwarders]
        .sort((a, b) => Number(a.orden ?? 1) - Number(b.orden ?? 1))
        .map((f) => ({
          pk: String(f.id || '').toLowerCase(),
          dvh: f.dvh,
          campos: {
            nombre: f.nombre,
            imagen_url: f.imagen_url,
            whatsapp: f.whatsapp,
            email: f.email,
            orden: String(Number(f.orden ?? 1)),
            activo: String(Boolean(f.activo))
          }
        }))
    },
    {
      tabla_nombre: 'despachantes',
      dvv: calcularDvvDesdeDvhs(despachantes.map((x) => x.dvh)),
      cantidad_registros: despachantes.length,
      updated_at: ahora,
      updated_by: usuario,
      snapshot_control: [...despachantes]
        .sort((a, b) => Number(a.orden ?? 1) - Number(b.orden ?? 1))
        .map((d) => ({
          pk: String(d.id || '').toLowerCase(),
          dvh: d.dvh,
          campos: {
            nombre: d.nombre,
            imagen_url: d.imagen_url,
            whatsapp: d.whatsapp,
            email: d.email,
            orden: String(Number(d.orden ?? 1)),
            activo: String(Boolean(d.activo))
          }
        }))
    },
    {
      tabla_nombre: 'puertos_aduanas',
      dvv: calcularDvvDesdeDvhs(puertos.map((x) => x.dvh)),
      cantidad_registros: puertos.length,
      updated_at: ahora,
      updated_by: usuario,
      snapshot_control: [...puertos]
        .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')))
        .map((p) => ({
          pk: String(p.id || '').toLowerCase(),
          dvh: p.dvh,
          campos: {
            nombre: p.nombre,
            via_ingreso: p.via_ingreso,
            provincia: p.provincia,
            codigo_sim: p.codigo_sim || '',
            operador: p.operador || ''
          }
        }))
    },
    ...existentesNube
  ];

  db.digito_verificador = nuevosDv;
  return db;
}
