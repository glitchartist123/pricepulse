import type {
  Availability,
  BasketItem,
  BasketLine,
  HistorySeries,
  Mode,
  Offer,
  OptimiseResponse,
  Priority,
  Product,
  ProductResult,
  ProviderReport,
  SearchResponse,
  SplitPlan,
  StorePlan,
  StorePlanLine,
} from '../src/lib/types';
import { PRODUCTS as DEMO_PRODUCTS, RETAILERS, SAMPLE_HISTORY, SAMPLE_OFFERS } from './catalog.js';
import { loadLive, liveHistory, type LiveSnapshot } from './live.js';
import { demoEnabled } from './config.js';
import { listIntegrations } from './adapters.js';
import { parseBudget } from '../src/lib/format.js';

const STOP = new Set(['the', 'a', 'an', 'for', 'of', 'in', 'on', 'and', 'best', 'cheap', 'cheapest', 'price', 'prices', 'find', 'show', 'me', 'under', 'below', 'within', 'buy', 'get']);

const norm = (s: string) => s.toLowerCase().replace(/[₹,]/g, ' ').replace(/\s+/g, ' ').trim();
const tokens = (s: string) =>
  norm(s)
    .split(/[^a-z0-9.]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP.has(t) && !/^\d+$/.test(t));

const stripBudget = (q: string) =>
  q.replace(/(?:under|below|within|upto|up to|less than|budget of|budget)\s*(?:rs\.?|inr|₹)?\s*[\d,.]+\s*(?:k|thousand|lakh)?/gi, ' ');

const matches = (p: Product, q: string): number => {
  const hay = `${p.name} ${p.brand} ${p.variant} ${p.category} ${p.tags.join(' ')} ${Object.values(p.attributes).join(' ')}`.toLowerCase();
  const ts = tokens(q);
  if (!ts.length) return 0;
  let score = 0;
  for (const t of ts) {
    if (hay.includes(t)) score += 3;
    else if (t.length > 3 && hay.includes(t.slice(0, 4))) score += 1;
  }
  const strong = tokens(p.name).filter((t) => ts.includes(t)).length;
  return score + strong;
};

const inStock = (o: Offer) => o.price !== null && o.availability !== 'out_of_stock';
const totalOf = (o: Offer) => o.total ?? o.price;

export interface Catalogue {
  products: Product[];
  offers: Offer[];
  demo: boolean;
  live: LiveSnapshot;
}

export async function catalogue(includeDemo: boolean): Promise<Catalogue> {
  const live = await loadLive();
  const products = [...live.products];
  const offers = [...live.offers];
  if (includeDemo) {
    products.push(...DEMO_PRODUCTS);
    offers.push(...SAMPLE_OFFERS);
  }
  return { products, offers, demo: includeDemo, live };
}

const cheapestFirst = (a: Offer, b: Offer) => {
  const av = inStock(a) ? 0 : 1;
  const bv = inStock(b) ? 0 : 1;
  if (av !== bv) return av - bv;
  return (totalOf(a) ?? Infinity) - (totalOf(b) ?? Infinity);
};

export const resultFor = (p: Product, offers: Offer[]): ProductResult => {
  const usable = offers.filter(inStock).filter((o) => totalOf(o) !== null);
  const totals = usable.map((o) => totalOf(o)!);
  const sorted = [...usable].sort((a, b) => totalOf(a)! - totalOf(b)!);
  return {
    product: p,
    // Always cheapest first, so no view can name a store that is not the lowest price.
    offers: [...offers].sort(cheapestFirst),
    best: sorted[0] ?? null,
    lowestTotal: totals.length ? Math.min(...totals) : null,
    highestTotal: totals.length ? Math.max(...totals) : null,
  };
};

export type SortKey = 'lowest' | 'discount' | 'fastest' | 'value';

const etaOr = (o: Offer | null, fallback = 100000) => (o?.etaMinutes ?? fallback);

