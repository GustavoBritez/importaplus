import 'server-only';
import crypto from 'node:crypto';

/**
 * Motor RBAC Patrón GoF COMPOSITE (Permisos = Botones, Familias, Perfiles)
 * Compatible 100% con RolesCompositeBLL.cs y public.admin_seguridad_rbac (ROLES_STORE_V2).
 */

export const CATALOGO_OFICIAL_BOTONES = [
  { Id: '10000002-0000-0000-0000-000000000001', Codigo: 'btnNavForwarders', Nombre: 'Menú · Forwarders' },
  { Id: '10000002-0000-0000-0000-000000000002', Codigo: 'btnNavDespachantes', Nombre: 'Menú · Despachantes de Aduana' },
  { Id: '10000002-0000-0000-0000-000000000003', Codigo: 'btnNavPuertos', Nombre: 'Menú · Puertos y Aduanas' },
  { Id: '10000002-0000-0000-0000-000000000004', Codigo: 'btnNavUsuarios', Nombre: 'Menú · Gestión de Usuarios' },
  { Id: '10000002-0000-0000-0000-000000000005', Codigo: 'btnNavRoles', Nombre: 'Menú · Gestión de Perfiles' },
  { Id: '10000002-0000-0000-0000-000000000006', Codigo: 'btnNavDigitoVerificador', Nombre: 'Menú · Dígito Verificador' },
  { Id: '10000002-0000-0000-0000-000000000007', Codigo: 'btnNavRestoreSupabase', Nombre: 'Menú · RestoreBackup y Nube' },
  { Id: '10000002-0000-0000-0000-000000000008', Codigo: 'btnCambiarPassword', Nombre: 'Menú · Cambiar Contraseña' },
  { Id: '10000002-0000-0000-0000-000000000009', Codigo: 'btnGuardarFwd', Nombre: 'Forwarders · Guardar Forwarder' },
  { Id: '10000002-0000-0000-0000-000000000010', Codigo: 'btnNuevoFwd', Nombre: 'Forwarders · Nuevo / Limpiar' },
  { Id: '10000002-0000-0000-0000-000000000011', Codigo: 'btnEliminarFwd', Nombre: 'Forwarders · Eliminar' },
  { Id: '10000002-0000-0000-0000-000000000012', Codigo: 'btnSubirFoto', Nombre: 'Forwarders · Seleccionar Imagen' },
  { Id: '10000002-0000-0000-0000-000000000013', Codigo: 'btnGuardarDesp', Nombre: 'Despachantes · Guardar Despachante' },
  { Id: '10000002-0000-0000-0000-000000000014', Codigo: 'btnNuevoDesp', Nombre: 'Despachantes · Nuevo / Limpiar' },
  { Id: '10000002-0000-0000-0000-000000000015', Codigo: 'btnEliminarDesp', Nombre: 'Despachantes · Eliminar' },
  { Id: '10000002-0000-0000-0000-000000000016', Codigo: 'btnSubirFotoDesp', Nombre: 'Despachantes · Seleccionar Imagen' },
  { Id: '10000002-0000-0000-0000-000000000017', Codigo: 'btnGuardarPto', Nombre: 'Puertos · Guardar Puerto / Aduana' },
  { Id: '10000002-0000-0000-0000-000000000018', Codigo: 'btnNuevoPto', Nombre: 'Puertos · Nuevo Puerto' },
  { Id: '10000002-0000-0000-0000-000000000019', Codigo: 'btnBorrarPto', Nombre: 'Puertos · Eliminar' },
  { Id: '10000002-0000-0000-0000-000000000020', Codigo: 'btnCrearUsuario', Nombre: 'Usuarios · Crear' },
  { Id: '10000002-0000-0000-0000-000000000021', Codigo: 'btnModificarUsuario', Nombre: 'Usuarios · Modificar' },
  { Id: '10000002-0000-0000-0000-000000000022', Codigo: 'btnDesbloquearUsuario', Nombre: 'Usuarios · Desbloquear' },
  { Id: '10000002-0000-0000-0000-000000000023', Codigo: 'btnActDesactUsuario', Nombre: 'Usuarios · Act/Desact' },
  { Id: '10000002-0000-0000-0000-000000000024', Codigo: 'btnResetPassUsuario', Nombre: 'Usuarios · Cambiar Clave' },
  { Id: '10000002-0000-0000-0000-000000000025', Codigo: 'btnVerificarDv', Nombre: 'Dígito Verificador · Verificar Integridad' },
  { Id: '10000002-0000-0000-0000-000000000026', Codigo: 'btnRecalcularDv', Nombre: 'Dígito Verificador · Recalcular DV' },
  { Id: '10000002-0000-0000-0000-000000000027', Codigo: 'btnCrearBackup', Nombre: 'RestoreBackup · Generar Backup' },
  { Id: '10000002-0000-0000-0000-000000000028', Codigo: 'btnEjecutarRestore', Nombre: 'RestoreBackup · Cargar Base Actual' },
  { Id: '10000002-0000-0000-0000-000000000029', Codigo: 'btnGuardarSupa', Nombre: 'Supabase · Guardar y Probar Conexión' },
  { Id: '10000002-0000-0000-0000-000000000030', Codigo: 'btnEmpujarNube', Nombre: 'Supabase · Sincronizar Datos' },
  { Id: '10000002-0000-0000-0000-000000000031', Codigo: 'btnActualizarLinkMapsPto', Nombre: 'Puertos · Actualizar Link Google Maps' },
  { Id: '10000002-0000-0000-0000-000000000032', Codigo: 'btnGuardarWhatsappTrabajo', Nombre: 'Configuración · Guardar WhatsApp Trabaja con Nosotros' }
];

