import { HttpError, type Env } from './env';
import { safeEqual } from './auth';

function form(obj: Record<string, unknown>, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export async function stripe<T = any>(env: Env, path: string, body?: Record<string, unknown>): Promise<T> {
  if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Payments are not connected yet.');
  const res = await fetch('https://api.stripe.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded', 'stripe-version': '2025-03-31.basil' },
    body: body ? form(body) : undefined,
  });
  const data = (await res.json()) as any;
  if (!res.ok) {
    console.error('Stripe error', path, data?.error?.message);
    throw new HttpError(502, 'The payment page could not be opened. Try again in a minute.');
  }
  return data as T;
}

const enc = new TextEncoder();
export async function hmacHex(secret: string, payload: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(payload)))].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Checks the Stripe-Signature header (v1 scheme, 5 minute tolerance). */
export async function verifyStripeSignature(payload: string, header: string | null, secret: string) {
  if (!header) return false;
  const kv = header.split(',').map(p => p.trim().split('=') as [string, string]);
  const t = kv.find(([k]) => k === 't')?.[1];
  const sigs = kv.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - +t) > 300) return false;
  const want = enc.encode(await hmacHex(secret, `${t}.${payload}`));
  return sigs.some(s => safeEqual(enc.encode(s), want));
}