export async function search(opts: {
  q: string;
  mode: Mode;
  sort?: SortKey;
  budget?: number | null;
  includeDemo?: boolean;
}): Promise<SearchResponse> {
  const { q, mode, sort = 'lowest' } = opts;
  const includeDemo = opts.includeDemo ?? demoEnabled();
  const cat = await catalogue(includeDemo);
  const notices: string[] = [];
  const providers: ProviderReport[] = [];

  for (const i of listIntegrations().filter((x) => x.mode === mode)) {
    providers.push({
      retailerId: i.retailerId,
      retailerName: i.retailerName,
      status: i.status,
      offers: 0,
      error: i.status === 'connected' ? 'No live request made in this session.' : undefined,
    });
  }

  if (cat.live.error) {
    notices.push(`The live price source could not be reached (${cat.live.error}). No prices are shown in its place.`);
  } else if (mode === 'quick') {
    providers.push({
      retailerId: 'open-prices',
      retailerName: 'Open Prices (Open Food Facts)',
      status: 'connected',
      offers: cat.live.offers.length,
    });
    notices.push(
      `Live source: Open Prices, a licensed open dataset of observed store prices. ${cat.live.priceCount} Indian price records from ${cat.live.storeCount} stores, fetched ${new Date(cat.live.fetchedAt).toLocaleString('en-IN')}.`,
    );
  }

  if (includeDemo) {
    providers.push({ retailerId: 'sample', retailerName: 'PricePulse demo catalogue', status: 'connected', offers: 0 });
    notices.push('Demo catalogue is on. Its prices are labelled sample data and are not real prices.');
  }

  const cleaned = stripBudget(q);
  const budget = opts.budget ?? parseBudget(q);

  const byProduct = new Map<string, Offer[]>();
  for (const o of cat.offers) {
    const list = byProduct.get(o.productId) ?? [];
    list.push(o);
    byProduct.set(o.productId, list);
  }

  let candidates = cat.products
    .filter((p) => p.mode === mode)
    .map((p) => ({ p, score: q.trim() ? matches(p, cleaned) : 1 }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 60)
    .map((x) => ({ result: resultFor(x.p, byProduct.get(x.p.id) ?? []), score: x.score }));

  if (budget !== null) {
    candidates = candidates.filter((c) => c.result.lowestTotal !== null && c.result.lowestTotal <= budget);
  }

  const priceOf = (r: ProductResult) => r.lowestTotal ?? Infinity;
  const valueScore = (r: ProductResult) => {
    const min = priceOf(r);
    const max = r.highestTotal ?? min;
    return (Number.isFinite(min) ? min : 1e9) / Math.max(1, max) + 0.15 * (etaOr(r.best) / 3000);
  };

  const topScore = Math.max(1, ...candidates.map((c) => c.score));
  const tierOf = (c: { score: number }) => (q.trim() && c.score < topScore * 0.7 ? 1 : 0);
  const compare = (a: ProductResult, b: ProductResult) => {
    if (sort === 'discount') return (b.best?.discountPct ?? -1) - (a.best?.discountPct ?? -1);
    if (sort === 'fastest') return etaOr(a.best) - etaOr(b.best);
    if (sort === 'value') return valueScore(a) - valueScore(b);
    return priceOf(a) - priceOf(b);
  };

  const sorted = [...candidates]
    .sort((a, b) => tierOf(a) - tierOf(b) || compare(a.result, b.result))
    .map((c) => c.result);

  providers.forEach((p) => {
    if (p.retailerId === 'open-prices' || p.retailerId === 'sample') return;
    p.offers = cat.offers.filter((o) => o.retailerId === p.retailerId && sorted.some((r) => r.product.id === o.productId)).length;
  });
  const sample = providers.find((p) => p.retailerId === 'sample');
  if (sample) sample.offers = sorted.reduce((n, r) => n + r.offers.filter((o) => o.provenance === 'sample').length, 0);

  if (mode === 'ecommerce' && !includeDemo) {
    notices.push('No e-commerce retailer is connected. Amazon, Flipkart, Croma, Reliance Digital, Myntra and AJIO need approved partner access before any price can be shown.');
  }

  return {
    query: q,
    mode,
    results: sorted,
    providers,
    demoMode: includeDemo,
    liveMode: !cat.live.error && cat.live.offers.length > 0,
    incomplete: listIntegrations().some((i) => i.mode === mode && i.status !== 'connected'),
    notices,
    generatedAt: new Date().toISOString(),
    totalProducts: sorted.length,
  };
}

export async function productDetail(id: string, includeDemo = demoEnabled()): Promise<{ result: ProductResult; history: HistorySeries } | null> {
  const cat = await catalogue(includeDemo);
  const p = cat.products.find((x) => x.id === id);
  if (!p) return null;
  const offers = cat.offers.filter((o) => o.productId === id);
  const isLive = p.source === 'open-prices';
  const points = isLive ? liveHistory(offers) : (SAMPLE_HISTORY[id] ?? []).map((pt) => ({ ...pt, retailerId: 'sample' }));
  const history: HistorySeries = {
    productId: id,
    source: isLive ? 'observed' : 'sample',
    points,
    note: isLive
      ? 'Observed prices from Open Prices (Open Food Facts), ordered by the date the price was recorded at the store. Each point is a real record, not an estimate.'
      : 'Illustrative sample series from the demo catalogue. It is not market history.',
  };
  return { result: resultFor(p, offers), history };
}

export const suggest = (): string[] => ['Milk', 'Maggi', 'Bread', 'Eggs', 'Atta', 'Chips', 'Curd', 'Coca-Cola'];

/* ------------------------------ basket engine ------------------------------ */

interface RetailerMeta {
  id: string;
  name: string;
  deliveryFee: number;
  freeAbove: number;
  platformFee: number;
  feesKnown: boolean;
}

const metaFor = (offers: Offer[]): Map<string, RetailerMeta> => {
  const map = new Map<string, RetailerMeta>();
  for (const o of offers) {
    if (map.has(o.retailerId)) continue;
    const known = RETAILERS.find((r) => r.id === o.retailerId);
    map.set(o.retailerId, known
      ? { id: known.id, name: known.name, deliveryFee: known.deliveryFee, freeAbove: known.freeAbove, platformFee: known.platformFee, feesKnown: true }
      : { id: o.retailerId, name: o.retailerName, deliveryFee: 0, freeAbove: 0, platformFee: 0, feesKnown: false });
  }
  return map;
};

interface LineOffer {
  offer: Offer;
  qty: number;
  product: Product;
}

function buildPlan(meta: RetailerMeta, lines: LineOffer[]): StorePlan | null {
  if (!lines.length) return null;
  const planLines: StorePlanLine[] = lines.map(({ offer, qty, product }) => {
    return {
      productId: product.id,
      name: product.name,
      variant: product.variant,
      qty,
      unitPrice: offer.price!,
      lineTotal: offer.price! * qty,
      availability: offer.availability,
      url: offer.url,
      provenance: offer.provenance,
    };
  });
  const subtotal = planLines.reduce((s, l) => s + l.lineTotal, 0);
  const delivery = meta.feesKnown && !(meta.freeAbove > 0 && subtotal >= meta.freeAbove) ? meta.deliveryFee : 0;
  const platform = meta.feesKnown ? meta.platformFee : 0;
  const etas = lines.map((l) => l.offer.etaMinutes).filter((x): x is number => x !== null);
  return {
    retailerId: meta.id,
    retailerName: meta.name,
    lines: planLines,
    subtotal,
    deliveryFee: delivery,
    platformFee: platform,
    total: subtotal + delivery + platform,
    etaMinutes: etas.length === lines.length ? Math.max(...etas) : null,
    orders: 1,
    provenance: lines.every((l) => l.offer.provenance === 'sample') ? 'sample' : lines.every((l) => l.offer.provenance === 'live') ? 'live' : 'observed',
    complete: true,
    missing: [],
    feesKnown: meta.feesKnown,
  };
}

export async function optimise(opts: {
  items: BasketItem[];
  mode: Mode;
  priority?: Priority;
  budget?: number | null;
  includeDemo?: boolean;
}): Promise<OptimiseResponse> {
  const priority: Priority = opts.priority ?? 'balanced';
  const includeDemo = opts.includeDemo ?? demoEnabled();
  const notices: string[] = [];
  const cat = await catalogue(includeDemo);
  const items = opts.items.filter((i) => i.qty > 0).slice(0, 30);
  const lines: BasketLine[] = [];

  for (const item of items) {
    const p = cat.products.find((x) => x.id === item.productId);
    if (!p) {
      notices.push('A basket item is not in the current data source and was ignored.');
      continue;
    }
    lines.push({ productId: p.id, product: p, qty: Math.min(20, Math.max(1, Math.round(item.qty))), offers: cat.offers.filter((o) => o.productId === p.id).sort(cheapestFirst) });
  }

  const empty: OptimiseResponse = {
    items: [], lines: [], oneStore: null, oneStoreOptions: [], split: null,
    recommended: { kind: 'none', reason: 'Add at least one product to the basket.', total: null, plan: null },
    priority, budget: opts.budget ?? null, withinBudget: null, notices,
    demoMode: includeDemo, generatedAt: new Date().toISOString(),
  };
  if (!lines.length) return empty;

  // Use the items the shopper added. A mode switch must never drop them from the basket.
  const inMode = lines.filter((l) => l.product.mode === opts.mode);
  const modeLines = inMode.length ? inMode : lines;

  const meta = metaFor(cat.offers);
  const bestOfferFor = (productId: string, retailerId: string): Offer | null => {
    const list = cat.offers.filter((o) => o.productId === productId && o.retailerId === retailerId && inStock(o));
    return list.length ? list.sort((a, b) => totalOf(a)! - totalOf(b)!)[0] : null;
  };

  const retailerIds = [...new Set(cat.offers.filter((o) => modeLines.some((l) => l.productId === o.productId)).map((o) => o.retailerId))];

  const oneStoreOptions: StorePlan[] = [];
  for (const rid of retailerIds) {
    const lineOffers: LineOffer[] = [];
    let complete = true;
    for (const l of modeLines) {
      const offer = bestOfferFor(l.productId, rid);
      if (!offer) {
        complete = false;
        break;
      }
      lineOffers.push({ offer, qty: l.qty, product: l.product });
    }
    if (!complete) continue;
    const plan = buildPlan(meta.get(rid)!, lineOffers);
    if (plan) oneStoreOptions.push(plan);
  }

  oneStoreOptions.sort((a, b) => a.total - b.total);
  const oneStore = oneStoreOptions[0] ?? null;
  if (!oneStore) {
    notices.push('No single store can fulfil the complete basket with the data available. Choose another mode or remove an item.');
  }

  let split: SplitPlan | null = null;
  if (modeLines.length >= 2 && retailerIds.length >= 2) {
    const n = modeLines.length;
    const subsetPlan = new Map<number, StorePlan>();
    for (let mask = 1; mask < 1 << n; mask++) {
      let best: StorePlan | null = null;
      for (const rid of retailerIds) {
        const lineOffers: LineOffer[] = [];
        let ok = true;
        for (let i = 0; i < n; i++) {
          if (!(mask & (1 << i))) continue;
          const offer = bestOfferFor(modeLines[i].productId, rid);
          if (!offer) {
            ok = false;
            break;
          }
          lineOffers.push({ offer, qty: modeLines[i].qty, product: modeLines[i].product });
        }
        if (!ok) continue;
        const plan = buildPlan(meta.get(rid)!, lineOffers);
        if (plan && (!best || plan.total < best.total)) best = plan;
      }
      if (best) subsetPlan.set(mask, best);
    }

    const full = (1 << n) - 1;
    const cost = new Map<number, { total: number; orders: number; parts: number[] }>();
    cost.set(0, { total: 0, orders: 0, parts: [] });
    for (let mask = 1; mask <= full; mask++) {
      const lowBit = mask & -mask;
      let bestEntry: { total: number; orders: number; parts: number[] } | null = null;
      for (let sub = mask; sub > 0; sub = (sub - 1) & mask) {
        if (!(sub & lowBit)) continue;
        const plan = subsetPlan.get(sub);
        if (!plan) continue;
        const rest = cost.get(mask ^ sub);
        if (!rest) continue;
        const total = plan.total + rest.total;
        const orders = 1 + rest.orders;
        if (!bestEntry || total < bestEntry.total || (total === bestEntry.total && orders < bestEntry.orders)) {
          bestEntry = { total, orders, parts: [sub, ...rest.parts] };
        }
      }
      if (bestEntry) cost.set(mask, bestEntry);
    }

    const entry = cost.get(full);
    if (entry && entry.orders >= 2) {
      const plans = entry.parts.map((m) => subsetPlan.get(m)!).sort((a, b) => b.total - a.total);
      const subtotal = plans.reduce((s, p) => s + p.subtotal, 0);
      const deliveryFee = plans.reduce((s, p) => s + p.deliveryFee, 0);
      const platformFee = plans.reduce((s, p) => s + p.platformFee, 0);
      const total = plans.reduce((s, p) => s + p.total, 0);
      const etas = plans.map((p) => p.etaMinutes).filter((x): x is number => x !== null);
      split = {
        orders: plans,
        subtotal,
        deliveryFee,
        platformFee,
        total,
        etaMinutes: etas.length === plans.length ? Math.max(...etas) : null,
        orderCount: plans.length,
        savingsVsOneStore: oneStore ? Math.max(0, oneStore.total - total) : 0,
        feesKnown: plans.every((p) => p.feesKnown),
      };
    }
  }

  const viableSplit = split && oneStore && split.total < oneStore.total - 0.5 ? split : null;
  const etaFor = (plan: StorePlan | SplitPlan | null) => plan?.etaMinutes ?? 1e6;
  const totalFor = (plan: StorePlan | SplitPlan | null) => plan?.total ?? 1e9;
  const ordersFor = (plan: StorePlan | SplitPlan) => ('orders' in plan && typeof plan.orders === 'number' ? plan.orders : plan.orderCount);

  type Cand = { kind: 'one_store' | 'split'; plan: StorePlan | SplitPlan };
  const candidates: Cand[] = [
    ...(oneStore ? [{ kind: 'one_store' as const, plan: oneStore }] : []),
    ...(viableSplit ? [{ kind: 'split' as const, plan: viableSplit }] : []),
  ];

  let chosen: Cand | null = null;
  let reason = 'No store can fulfil this basket with the data available.';
  if (candidates.length) {
    const minTotal = Math.min(...candidates.map((c) => totalFor(c.plan)));
    const maxTotal = Math.max(...candidates.map((c) => totalFor(c.plan)));
    const minEta = Math.min(...candidates.map((c) => etaFor(c.plan)));
    const maxEta = Math.max(...candidates.map((c) => etaFor(c.plan)));

    const composite = (c: Cand) => {
      const price = maxTotal > minTotal ? (totalFor(c.plan) - minTotal) / (maxTotal - minTotal) : 0;
      const eta = maxEta < 1e6 && maxEta > minEta ? (etaFor(c.plan) - minEta) / (maxEta - minEta) : 0;
      const orders = ordersFor(c.plan) - 1;
      if (priority === 'cheapest') return price * 10 + eta * 0.05 + orders * 0.02;
      if (priority === 'fastest') return eta * 6 + price * 2 + orders * 0.5;
      if (priority === 'convenience') return orders * 3 + price * 1.2 + eta * 0.2;
      return price * 1.6 + eta * 0.5 + orders * 0.9;
    };

    chosen = candidates.reduce((a, b) => (composite(b) < composite(a) ? b : a));
    const saved = oneStore && chosen.kind === 'split' ? Math.max(0, oneStore.total - totalFor(chosen.plan)) : 0;
    const label = priority === 'cheapest' ? 'lowest payable total'
      : priority === 'fastest' ? 'fastest delivery you can get'
      : priority === 'convenience' ? 'fewest orders for a fair price'
      : 'best balance of price, speed and order count';

    reason = chosen.kind === 'one_store'
      ? `${(chosen.plan as StorePlan).retailerName} fulfils the whole basket in one order for ₹${Math.round(totalFor(chosen.plan)).toLocaleString('en-IN')}. This is the ${label}.`
      : `Splitting across ${viableSplit!.orderCount} orders is cheaper than one store: ₹${Math.round(totalFor(chosen.plan)).toLocaleString('en-IN')} after all known fees${saved ? `, a saving of ₹${Math.round(saved).toLocaleString('en-IN')}` : ''}. This is the ${label}.`;
  }

  if (viableSplit && viableSplit.savingsVsOneStore < 20) {
    notices.push('A split saves less than ₹20 after extra delivery fees, so a single order is the better practical choice.');
  }
  if (oneStore && !oneStore.feesKnown) {
    notices.push('This store does not publish delivery or platform fees in the price record. The total is the item subtotal only, so the comparison is incomplete.');
  }
  if (includeDemo) notices.push('The demo catalogue is included in this basket. Its prices are labelled sample data.');
  if (cat.live.error) notices.push(`The live price source is unavailable (${cat.live.error}). No prices were invented to replace it.`);

  const budget = opts.budget ?? null;
  const recommendedTotal = chosen ? totalFor(chosen.plan) : null;

  return {
    items,
    lines,
    oneStore,
    oneStoreOptions,
    split: viableSplit,
    recommended: { kind: chosen?.kind ?? 'none', reason, total: recommendedTotal, plan: chosen?.plan ?? null },
    priority,
    budget,
    withinBudget: budget === null || recommendedTotal === null ? null : recommendedTotal <= budget,
    notices,
    demoMode: includeDemo,
    generatedAt: new Date().toISOString(),
  };
}
