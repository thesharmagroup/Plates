import type { ShippingRate } from '../../shared/catalog';
// Same rule as the server (worker/checkout.ts shippingFor); the server recomputes it at payment.
export const shippingOptions = (rates: ShippingRate[], province: string, subtotal: number) =>
  rates.filter(r => !r.provinces?.length || r.provinces.includes(province)).map(r => ({ ...r, cents: r.freeOverCents && subtotal >= r.freeOverCents ? 0 : r.cents }));
