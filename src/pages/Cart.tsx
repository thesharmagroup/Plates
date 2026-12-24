import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lineKey, useStore } from '../store';
import { Art, Arrow, Card, Empty, Img1, W, catOf, kindN, patn } from '../components/bits';
import { studio } from '../lib/art';
import { money, PROVINCES, type CartLine } from '../../shared/catalog';
import { api, ApiError } from '../lib/api';
import { shippingOptions } from '../lib/shipping';

function Thumb({ row, cls = 'th' }: { row: ReturnType<ReturnType<typeof useStore>['cartRows']>[0]; cls?: string }) {
  const l = row.line;
  const html = useMemo(() => (l.type === 'custom' ? studio({ kind: l.kind, words: l.words, pattern: l.pattern, ink: l.ink }) : ''), [l]);
  if (row.product) return <Img1 p={row.product} className={cls} />;
  return <Art className={cls} html={html} />;
}
const wordsOf = (row: { line: CartLine; product?: { words: string } }) => (row.line.type === 'custom' ? row.line.words : row.product?.words ?? '');

function Summary({ rows, shipping, children }: { rows: ReturnType<ReturnType<typeof useStore>['cartRows']>; shipping?: number | null; children?: React.ReactNode }) {
  const sub = rows.reduce((a, r) => a + (r.price ?? 0), 0);
  return <aside className="sum"><h2>Order summary</h2>{!children && rows.map(r => <div className="mini" key={r.key}><Thumb row={r} cls="" /><span><W w={wordsOf(r)} /></span><b>{r.price != null ? money(r.price) : ''}</b></div>)}
    <div className="r"><span>Subtotal ({rows.length} {rows.length == 1 ? 'item' : 'items'})</span><span>{money(sub)}</span></div>
    <div className="r"><span>Shipping</span><span>{shipping == null ? 'Calculated at checkout' : shipping === 0 ? 'Free' : money(shipping)}</span></div>
    <div className="r t"><span>Total</span><span>{money(sub + (shipping ?? 0))}</span></div>{children}<p className="note">Taxes are added before payment.</p></aside>;
}

export function CartPage() {
  const s = useStore();
  const [sp, setSp] = useSearchParams();
  const rows = s.cartRows();
  useEffect(() => {
    const o = sp.get('cancelled');
    if (!o) return;
    api('/api/checkout/abandon', { body: { order: o } }).catch(() => {}).finally(() => { s.refresh(); s.showToast('Payment cancelled. Your dishes are still in your cart.'); setSp({}, { replace: true }); });
  }, []);
  document.title = 'Cart | Filthy Dishes';
  return <section className="in pg"><p className="eb">Your cart</p><h1 className="pt">{rows.length ? 'Ready when you are' : 'Your cart is empty'}</h1>
    {rows.length ? <div className="cw2"><div>{rows.map(r => {
      const custom = r.line.type === 'custom', l = r.line;
      return <div className="ln" key={r.key}><Thumb row={r} /><div><p className="eb">{custom ? 'Made to order' : r.product ? catOf(r.product) : ''}</p><h3><W w={wordsOf(r)} /></h3>
        <p>{l.type === 'custom' ? `${kindN(l.kind)}, ${patn(l.pattern).toLowerCase()}${l.note ? `. Note: ${l.note}` : ''}` : r.product ? `${kindN(r.product.kind)}, ${patn(r.product.pattern).toLowerCase()}` : ''}</p>
        <div><button className="lk" onClick={() => s.remove(r.key)}>Remove</button>{!custom && <button className="lk" onClick={() => { s.remove(r.key); s.setWish(r.key, true); s.showToast('Moved to your wishlist', '/wishlist', 'View wishlist'); }}>Move to wishlist</button>}</div></div>
        <b>{r.price != null ? money(r.price) : 'Price coming soon'}</b></div>;
    })}</div>
      <Summary rows={rows}><Link className="btn" to="/checkout">Checkout <Arrow /></Link><p style={{ textAlign: 'center', marginTop: 14 }}><Link className="ul" to="/shop">Continue shopping</Link></p></Summary></div>
      : <Empty t="Nothing here yet" p="Every dish is one of a kind, so the good ones go fast."><Link className="btn" to="/shop">Shop all dishes</Link></Empty>}
  </section>;
}

