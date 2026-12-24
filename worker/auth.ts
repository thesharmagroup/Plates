import { HttpError, type Env } from './env';

const enc = new TextEncoder();
const b64 = (u: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = (u: ArrayBuffer) => [...new Uint8Array(u)].map(b => b.toString(16).padStart(2, '0')).join('');

export function safeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/** Hash format: pbkdf2_sha256$<iterations>$<salt b64>$<hash b64>  (made by scripts/hash-password.mjs) */
export async function verifyPassword(password: string, stored: string) {
  const [alg, it, salt, want] = stored.split('$');
  if (alg !== 'pbkdf2_sha256' || !it || !salt || !want) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: +it }, key, 256);
  return safeEqual(new Uint8Array(bits), unb64(want));
}

const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const COOKIE = 'fd_admin';
const DAYS = 14;

export async function login(env: Env, req: Request, password: unknown) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const now = Date.now();
  await env.DB.prepare('DELETE FROM login_failures WHERE at < ?').bind(now - 15 * 60_000).run();
  const fails = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_failures WHERE ip = ?').bind(ip).first<{ n: number }>();
  if ((fails?.n ?? 0) >= 8) throw new HttpError(429, 'Too many tries. Wait 15 minutes, then sign in again.');
  if (!env.ADMIN_PASSWORD_HASH) throw new HttpError(503, 'The owner password has not been set up yet. See the README.');
  if (typeof password !== 'string' || !(await verifyPassword(password, env.ADMIN_PASSWORD_HASH))) {
    await env.DB.prepare('INSERT INTO login_failures (ip, at) VALUES (?, ?)').bind(ip, now).run();
    throw new HttpError(401, 'That password is not right. Check it and try again.');
  }
  const token = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, '');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').bind(await sha256(token), now + DAYS * 864e5),
  ]);
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DAYS * 86400}`;
}

const tokenOf = (req: Request) => req.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9]+)`))?.[1];

export async function isAdmin(env: Env, req: Request) {
  const t = tokenOf(req);
  if (!t) return false;
  const row = await env.DB.prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ?').bind(await sha256(t)).first<{ expires_at: number }>();
  return !!row && row.expires_at > Date.now();
}

export async function requireAdmin(env: Env, req: Request) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    // Cross-site request guard on top of SameSite=Strict.
    const origin = req.headers.get('origin');
    if (!origin || new URL(origin).host !== new URL(req.url).host) throw new HttpError(403, 'Request blocked.');
  }
  if (!(await isAdmin(env, req))) throw new HttpError(401, 'Sign in to continue.');
}

export async function logout(env: Env, req: Request) {
  const t = tokenOf(req);
  if (t) await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await sha256(t)).run();
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
