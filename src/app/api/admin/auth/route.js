import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/server/security/rateLimiter';
import {
  getSessionFromRequest,
  setSessionCookie,
  clearSessionCookie
} from '@/server/admin/sessionCrypto';
import { rpcObtenerEstado } from '@/server/admin/supabaseAdminDal';
import { buildSanitizedClientState } from '@/server/admin/adminService';
import { esAdministradorUsuario } from '@/server/admin/rbacEngine';
import { verificarBaseCompleta } from '@/server/admin/dvEngine';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_ATTEMPTS = 3;
const failedAttemptsByUser = new Map();

function noStoreJson(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });
}

export async function GET(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return noStoreJson({ authenticated: false }, 200);
  }

  const loaded = await rpcObtenerEstado(session.username, session.password);
  if (!loaded.ok) {
    const res = noStoreJson({ authenticated: false, reason: loaded.status }, 200);
    clearSessionCookie(res);
    return res;
  }

  const { db, rbacStore } = loaded;
  const currentUser = (db.admin_usuarios || []).find(
    (u) => String(u.username || '').trim().toLowerCase() === session.username.trim().toLowerCase()
  );

  if (!currentUser || !currentUser.activo || currentUser.bloqueado) {
    const res = noStoreJson({ authenticated: false }, 200);
    clearSessionCookie(res);
    return res;
  }

  const state = buildSanitizedClientState(db, rbacStore, currentUser);
  if (state.dv.saltoDetectado && !state.session.esAdmin) {
    const res = noStoreJson(
      {
        authenticated: false,
        error: 'Se detectó una alteración externa en la base de datos. Solo un Administrador puede iniciar sesión.'
      },
      200
    );
    clearSessionCookie(res);
    return res;
  }

  return noStoreJson({ authenticated: true, state }, 200);
}

export async function POST(request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip, 'admin_login', 15, 5 * 60 * 1000);
  if (!rate.allowed) {
    return noStoreJson(
      { error: `Demasiados intentos de inicio de sesión. Reintentá en ${rate.resetInSeconds}s.` },
      429
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return noStoreJson({ error: 'Solicitud inválida.' }, 400);
  }

  const username = String(body?.username || '').trim();
  const password = String(body?.password || '');

  if (!username || !password) {
    return noStoreJson({ error: 'Debés ingresar usuario y contraseña.' }, 400);
  }

  const userKey = `${ip}:${username.toLowerCase()}`;
  const loaded = await rpcObtenerEstado(username, password);

  if (!loaded.ok) {
    if (loaded.status === 'NOT_FOUND') {
      return noStoreJson({ error: 'Usuario no existe.' }, 401);
    }
    if (loaded.status === 'INACTIVE') {
      return noStoreJson({ error: 'La cuenta se encuentra inactiva. Contacte al Administrador.' }, 403);
    }
    if (loaded.status === 'LOCKED') {
      return noStoreJson(
        { error: 'Cuenta bloqueada por intentos fallidos. Contacte al Administrador en Gestión de Usuarios para desbloquearla.' },
        403
      );
    }
    if (loaded.status === 'BAD_PASSWORD') {
      const prev = failedAttemptsByUser.get(userKey) || 0;
      const actuales = prev + 1;
      failedAttemptsByUser.set(userKey, actuales);
      const restantes = Math.max(0, MAX_ATTEMPTS - actuales);
      return noStoreJson(
        { error: `Contraseña inválida. Intentos: ${actuales}/${MAX_ATTEMPTS}. Intentos restantes: ${restantes}.` },
        401
      );
    }
    return noStoreJson({ error: loaded.error || 'No se pudo conectar con Supabase Cloud.' }, 502);
  }

  failedAttemptsByUser.delete(userKey);

  const { db, rbacStore } = loaded;
  const currentUser = (db.admin_usuarios || []).find(
    (u) => String(u.username || '').trim().toLowerCase() === username.toLowerCase()
  );

  if (!currentUser) {
    return noStoreJson({ error: 'Usuario no encontrado en la respuesta de sesión.' }, 401);
  }

  const dv = verificarBaseCompleta(db);
  const esAdmin = esAdministradorUsuario(rbacStore, currentUser.username, currentUser.perfil_id);

  if (dv.saltoDetectado && !esAdmin) {
    return noStoreJson(
      {
        error:
          '¡ALERTA CRÍTICA! Se ha detectado una alteración externa en la base de datos. Solo un Administrador puede iniciar sesión para restaurar la integridad.'
      },
      403
    );
  }

  const state = buildSanitizedClientState(db, rbacStore, currentUser);
  const response = noStoreJson({ ok: true, mensaje: 'Inicio de sesión con éxito.', state }, 200);
  setSessionCookie(response, { username: currentUser.username, password });
  return response;
}

export async function DELETE() {
  const response = noStoreJson({ ok: true, mensaje: 'Sesión cerrada correctamente.' }, 200);
  clearSessionCookie(response);
  return response;
}
