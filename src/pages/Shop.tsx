import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useStore } from '../store';
import { Art, Card, Empty, sortSold } from '../components/bits';
import { BAN } from '../lib/art';
import { COL, SORTS, matchQuery } from '../lib/collections';
import NotFound from './NotFound';

export default function Shop({ search }: { search?: boolean }) {
  const { col } = useParams();
  const [sp] = useSearchParams();
  const { products, say } = useStore();
  const [sort, setSort] = useState('featured');
  const k = search ? 'search' : col ?? 'all';
  const c = COL[k];
  const q = sp.get('q')?.trim() ?? '';
  const L = useMemo(() => (products ?? []).filter(d => (!c || c.test(d)) && (k != 'search' || matchQuery(d, q))).sort((a, b) => sortSold(a, b) || SORTS[sort][1](a, b)), [products, k, q, sort]);
  const ban = useMemo(() => BAN(k, L.filter(d => !d.photos[0])), [k, L.map(d => d.id).join()]);
  if (col && !c) return <NotFound />;
  const T = k == 'search' ? `Results for “${say(q)}”` : c ? c.name : 'All dishes';
  const D = k == 'search' ? '' : c ? c.blurb : 'Every plate and teacup in the shop. When a dish is gone, it is gone.';
  document.title = (k != 'all' ? (c?.name || 'Search') + ' | ' : 'Shop | ') + 'Filthy Dishes';
  return <>
    <section className="sbn"><Art className="sbg" html={ban} /><div className="hsh"></div><div className="in"><p className="eb">{k == 'search' ? 'Search' : 'Shop'}</p><h1>{T}</h1>{D && <p>{D}</p>}</div></section>
    <div className="cbar"><div className="in cbw"><nav className="chips" aria-label="Collections"><Link to="/shop" aria-current={k == 'all' ? 'page' : undefined}>All</Link>{Object.entries(COL).map(([x, v]) => <Link key={x} to={`/shop/${x}`} aria-current={x == k ? 'page' : undefined}>{v.name}</Link>)}<Link to="/design-your-own">Made to order</Link></nav>
      <label className="so">Sort by <select id="so" value={sort} onChange={e => setSort(e.target.value)}>{Object.entries(SORTS).map(([x, v]) => <option key={x} value={x}>{v[0]}</option>)}</select></label></div></div>
    <div className="in">{products && <p className="cnt">{L.length} {L.length == 1 ? 'piece' : 'pieces'}</p>}
      {!products ? <p className="cnt">Loading dishes…</p> : L.length ? <div className="grid">{L.map((d, i) => <Card key={d.id} d={d} i={i} />)}</div> : <Empty t="Nothing matches that" p="Try another word, or have this one made just for you."><Link className="btn" to="/shop">See all dishes</Link><Link className="btn ol" to="/design-your-own">Design your own</Link></Empty>}
      <div style={{ height: 110 }}></div></div>
  </>;
}
