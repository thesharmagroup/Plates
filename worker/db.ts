import { PATTERNS, INKS, type Product, type StoreConfig, type ShippingRate, BAD, slugify, WORDS_MAX, MAX_PHOTOS } from '../shared/catalog';
import { bad, type Env } from './env';

export interface ProductRow {
  id: string; slug: string; words: string; kind: string; pattern: string; ink: string; tagline: string; description: string;
  price_cents: number; sale_price_cents: number | null; photos: string; christmas: number; featured: number; is_new: number;
  sold: number; added_at: number; hold_until: number | null; hold_order: string | null; is_sample: number;
}

export const photoUrl = (key: string) => '/img/' + key;

export function toProduct(r: ProductRow, now = Date.now()): Product & { isSample: boolean; photoKeys: string[] } {
  const keys: string[] = JSON.parse(r.photos || '[]');
  return {
    id: r.id, slug: r.slug, words: r.words, kind: r.kind as Product['kind'], pattern: r.pattern as Product['pattern'],
    ink: r.ink as Product['ink'], tagline: r.tagline, description: r.description, price: r.price_cents,
    salePrice: r.sale_price_cents, photos: keys.map(photoUrl), photoKeys: keys, christmas: !!r.christmas, featured: !!r.featured,
    isNew: !!r.is_new, sold: !!r.sold, held: !r.sold && !!r.hold_until && r.hold_until > now, addedAt: r.added_at, isSample: !!r.is_sample,
  };
}

export async function listProducts(env: Env) {
  const { results } = await env.DB.prepare('SELECT * FROM products ORDER BY added_at DESC').all<ProductRow>();
  return results.map(r => toProduct(r));
}

// ---------- settings ----------
export async function getSettings(env: Env): Promise<Record<string, string>> {
  const { results } = await env.DB.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
  return Object.fromEntries(results.map(r => [r.key, r.value]));
}
const cents = (v: string | undefined) => (v && +v > 0 ? Math.round(+v) : null);

export async function getConfig(env: Env): Promise<StoreConfig> {
  const s = await getSettings(env);
  return {
    launched: env.LAUNCHED === 'true',
    customPrices: { plate: cents(s.custom_price_plate), cup: cents(s.custom_price_cup) },
    shippingRates: JSON.parse(s.shipping_rates || '[]') as ShippingRate[],
    taxEnabled: s.tax_enabled !== '0',
    stripeReady: !!env.STRIPE_SECRET_KEY || env.DEV_FAKE_STRIPE === '1',
  };
}

// ---------- product input validation (admin) ----------
const str = (v: unknown, max: number, name: string, required = false) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw bad(`Add ${name}.`);
  if (s.length > max) throw bad(`Keep ${name} under ${max} characters.`);
  return s;
};
const toCents = (v: unknown, name: string, required: boolean) => {
  if (v === null || v === undefined || v === '') { if (required) throw bad(`Add ${name}, like 38.`); return null; }
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n <= 0 || n > 10_000_00) throw bad(`Enter ${name} as a number, like 38.`);
  return n;
};
export const PHOTO_KEY = /^p\/[a-z0-9-]{8,64}\.(jpg|webp|png)$/;

export function parseProductInput(b: Record<string, unknown>) {
  const words = str(b.words, WORDS_MAX, 'the words', true);
  const kind = b.kind === 'cup' ? 'cup' : b.kind === 'plate' ? 'plate' : null;
  if (!kind) throw bad('Choose plate or teacup.');
  if (typeof b.pattern !== 'string' || !(b.pattern in PATTERNS)) throw bad('Choose a pattern.');
  if (typeof b.ink !== 'string' || !(b.ink in INKS)) throw bad('Choose a lettering colour.');
  const price = toCents(b.price, 'a price', true)!;
  const sale = toCents(b.salePrice, 'the sale price', false);
  if (sale !== null && sale >= price) throw bad('The sale price has to be lower than the price.');
  const photos = Array.isArray(b.photoKeys) ? b.photoKeys : [];
  if (photos.length > MAX_PHOTOS) throw bad(`Up to ${MAX_PHOTOS} photos per dish.`);
  if (!photos.every(k => typeof k === 'string' && PHOTO_KEY.test(k))) throw bad('One of the photos did not upload. Remove it and try again.');
  return {
    words, kind, pattern: b.pattern, ink: b.ink,
    tagline: str(b.tagline, 70, 'the short line'), description: str(b.description, 2000, 'the description'),
    price_cents: price, sale_price_cents: sale, photos: JSON.stringify(photos),
    christmas: b.christmas ? 1 : 0, featured: b.featured ? 1 : 0, is_new: b.isNew ? 1 : 0,
    slug: typeof b.slug === 'string' && b.slug.trim() ? slugify(b.slug) : '',
  };
}

/** "Kindly Fuck Off" -> "kindly-off": swear words are left out of web addresses. */
export async function uniqueSlug(env: Env, words: string, kind: string, ownId?: string, wanted?: string) {
  const base = wanted || slugify(words.replace(BAD, ' '));
  const taken = async (s: string) => !!(await env.DB.prepare('SELECT 1 FROM products WHERE slug = ? AND id IS NOT ?').bind(s, ownId ?? null).first());
  if (!(await taken(base))) return base;
  const k = `${base}-${kind === 'cup' ? 'teacup' : 'plate'}`;
  if (!(await taken(k))) return k;
  for (let i = 2; ; i++) if (!(await taken(`${k}-${i}`))) return `${k}-${i}`;
}
