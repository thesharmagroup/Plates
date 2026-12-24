import { clean, nowPrice, PATTERNS, INKS, PROVINCES, PROVINCE_CODES, CUSTOM_WORDS_MAX, NOTE_MAX, type CartLine } from '../shared/catalog';
import { getConfig, toProduct, type ProductRow } from './db';
import { bad, HttpError, json, type Env } from './env';
import { stripe } from './stripe';
import { orderEmails } from './email';

const HOLD_MS = 40 * 60_000;         // longer than the Stripe session, so a dish can't be sold twice
const SESSION_SECONDS = 31 * 60;     // Stripe's minimum is 30 minutes

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTAL = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const s = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function shippingFor(rates: Awaited<ReturnType<typeof getConfig>>['shippingRates'], province: string, subtotal: number) {
  return rates
    .filter(r => !r.provinces?.length || r.provinces.includes(province))
    .map(r => ({ ...r, cents: r.freeOverCents && subtotal >= r.freeOverCents ? 0 : r.cents }));
}

export async function createCheckout(env: Env, req: Request) {
  const b = (await req.json().catch(() => ({}))) as any;
  const lines: CartLine[] = Array.isArray(b.lines) ? b.lines.slice(0, 30) : [];
  if (!lines.length) throw bad('Your cart is empty.');
  const c = b.contact ?? {}, a = b.address ?? {};
  const email = s(c.email), phone = s(c.phone, 30), first = s(a.first, 60), last = s(a.last, 60);
  const addr = { line1: s(a.addr), line2: s(a.apt), city: s(a.city, 80), province: s(a.prov, 40), postal: s(a.postal, 8).toUpperCase() };
  if (!EMAIL.test(email)) throw bad('Enter an email like name@example.com.');
  if (phone.replace(/\D/g, '').length < 10) throw bad('Enter a 10-digit phone number.');
  if (!first || !last || !addr.line1 || !addr.city) throw bad('Fill in your name and full address.');
  if (!PROVINCES.includes(addr.province)) throw bad('Choose a province.');
  if (!POSTAL.test(addr.postal)) throw bad('Enter a postal code like A1C 5M2.');
  addr.postal = addr.postal.replace(/[ -]/, '').replace(/^(...)/, '$1 ');

  const cfg = await getConfig(env);
  if (!cfg.stripeReady) throw new HttpError(503, 'Payments are not connected yet.');

  // Prices come from the database, never from the browser.
  const dishIds = [...new Set(lines.filter(l => l.type === 'dish').map(l => s((l as any).id, 40)))];
  const rows = dishIds.length
    ? (await env.DB.prepare(`SELECT * FROM products WHERE id IN (${dishIds.map(() => '?').join(',')})`).bind(...dishIds).all<ProductRow>()).results
    : [];
  const now = Date.now();
  const gone = dishIds.filter(id => { const r = rows.find(x => x.id === id); return !r || r.sold || (r.hold_until && r.hold_until > now); });
  if (gone.length) throw new HttpError(409, 'Some dishes in your cart are no longer available.', { gone });

  const items: { product_id: string | null; custom: number; words: string; kind: string; pattern: string; ink: string; note: string; price_cents: number; photo: string | null }[] = [];
  for (const r of rows) {
    const p = toProduct(r);
    items.push({ product_id: p.id, custom: 0, words: p.words, kind: p.kind, pattern: p.pattern, ink: p.ink, note: '', price_cents: nowPrice(p), photo: p.photoKeys[0] ?? null });
  }
  for (const l of lines) {
    if (l.type !== 'custom') continue;
    const kind = l.kind === 'cup' ? 'cup' : 'plate';
    const price = cfg.customPrices[kind];
    if (!price) throw bad('Custom dishes are not available to order yet.');
    const words = s(l.words, CUSTOM_WORDS_MAX);
    if (!words) throw bad('Add the words for your custom dish.');
    if (!(l.pattern in PATTERNS) || !(l.ink in INKS)) throw bad('Choose flowers and lettering for your custom dish.');
    items.push({ product_id: null, custom: 1, words, kind, pattern: l.pattern, ink: l.ink, note: s(l.note, NOTE_MAX), price_cents: price, photo: null });
  }
  const subtotal = items.reduce((t, i) => t + i.price_cents, 0);
  const rate = shippingFor(cfg.shippingRates, addr.province, subtotal).find(r => r.id === b.shippingRateId);
  if (!rate) throw bad('Choose a shipping option.');

  const orderId = crypto.randomUUID();
  const num = ((await env.DB.prepare('SELECT MAX(number) AS n FROM orders').first<{ n: number | null }>())?.n ?? 1000) + 1;
  const name = `${first} ${last}`;

  // Hold each one-of-a-kind dish. If another shopper got there first, undo and report it.
  if (dishIds.length) {
    const res = await env.DB.batch(dishIds.map(id =>
      env.DB.prepare('UPDATE products SET hold_until = ?, hold_order = ? WHERE id = ? AND sold = 0 AND (hold_until IS NULL OR hold_until < ?)').bind(now + HOLD_MS, orderId, id, now)));
    const lost = dishIds.filter((_, i) => !res[i].meta.changes);
    if (lost.length) {
      await releaseHolds(env, orderId);
      throw new HttpError(409, 'Some dishes in your cart are no longer available.', { gone: lost });
    }
  }
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO orders (id, number, email, phone, name, address, shipping_label, subtotal_cents, shipping_cents, total_cents, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(orderId, num, email, phone, name, JSON.stringify(addr), rate.label, subtotal, rate.cents, subtotal + rate.cents, now),
    ...items.map(i => env.DB.prepare('INSERT INTO order_items (order_id, product_id, custom, words, kind, pattern, ink, note, price_cents, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(orderId, i.product_id, i.custom, i.words, i.kind, i.pattern, i.ink, i.note, i.price_cents, i.photo)),
  ]);

  try {
    let url: string, sessionId: string;
    if (!env.STRIPE_SECRET_KEY && env.DEV_FAKE_STRIPE === '1') {
      sessionId = 'cs_fake_' + orderId;
      url = `${new URL(req.url).origin}/dev/fake-stripe?order=${orderId}`;
    } else {
      const address = { line1: addr.line1, line2: addr.line2 || undefined, city: addr.city, state: PROVINCE_CODES[addr.province], postal_code: addr.postal, country: 'CA' };
      const customer = await stripe(env, 'customers', { email, name, phone, address, shipping: { name, phone, address } });
      const origin = env.SITE_URL || new URL(req.url).origin;
      const kindName = (k: string) => (k === 'cup' ? 'teacup and saucer' : 'plate');
      const session = await stripe(env, 'checkout/sessions', {
        mode: 'payment', currency: 'cad', customer: customer.id,
        client_reference_id: orderId, metadata: { order_id: orderId }, payment_intent_data: { metadata: { order_id: orderId, order_number: num } },
        expires_at: Math.floor(now / 1000) + SESSION_SECONDS,
        success_url: `${origin}/checkout/success?order=${orderId}`,
        cancel_url: `${origin}/cart?cancelled=${orderId}`,
        automatic_tax: { enabled: cfg.taxEnabled },
        ...(cfg.taxEnabled ? { customer_update: { address: 'never', shipping: 'never' } } : {}),
        line_items: Object.fromEntries(items.map((i, n) => [n, {
          quantity: 1,
          price_data: {
            currency: 'cad', unit_amount: i.price_cents, tax_behavior: 'exclusive',
            product_data: { name: `“${clean(i.words)}” ${kindName(i.kind)}${i.custom ? ' (made to order)' : ''}`, tax_code: 'txcd_99999999' },
          },
        }])),
        shipping_options: { 0: { shipping_rate_data: { type: 'fixed_amount', display_name: rate.label, fixed_amount: { amount: rate.cents, currency: 'cad' }, tax_behavior: 'exclusive', tax_code: 'txcd_92010001' } } },
      });
      sessionId = session.id; url = session.url;
    }
    await env.DB.prepare('UPDATE orders SET stripe_session_id = ? WHERE id = ?').bind(sessionId, orderId).run();
    return json({ url, order: orderId });
  } catch (e) {
    await cancelOrder(env, orderId);
    throw e;
  }
}

export async function releaseHolds(env: Env, orderId: string) {
  await env.DB.prepare('UPDATE products SET hold_until = NULL, hold_order = NULL WHERE hold_order = ? AND sold = 0').bind(orderId).run();
}

export async function cancelOrder(env: Env, orderId: string) {
  const r = await env.DB.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'").bind(orderId).run();
  if (r.meta.changes) await releaseHolds(env, orderId);
  return !!r.meta.changes;
}

/** Shopper came back from Stripe without paying: let the dishes go straight away. */
export async function abandonCheckout(env: Env, orderId: string) {
  const o = await env.DB.prepare("SELECT stripe_session_id FROM orders WHERE id = ? AND status = 'pending'").bind(orderId).first<{ stripe_session_id: string | null }>();
  if (!o) return json({ ok: true });
  if (o.stripe_session_id && !o.stripe_session_id.startsWith('cs_fake_') && env.STRIPE_SECRET_KEY) {
    try { await stripe(env, `checkout/sessions/${o.stripe_session_id}/expire`, {}); } catch { /* already paid or expired: the webhook decides */ return json({ ok: true }); }
  }
  await cancelOrder(env, orderId);
  return json({ ok: true });
}

/** Called only from a verified Stripe webhook. Marks dishes sold once payment is confirmed. */
export async function fulfil(env: Env, orderId: string, session: any) {
  const now = Date.now();
  const upd = await env.DB.prepare(`UPDATE orders SET status = 'new', paid_at = ?, tax_cents = ?, shipping_cents = COALESCE(?, shipping_cents), total_cents = COALESCE(?, total_cents)
     WHERE id = ? AND status = 'pending'`).bind(now, session.total_details?.amount_tax ?? 0, session.shipping_cost?.amount_total ?? null, session.amount_total ?? null, orderId).run();
  if (!upd.meta.changes) return; // already handled (Stripe can send an event more than once)
  await env.DB.prepare(`UPDATE products SET sold = 1, hold_until = NULL, hold_order = NULL WHERE id IN (SELECT product_id FROM order_items WHERE order_id = ? AND product_id IS NOT NULL)`).bind(orderId).run();
  const o = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first<any>();
  const { results: items } = await env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(orderId).all<any>();
  await orderEmails(env, { ...o, address: JSON.parse(o.address), items });
}

export async function handleStripeEvent(env: Env, event: any) {
  const session = event.data?.object;
  const orderId = session?.metadata?.order_id;
  if (!orderId) return;
  switch (event.type) {
    case 'checkout.session.completed':
      if (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') await fulfil(env, orderId, session);
      break;
    case 'checkout.session.async_payment_succeeded':
      await fulfil(env, orderId, session);
      break;
    case 'checkout.session.expired':
    case 'checkout.session.async_payment_failed':
      await cancelOrder(env, orderId);
      break;
  }
}
