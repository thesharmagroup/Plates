import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { money } from '../../shared/catalog';
import { kindN, patn } from '../components/bits';

interface Order { id: string; number: number; status: string; email: string; phone: string; name: string; address: Record<string, string>; shipping_label: string; subtotal_cents: number; shipping_cents: number; tax_cents: number; total_cents: number; created_at: number;
  items: { id: number; custom: number; words: string; kind: string; pattern: string; ink: string; note: string; price_cents: number; photo: string | null }[] }
const TABS = [['new', 'New'], ['making', 'Making'], ['shipped', 'Shipped'], ['cancelled', 'Cancelled']] as const;

export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [tab, setTab] = useState('new'), [err, setErr] = useState('');
  const load = () => api<Order[]>('/api/admin/orders').then(setOrders).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const L = (orders ?? []).filter(o => o.status === tab);
  const setStatus = async (o: Order, status: string) => { try { await api(`/api/admin/orders/${o.id}`, { method: 'PUT', body: { status } }); load(); } catch (e) { setErr((e as Error).message); } };
  return <div>
    <div className="tog" role="group" aria-label="Order status" style={{ marginBottom: 26, flexWrap: "wrap", width: "auto", maxWidth: "max-content" }}>{TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l} ({(orders ?? []).filter(o => o.status === k).length})</button>)}</div>
    {err && <p className="er">{err}</p>}
    {!orders ? <p className="cnt">Loading…</p> : !L.length ? <p style={{ color: 'var(--mut)' }}>No {tab} orders.</p> : L.map(o => <article key={o.id} style={{ borderTop: '1px solid var(--line)', padding: '22px 0', display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
        <h3 style={{ fontSize: 28 }}>Order #{o.number}: {o.name}</h3>
        <label className="so">Status <select value={o.status} onChange={e => setStatus(o, e.target.value)}>{TABS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label></div>
      <p style={{ color: 'var(--mut)', fontSize: 14 }}>{new Date(o.created_at).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })}. <a href={`mailto:${o.email}`} style={{ textDecoration: 'underline' }}>{o.email}</a>, {o.phone}</p>
      {o.items.map(i => <div className="orow" key={i.id}><div>{i.photo && <img className="ph" src={i.photo} alt="" />}</div><div><span>{i.words}</span><small>{kindN(i.kind)}{i.custom ? `, made to order: ${patn(i.pattern)} flowers, ${i.ink} lettering` : ''}</small>{i.note && <small>Notes: {i.note}</small>}</div><div>{money(i.price_cents)}</div></div>)}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16, fontSize: 14.5 }}>
        <p>{o.name}<br />{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ''}<br />{o.address.city}, {o.address.province} {o.address.postal}</p>
        <p>Subtotal {money(o.subtotal_cents)}<br />Shipping ({o.shipping_label}) {money(o.shipping_cents)}<br />Tax {money(o.tax_cents)}<br /><b>Total {money(o.total_cents)} CAD</b></p></div>
    </article>)}
  </div>;
}
