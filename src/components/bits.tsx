import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { fit, studio, life, AR, type ArtDish } from '../lib/art';
import { isRude, money, nowPrice, onSale, PATTERNS, type Product } from '../../shared/catalog';
import { useStore } from '../store';

/** Injects drawing markup (from lib/art) and fits the lettering, as the design's fit() did. */
export function Art({ html, className, style }: { html: string; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = ref.current; fit(el); document.fonts?.ready.then(() => fit(el)); }, [html]);
  return <div ref={ref} className={className} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
}
export const Raw = ({ html }: { html: string }) => <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
export const Arrow = () => <Raw html={AR} />;

export const Photo = ({ src, words }: { src: string; words: string }) => <img className={'ph' + (isRude(words) ? ' rude' : '')} src={src} alt="" loading="lazy" decoding="async" />;

const art = (p: Pick<Product, 'kind' | 'words' | 'pattern' | 'ink'>): ArtDish => ({ kind: p.kind, words: p.words, pattern: p.pattern, ink: p.ink });

/** Photo 1 is the main image; the drawing is only the fallback. */
export function Img1({ p, className }: { p: Product; className?: string }) {
  const html = useMemo(() => (p.photos[0] ? '' : studio(art(p))), [p.photos[0], p.kind, p.words, p.pattern, p.ink]);
  return p.photos[0] ? <div className={className}><Photo src={p.photos[0]} words={p.words} /></div> : <Art className={className} html={html} />;
}
/** Photo 2 is the hover image on cards. */
export function Img2({ p, className }: { p: Product; className?: string }) {
  const src = p.photos[1] || p.photos[0];
  const html = useMemo(() => (src ? '' : life(art(p))), [src, p.kind, p.words, p.pattern, p.ink]);
  return src ? <div className={className}><Photo src={src} words={p.words} /></div> : <Art className={className} html={html} />;
}

export const W = ({ w }: { w: string }) => { const { say } = useStore(); return <span data-w={w}>{say(w)}</span>; };

export const HEART = <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.500" aria-hidden="true"><path d="M12 20s-7.500-4.600-9.200-9.300C1.600 7.300 3.700 4 7.100 4c2 0 3.300 1.100 4.900 3 1.600-1.900 2.900-3 4.900-3 3.400 0 5.500 3.300 4.300 6.700C19.500 15.400 12 20 12 20z" /></svg>;

export const catOf = (d: Pick<Product, 'christmas' | 'kind'>) => (d.christmas ? 'Christmas' : d.kind == 'cup' ? 'Teacups' : 'Plates');
export const catK = (d: Pick<Product, 'christmas' | 'kind'>) => (d.christmas ? 'christmas' : d.kind == 'cup' ? 'teacups' : 'plates');
export const patn = (pattern: string) => (PATTERNS as Record<string, string>)[pattern] || PATTERNS.rose;
export const kindN = (k: string) => (k == 'cup' ? 'Teacup and saucer' : 'Plate');

export const PriceTxt = ({ d }: { d: Product }) => <>{money(nowPrice(d))}{onSale(d) && <> <s>{money(d.price)}</s></>}</>;

const badge = (d: Product) =>
  d.sold ? <span className="bdg o">Sold</span> : onSale(d) ? <span className="bdg s">Sale</span> : d.featured ? <span className="bdg">Featured</span> : d.isNew ? <span className="bdg n">New</span> : null;

/** Dish flies to the cart icon, as in the design. */
export function fly(src: Element | null) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const g = src?.querySelector('svg.scn,img'), C = document.getElementById('cb');
  if (!C) return;
  const hop = () => { C.classList.remove('hop'); void C.offsetWidth; C.classList.add('hop'); };
  if (!g || still || document.getElementById('hd')?.classList.contains('hid')) return hop();
  const a = g.getBoundingClientRect(), b = C.getBoundingClientRect(), s = Math.min(a.width, a.height) * .8, w = document.createElement('div');
  w.className = 'fly'; w.style.cssText = `left:${a.left + a.width / 2 - s / 2}px;top:${a.top + a.height / 2 - s / 2}px;width:${s}px;height:${s}px`;
  w.append(g.cloneNode(true)); document.body.append(w);
  const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
  w.animate([{ transform: 'none' }, { transform: `translate(${x * .45}px,${y * .45 - 70}px) rotate(160deg) scale(.5)`, offset: .5 }, { transform: `translate(${x}px,${y}px) rotate(380deg) scale(.06)`, opacity: .7 }], { duration: 800, easing: 'cubic-bezier(.45,0,.3,1)' }).onfinish = () => { w.remove(); hop(); };
}

export function WishBtn({ d, className = 'wl', children }: { d: Product; className?: string; children?: ReactNode }) {
  const { wished, setWish, showToast } = useStore();
  const on = wished(d.id);
  return <button className={className} aria-pressed={on} aria-label="Save to wishlist" onClick={() => { setWish(d.id, !on); showToast(!on ? 'Saved to your wishlist' : 'Removed from your wishlist', !on ? '/wishlist' : undefined, !on ? 'View wishlist' : undefined); }}>{children ?? HEART}</button>;
}

export const addLbl = (d: Product, inCart: boolean) => (d.sold ? 'Sold' : inCart ? 'In your cart' : d.held ? 'On hold' : 'Add to cart');

export function Card({ d, i = 0 }: { d: Product; i?: number }) {
  const { inCart, addDish } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const has = inCart(d.id);
  return (
    <article className="pc rv" style={{ ['--d' as string]: `${(i % 4) * .08}s` }}>
      <div className="cw" ref={ref}>
        <Link className="ci" to={`/product/${d.slug}`} tabIndex={-1} aria-hidden="true"><Img1 p={d} className="a" /><Img2 p={d} className="b" /></Link>
        {badge(d)}
        <WishBtn d={d} />
        {!d.sold && <button className="qa" disabled={has || d.held} onClick={() => { addDish(d); fly(ref.current); }}>{addLbl(d, has)}</button>}
      </div>
      <div className="pi"><p className="eb">{catOf(d)}</p><h3><Link to={`/product/${d.slug}`}><W w={d.words} /></Link></h3><p className="tg">{d.tagline}</p><p className="pr"><PriceTxt d={d} /><span>Vintage china</span></p></div>
    </article>
  );
}

export const Empty = ({ t, p, children }: { t: string; p: string; children: ReactNode }) => <div className="emp"><h2>{t}</h2><p>{p}</p><div>{children}</div></div>;
export const sortSold = (a: Product, b: Product) => +a.sold - +b.sold;
