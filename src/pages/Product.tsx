import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useStore } from '../store';
import { Art, Arrow, Card, HEART, Photo, PriceTxt, W, WishBtn, addLbl, catK, catOf, fly, kindN, patn } from '../components/bits';
import { life, studio, under } from '../lib/art';
import { clean } from '../../shared/catalog';
import NotFound from './NotFound';

export default function ProductPage() {
  const { slug } = useParams();
  const { products, inCart, addDish } = useStore();
  const d = products?.find(p => p.slug === slug);
  const [gi, setGi] = useState(0);
  const gm = useRef<HTMLDivElement>(null);
  useEffect(() => setGi(0), [slug]);
  // Real photos replace the drawings; the drawings show only until photos are added.
  const views = useMemo(() => !d ? [] : d.photos.length
    ? d.photos.map(src => ({ src, html: '' }))
    : [studio(d), life(d), studio(d, true), under()].map(html => ({ src: '', html })), [d?.photos.join(), d?.words, d?.kind, d?.pattern, d?.ink]);
  const n = views.length;
  const show = (i: number) => setGi((i + n) % n);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as Element).closest('input,select,textarea')) return; if (e.key == 'ArrowLeft') show(gi - 1); if (e.key == 'ArrowRight') show(gi + 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  if (!products) return <section className="in pg"><p className="cnt">Loading…</p></section>;
  if (!d) return <NotFound />;
  document.title = clean(d.words) + ' | Filthy Dishes';
  const rel = products.filter(x => x.id != d.id && !x.sold).sort((a, b) => ((+(b.pattern == d.pattern)) + (+(b.kind == d.kind))) - ((+(a.pattern == d.pattern)) + (+(a.kind == d.kind)))).slice(0, 4);
  const has = inCart(d.id);
  const V = (v: typeof views[0]) => v.src ? <Photo src={v.src} words={d.words} /> : null;
  return <>
    <div className="in"><section className="pdp"><div>
      <div className="gm" id="gm" ref={gm}>{views.map((v, i) => v.src ? <div key={i} className={'gs' + (i == gi ? ' on' : '')}>{V(v)}</div> : <Art key={i} className={'gs' + (i == gi ? ' on' : '')} html={v.html} />)}
        {n > 1 && <><button className="ga l" aria-label="Previous image" onClick={() => show(gi - 1)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.500"><path d="M10 3 5 8l5 5" /></svg></button><button className="ga r" aria-label="Next image" onClick={() => show(gi + 1)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.500"><path d="m6 3 5 5-5 5" /></svg></button></>}
        <span className="gc" id="gc">{gi + 1} / {n}</span></div>
      {n > 1 && <div className="gt" style={{ gridTemplateColumns: `repeat(${n},${n > 4 ? 'minmax(0,88px)' : '88px'})` }}>{views.map((v, i) => <button key={i} aria-label={`Image ${i + 1}`} aria-pressed={i == gi} onClick={() => show(i)}>{v.src ? V(v) : <Art html={v.html} />}</button>)}</div>}
    </div>
      <div className="pinfo"><nav className="bc" aria-label="Breadcrumb"><Link to="/shop">Shop</Link> / <Link to={`/shop/${catK(d)}`}>{catOf(d)}</Link></nav><p className="eb">{catOf(d)}</p><h1><W w={d.words} /></h1><p className="tg">{d.tagline}</p>
        <p className="pr big"><PriceTxt d={d} /></p><p className={'av' + (d.sold || d.held ? ' no' : '')}><i></i>{d.sold ? 'Sold, gone to a good home' : d.held ? 'Someone is checking out with this one' : 'One of a kind, 1 available'}</p>
        <div className="pa">{d.sold ? <Link className="btn" to="/design-your-own">Have one made <Arrow /></Link> : <button className="btn" disabled={has || d.held} onClick={() => { addDish(d); fly(gm.current?.querySelector('.gs.on') ?? null); }}>{addLbl(d, has)}</button>}<WishBtn d={d} className="btn ol sq">{HEART}</WishBtn></div>
        <dl className="spx"><div><dt>Material</dt><dd>Vintage china</dd></div><div><dt>Size</dt><dd>{d.kind == 'cup' ? 'Cup and saucer set' : 'About 10 in across'}</dd></div><div><dt>Pattern</dt><dd>{patn(d.pattern)}</dd></div><div><dt>Lettering</dt><dd>{(d.ink || 'black').replace(/^./, c => c.toUpperCase())}</dd></div></dl>
        <details open><summary>Description</summary><p>{d.description || `Upcycled vintage ${kindN(d.kind).toLowerCase()} with ${patn(d.pattern).toLowerCase()} and new ${d.ink || 'black'} lettering. Because the china is vintage, small marks from its earlier life are part of its charm. There is only one.`}</p></details>
        <details><summary>Shipping</summary><p>Shipping is calculated at checkout. See <Link to="/shipping" style={{ textDecoration: 'underline' }}>shipping</Link> and <Link to="/returns" style={{ textDecoration: 'underline' }}>returns</Link> for details.</p></details>
        <Link className="ul" to="/design-your-own">Want different words? Design your own</Link></div></section></div>
    {rel.length > 0 && <section className="rel"><div className="in"><div className="sh"><div><p className="eb">You may also like</p><h2>More from the cabinet</h2></div></div><div className="grid">{rel.map((x, i) => <Card key={x.id} d={x} i={i} />)}</div></div></section>}
  </>;
}
