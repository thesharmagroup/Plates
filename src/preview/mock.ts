/* Browsable preview only (npm run build:preview): answers the store's /api calls inside the browser,
   with the sample dishes, so the whole site can be clicked through from a single file. No payments. */
import { BAD, slugify, type Product } from '../../shared/catalog';

const SEED: [string, 'plate' | 'cup', string, string, string, number, string, Record<string, number>?][] = [
  ['s1', 'cup', 'Dainty As Fuck', 'poin', 'black', 32, 'Poinsettias, a gold rim and very good manners.', { xmas: 1, isNew: 1, feat: 1 }],
  ['s2', 'plate', 'Kindly Fuck Off', 'rose', 'black', 38, 'Pink roses for the politest way to say it.', { isNew: 1, feat: 1 }],
  ['s3', 'plate', 'Not Today, Arsehole', 'oak', 'brown', 38, 'Autumn leaves and a firm boundary.', { isNew: 1 }],
  ['s4', 'cup', 'Kindly Fuck Off', 'holly', 'red', 32, 'Holly berries and a festive warning.', { xmas: 1, isNew: 1 }],
  ['s5', 'plate', 'Absolute Shit Show', 'blue', 'blue', 36, 'Forget-me-nots, for the days you would rather forget.', { isNew: 1 }],
  ['s6', 'plate', 'Merry Fucking Christmas', 'poin', 'black', 42, 'The centrepiece of a very honest Christmas dinner.', { xmas: 1, isNew: 1, feat: 1 }],
  ['s7', 'plate', 'Mind Your Own Damn Business', 'rose', 'red', 44, 'For the relative who asks too many questions.'],
  ['s8', 'cup', 'Dainty As Fuck', 'blue', 'black', 28, 'Blue florals, a delicate handle, a filthy mouth.', { was: 34 }],
  ['s9', 'plate', 'Eat Your Damn Supper', 'blue', 'blue', 38, 'Dinner time, non-negotiable.'],
  ['s10', 'cup', 'This Is Probably Gin', 'rose', 'black', 30, 'It is not tea.'],
  ['s11', 'plate', 'Bless This Shit Show', 'oak', 'brown', 30, 'A blessing for the whole household.', { was: 40 }],
  ['s12', 'plate', 'Go Home, Bitches', 'holly', 'red', 40, 'For the end of the party.', { xmas: 1 }],
  ['s13', 'cup', 'Tea, Bitch?', 'oak', 'brown', 32, 'Hospitality, but make it honest.'],
  ['s14', 'plate', 'Nobody Asked You', 'rose', 'black', 34, 'Roses for unsolicited advice.', { was: 42 }],
  ['s15', 'cup', 'Not Before Coffee', 'blue', 'blue', 26, 'Morning rules, in gold trim.', { was: 32 }],
  ['s16', 'plate', 'Classy As Fuck', 'rose', 'black', 38, 'Gone to a good home.', { sold: 1 }],
];
type P = Product & { isSample: boolean; photoKeys: string[] };
interface DB { products: P[]; orders: any[]; photos: Record<string, string>; settings: any; n: number }
const KEY = 'fd-preview-db-v1';
const slugOf = (words: string, kind: string, taken: Set<string>) => { let s = slugify(words.replace(BAD, ' ')); if (taken.has(s)) s += '-' + (kind === 'cup' ? 'teacup' : 'plate'); for (let i = 2; taken.has(s); i++) s = s.replace(/-\d+$/, '') + '-' + i; taken.add(s); return s; };
function fresh(): DB {
  const taken = new Set<string>(), t = Date.UTC(2026, 11, 1);
  return {
    n: 1000, orders: [], photos: {},
    settings: { customPrices: { plate: 4800, cup: 4200 }, shippingRates: [{ id: 'sample', label: 'Sample shipping rate', cents: 1500, provinces: [], freeOverCents: null }], taxEnabled: true, pages: { shipping: '', returns: '', privacy: '', contact: '' } },
    products: SEED.map(([id, kind, words, pattern, ink, price, tagline, o = {}], i) => ({
      id, slug: slugOf(words, kind, taken), words, kind, pattern: pattern as P['pattern'], ink: ink as P['ink'], tagline, description: '',
      price: (o.was || price) * 100, salePrice: o.was ? price * 100 : null, photos: [], photoKeys: [], christmas: !!o.xmas, featured: !!o.feat,
      isNew: !!o.isNew, sold: !!o.sold, held: false, addedAt: t + (SEED.length - i) * 3600e3, isSample: true,
    })),
  };
}
let db: DB = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '') as DB; } catch { return fresh(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* full */ } };
const withPhotos = (p: P): P => ({ ...p, photos: p.photoKeys.map(k => db.photos[k]).filter(Boolean) });
const res = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
const err = (msg: string, status = 400, extra = {}) => res({ error: msg, ...extra }, status);
const read = (b: Blob) => new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(b); });

function product(b: any, base?: P): P | string {
  const words = String(b.words || '').trim();
  if (!words) return 'Add the words.';
  if (!b.price) return 'Add a price, like 38.';
  if (b.salePrice && b.salePrice >= b.price) return 'The sale price has to be lower than the price.';
  const taken = new Set(db.products.filter(p => p.id !== base?.id).map(p => p.slug));
  return {
    ...(base ?? { id: crypto.randomUUID().slice(0, 12), addedAt: Date.now(), sold: false, held: false, isSample: false }),
    slug: base && !b.slug ? base.slug : base && b.slug === base.slug ? base.slug : slugOf(b.slug || words, b.kind, taken),
    words, kind: b.kind, pattern: b.pattern, ink: b.ink, tagline: b.tagline || '', description: b.description || '',
    price: b.price, salePrice: b.salePrice || null, photoKeys: b.photoKeys || [], photos: [], christmas: !!b.christmas, featured: !!b.featured, isNew: !!b.isNew,
  } as P;
}