const ADMIN_PROFILE_ID = '30000002-0000-0000-0000-000000000001';

export function crearSemillaRbac() {
  const permisos = CATALOGO_OFICIAL_BOTONES.map((b) => ({
    ...b,
    NombreFormulario: 'FrmPanelAdmin'
  }));
  const idBtn = (codigo) => permisos.find((p) => p.Codigo.toLowerCase() === codigo.toLowerCase()).Id;

  const familias = [
    {
      Id: '20000002-0000-0000-0000-000000000001',
      Codigo: 'FAM_BOTONES_FORWARDERS',
      Nombre: 'Botones Forwarders',
      HijosIds: [idBtn('btnNavForwarders'), idBtn('btnGuardarFwd'), idBtn('btnNuevoFwd'), idBtn('btnEliminarFwd'), idBtn('btnSubirFoto')]
    },
    {
      Id: '20000002-0000-0000-0000-000000000002',
      Codigo: 'FAM_BOTONES_DESPACHANTES',
      Nombre: 'Botones Despachantes de Aduana',
      HijosIds: [idBtn('btnNavDespachantes'), idBtn('btnGuardarDesp'), idBtn('btnNuevoDesp'), idBtn('btnEliminarDesp'), idBtn('btnSubirFotoDesp')]
    },
    {
      Id: '20000002-0000-0000-0000-000000000003',
      Codigo: 'FAM_BOTONES_PUERTOS',
      Nombre: 'Botones Puertos y Aduanas',
      HijosIds: [idBtn('btnNavPuertos'), idBtn('btnGuardarPto'), idBtn('btnNuevoPto'), idBtn('btnBorrarPto'), idBtn('btnActualizarLinkMapsPto')]
    },
    {
      Id: '20000002-0000-0000-0000-000000000004',
      Codigo: 'FAM_BOTONES_USUARIOS_PERFILES',
      Nombre: 'Botones Usuarios y Perfiles',
      HijosIds: [
        idBtn('btnNavUsuarios'),
        idBtn('btnNavRoles'),
        idBtn('btnCrearUsuario'),
        idBtn('btnModificarUsuario'),
        idBtn('btnDesbloquearUsuario'),
        idBtn('btnActDesactUsuario'),
        idBtn('btnResetPassUsuario'),
        idBtn('btnCambiarPassword')
      ]
    },
    {
      Id: '20000002-0000-0000-0000-000000000005',
      Codigo: 'FAM_BOTONES_DV_BACKUP_NUBE',
      Nombre: 'Botones DV, Backup y Nube',
      HijosIds: [
        idBtn('btnNavDigitoVerificador'),
        idBtn('btnVerificarDv'),
        idBtn('btnRecalcularDv'),
        idBtn('btnNavRestoreSupabase'),
        idBtn('btnCrearBackup'),
        idBtn('btnEjecutarRestore'),
        idBtn('btnGuardarSupa'),
        idBtn('btnEmpujarNube'),
        idBtn('btnGuardarWhatsappTrabajo')
      ]
    }
  ];

  const perfiles = [
    {
      Id: ADMIN_PROFILE_ID,
      Nombre: 'Administrador',
      Descripcion: 'Acceso total a todos los botones del sistema.',
      ComponentesAsignadosIds: familias.map((f) => f.Id)
    },
    {
      Id: '30000002-0000-0000-0000-000000000002',
      Nombre: 'Operador Logístico',
      Descripcion: 'Acceso únicamente a los botones de Forwarders, Despachantes, Puertos y Cambiar Contraseña.',
      ComponentesAsignadosIds: [
        '20000002-0000-0000-0000-000000000001',
        '20000002-0000-0000-0000-000000000002',
        '20000002-0000-0000-0000-000000000003',
        idBtn('btnCambiarPassword')
      ]
    }
  ];

  return {
    SchemaVersion: 2,
    Permisos: permisos,
    Familias: familias,
    Perfiles: perfiles,
    PerfilPorUsuario: { Admin: ADMIN_PROFILE_ID },
    FichasUsuarios: [
      {
        Username: 'Admin',
        Dni: 11111111,
        Nombre: 'Administrador',
        Apellido: 'General',
        Bloqueado: false,
        PerfilId: ADMIN_PROFILE_ID
      }
    ]
  };
}

