// Shared by the store, the admin and the Worker. Values copied from the approved design.
export type Kind = 'plate' | 'cup';
export const PATTERNS = { rose: 'Roses', blue: 'Forget-me-nots', poin: 'Poinsettia', holly: 'Holly', oak: 'Autumn leaves' } as const;
export type Pattern = keyof typeof PATTERNS;
export const INKS = { black: '#1d1a1a', red: '#b3182a', brown: '#5a3010', blue: '#2c5aa0' } as const;
export type Ink = keyof typeof INKS;

export interface Product {
  id: string;
  slug: string;
  words: string;
  kind: Kind;
  pattern: Pattern;
  ink: Ink;
  tagline: string;
  description: string;
  price: number;          // cents, regular price
  salePrice: number | null; // cents, when on sale
  photos: string[];       // URLs; [0] main, [1] hover
  christmas: boolean;
  featured: boolean;
  isNew: boolean;
  sold: boolean;
  held: boolean;          // someone is checking out with it right now
  addedAt: number;
}

export interface ShippingRate { id: string; label: string; cents: number; provinces: string[]; freeOverCents?: number | null }

export interface StoreConfig {
  launched: boolean;
  customPrices: { plate: number | null; cup: number | null };
  shippingRates: ShippingRate[];
  taxEnabled: boolean;
  stripeReady: boolean;
}

export type CartLine =
  | { type: 'dish'; id: string }
  | { type: 'custom'; key: string; kind: Kind; words: string; pattern: Pattern; ink: Ink; note: string };

export const PROVINCES = ['Newfoundland and Labrador', 'Prince Edward Island', 'Nova Scotia', 'New Brunswick', 'Quebec', 'Ontario', 'Manitoba', 'Saskatchewan', 'Alberta', 'British Columbia', 'Yukon', 'Northwest Territories', 'Nunavut'];
export const PROVINCE_CODES: Record<string, string> = { 'Newfoundland and Labrador': 'NL', 'Prince Edward Island': 'PE', 'Nova Scotia': 'NS', 'New Brunswick': 'NB', Quebec: 'QC', Ontario: 'ON', Manitoba: 'MB', Saskatchewan: 'SK', Alberta: 'AB', 'British Columbia': 'BC', Yukon: 'YT', 'Northwest Territories': 'NT', Nunavut: 'NU' };

// Swear words, exactly as in the design. Hidden by keeping the first letter and starring the rest.
export const BAD = /[a-z]*(?:fuck|shit)[a-z]*|\b(?:cunt|bitch|bastard|arse|arsehole|ass|asshole|damn|piss|prick|dick|tit|twat|bollocks)(?:s|es|ed|y)?\b/gi;
export const clean = (w: string) => w.replace(BAD, m => m[0] + '*'.repeat(m.length - 1));
export const isRude = (w: string) => clean(w) !== w;

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 60) || 'dish';

export const money = (cents: number | null | undefined) => '$' + ((cents || 0) / 100).toFixed(2).replace(/\.00$/, '');
export const nowPrice = (p: Pick<Product, 'price' | 'salePrice'>) => (p.salePrice && p.salePrice < p.price ? p.salePrice : p.price);
export const onSale = (p: Pick<Product, 'price' | 'salePrice'>) => !!p.salePrice && p.salePrice < p.price;

export const WORDS_MAX = 48;
export const CUSTOM_WORDS_MAX = 40;
export const NOTE_MAX = 300;
export const MAX_PHOTOS = 5;
