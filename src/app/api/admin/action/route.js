import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/server/security/rateLimiter';
import {
  getSessionFromRequest,
  setSessionCookie,
  clearSessionCookie
} from '@/server/admin/sessionCrypto';
import { executeAdminAction } from '@/server/admin/adminService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function noStoreJson(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });
}

export async function POST(request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip, 'admin_action', 90, 60 * 1000);
  if (!rate.allowed) {
    return noStoreJson(
      { ok: false, error: `Límite de operaciones excedido. Reintentá en ${rate.resetInSeconds}s.` },
      429
    );
  }

  const session = getSessionFromRequest(request);
  if (!session) {
    return noStoreJson({ ok: false, error: 'Sesión no autenticada. Iniciá sesión nuevamente.', sessionInvalid: true }, 401);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return noStoreJson({ ok: false, error: 'Cuerpo JSON inválido.' }, 400);
  }

  const action = String(body?.action || '').trim();
  const payload = body?.payload && typeof body.payload === 'object' ? body.payload : {};

  if (!action) {
    return noStoreJson({ ok: false, error: 'Falta especificar la acción a ejecutar.' }, 400);
  }

  try {
    const result = await executeAdminAction({ session, action, payload });

    if (!result.ok) {
      const res = noStoreJson(
        {
          ok: false,
          error: result.mensaje || 'No se pudo completar la operación.',
          sessionInvalid: Boolean(result.sessionInvalid),
          inspeccion: result.inspeccion
        },
        result.httpStatus || 400
      );
      if (result.sessionInvalid) {
        clearSessionCookie(res);
      }
      return res;
    }

    const responseBody = {
      ok: true,
      mensaje: result.mensaje,
      state: result.state,
      passwordGenerada: result.passwordGenerada,
      backupFile: result.backupFile,
      inspeccion: result.inspeccion
    };

    const res = noStoreJson(responseBody, 200);
    if (result.updatedSessionCreds) {
      setSessionCookie(res, result.updatedSessionCreds);
    }
    return res;
  } catch (err) {
    console.error('[ADMIN_ACTION_ERROR]:', err);
    return noStoreJson({ ok: false, error: `Error interno procesando '${action}': ${err.message}` }, 500);
  }
}