export function normalizarRbacStore(remoto) {
  if (!remoto || typeof remoto !== 'object' || !Array.isArray(remoto.Perfiles) || remoto.Perfiles.length === 0) {
    return crearSemillaRbac();
  }

  const store = {
    SchemaVersion: 2,
    Permisos: Array.isArray(remoto.Permisos)
      ? remoto.Permisos.filter((p) => p?.Codigo && String(p.Codigo).toLowerCase().startsWith('btn'))
      : [],
    Familias: Array.isArray(remoto.Familias)
      ? remoto.Familias.map((f) => ({ ...f, HijosIds: Array.isArray(f.HijosIds) ? [...f.HijosIds] : [] }))
      : [],
    Perfiles: remoto.Perfiles.map((p) => ({
      ...p,
      ComponentesAsignadosIds: Array.isArray(p.ComponentesAsignadosIds) ? [...p.ComponentesAsignadosIds] : []
    })),
    PerfilPorUsuario: { ...(remoto.PerfilPorUsuario || {}) },
    FichasUsuarios: Array.isArray(remoto.FichasUsuarios) ? remoto.FichasUsuarios.map((f) => ({ ...f })) : []
  };

  for (const oficial of CATALOGO_OFICIAL_BOTONES) {
    if (!store.Permisos.some((p) => String(p.Codigo).toLowerCase() === oficial.Codigo.toLowerCase())) {
      store.Permisos.push({ ...oficial, NombreFormulario: 'FrmPanelAdmin' });
    }
  }

  let perfilAdmin = store.Perfiles.find((p) => String(p.Nombre || '').toLowerCase() === 'administrador');
  if (!perfilAdmin) {
    perfilAdmin = {
      Id: ADMIN_PROFILE_ID,
      Nombre: 'Administrador',
      Descripcion: 'Acceso total a todos los botones del sistema.',
      ComponentesAsignadosIds: store.Familias.map((f) => f.Id)
    };
    store.Perfiles.unshift(perfilAdmin);
  } else {
    for (const fam of store.Familias) {
      if (!perfilAdmin.ComponentesAsignadosIds.some((id) => String(id).toLowerCase() === String(fam.Id).toLowerCase())) {
        perfilAdmin.ComponentesAsignadosIds.push(fam.Id);
      }
    }
  }

  const adminKey = Object.keys(store.PerfilPorUsuario).find((k) => k.toLowerCase() === 'admin');
  store.PerfilPorUsuario[adminKey || 'Admin'] = perfilAdmin.Id;

  return store;
}

export function resolverCodigosEfectivosComponente(store, componenteId, visitados = new Set()) {
  const idLower = String(componenteId || '').toLowerCase();
  const codigos = new Set();
  if (!idLower || visitados.has(idLower)) return codigos;
  visitados.add(idLower);

  const perm = (store.Permisos || []).find((p) => String(p.Id).toLowerCase() === idLower);
  if (perm) {
    codigos.add(String(perm.Codigo).trim());
    return codigos;
  }

  const fam = (store.Familias || []).find((f) => String(f.Id).toLowerCase() === idLower);
  if (fam) {
    for (const hijoId of fam.HijosIds || []) {
      for (const c of resolverCodigosEfectivosComponente(store, hijoId, new Set(visitados))) {
        codigos.add(c);
      }
    }
  }
  return codigos;
}