async function handle(path: string, method: string, body: any, raw?: Blob): Promise<Response> {
  const cfg = () => ({ launched: false, customPrices: db.settings.customPrices, shippingRates: db.settings.shippingRates, taxEnabled: db.settings.taxEnabled, stripeReady: true });
  if (path === '/api/products') return res(db.products.map(withPhotos));
  if (path === '/api/config') return res(cfg());
  if (path.startsWith('/api/pages/')) return res({ text: db.settings.pages[path.slice(11)] || '' });
  if (path === '/api/checkout') {
    const ids: string[] = body.lines.filter((l: any) => l.type === 'dish').map((l: any) => l.id);
    const gone = ids.filter(id => { const p = db.products.find(x => x.id === id); return !p || p.sold; });
    if (gone.length) return err('Some dishes in your cart are no longer available.', 409, { gone });
    const items = body.lines.map((l: any) => { const p = db.products.find(x => x.id === l.id); return p ? { custom: 0, words: p.words, kind: p.kind, pattern: p.pattern, ink: p.ink, note: '', price_cents: p.salePrice ?? p.price, photo: withPhotos(p).photos[0] ?? null } : { custom: 1, words: l.words, kind: l.kind, pattern: l.pattern, ink: l.ink, note: l.note, price_cents: db.settings.customPrices[l.kind] }; });
    const rate = db.settings.shippingRates.find((r: any) => r.id === body.shippingRateId) ?? db.settings.shippingRates[0];
    const sub = items.reduce((a: number, i: any) => a + i.price_cents, 0), id = crypto.randomUUID();
    const a = body.address;
    db.orders.unshift({ id, number: ++db.n, status: 'new', email: body.contact.email, phone: body.contact.phone, name: `${a.first} ${a.last}`, address: { line1: a.addr, line2: a.apt, city: a.city, province: a.prov, postal: a.postal }, shipping_label: rate.label, subtotal_cents: sub, shipping_cents: rate.cents, tax_cents: 0, total_cents: sub + rate.cents, created_at: Date.now(), items: items.map((i: any, k: number) => ({ ...i, id: k })) });
    ids.forEach(i => { const p = db.products.find(x => x.id === i); if (p) p.sold = true; });
    save();
    return res({ url: `#/checkout/success?order=${id}`, order: id });
  }
  if (path === '/api/checkout/abandon') return res({ ok: true });
  if (path.startsWith('/api/orders/')) { const o = db.orders.find(x => x.id === path.slice(12)); return o ? res({ number: o.number, paid: true, cancelled: false, email: o.email, total: o.total_cents }) : err('Order not found.', 404); }
  if (path === '/api/admin/login') return sessionStorage.setItem('fd-preview-admin', '1'), res({ ok: true });
  if (path === '/api/admin/logout') return sessionStorage.removeItem('fd-preview-admin'), res({ ok: true });
  if (path === '/api/admin/me') return res({ admin: sessionStorage.getItem('fd-preview-admin') === '1' });
  if (path === '/api/admin/products' && method === 'GET') return res(db.products.map(withPhotos));
  if (path === '/api/admin/products') { const p = product(body); if (typeof p === 'string') return err(p); db.products.unshift(p); save(); return res(withPhotos(p), 201); }
  const pm = path.match(/^\/api\/admin\/products\/([\w-]+)(\/sold)?$/);
  if (pm) {
    const i = db.products.findIndex(p => p.id === pm[1]); if (i < 0) return err('That dish is not in the shop any more.', 404);
    if (pm[2]) { db.products[i].sold = !!body.sold; save(); return res(withPhotos(db.products[i])); }
    if (method === 'DELETE') { db.products.splice(i, 1); save(); return res({ ok: true }); }
    const p = product(body, db.products[i]); if (typeof p === 'string') return err(p); db.products[i] = p; save(); return res(withPhotos(p));
  }
  if (path === '/api/admin/photos' && raw) { const key = `p/${crypto.randomUUID()}.jpg`; db.photos[key] = await read(raw); save(); return res({ key, url: db.photos[key] }, 201); }
  if (path === '/api/admin/orders') return res(db.orders);
  const om = path.match(/^\/api\/admin\/orders\/([\w-]+)$/);
  if (om) { const o = db.orders.find(x => x.id === om[1]); if (o) o.status = body.status; save(); return res({ ok: true }); }
  if (path === '/api/admin/settings' && method === 'GET') return res({ ...cfg(), pages: db.settings.pages, ownerEmail: '(preview)', emailReady: false, paymentMode: 'off' });
  if (path === '/api/admin/settings') {
    if (body.customPrices) db.settings.customPrices = body.customPrices;
    if (body.shippingRates) db.settings.shippingRates = body.shippingRates.map((r: any) => ({ ...r, cents: Math.max(0, r.cents) }));
    if (typeof body.taxEnabled === 'boolean') db.settings.taxEnabled = body.taxEnabled;
    if (body.pages) db.settings.pages = body.pages;
    save(); return res({ ok: true });
  }
  return err('Not found.', 404);
}

export function installPreview() {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith('/api/')) return real(input, init);
    const body = init?.body;
    const raw = body instanceof Blob ? body : undefined;
    const json = typeof body === 'string' ? JSON.parse(body) : {};
    return handle(url.split('?')[0], init?.method || 'GET', json, raw);
  };
  (window as any).resetPreview = () => { localStorage.removeItem(KEY); db = fresh(); location.reload(); };
}
