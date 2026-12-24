import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CartLine, Product, StoreConfig } from '../shared/catalog';
import { clean, nowPrice } from '../shared/catalog';
import { api } from './lib/api';

const ld = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const sv = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

interface Toast { msg: string; href?: string; label?: string; n: number }
interface Store {
  products: Product[] | null; config: StoreConfig | null; refresh: () => void;
  cart: CartLine[]; setCart: (c: CartLine[]) => void; wish: string[];
  inCart: (id: string) => boolean; addDish: (p: Product) => void; addCustom: (l: Omit<Extract<CartLine, { type: 'custom' }>, 'type' | 'key'>) => void;
  remove: (key: string) => void; setWish: (id: string, on: boolean) => void; wished: (id: string) => boolean;
  polite: boolean; setPolite: (on: boolean) => void; say: (w: string) => string;
  toast: Toast | null; showToast: (msg: string, href?: string, label?: string) => void;
  byId: (id: string) => Product | undefined;
  cartRows: () => { key: string; line: CartLine; product?: Product; price: number | null }[];
}
const Ctx = createContext<Store>(null as never);
export const useStore = () => useContext(Ctx);
export const lineKey = (l: CartLine) => (l.type === 'dish' ? l.id : l.key);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [cart, setCartS] = useState<CartLine[]>(() => ld('fd-cart', []));
  const [wish, setWishS] = useState<string[]>(() => ld('fd-wish', []));
  const [polite, setPoliteS] = useState<boolean>(() => ld('fd-polite', true));
  const [toast, setToast] = useState<Toast | null>(null);
  const tt = useRef<number>(0);

  const refresh = useCallback(() => {
    api<Product[]>('/api/products').then(setProducts).catch(() => setProducts(p => p ?? []));
    api<StoreConfig>('/api/config').then(setConfig).catch(() => {});
  }, []);
  useEffect(() => { refresh(); const f = () => document.visibilityState === 'visible' && refresh(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [refresh]);

  // Drop sold or deleted dishes from the cart once the live list arrives.
  useEffect(() => {
    if (!products) return;
    setCartS(c => { const n = c.filter(l => l.type !== 'dish' || products.some(p => p.id === l.id && !p.sold)); if (n.length !== c.length) sv('fd-cart', n); return n.length !== c.length ? n : c; });
  }, [products]);

  const setCart = useCallback((c: CartLine[]) => { setCartS(c); sv('fd-cart', c); }, []);
  const showToast = useCallback((msg: string, href?: string, label?: string) => {
    setToast({ msg, href, label, n: Date.now() }); clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(null), 3200);
  }, []);
  const byId = useCallback((id: string) => products?.find(p => p.id === id), [products]);

  const value = useMemo<Store>(() => ({
    products, config, refresh, cart, setCart, wish, toast, showToast, byId, polite,
    inCart: id => cart.some(l => l.type === 'dish' && l.id === id),
    addDish: p => { if (p.sold || cart.some(l => l.type === 'dish' && l.id === p.id)) return; setCart([...cart, { type: 'dish', id: p.id }]); showToast('Added to your cart', '/cart', 'View cart'); },
    addCustom: l => { setCart([...cart, { ...l, type: 'custom', key: 'c' + Date.now() }]); showToast('Added to your cart', '/cart', 'View cart'); },
    remove: key => setCart(cart.filter(l => lineKey(l) !== key)),
    setWish: (id, on) => { const n = on ? [...new Set([...wish, id])] : wish.filter(x => x !== id); setWishS(n); sv('fd-wish', n); },
    wished: id => wish.includes(id),
    setPolite: on => { setPoliteS(on); sv('fd-polite', on); },
    say: w => (polite ? clean(w) : w),
    cartRows: () => cart.map(line => {
      if (line.type === 'dish') { const product = products?.find(p => p.id === line.id); return { key: line.id, line, product, price: product ? nowPrice(product) : null }; }
      return { key: line.key, line, price: config?.customPrices[line.kind] ?? null };
    }),
  }), [products, config, refresh, cart, setCart, wish, toast, showToast, byId, polite]);

  useEffect(() => { document.body.classList.toggle('polite', polite); }, [polite]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
