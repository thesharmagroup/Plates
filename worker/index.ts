import { listProducts, getConfig, parseProductInput, uniqueSlug, toProduct, getSettings, PHOTO_KEY, type ProductRow } from './db';
import { HttpError, json, bad, type Env } from './env';
import { login, logout, requireAdmin, isAdmin } from './auth';
import { createCheckout, abandonCheckout, handleStripeEvent, cancelOrder } from './checkout';
import { verifyStripeSignature, hmacHex } from './stripe';
import { shippedEmail } from './email';
import { MAX_PHOTOS, PROVINCES, money, type ShippingRate } from '../shared/catalog';

const PAGES = ['shipping', 'returns', 'privacy', 'contact'] as const;
const STATUSES = ['new', 'making', 'shipped', 'cancelled'];

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    try {
      let res: Response;
      if (url.pathname.startsWith('/api/')) res = await api(req, env, url);
      else if (url.pathname.startsWith('/img/')) res = await image(env, url.pathname.slice(5));
      else if (url.pathname === '/robots.txt') res = new Response(env.LAUNCHED === 'true' ? `User-agent: *\nAllow: /\nDisallow: /admin\n` : 'User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain' } });
      else if (url.pathname.startsWith('/dev/fake-stripe')) res = await fakeStripe(req, env, url);
      else res = await page(req, env);
      if (env.LAUNCHED !== 'true') { res = new Response(res.body, res); res.headers.set('x-robots-tag', 'noindex, nofollow'); }
      return res;
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong on our side. Try again in a minute.' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;

async function page(req: Request, env: Env) {
  const res = await env.ASSETS.fetch(req);
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  const out = new HTMLRewriter();
  if (env.LAUNCHED !== 'true') out.on('head', { element: el => { el.append('<meta name="robots" content="noindex">', { html: true }); } });
  return out.transform(res);
}

async function image(env: Env, key: string) {
  if (!PHOTO_KEY.test(key)) return new Response('Not found', { status: 404 });
  const obj = await env.PHOTOS.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', etag: obj.httpEtag } });
}

const body = async (req: Request) => (await req.json().catch(() => { throw bad('That request was not readable.'); })) as Record<string, any>;