export function familiaContieneId(store, familiaId, idBuscado, visitados = new Set()) {
  const famLower = String(familiaId || '').toLowerCase();
  const busLower = String(idBuscado || '').toLowerCase();
  if (!famLower || !busLower) return false;
  if (famLower === busLower) return true;
  if (visitados.has(famLower)) return false;
  visitados.add(famLower);

  const fam = (store.Familias || []).find((f) => String(f.Id).toLowerCase() === famLower);
  if (!fam) return false;
  for (const hId of fam.HijosIds || []) {
    const hLower = String(hId).toLowerCase();
    if (hLower === busLower) return true;
    if (familiaContieneId(store, hLower, busLower, visitados)) return true;
  }
  return false;
}

export function obtenerPerfilDeUsuario(store, username, perfilIdDirecto = null) {
  if (!store) return null;
  if (perfilIdDirecto) {
    const direct = (store.Perfiles || []).find((p) => String(p.Id).toLowerCase() === String(perfilIdDirecto).toLowerCase());
    if (direct) return direct;
  }
  const userLower = String(username || '').trim().toLowerCase();
  const mapKey = Object.keys(store.PerfilPorUsuario || {}).find((k) => k.toLowerCase() === userLower);
  if (mapKey) {
    const pid = store.PerfilPorUsuario[mapKey];
    const found = (store.Perfiles || []).find((p) => String(p.Id).toLowerCase() === String(pid).toLowerCase());
    if (found) return found;
  }
  const ficha = (store.FichasUsuarios || []).find((f) => String(f.Username || '').toLowerCase() === userLower);
  if (ficha?.PerfilId) {
    const found = (store.Perfiles || []).find((p) => String(p.Id).toLowerCase() === String(ficha.PerfilId).toLowerCase());
    if (found) return found;
  }
  if (userLower === 'admin') {
    return (store.Perfiles || []).find((p) => String(p.Nombre || '').toLowerCase() === 'administrador') || null;
  }
  return null;
}

export function esAdministradorUsuario(store, username, perfilIdDirecto = null) {
  if (String(username || '').trim().toLowerCase() === 'admin') return true;
  const perfil = obtenerPerfilDeUsuario(store, username, perfilIdDirecto);
  return Boolean(perfil && String(perfil.Nombre || '').toLowerCase() === 'administrador');
}

export function obtenerBotonesEfectivosUsuario(store, username, perfilIdDirecto = null) {
  if (esAdministradorUsuario(store, username, perfilIdDirecto)) {
    return (store.Permisos || []).map((p) => p.Codigo);
  }
  const perfil = obtenerPerfilDeUsuario(store, username, perfilIdDirecto);
  if (!perfil) return [];
  const set = new Set();
  for (const compId of perfil.ComponentesAsignadosIds || []) {
    for (const c of resolverCodigosEfectivosComponente(store, compId)) {
      set.add(c);
    }
  }
  return Array.from(set);
}

export function usuarioTieneBoton(store, username, codigoBoton, perfilIdDirecto = null) {
  const efectivos = obtenerBotonesEfectivosUsuario(store, username, perfilIdDirecto);
  const target = String(codigoBoton || '').trim().toLowerCase();
  return efectivos.some((c) => c.toLowerCase() === target);
}

export function asignarPerfilAUsuarioEnStore(store, username, perfilId, dni, nombre, apellido, bloqueado) {
  const cleanUser = String(username || '').trim();
  const existingKey = Object.keys(store.PerfilPorUsuario || {}).find((k) => k.toLowerCase() === cleanUser.toLowerCase());
  if (existingKey && existingKey !== cleanUser) {
    delete store.PerfilPorUsuario[existingKey];
  }
  store.PerfilPorUsuario[cleanUser] = perfilId;

  const idx = (store.FichasUsuarios || []).findIndex((f) => String(f.Username || '').toLowerCase() === cleanUser.toLowerCase());
  const ficha = {
    Username: cleanUser,
    Dni: Number(dni) || 11111111,
    Nombre: String(nombre || '').trim(),
    Apellido: String(apellido || '').trim(),
    Bloqueado: Boolean(bloqueado),
    PerfilId: perfilId
  };
  if (idx >= 0) store.FichasUsuarios[idx] = ficha;
  else store.FichasUsuarios.push(ficha);
}

// --- MUTACIONES COMPOSITE (Familias y Perfiles) ---

