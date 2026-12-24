import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useStore } from '../store';
import { PROVINCES, type ShippingRate } from '../../shared/catalog';

interface S { customPrices: { plate: number | null; cup: number | null }; shippingRates: ShippingRate[]; taxEnabled: boolean; pages: Record<string, string>; stripeReady: boolean; paymentMode: 'live' | 'test' | 'local' | 'off'; emailReady: boolean; ownerEmail: string; launched: boolean }
const d = (c: number | null | undefined) => (c || c === 0 ? String(c / 100) : '');
const c = (s: string) => { const n = +String(s).replace(/[^\d.]/g, ''); return s.trim() === '' ? null : Math.round(n * 100); };
type Row = { id: string; label: string; price: string; provinces: string[]; free: string };

export default function Settings() {
  const store = useStore();
  const [s, setS] = useState<S | null>(null);
  const [plate, setPlate] = useState(''), [cup, setCup] = useState(''), [rows, setRows] = useState<Row[]>([]), [tax, setTax] = useState(true), [pages, setPages] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  useEffect(() => { api<S>('/api/admin/settings').then(x => { setS(x); setPlate(d(x.customPrices.plate)); setCup(d(x.customPrices.cup)); setRows(x.shippingRates.map(r => ({ id: r.id, label: r.label, price: d(r.cents), provinces: r.provinces, free: d(r.freeOverCents) }))); setTax(x.taxEnabled); setPages(x.pages); }); }, []);
  if (!s) return <p className="cnt">Loading…</p>;
  const upd = (i: number, k: keyof Row, v: unknown) => setRows(r => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    try {
      await api('/api/admin/settings', { method: 'PUT', body: { customPrices: { plate: c(plate), cup: c(cup) }, taxEnabled: tax, pages, shippingRates: rows.map(r => ({ id: r.id, label: r.label, cents: c(r.price) ?? -1, provinces: r.provinces, freeOverCents: c(r.free) })) } });
      setMsg({ t: 'Saved. The shop uses these now.' }); store.refresh();
    } catch (x) { setMsg({ t: (x as Error).message, bad: true }); }
  };
  return <form className="fx" onSubmit={save} style={{ maxWidth: 860 }}>
    <div className="ok2" style={{ padding: 24 }}><h2 style={{ fontSize: 28 }}>Store status</h2>
      <p>Payments: {({ live: 'live, taking real payments', test: 'Stripe test mode, no real charges', local: 'local test stand-in, not Stripe', off: 'not connected (add the Stripe keys)' })[s.paymentMode]}. Order emails: {s.emailReady ? 'connected' : 'not connected (add the Resend key)'}. Owner alerts go to: {s.ownerEmail || 'not set'}. Shop: {s.launched ? 'live' : 'preview, hidden from search engines'}.</p></div>
    <h2>Custom dish prices</h2>
    <div className="fr"><label className="fld">Custom plate<input inputMode="decimal" value={plate} onChange={e => setPlate(e.target.value)} placeholder="Not set" /></label><label className="fld">Custom teacup and saucer<input inputMode="decimal" value={cup} onChange={e => setCup(e.target.value)} placeholder="Not set" /></label></div>
    <p style={{ color: 'var(--mut)', fontSize: 14 }}>Leave empty to keep custom orders closed.</p>
    <h2>Shipping rates</h2>
    {rows.map((r, i) => <fieldset key={r.id} style={{ border: '1px solid var(--line)', padding: 18, display: 'grid', gap: 14 }}>
      <div className="fr f3"><label className="fld">Name shown to shoppers<input value={r.label} onChange={e => upd(i, 'label', e.target.value)} placeholder="Canada Post Expedited" /></label><label className="fld">Price<input inputMode="decimal" value={r.price} onChange={e => upd(i, 'price', e.target.value)} placeholder="0 for free" /></label><label className="fld">Free over (optional)<input inputMode="decimal" value={r.free} onChange={e => upd(i, 'free', e.target.value)} /></label></div>
      <details><summary>{r.provinces.length ? `Only ${r.provinces.length} provinces` : 'All of Canada'}</summary><div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 18px', paddingBottom: 12 }}>{PROVINCES.map(p => <label className="ck" key={p}><input type="checkbox" checked={r.provinces.includes(p)} onChange={e => upd(i, 'provinces', e.target.checked ? [...r.provinces, p] : r.provinces.filter(x => x !== p))} />{p}</label>)}</div><p style={{ color: 'var(--mut)', fontSize: 13 }}>Tick none for all of Canada.</p></details>
      <button type="button" className="lk" style={{ justifySelf: 'start' }} onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove this rate</button></fieldset>)}
    <button type="button" className="btn ol" style={{ width: 'max-content' }} onClick={() => setRows([...rows, { id: crypto.randomUUID().slice(0, 8), label: '', price: '', provinces: [], free: '' }])}>Add a shipping rate</button>
    <h2>Tax</h2>
    <label className="ck"><input type="checkbox" checked={tax} onChange={e => setTax(e.target.checked)} />Add sales tax at checkout with Stripe Tax (GST/HST/PST by province, using the registrations set in Stripe)</label>
    <h2>Help pages</h2>
    {(['shipping', 'returns', 'privacy', 'contact'] as const).map(k => <label className="fld" key={k}>{k.replace(/^./, x => x.toUpperCase())}<textarea rows={6} value={pages[k] || ''} onChange={e => setPages({ ...pages, [k]: e.target.value })} placeholder="Leave a blank line between paragraphs" /></label>)}
    <div><button className="btn">Save</button></div>
    <p className="msg" role="status" style={msg?.bad ? { color: '#a3162d' } : undefined}>{msg?.t}</p>
  </form>;
}
