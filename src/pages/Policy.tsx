import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { FB } from '../components/Layout';

const T: Record<string, string> = { shipping: 'Shipping', returns: 'Returns', privacy: 'Privacy', contact: 'Contact' };
/** Text comes from the owner, entered in /admin/settings. Nothing is made up here. */
export default function Policy({ page }: { page: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => { setText(null); api<{ text: string }>(`/api/pages/${page}`).then(r => setText(r.text)).catch(() => setText('')); }, [page]);
  document.title = `${T[page]} | Filthy Dishes`;
  return <section className="in pg"><p className="eb">Help</p><h1 className="pt">{T[page]}</h1>
    <div style={{ maxWidth: '62ch', display: 'grid', gap: 18, fontSize: 16.5, color: 'var(--ink)' }}>
      {text === null ? <p style={{ color: 'var(--mut)' }}>Loading…</p>
        : text ? text.split(/\n{2,}/).map((p, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>)
        : <p style={{ color: 'var(--mut)' }}>This page is being written. Questions in the meantime? <a href={FB} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>Message us on Facebook</a>.</p>}
      {page === 'contact' && <p><a className="ul" href={FB} target="_blank" rel="noopener">Message us on Facebook</a></p>}
      <p><Link className="ul" to="/shop">Back to the shop</Link></p>
    </div></section>;
}
