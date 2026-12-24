export interface Env {
  DB: D1Database;
  PHOTOS: R2Bucket;
  ASSETS: Fetcher;
  LAUNCHED: string;
  SITE_URL: string;
  MAIL_FROM: string;
  OWNER_EMAIL: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  ADMIN_PASSWORD_HASH?: string;
  RESEND_API_KEY?: string;
  /** Local development only: "1" replaces Stripe with a stand-in payment page. Never set in production. */
  DEV_FAKE_STRIPE?: string;
}

export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) { super(message); }
}
export const bad = (msg: string, extra?: Record<string, unknown>) => new HttpError(400, msg, extra);