async function api(req: Request, env: Env, url: URL): Promise<Response> {
  const p = url.pathname, m = req.method;
  // ---------- public ----------
  if (p === '/api/products' && m === 'GET') return json((await listProducts(env)).map(({ isSample, photoKeys, ...x }) => x));
  if (p === '/api/config' && m === 'GET') return json(await getConfig(env));
  if (p.startsWith('/api/pages/') && m === 'GET') {
    const k = p.slice(11);
    if (!(PAGES as readonly string[]).includes(k)) throw new HttpError(404, 'Page not found.');
    const s = await getSettings(env);
    return json({ text: s['page_' + k] || '' });
  }
  if (p === '/api/checkout' && m === 'POST') return createCheckout(env, req);
  if (p === '/api/checkout/abandon' && m === 'POST') return abandonCheckout(env, String((await body(req)).order || ''));
  if (p.startsWith('/api/orders/') && m === 'GET') {
    // The order id is a random UUID only the buyer has, from the success link.
    const o = await env.DB.prepare('SELECT id, number, status, total_cents, email FROM orders WHERE id = ?').bind(p.slice(12)).first<any>();
    if (!o) throw new HttpError(404, 'Order not found.');
    return json({ number: o.number, paid: o.status !== 'pending' && o.status !== 'cancelled', cancelled: o.status === 'cancelled', total: o.total_cents, email: o.email });
  }
  if (p === '/api/stripe/webhook' && m === 'POST') {
    const raw = await req.text();
    if (!env.STRIPE_WEBHOOK_SECRET || !(await verifyStripeSignature(raw, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET)))
      return json({ error: 'Bad signature' }, 400);
    await handleStripeEvent(env, JSON.parse(raw));
    return json({ received: true });
  }

  // ---------- owner admin ----------
  if (p === '/api/admin/login' && m === 'POST') {
    const origin = req.headers.get('origin');
    if (!origin || new URL(origin).host !== url.host) throw new HttpError(403, 'Request blocked.');
    return json({ ok: true }, 200, { 'set-cookie': await login(env, req, (await body(req)).password) });
  }
  if (p === '/api/admin/logout' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': await logout(env, req) });
  if (p === '/api/admin/me') return json({ admin: await isAdmin(env, req) });
  if (!p.startsWith('/api/admin/')) throw new HttpError(404, 'Not found.');
  await requireAdmin(env, req);

  if (p === '/api/admin/products' && m === 'GET') return json(await listProducts(env));
  if (p === '/api/admin/products' && m === 'POST') {
    const d = parseProductInput(await body(req));
    const id = crypto.randomUUID().slice(0, 12);
    const slug = await uniqueSlug(env, d.words, d.kind, undefined, d.slug);
    await env.DB.prepare(`INSERT INTO products (id, slug, words, kind, pattern, ink, tagline, description, price_cents, sale_price_cents, photos, christmas, featured, is_new, added_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, slug, d.words, d.kind, d.pattern, d.ink, d.tagline, d.description, d.price_cents, d.sale_price_cents, d.photos, d.christmas, d.featured, d.is_new, Date.now()).run();
    return json(await productById(env, id), 201);
  }
  const pm = p.match(/^\/api\/admin\/products\/([\w-]+)(\/sold)?$/);
  if (pm) {
    const id = pm[1];
    const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first<ProductRow>();
    if (!row) throw new HttpError(404, 'That dish is not in the shop any more.');
    if (pm[2] && m === 'POST') {
      const sold = !!(await body(req)).sold;
      await env.DB.prepare('UPDATE products SET sold = ?, hold_until = NULL, hold_order = NULL WHERE id = ?').bind(sold ? 1 : 0, id).run();
      return json(await productById(env, id));
    }
    if (m === 'PUT') {
      const d = parseProductInput(await body(req));
      const slug = d.slug && d.slug !== row.slug ? await uniqueSlug(env, d.words, d.kind, id, d.slug) : row.slug;
      await env.DB.prepare(`UPDATE products SET slug=?, words=?, kind=?, pattern=?, ink=?, tagline=?, description=?, price_cents=?, sale_price_cents=?, photos=?, christmas=?, featured=?, is_new=? WHERE id=?`)
        .bind(slug, d.words, d.kind, d.pattern, d.ink, d.tagline, d.description, d.price_cents, d.sale_price_cents, d.photos, d.christmas, d.featured, d.is_new, id).run();
      await dropUnusedPhotos(env, JSON.parse(row.photos).filter((k: string) => !JSON.parse(d.photos).includes(k)));
      return json(await productById(env, id));
    }
    if (m === 'DELETE') {
      if (row.hold_until && row.hold_until > Date.now() && !row.sold) throw new HttpError(409, 'Someone is paying for this dish right now. Try again in 40 minutes.');
      await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
      await dropUnusedPhotos(env, JSON.parse(row.photos));
      return json({ ok: true });
    }
  }
  if (p === '/api/admin/photos' && m === 'POST') {
    const type = req.headers.get('content-type') || '';
    const ext = ({ 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' } as Record<string, string>)[type];
    if (!ext) throw bad('Upload a JPG, PNG or WebP photo.');
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 6 * 1024 * 1024) throw bad('That photo is too large even after resizing. Try a smaller one.');
    if (buf.byteLength < 100) throw bad('That photo is empty. Try again.');
    const key = `p/${crypto.randomUUID()}.${ext}`;
    await env.PHOTOS.put(key, buf, { httpMetadata: { contentType: type } });
    return json({ key, url: '/img/' + key }, 201);
  }
  if (p === '/api/admin/orders' && m === 'GET') {
    const { results: orders } = await env.DB.prepare("SELECT * FROM orders WHERE status != 'pending' OR created_at > ? ORDER BY created_at DESC LIMIT 500").bind(Date.now() - 864e5).all<any>();
    const { results: items } = orders.length ? await env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${orders.map(() => '?').join(',')})`).bind(...orders.map(o => o.id)).all<any>() : { results: [] as any[] };
    return json(orders.map(o => ({ ...o, address: JSON.parse(o.address), items: items.filter(i => i.order_id === o.id).map(i => ({ ...i, photo: i.photo ? '/img/' + i.photo : null })) })));
  }
  const om = p.match(/^\/api\/admin\/orders\/([\w-]+)$/);
  if (om && m === 'PUT') {
    const status = (await body(req)).status;
    if (!STATUSES.includes(status)) throw bad('Choose new, making or shipped.');
    const o = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(om[1]).first<any>();
    if (!o || o.status === 'pending') throw new HttpError(404, 'Order not found.');
    await env.DB.prepare('UPDATE orders SET status = ? WHERE id = ?').bind(status, o.id).run();
    if (status === 'shipped' && o.status !== 'shipped') await shippedEmail(env, o);
    return json({ ok: true });
  }
  if (p === '/api/admin/settings' && m === 'GET') {
    const s = await getSettings(env);
    return json({ ...(await getConfig(env)), pages: Object.fromEntries(PAGES.map(k => [k, s['page_' + k] || ''])), ownerEmail: env.OWNER_EMAIL, emailReady: !!env.RESEND_API_KEY,
      paymentMode: env.STRIPE_SECRET_KEY?.startsWith('sk_live_') ? 'live' : env.STRIPE_SECRET_KEY ? 'test' : env.DEV_FAKE_STRIPE === '1' ? 'local' : 'off' });
  }
  if (p === '/api/admin/settings' && m === 'PUT') {
    const b = await body(req);
    const put: [string, string][] = [];
    const c = (v: unknown, name: string) => {
      if (v === null || v === '' || v === undefined) return '';
      const n = Math.round(Number(v));
      if (!Number.isFinite(n) || n <= 0) throw bad(`Enter ${name} as a number, like 48.`);
      return String(n);
    };
    if (b.customPrices) { put.push(['custom_price_plate', c(b.customPrices.plate, 'the custom plate price')], ['custom_price_cup', c(b.customPrices.cup, 'the custom teacup price')]); }
    if (Array.isArray(b.shippingRates)) {
      const rates: ShippingRate[] = b.shippingRates.slice(0, 20).map((r: any, i: number) => {
        const label = String(r.label || '').trim().slice(0, 60);
        if (!label) throw bad(`Give shipping option ${i + 1} a name, like "Canada Post Expedited".`);
        const cents = Math.round(Number(r.cents));
        if (!Number.isFinite(cents) || cents < 0) throw bad(`Enter a price for "${label}".`);
        const provinces = (Array.isArray(r.provinces) ? r.provinces : []).filter((x: string) => PROVINCES.includes(x));
        const free = r.freeOverCents ? Math.round(Number(r.freeOverCents)) : null;
        return { id: String(r.id || crypto.randomUUID().slice(0, 8)).slice(0, 20), label, cents, provinces, freeOverCents: free && free > 0 ? free : null };
      });
      put.push(['shipping_rates', JSON.stringify(rates)]);
    }
    if (typeof b.taxEnabled === 'boolean') put.push(['tax_enabled', b.taxEnabled ? '1' : '0']);
    if (b.pages) for (const k of PAGES) if (typeof b.pages[k] === 'string') put.push(['page_' + k, b.pages[k].slice(0, 20000)]);
    if (put.length) await env.DB.batch(put.map(([k, v]) => env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(k, v)));
    return json({ ok: true });
  }
  throw new HttpError(404, 'Not found.');
}

async function productById(env: Env, id: string) {
  return toProduct((await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first<ProductRow>())!);
}

async function dropUnusedPhotos(env: Env, keys: string[]) {
  for (const k of keys) {
    const used = await env.DB.prepare('SELECT 1 FROM order_items WHERE photo = ? UNION SELECT 1 FROM products WHERE photos LIKE ?').bind(k, `%"${k}"%`).first();
    if (!used) await env.PHOTOS.delete(k);
  }
}

/* ---------- Local development only: stands in for Stripe Checkout when there is no Stripe key.
   It posts a correctly signed checkout.session.completed event to the real webhook, so the hold,
   the "sold" update and the emails run exactly as they will with Stripe. ---------- */
async function fakeStripe(req: Request, env: Env, url: URL) {
  if (env.STRIPE_SECRET_KEY || env.DEV_FAKE_STRIPE !== '1') return new Response('Not found', { status: 404 });
  const id = url.searchParams.get('order') || '';
  const o = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<any>();
  if (!o) return new Response('No such order', { status: 404 });
  if (req.method === 'POST') {
    const f = await req.formData();
    if (f.get('card') !== '4242424242424242') return Response.redirect(`${url.origin}/dev/fake-stripe?order=${id}&declined=1`, 303);
    const event = JSON.stringify({ id: 'evt_fake_' + id, type: 'checkout.session.completed', data: { object: { id: o.stripe_session_id, payment_status: 'paid', amount_total: o.subtotal_cents + o.shipping_cents, total_details: { amount_tax: 0 }, shipping_cost: { amount_total: o.shipping_cents }, metadata: { order_id: id } } } });
    const t = Math.floor(Date.now() / 1000);
    const sig = await hmacHex(env.STRIPE_WEBHOOK_SECRET || '', `${t}.${event}`);
    const r = await fetch(`${url.origin}/api/stripe/webhook`, { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${sig}`, 'content-type': 'application/json' }, body: event });
    if (!r.ok) return new Response('Webhook rejected: ' + (await r.text()), { status: 500 });
    return Response.redirect(`${url.origin}/checkout/success?order=${id}`, 303);
  }
  const { results: items } = await env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(id).all<any>();
  const e = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  return new Response(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Test payment</title>
<body style="font:16px system-ui;max-width:460px;margin:40px auto;padding:0 20px;color:#222">
<p style="background:#fff3cd;padding:10px">Local test stand-in for Stripe Checkout. No real payment. Use card 4242 4242 4242 4242.</p>
${url.searchParams.get('declined') ? '<p style="color:#a3162d">Your card was declined. Use the test card number.</p>' : ''}
<h1 style="font-size:22px">Pay Filthy Dishes</h1>${items.map(i => `<p>${e(i.words)}: ${money(i.price_cents)}</p>`).join('')}
<p>Shipping (${e(o.shipping_label)}): ${money(o.shipping_cents)}</p><p><b>Total ${money(o.subtotal_cents + o.shipping_cents)} CAD</b> (tax is added by Stripe Tax in the real checkout)</p>
<form method=post><label>Card number<br><input name=card inputmode=numeric autocomplete=cc-number style="font-size:18px;padding:10px;width:100%"></label><br><br>
<button style="font-size:18px;padding:12px 20px;background:#635bff;color:#fff;border:0;width:100%">Pay</button></form>
<p><a href="/cart?cancelled=${id}">Back to the shop</a></p>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
void cancelOrder; void MAX_PHOTOS;