export function WishlistPage() {
  const { wish, byId } = useStore();
  const L = wish.map(byId).filter(Boolean) as NonNullable<ReturnType<typeof byId>>[];
  document.title = 'Wishlist | Filthy Dishes';
  return <section className="in pg"><p className="eb">Saved for later</p><h1 className="pt">Wishlist</h1>{L.length ? <div className="grid">{L.map((d, i) => <Card key={d.id} d={d} i={i} />)}</div> : <Empty t="No saved dishes yet" p="Tap the heart on any dish to keep it here."><Link className="btn" to="/shop">Shop all dishes</Link></Empty>}</section>;
}

/* ---------- checkout ---------- */
const FLD: Record<string, [string, string, string]> = { email: ['Email', 'email', 'email'], phone: ['Phone', 'tel', 'tel'], first: ['First name', 'text', 'given-name'], last: ['Last name', 'text', 'family-name'], addr: ['Address', 'text', 'address-line1'], apt: ['Apartment or suite (optional)', 'text', 'address-line2'], city: ['City', 'text', 'address-level2'], prov: ['Province', 'select', 'address-level1'], postal: ['Postal code', 'text', 'postal-code'] };
const VAL: Record<string, (v: string) => true | string> = { email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Enter an email like name@example.com.', phone: v => v.replace(/\D/g, '').length >= 10 || 'Enter a 10-digit phone number.', postal: v => /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(v.trim()) || 'Enter a postal code like A1C 5M2.' };
const checkOne = (n: string, v: string): true | string => { v = v.trim(); if (n != 'apt' && !v) return n == 'prov' ? 'Choose a province.' : `Add your ${FLD[n][0].toLowerCase()}.`; if (v && VAL[n]) return VAL[n](v); return true; };
const DRAFT = 'fd-checkout';

export function CheckoutPage() {
  const s = useStore(), nav = useNavigate();
  const rows = s.cartRows();
  const [f, setF] = useState<Record<string, string>>(() => { try { return JSON.parse(sessionStorage.getItem(DRAFT) || '{}'); } catch { return {}; } });
  const [err, setErr] = useState<Record<string, string>>({});
  const [rate, setRate] = useState('');
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const sub = rows.reduce((a, r) => a + (r.price ?? 0), 0);
  const opts = s.config && f.prov ? shippingOptions(s.config.shippingRates, f.prov, sub) : [];
  const chosen = opts.find(o => o.id === rate) ?? (opts.length === 1 ? opts[0] : undefined);
  const set = (n: string, v: string) => { const x = { ...f, [n]: v }; setF(x); sessionStorage.setItem(DRAFT, JSON.stringify(x)); if (err[n]) setErr({ ...err, [n]: checkOne(n, v) === true ? '' : checkOne(n, v) as string }); };
  const blur = (n: string) => { if (f[n]) { const m = checkOne(n, f[n] || ''); setErr({ ...err, [n]: m === true ? '' : m }); } };
  document.title = 'Checkout | Filthy Dishes';
  if (!rows.length) return <section className="in pg"><Empty t="Your cart is empty" p="Add a dish before checking out."><Link className="btn" to="/shop">Shop all dishes</Link></Empty></section>;
  const fld = (n: string) => { const [l, t, a] = FLD[n]; return <label className={'fld' + (err[n] ? ' bad' : '')} id={`f-${n}`} key={n}>{l}{t == 'select'
    ? <select name={n} autoComplete={a} value={f[n] || ''} onChange={e => { set(n, e.target.value); setRate(''); }} onBlur={() => blur(n)} aria-invalid={!!err[n]}><option value="">Choose a province</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</select>
    : <input name={n} type={t} autoComplete={a} value={f[n] || ''} onChange={e => set(n, e.target.value)} onBlur={() => blur(n)} aria-invalid={!!err[n]} />}<span className="er">{err[n]}</span></label>; };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    const all: Record<string, string> = {};
    for (const n of Object.keys(FLD)) { const m = checkOne(n, f[n] || ''); if (m !== true) all[n] = m; }
    setErr(all);
    const firstBad = Object.keys(FLD).find(n => all[n]);
    if (firstBad) { document.querySelector<HTMLElement>(`[name=${firstBad}]`)?.focus(); return; }
    if (!chosen) { setMsg(opts.length ? 'Choose a shipping option.' : 'Shipping to that province is not set up yet. Contact us to order.'); return; }
    if (rows.some(r => r.price == null)) { setMsg('Custom dishes are not available to order yet. Remove them to continue.'); return; }
    setBusy(true);
    try {
      const r = await api<{ url: string }>('/api/checkout', { body: { lines: s.cart, contact: { email: f.email, phone: f.phone }, address: f, shippingRateId: chosen.id } });
      location.href = r.url;
    } catch (x) {
      setBusy(false);
      if (x instanceof ApiError && x.data?.gone) {
        s.setCart(s.cart.filter(l => !(l.type === 'dish' && x.data.gone.includes(l.id)))); s.refresh();
        setMsg('Someone else just bought or is buying a dish in your cart, so it has been removed. Check your order and try again.');
      } else setMsg((x as Error).message);
    }
  };
  return <section className="in pg"><p className="eb">Checkout</p><h1 className="pt">Where should it go?</h1><div className="cw2"><div id="cox">
    <form className="fx" id="co" noValidate onSubmit={submit}><h2>Contact</h2><div className="fr">{fld('email')}{fld('phone')}</div><h2>Shipping address</h2><div className="fr">{fld('first')}{fld('last')}</div>{fld('addr')}{fld('apt')}<div className="fr f3">{fld('city')}{fld('prov')}{fld('postal')}</div>
      {f.prov && <fieldset><legend>Shipping</legend>{opts.length ? <div className="opts big">{opts.map(o => <label key={o.id}><input type="radio" name="rate" value={o.id} checked={chosen?.id === o.id} onChange={() => setRate(o.id)} /><span><b>{o.cents === 0 ? 'Free' : money(o.cents)}</b>{o.label}</span></label>)}</div> : <p className="er">Shipping to {f.prov} is not set up yet. Contact us to order.</p>}</fieldset>}
      <button className="btn" disabled={busy}>{busy ? 'Opening secure payment…' : <>Continue to payment <Arrow /></>}</button>
      {msg && <p className="er" role="alert">{msg}</p>}
      <p style={{ color: 'var(--mut)', fontSize: 13.5 }}>You pay on Stripe's secure page. Each dish is one of a kind, so it is held for you while you pay.</p></form>
  </div><Summary rows={rows} shipping={chosen?.cents ?? null} /></div></section>;
  void nav;
}