export function crearFamiliaEnStore(store, nombre) {
  const clean = String(nombre || '').trim();
  if (!clean) return { ok: false, mensaje: 'Ingresá un nombre para la familia.' };
  if (store.Familias.some((f) => String(f.Nombre || '').toLowerCase() === clean.toLowerCase())) {
    return { ok: false, mensaje: `Ya existe una familia llamada '${clean}'.` };
  }
  const codigo = `FAM_${clean.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
  const nueva = { Id: crypto.randomUUID(), Codigo: codigo, Nombre: clean, HijosIds: [] };
  store.Familias.push(nueva);
  return { ok: true, mensaje: `Familia '${clean}' creada correctamente.`, familia: nueva };
}

export function renombrarFamiliaEnStore(store, familiaId, nuevoNombre) {
  const clean = String(nuevoNombre || '').trim();
  if (!clean) return { ok: false, mensaje: 'El nombre de la familia es obligatorio.' };
  const fam = store.Familias.find((f) => String(f.Id).toLowerCase() === String(familiaId).toLowerCase());
  if (!fam) return { ok: false, mensaje: 'Familia no encontrada.' };
  if (store.Familias.some((f) => f.Id !== fam.Id && String(f.Nombre || '').toLowerCase() === clean.toLowerCase())) {
    return { ok: false, mensaje: `Ya existe otra familia llamada '${clean}'.` };
  }
  fam.Nombre = clean;
  return { ok: true, mensaje: `Familia renombrada a '${clean}'.` };
}

export function eliminarFamiliaEnStore(store, familiaId) {
  const idLower = String(familiaId || '').toLowerCase();
  const fam = store.Familias.find((f) => String(f.Id).toLowerCase() === idLower);
  if (!fam) return { ok: false, mensaje: 'Familia no encontrada.' };

  store.Familias = store.Familias.filter((f) => String(f.Id).toLowerCase() !== idLower);
  for (const otra of store.Familias) {
    otra.HijosIds = (otra.HijosIds || []).filter((h) => String(h).toLowerCase() !== idLower);
  }
  for (const perf of store.Perfiles) {
    perf.ComponentesAsignadosIds = (perf.ComponentesAsignadosIds || []).filter((c) => String(c).toLowerCase() !== idLower);
  }
  return { ok: true, mensaje: `Familia '${fam.Nombre}' eliminada.` };
}

export function agregarHijoAFamiliaEnStore(store, familiaId, hijoId) {
  const fam = store.Familias.find((f) => String(f.Id).toLowerCase() === String(familiaId).toLowerCase());
  if (!fam) return { ok: false, mensaje: 'Familia destino no encontrada.' };
  if (String(fam.Id).toLowerCase() === String(hijoId).toLowerCase()) {
    return { ok: false, mensaje: 'Error de recursividad: una familia no puede contenerse a sí misma.' };
  }

  const esSubFamilia = store.Familias.some((f) => String(f.Id).toLowerCase() === String(hijoId).toLowerCase());
  if (esSubFamilia && familiaContieneId(store, hijoId, fam.Id)) {
    return { ok: false, mensaje: 'Bucle detectado: esa sub-familia ya contiene a la familia actual.' };
  }

  const actuales = resolverCodigosEfectivosComponente(store, fam.Id);
  const nuevos = resolverCodigosEfectivosComponente(store, hijoId);
  const duplicados = Array.from(nuevos).filter((c) =>
    Array.from(actuales).some((a) => a.toLowerCase() === c.toLowerCase())
  );
  if (duplicados.length > 0) {
    return {
      ok: false,
      mensaje: `Regla de unicidad: la familia '${fam.Nombre}' ya contiene el/los botón(es): ${duplicados.join(', ')}.`
    };
  }

  fam.HijosIds.push(hijoId);
  return { ok: true, mensaje: `Componente agregado a la familia '${fam.Nombre}'.` };
}

export function quitarHijoDeFamiliaEnStore(store, familiaId, hijoId) {
  const fam = store.Familias.find((f) => String(f.Id).toLowerCase() === String(familiaId).toLowerCase());
  if (!fam) return { ok: false, mensaje: 'Familia no encontrada.' };
  fam.HijosIds = (fam.HijosIds || []).filter((h) => String(h).toLowerCase() !== String(hijoId).toLowerCase());
  return { ok: true, mensaje: `Componente quitado de '${fam.Nombre}'.` };
}

export function crearPerfilEnStore(store, nombre, descripcion = '') {
  const clean = String(nombre || '').trim();
  if (!clean) return { ok: false, mensaje: 'Ingresá un nombre para el perfil.' };
  if (store.Perfiles.some((p) => String(p.Nombre || '').toLowerCase() === clean.toLowerCase())) {
    return { ok: false, mensaje: `Ya existe un perfil llamado '${clean}'.` };
  }
  const nuevo = {
    Id: crypto.randomUUID(),
    Nombre: clean,
    Descripcion: String(descripcion || '').trim(),
    ComponentesAsignadosIds: []
  };
  store.Perfiles.push(nuevo);
  return { ok: true, mensaje: `Perfil '${clean}' creado correctamente.`, perfil: nuevo };
}

export function actualizarPerfilEnStore(store, perfilId, nombre, descripcion = '') {
  const clean = String(nombre || '').trim();
  if (!clean) return { ok: false, mensaje: 'El nombre del perfil es obligatorio.' };
  const perf = store.Perfiles.find((p) => String(p.Id).toLowerCase() === String(perfilId).toLowerCase());
  if (!perf) return { ok: false, mensaje: 'Perfil no encontrado.' };
  if (String(perf.Nombre || '').toLowerCase() === 'administrador' && clean.toLowerCase() !== 'administrador') {
    return { ok: false, mensaje: 'No se puede renombrar el perfil raíz Administrador.' };
  }
  if (store.Perfiles.some((p) => p.Id !== perf.Id && String(p.Nombre || '').toLowerCase() === clean.toLowerCase())) {
    return { ok: false, mensaje: `Ya existe otro perfil llamado '${clean}'.` };
  }
  perf.Nombre = clean;
  perf.Descripcion = String(descripcion || '').trim();
  return { ok: true, mensaje: `Perfil '${clean}' actualizado.` };
}

export function eliminarPerfilEnStore(store, perfilId, usuarios = []) {
  const idLower = String(perfilId || '').toLowerCase();
  const perf = store.Perfiles.find((p) => String(p.Id).toLowerCase() === idLower);
  if (!perf) return { ok: false, mensaje: 'Perfil no encontrado.' };
  if (String(perf.Nombre || '').toLowerCase() === 'administrador') {
    return { ok: false, mensaje: 'No se puede eliminar el perfil raíz Administrador.' };
  }
  const enUso =
    usuarios.some((u) => String(u.perfil_id || '').toLowerCase() === idLower) ||
    Object.values(store.PerfilPorUsuario || {}).some((pid) => String(pid || '').toLowerCase() === idLower);
  if (enUso) {
    return { ok: false, mensaje: `No se puede eliminar el perfil '${perf.Nombre}' porque tiene usuarios asignados.` };
  }
  store.Perfiles = store.Perfiles.filter((p) => String(p.Id).toLowerCase() !== idLower);
  return { ok: true, mensaje: `Perfil '${perf.Nombre}' eliminado.` };
}

export function asignarComponenteAPerfilEnStore(store, perfilId, componenteId) {
  const perf = store.Perfiles.find((p) => String(p.Id).toLowerCase() === String(perfilId).toLowerCase());
  if (!perf) return { ok: false, mensaje: 'Perfil no encontrado.' };

  const actuales = new Set();
  for (const cid of perf.ComponentesAsignadosIds || []) {
    for (const c of resolverCodigosEfectivosComponente(store, cid)) actuales.add(c);
  }
  const nuevos = resolverCodigosEfectivosComponente(store, componenteId);
  const duplicados = Array.from(nuevos).filter((c) =>
    Array.from(actuales).some((a) => a.toLowerCase() === c.toLowerCase())
  );
  if (duplicados.length > 0) {
    return {
      ok: false,
      mensaje: `Regla de unicidad: el perfil '${perf.Nombre}' ya tiene asignado el/los botón(es): ${duplicados.join(', ')}.`
    };
  }

  perf.ComponentesAsignadosIds.push(componenteId);
  return { ok: true, mensaje: `Permiso/Familia asignado al perfil '${perf.Nombre}'.` };
}

export function quitarComponenteDePerfilEnStore(store, perfilId, componenteId) {
  const perf = store.Perfiles.find((p) => String(p.Id).toLowerCase() === String(perfilId).toLowerCase());
  if (!perf) return { ok: false, mensaje: 'Perfil no encontrado.' };
  perf.ComponentesAsignadosIds = (perf.ComponentesAsignadosIds || []).filter(
    (c) => String(c).toLowerCase() !== String(componenteId).toLowerCase()
  );
  return { ok: true, mensaje: `Componente quitado del perfil '${perf.Nombre}'.` };
}
