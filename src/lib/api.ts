import type {
  BasketItem,
  IntegrationsResponse,
  Mode,
  OptimiseResponse,
  Priority,
  ProductResult,
  HistorySeries,
  SearchResponse,
} from './types';

const json = async <T,>(res: Response): Promise<T> => {
  if (!res.ok) {
    let msg = `Request failed (${res.status}).`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch {
      /* keep default */
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
};

export interface Meta {
  retailers: { id: string; name: string; mode: Mode; domain: string }[];
  categories: string[];
  brands: string[];
  popular: string[];
  productCount: number;
  demoMode: boolean;
  live: { source: string; priceCount: number; storeCount: number; fetchedAt: string; error: string | null };
}

export const api = {
  meta: () => fetch('/api/meta').then((r) => json<Meta>(r)),

  search: (params: { q: string; mode: Mode; sort?: string; budget?: number | null; demo?: boolean }) => {
    const sp = new URLSearchParams({ q: params.q, mode: params.mode });
    if (params.sort) sp.set('sort', params.sort);
    if (params.budget) sp.set('budget', String(params.budget));
    if (params.demo) sp.set('demo', 'true');
    return fetch(`/api/search?${sp.toString()}`).then((r) => json<SearchResponse>(r));
  },

  product: (id: string, demo = false) =>
    fetch(`/api/product/${encodeURIComponent(id)}${demo ? '?demo=true' : ''}`).then((r) =>
      json<{ result: ProductResult; history: HistorySeries }>(r),
    ),

  optimise: (body: { items: BasketItem[]; mode: Mode; priority: Priority; budget: number | null; demo: boolean }) =>
    fetch('/api/basket/optimise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then((r) => json<OptimiseResponse>(r)),

  integrations: () => fetch('/api/integrations').then((r) => json<IntegrationsResponse>(r)),
};