export function SuccessPage() {
  const s = useStore();
  const [sp] = useSearchParams();
  const id = sp.get('order') || '';
  const [o, setO] = useState<{ number: number; paid: boolean; cancelled: boolean; email: string } | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let stop = false;
    const tick = async (n: number) => {
      try { const r = await api(`/api/orders/${encodeURIComponent(id)}`); if (stop) return; setO(r); if (r.paid) { s.setCart([]); sessionStorage.removeItem(DRAFT); s.refresh(); return; } } catch { /* keep trying */ }
      if (n < 15 && !stop) setTimeout(() => { setTries(n + 1); tick(n + 1); }, 2000);
    };
    tick(0); return () => { stop = true; };
  }, [id]);
  document.title = 'Thank you | Filthy Dishes';
  return <section className="in pg"><p className="eb">Checkout</p><h1 className="pt">{o?.paid ? 'Thank you' : 'Confirming your payment'}</h1>
    <div className="ok2">{o?.paid ? <><p className="eb">Order #{o.number}</p><h2>Your order is in</h2><p>A confirmation is on its way to {o.email}. Each dish is wrapped with care before it ships.</p><Link className="btn ol" to="/shop">Keep shopping</Link></>
      : o?.cancelled ? <><h2>This checkout was cancelled</h2><p>No payment was taken. Your dishes are back in the shop.</p><Link className="btn ol" to="/cart">Back to cart</Link></>
      : <><h2>Just a moment</h2><p>{tries < 15 ? 'We are waiting for Stripe to confirm your payment.' : 'This is taking longer than usual. If you were charged, your confirmation email will arrive shortly.'}</p></>}</div></section>;
}
