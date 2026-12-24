import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useStore } from '../store';
import { Art, Img1, W, Raw } from './bits';
import { CS, dish, stamp } from '../lib/art';
import { COL } from '../lib/collections';
import { money, nowPrice } from '../../shared/catalog';
import { matchQuery } from '../lib/collections';

const FB = 'https://www.facebook.com/p/Filthy-Dishes-100092217425462/';
const ETSY = 'https://www.etsy.com/ca/shop/FilthyDishesNL';

function Switch() {
  const { polite, setPolite } = useStore();
  return <button className="sw" role="switch" aria-checked={polite} onClick={() => setPolite(!polite)}><span>Hide swears</span><i></i></button>;
}

export default function Layout() {
  const { config, cart, wish, toast, products } = useStore();
  const loc = useLocation(), nav = useNavigate();
  const isHome = loc.pathname === '/';
  const [menu, setMenu] = useState(false), [search, setSearch] = useState(false), [dd, setDd] = useState(false), [q, setQ] = useState('');
  const hd = useRef<HTMLElement>(null);
  const first = useRef(true);
  const closeAll = () => { setMenu(false); setSearch(false); setDd(false); };
  const open = menu || search || dd;

  useEffect(() => { document.body.classList.toggle('home', isHome); }, [isHome]);
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; }, [menu]);

  // Route change: close menus, scroll to top, move focus to the new heading.
  useEffect(() => {
    closeAll();
    scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (!first.current) requestAnimationFrame(() => { const h = document.querySelector<HTMLElement>('#v h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } });
    first.current = false;
  }, [loc.pathname]);

  // Header hide/transparent, hero parallax and image parallax, as in the design.
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let lastY = 0, tick = 0;
    const onScroll = () => {
      const y = scrollY, h = hd.current; if (!h) return;
      h.classList.toggle('tr', isHome && y < 40 && !open);
      h.classList.toggle('hid', y > lastY && y > 360 && !open); if (Math.abs(y - lastY) > 4) lastY = y;
      if (still) return;
      const hb = document.querySelector<HTMLElement>('.hbg');
      if (hb) { const H = (hb.parentNode as HTMLElement).offsetHeight; if (y < H) { hb.style.transform = `translateY(${y * .32}px)`; const c = document.querySelector<HTMLElement>('.hct'); if (c) { c.style.opacity = String(Math.max(0, 1 - y / (H * .55))); c.style.transform = `translateY(${y * .14}px)`; } } }
      document.querySelectorAll<HTMLElement>('.px').forEach(p => { const r = (p.parentNode as HTMLElement).getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) p.style.transform = `translateY(${(r.top + r.height / 2 - innerHeight / 2) * -.07}px) scale(1.080)`; });
    };
    const f = () => { if (!tick) { tick = 1; requestAnimationFrame(() => { tick = 0; onScroll(); }); } };
    onScroll(); addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, [isHome, open, loc.pathname]);

  // Reveal on scroll (.rv -> .rv.in), as in the design.
  useEffect(() => {
    const v = document.getElementById('v')!;
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const io = 'IntersectionObserver' in window && !still ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io!.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' }) : null;
    const seen = new WeakSet<Element>();
    const scan = () => v.querySelectorAll('.rv:not(.in)').forEach(x => { if (seen.has(x)) return; seen.add(x); io ? io.observe(x) : x.classList.add('in'); });
    scan(); const mo = new MutationObserver(scan); mo.observe(v, { childList: true, subtree: true });
    return () => { mo.disconnect(); io?.disconnect(); };
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && closeAll();
    const down = (e: PointerEvent) => { if (!(e.target as Element).closest('#hd,#mm')) closeAll(); };
    addEventListener('keydown', esc); document.addEventListener('pointerdown', down);
    return () => { removeEventListener('keydown', esc); document.removeEventListener('pointerdown', down); };
  }, []);

  const ddHtml = useMemo(() => (dd ? Object.fromEntries([...Object.keys(COL), 'custom'].map(k => [k, CS[k]()])) : null), [dd]);
  const results = useMemo(() => (products ?? []).filter(d => (q ? matchQuery(d, q) : d.isNew)).slice(0, 5), [products, q]);

  return <>
    {config && !config.launched && <div className="pre">Preview of the Filthy Dishes shop. It is not open yet, and the dishes shown are samples.{import.meta.env.VITE_PREVIEW ? ' Nothing is charged in this preview.' : ''}</div>}
    <header id="hd" ref={hd}><div className="in hw">
      <button className="hb" id="hb" aria-label="Menu" aria-expanded={menu} aria-controls="mm" onClick={() => { const o = !menu; closeAll(); setMenu(o); }}><i></i><i></i><i></i></button>
      <Link className="logo" to="/">Filthy Dishes</Link>
      <nav className="mn" aria-label="Main">
        <div className="ddw"><button id="ddb" aria-expanded={dd} aria-controls="dd" onClick={() => { const o = !dd; closeAll(); setDd(o); }}>Collections <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.300"><path d="M1.500 3.500 5 7l3.500-3.500" /></svg></button>
          <div className={'dd' + (dd ? ' op' : '')} id="dd">{ddHtml && <>{Object.entries(COL).map(([k, c]) => <Link key={k} to={`/shop/${k}`} onClick={closeAll}><Art html={ddHtml[k]} />{c.name}</Link>)}<Link to="/design-your-own" onClick={closeAll}><Art html={ddHtml.custom} />Made to order</Link></>}</div></div>
        <NavLink to="/shop" end aria-current={loc.pathname === '/shop' ? 'page' : undefined}>Shop all</NavLink>
        <NavLink to="/design-your-own">Design your own</NavLink>
        <NavLink to="/about">About</NavLink>
      </nav>
      <div className="ic">
        <Switch />
        <button id="sb" aria-label="Search" aria-expanded={search} aria-controls="sp" onClick={() => { const o = !search; closeAll(); setSearch(o); if (o) setTimeout(() => document.getElementById('sq')?.focus()); }}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.400"><circle cx="8.500" cy="8.500" r="6" /><path d="m13 13 5 5" /></svg></button>
        <Link to="/wishlist" aria-label="Wishlist"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.400"><path d="M12 20s-7.500-4.600-9.200-9.300C1.600 7.300 3.700 4 7.100 4c2 0 3.300 1.100 4.900 3 1.600-1.900 2.900-3 4.900-3 3.400 0 5.500 3.300 4.300 6.700C19.500 15.400 12 20 12 20z" /></svg><b id="wn">{wish.length || ''}</b></Link>
        <Link to="/cart" id="cb" aria-label={`Cart, ${cart.length} ${cart.length == 1 ? 'item' : 'items'}`}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.400"><path d="M5 8h14l-1.200 12H6.200z" /><path d="M9 8V6.500a3 3 0 0 1 6 0V8" /></svg><b id="cn">{cart.length || ''}</b></Link>
      </div></div>
      <div className="sp" id="sp" hidden={!search}><div className="in">
        <form id="sf" role="search" onSubmit={e => { e.preventDefault(); closeAll(); nav(`/search?q=${encodeURIComponent(q)}`); }}><input id="sq" type="search" placeholder="Search sayings, patterns, teacups" aria-label="Search the shop" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} /><button className="btn">Search</button></form>
        <div id="sr">{results.length ? results.map(d => <Link key={d.id} to={`/product/${d.slug}`} onClick={closeAll}>{d.photos[0] ? <Img1 p={d} /> : <Art html={dish(d)} />}<W w={d.words} /><p>{money(nowPrice(d))}</p></Link>) : <p style={{ color: 'var(--mut)' }}>No dishes match. Try “roses” or “teacup”.</p>}</div>
      </div></div>
    </header>
    <div className="mm" id="mm" hidden={!menu}>
      <nav aria-label="Menu">{[['/shop', 'Shop all'], ['/shop/plates', 'Plates'], ['/shop/teacups', 'Teacups'], ['/shop/christmas', 'Christmas'], ['/design-your-own', 'Design your own'], ['/about', 'About']].map(([h, l], i) => <Link key={h} to={h} style={{ ['--i' as string]: i }} onClick={closeAll}>{l}</Link>)}</nav>
      <div className="sub"><Link to="/shop/new" onClick={closeAll}>New arrivals</Link><Link to="/shop/sale" onClick={closeAll}>Sale</Link><Link to="/wishlist" onClick={closeAll}>Wishlist</Link><Link to="/cart" onClick={closeAll}>Cart</Link></div>
      <Switch />
    </div>
    <main id="v"><Outlet /></main>
    <footer><div className="in fw">
      <div><Raw html={stamp()} /><p>A little sweary and a little skeety. Upcycled and repurposed vintage china dishes.</p></div>
      <div><h4>Shop</h4><Link to="/shop">All dishes</Link><Link to="/shop/plates">Plates</Link><Link to="/shop/teacups">Teacups</Link><Link to="/shop/christmas">Christmas</Link><Link to="/shop/sale">Sale</Link></div>
      <div><h4>Help</h4><Link to="/design-your-own">Design your own</Link><Link to="/about">About us</Link><Link to="/shipping">Shipping</Link><Link to="/returns">Returns</Link><Link to="/privacy">Privacy</Link><Link to="/contact">Contact</Link></div>
      <div><h4>Follow</h4><a href={FB} target="_blank" rel="noopener">Facebook</a><a href={ETSY} target="_blank" rel="noopener">Etsy</a></div>
    </div><div className="in fb"><span>&copy; {new Date().getFullYear()} Filthy Dishes</span><span>Inappropriate vintage china</span></div></footer>
    <div className={'toast' + (toast ? ' on' : '')} id="toast" role="status" aria-live="polite">{toast && <><span>{toast.msg}</span>{toast.href && <Link to={toast.href}>{toast.label}</Link>}</>}</div>
  </>;
}
export { FB, ETSY };
