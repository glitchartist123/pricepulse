import type { Availability, Offer, Product } from '../src/lib/types';

/**
 * Live price source: Open Prices (Open Food Facts).
 * Public read API, no key, ODbL licence. Prices are crowd-sourced observations
 * with a store, a date and a currency. They are real records, not estimates.
 * Credit is shown in the interface.
 */

const BASE = 'https://prices.openfoodfacts.org/api/v1';
const CACHE_MS = 10 * 60 * 1000;

interface ApiPrice {
  id: number;
  price: number;
  currency: string;
  date: string | null;
  created: string;
  location_id: number;
  product: {
    code: string;
    product_name: string | null;
    brands: string | null;
    quantity: string | null;
    image_url: string | null;
    categories_tags?: string[];
  } | null;
  location: {
    osm_name: string | null;
    osm_brand: string | null;
    osm_address_city: string | null;
    osm_address_country: string | null;
  } | null;
}

export interface LiveSnapshot {
  products: Product[];
  offers: Offer[];
  fetchedAt: string;
  priceCount: number;
  storeCount: number;
  error: string | null;
}

const KNOWN: { match: string; id: string; name: string }[] = [
  { match: 'amazon', id: 'amazon', name: 'Amazon India' },
  { match: 'flipkart', id: 'flipkart', name: 'Flipkart' },
  { match: 'jiomart', id: 'jiomart', name: 'JioMart' },
  { match: 'blinkit', id: 'blinkit', name: 'Blinkit' },
  { match: 'zepto', id: 'zepto', name: 'Zepto' },
  { match: 'instamart', id: 'instamart', name: 'Swiggy Instamart' },
  { match: 'swiggy', id: 'instamart', name: 'Swiggy Instamart' },
  { match: 'bigbasket', id: 'bigbasket', name: 'BigBasket' },
  { match: 'dmart', id: 'dmart', name: 'DMart' },
  { match: 'reliance', id: 'reliance', name: 'Reliance' },
  { match: 'more supermarket', id: 'more', name: 'More Supermarket' },
  { match: 'spencer', id: 'spencers', name: 'Spencers' },
];

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);

const NOT_A_SHOP =
  /station|post office|emergency|mall|hospital|school|college|temple|airport|railway|beach|park|office|junction|chowk|circle|bus stop|metro|hostel|stadium|campus|petrol|fuel/i;

const storeOf = (p: ApiPrice): { id: string; name: string; unnamed: boolean } => {
  const brand = (p.location?.osm_brand || '').trim();
  const place = (p.location?.osm_name || '').trim();
  const raw = brand || place;
  if (raw) {
    const hit = KNOWN.find((k) => raw.toLowerCase().includes(k.match));
    if (hit) return { id: hit.id, name: hit.name, unnamed: false };
    // A station, a hospital or a mall is not a shop the shopper can order from.
    if (!brand && NOT_A_SHOP.test(place)) return { id: `store:loc-${p.location_id}`, name: place, unnamed: true };
    return { id: `store:${slug(raw)}`, name: raw, unnamed: false };
  }
  // A place with no shop name is not a brand the shopper can order from.
  const city = p.location?.osm_address_city?.trim();
  return {
    id: `store:loc-${p.location_id}`,
    name: city ? `Unnamed store, ${city}` : `Unnamed store #${p.location_id}`,
    unnamed: true,
  };
};

/* ------------------------- product photos ------------------------- */

const IMAGE_CACHE = new Map<string, string | null>();
const OFF_HEADERS = { Accept: 'application/json', 'User-Agent': 'PricePulse/1.0 (price comparison)' };

/** Ask Open Food Facts for the barcode's front photo when the price record has none. */
async function fetchImage(code: string): Promise<string | null> {
  if (IMAGE_CACHE.has(code)) return IMAGE_CACHE.get(code) ?? null;
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=image_front_small_url`,
      { headers: OFF_HEADERS },
    );
    const body = res.ok ? ((await res.json()) as { product?: { image_front_small_url?: string } }) : null;
    const url = body?.product?.image_front_small_url ?? null;
    IMAGE_CACHE.set(code, url);
    return url;
  } catch {
    return null;
  }
}

/** Give every product a real photo when one exists. Barcodes are cached, so this runs once. */
async function fillImages(products: Product[]): Promise<void> {
  const missing = products.filter((p) => !p.imageUrl && p.attributes.Barcode).slice(0, 30);
  for (let i = 0; i < missing.length; i += 6) {
    await Promise.all(
      missing.slice(i, i + 6).map(async (p) => {
        const url = await fetchImage(p.attributes.Barcode!);
        if (url) p.imageUrl = url;
      }),
    );
  }
}

const categoryOf = (tags: string[] | undefined): string => {
  const t = (tags ?? []).join(' ');
  if (/dairy|milk|cheese|yogurt/.test(t)) return 'Dairy';
  if (/snack|chips|biscuit|namkeen/.test(t)) return 'Snacks';
  if (/beverage|drink|water|juice|soda/.test(t)) return 'Beverages';
  if (/vegetable|fruit|fresh/.test(t)) return 'Fruits & Vegetables';
  if (/cereal|pasta|rice|flour|noodle/.test(t)) return 'Groceries';
  if (/clean|detergent|household/.test(t)) return 'Household Essentials';
  if (/cosmetic|hygiene|personal/.test(t)) return 'Personal Care';
  return 'Groceries';
};

const fetchPage = async (page: number): Promise<ApiPrice[]> => {
  const url = `${BASE}/prices?currency=INR&size=100&page=${page}&order_by=-date`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Open Prices responded ${res.status}`);
  const json = (await res.json()) as { items?: ApiPrice[] };
  return json.items ?? [];
};

