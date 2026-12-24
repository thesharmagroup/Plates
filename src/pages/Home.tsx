import { useMemo } from 'react';
import { Link } from 'react-router';
import { useStore } from '../store';
import { Art, Arrow, Card, Img2 } from '../components/bits';
import { CS, HERO, HEROM, XMAS } from '../lib/art';
import { COL, SORTS } from '../lib/collections';
import { FB } from '../components/Layout';

export default function Home() {
  const { products } = useStore();
  const all = products ?? [];
  const nw = all.filter(d => d.isNew && !d.sold).sort(SORTS.new[1]).slice(0, 4);
  const ft = all.filter(d => !d.sold).slice(0, 6);
  const art = useMemo(() => ({ hero: HERO(), herom: HEROM(), xmas: XMAS(), cs: Object.fromEntries(Object.keys(CS).map(k => [k, CS[k]()])) }), []);
  const CC: [string, number][] = [['plates', 7], ['teacups', 5], ['christmas', 4], ['new', 4], ['sale', 4]];
  document.title = 'Filthy Dishes: inappropriate vintage china';
  return <>
    <section className="hero"><div className="hbg"><div className="kb"><Art className="hd2" html={art.hero} /><Art className="hm" html={art.herom} /></div></div><div className="hsh"></div>
      <div className="in hct"><p className="eb">Inappropriate vintage china</p><h1>Your nan's china.<br /><em>Not her language.</em></h1><p className="hp">Real vintage plates and teacups, upcycled with something to say. A little sweary and a little skeety.</p><Link className="btn" to="/shop">Shop now <Arrow /></Link></div>
      <button className="scr" onClick={() => document.getElementById('lt')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })}>Scroll<svg width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="currentColor" strokeWidth="1.300"><path d="M6 1v13M2 10l4 4 4-4" /></svg></button></section>
    <section className="fc in"><div className="fci rv"><Art className="px" html={art.xmas} /></div><div className="fct rv"><p className="eb">Featured collection</p><h2>Christmas</h2><p>Poinsettias, holly berries and gold rims, with what everyone at the table is really thinking. Each piece is one of a kind.</p><Link className="btn" to="/shop/christmas">Shop Christmas <Arrow /></Link></div></section>
    <section className="lt" id="lt"><div className="in"><div className="sh rv"><div><p className="eb">Just arrived</p><h2>Latest dishes</h2></div><Link className="ul" to="/shop/new">View all</Link></div><div className="grid">{nw.map((d, i) => <Card key={d.id} d={d} i={i} />)}</div></div></section>
    <section className="cols in"><div className="sh rv"><div><p className="eb">Browse by</p><h2>Collections</h2></div></div><div className="cg">
      {CC.map(([k, s]) => <Link key={k} className="cc rv" to={`/shop/${k}`} style={{ ['--sp' as string]: s }}><Art className="cci" html={art.cs[k]} /><div className="cco"><p className="eb">Collection</p><h3>{COL[k].name}</h3><p>{COL[k].blurb}</p><span className="ex">Explore <Arrow /></span></div></Link>)}
      <Link className="cc w rv" to="/design-your-own" style={{ ['--sp' as string]: 12 }}><Art className="cci" html={art.cs.custom} /><div className="cco"><p className="eb">Made to order</p><h3>Design your own</h3><p>Your words, your flowers, on real vintage china. See it before you order it.</p><span className="ex">Start designing <Arrow /></span></div></Link></div></section>
    <section className="ab"><div className="in abw"><p className="eb rv">About us</p><h2 className="rv">Good china deserves a <em>better vocabulary.</em></h2><div className="rv"><p>Every piece starts as real vintage china, the kind that sat in a cabinet for forty years waiting for company good enough. Then it gets something to say. The old florals stay right where they were, which is what makes it funny.</p><Link className="ul" to="/about">Read our story</Link></div></div></section>
    <section className="fo in"><div className="sh rv"><div><p className="eb">Follow us</p><h2>New dishes land on Facebook first</h2></div><a className="ul" href={FB} target="_blank" rel="noopener">Follow</a></div><div className="fot">{ft.map((d, i) => <a key={d.id} className="rv" style={{ ['--d' as string]: `${i * .06}s` }} href={FB} target="_blank" rel="noopener" aria-label="Filthy Dishes on Facebook"><Img2 p={d} /></a>)}</div></section>
  </>;
}
