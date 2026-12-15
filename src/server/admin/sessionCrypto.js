import 'server-only';
import crypto from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'importaplus_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

function deriveSessionKey() {
  const seed =
    (process.env.ADMIN_SESSION_SECRET || '').trim() ||
    (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim() ||
    (process.env.CRON_SECRET || '').trim() ||
    `importaplus-pwa-session-v1:${process.env.NEXT_PUBLIC_SUPABASE_URL || 'exqyupuliqxsxejgouho'}:${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'importaplus'}`;

  return crypto.createHash('sha256').update(seed, 'utf8').digest();
}

export function createSessionToken({ username, password }) {
  const key = deriveSessionKey();
  const iv = crypto.randomBytes(12);
  const now = Date.now();
  const payload = JSON.stringify({
    u: String(username || '').trim(),
    p: String(password || ''),
    iat: now,
    exp: now + SESSION_TTL_MS
  });

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

export function parseSessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);

    const key = deriveSessionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted);

    if (!parsed || typeof parsed.u !== 'string' || typeof parsed.p !== 'string' || !parsed.u) {
      return null;
    }
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }

    return {
      username: parsed.u,
      password: parsed.p,
      iat: parsed.iat,
      exp: parsed.exp
    };
  } catch {
    return null;
  }
}

export function getSessionFromRequest(request) {
  const cookieVal = request.cookies?.get?.(ADMIN_SESSION_COOKIE)?.value;
  if (cookieVal) {
    return parseSessionToken(cookieVal);
  }
  const rawCookieHeader = request.headers?.get?.('cookie') || '';
  if (!rawCookieHeader) return null;
  const parts = rawCookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    if (name === ADMIN_SESSION_COOKIE) {
      const value = decodeURIComponent(part.slice(idx + 1).trim());
      return parseSessionToken(value);
    }
  }
  return null;
}

export function setSessionCookie(response, creds) {
  const token = createSessionToken(creds);
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000)
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
}