let cache: { at: number; data: LiveSnapshot } | null = null;

export async function loadLive(): Promise<LiveSnapshot> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;

  try {
    const pages = await Promise.all([1, 2, 3].map(fetchPage));
    // Keep only shops that carry a real name, so the shopper sees a brand, not an address.
    const rows = pages
      .flat()
      .filter((p) => p.product?.code && p.product.product_name && p.price > 0 && !storeOf(p).unnamed);

    const byProduct = new Map<string, ApiPrice[]>();
    for (const row of rows) {
      const code = row.product!.code;
      const list = byProduct.get(code) ?? [];
      list.push(row);
      byProduct.set(code, list);
    }

    const products: Product[] = [];
    const offers: Offer[] = [];
    const stores = new Set<string>();

    for (const [code, list] of byProduct) {
      const first = list[0];
      const name = (first.product!.product_name ?? '').trim();
      const brand = (first.product!.brands ?? '').split(',')[0].trim() || 'Unbranded';
      const quantity = first.product!.quantity ?? '';
      const category = categoryOf(first.product!.categories_tags);
      const id = `live-${code}`;

      products.push({
        id,
        name,
        brand,
        variant: quantity || 'Standard pack',
        category,
        mode: 'quick',
        unit: quantity || undefined,
        attributes: {
          Brand: brand,
          ...(quantity ? { Quantity: quantity } : {}),
          Barcode: code,
          Stores: String(new Set(list.map((l) => storeOf(l).id)).size),
        },
        tags: [name, brand, category].join(' ').toLowerCase().split(/\s+/).filter(Boolean),
        matchKey: `live|${code}`,
        imageUrl: first.product!.image_url ?? undefined,
        source: 'open-prices',
      });

      // One offer per store: the most recent observation at that store.
      const latestByStore = new Map<string, ApiPrice>();
      for (const row of list) {
        const sid = storeOf(row).id;
        const prev = latestByStore.get(sid);
        const stamp = (r: ApiPrice) => r.date ?? r.created;
        if (!prev || stamp(row) > stamp(prev)) latestByStore.set(sid, row);
      }

      for (const row of latestByStore.values()) {
        const store = storeOf(row);
        stores.add(store.id);
        const availability: Availability = 'unknown';
        offers.push({
          id: `op-${row.id}`,
          productId: id,
          retailerId: store.id,
          retailerName: store.name,
          price: row.price,
          mrp: null,
          discountPct: null,
          deliveryFee: null,
          platformFee: null,
          total: row.price,
          availability,
          etaMinutes: null,
          url: `https://world.openfoodfacts.org/product/${code}`,
          provenance: 'observed',
          retrievedAt: row.created,
          observedOn: row.date ?? row.created.slice(0, 10),
          note: `Observed price at ${store.name}${row.location?.osm_address_city ? `, ${row.location.osm_address_city}` : ''} on ${row.date ?? 'an unrecorded date'}. Delivery and platform fees are not part of this record.`,
        });
      }
    }

    await fillImages(products);

    const data: LiveSnapshot = {
      products,
      offers,
      fetchedAt: new Date().toISOString(),
      priceCount: rows.length,
      storeCount: stores.size,
      error: null,
    };
    cache = { at: Date.now(), data };
    return data;
  } catch (err) {
    const data: LiveSnapshot = {
      products: [],
      offers: [],
      fetchedAt: new Date().toISOString(),
      priceCount: 0,
      storeCount: 0,
      error: err instanceof Error ? err.message : 'Live price source unavailable.',
    };
    cache = { at: Date.now(), data };
    return data;
  }
}

export const liveHistory = (offers: Offer[]) =>
  offers
    .filter((o) => o.price !== null)
    .map((o) => ({ t: o.observedOn ?? o.retrievedAt, price: o.price!, retailerId: o.retailerId }))
    .sort((a, b) => a.t.localeCompare(b.t));
