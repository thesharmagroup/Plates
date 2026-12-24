import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { api } from '../lib/api';

export function AdminShell() {
  const [state, setState] = useState<'loading' | 'out' | 'in'>('loading');
  const nav = useNavigate();
  useEffect(() => { api<{ admin: boolean }>('/api/admin/me').then(r => setState(r.admin ? 'in' : 'out')).catch(() => setState('out')); }, []);
  document.title = 'Store owner | Filthy Dishes';
  if (state === 'loading') return <section className="in pg"><p className="cnt">Loading…</p></section>;
  if (state === 'out') return <Login onIn={() => setState('in')} />;
  return <section className="in pg"><p className="eb">Store owner</p>
    <nav className="chips" aria-label="Admin" style={{ margin: '10px 0 30px', borderBottom: '1px solid var(--line)' }}>
      <NavLink to="/admin" end>Dishes</NavLink><NavLink to="/admin/orders">Orders</NavLink><NavLink to="/admin/settings">Prices and pages</NavLink>
      <button className="lk" style={{ marginLeft: 'auto' }} onClick={async () => { await api('/api/admin/logout', { body: {} }); setState('out'); nav('/admin'); }}>Sign out</button></nav>
    <Outlet context={{ signOut: () => setState('out') }} /></section>;
}

function Login({ onIn }: { onIn: () => void }) {
  const [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <section className="in pg" style={{ maxWidth: 520 }}><p className="eb">Store owner</p><h1 className="pt">Sign in</h1>
    <form className="fx" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { await api('/api/admin/login', { body: { password: pw } }); onIn(); } catch (x) { setErr((x as Error).message); } setBusy(false); }}>
      <label className={'fld' + (err ? ' bad' : '')}>Password<input type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} required autoFocus /><span className="er" role="alert">{err}</span></label>
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form></section>;
}
