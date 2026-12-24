import { clean, nowPrice, onSale, type Product } from '../../shared/catalog';
import { catOf, kindN, patn } from '../components/bits';

export const COL: Record<string, { name: string; blurb: string; test: (d: Product) => boolean }> = {
  plates: { name: 'Plates', blurb: 'Dinner plates with florals, gold rims and opinions.', test: d => d.kind != 'cup' },
  teacups: { name: 'Teacups', blurb: 'Cup and saucer sets for tea, coffee or something stronger.', test: d => d.kind == 'cup' },
  christmas: { name: 'Christmas', blurb: 'Poinsettias, holly and what everyone at the table is really thinking.', test: d => d.christmas },
  new: { name: 'New arrivals', blurb: 'Fresh off the work table.', test: d => d.isNew },
  sale: { name: 'Sale', blurb: 'Same filthy mouths, smaller prices.', test: d => onSale(d) },
};

export const SORTS: Record<string, [string, (a: Product, b: Product) => number]> = {
  featured: ['Featured', (a, b) => (+b.featured - +a.featured) || (b.addedAt - a.addedAt)],
  new: ['Newest', (a, b) => b.addedAt - a.addedAt],
  lo: ['Price, low to high', (a, b) => nowPrice(a) - nowPrice(b)],
  hi: ['Price, high to low', (a, b) => nowPrice(b) - nowPrice(a)],
  az: ['Name, A to Z', (a, b) => clean(a.words).localeCompare(clean(b.words))],
};

export const matchQuery = (d: Product, q: string) =>
  q.toLowerCase().split(/\s+/).filter(Boolean).every(w => (d.words + ' ' + d.tagline + ' ' + patn(d.pattern) + ' ' + catOf(d) + ' ' + kindN(d.kind)).toLowerCase().includes(w));
