import { configure, demoEnabled } from '../server/config';
import { listIntegrations } from '../server/adapters';
import { catalogue, optimise, productDetail, search, suggest, type SortKey } from '../server/engine';
import { loadLive } from '../server/live';
import { RETAILERS } from '../server/catalog';
import type { BasketItem, Mode, Priority } from '../src/lib/types';

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  [key: string]: unknown;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const meta = async () => {
  const cat = await catalogue(demoEnabled());
  return {
    retailers: RETAILERS.map((r) => ({ id: r.id, name: r.name, mode: r.mode, domain: r.domain })),
    categories: [...new Set(cat.products.map((p) => p.category))].sort(),
    brands: [...new Set(cat.products.map((p) => p.brand))].sort().slice(0, 60),
    popular: suggest(),
    productCount: cat.products.length,
    demoMode: cat.demo,
    live: { source: 'Open Prices (Open Food Facts)', priceCount: cat.live.priceCount, storeCount: cat.live.storeCount, fetchedAt: cat.live.fetchedAt, error: cat.live.error },
  };
};

async function api(request: Request, url: URL): Promise<Response> {
  const path = url.pathname.replace(/^\/api/, '');
  const q = url.searchParams;

  try {
    if (path === '/health') return json({ ok: true, demoMode: demoEnabled(), time: new Date().toISOString() });

    if (path === '/meta') return json(await meta());

    if (path === '/suggest') return json({ popular: suggest() });

    if (path === '/search') {
      const allowed: SortKey[] = ['lowest', 'discount', 'fastest', 'value'];
      const sort = (allowed.includes(String(q.get('sort')) as SortKey) ? String(q.get('sort')) : 'lowest') as SortKey;
      const budgetRaw = Number(q.get('budget'));
      return json(await search({
        q: (q.get('q') ?? '').slice(0, 160),
        mode: (q.get('mode') === 'quick' ? 'quick' : 'ecommerce') as Mode,
        sort,
        budget: Number.isFinite(budgetRaw) && budgetRaw > 0 ? budgetRaw : null,
        includeDemo: q.get('demo') === 'true',
      }));
    }

    if (path.startsWith('/product/')) {
      const id = decodeURIComponent(path.replace('/product/', ''));
      const detail = await productDetail(id, q.get('demo') === 'true');
      return detail ? json(detail) : json({ error: 'Product not found in the current data source.' }, 404);
    }

    if (path === '/basket/optimise' && request.method === 'POST') {
      const body = (await request.json()) as { items?: BasketItem[]; mode?: Mode; priority?: Priority; budget?: number | null; demo?: boolean };
      const priorities: Priority[] = ['cheapest', 'fastest', 'convenience', 'balanced'];
      return json(await optimise({
        items: Array.isArray(body.items) ? body.items.filter((i) => i && typeof i.productId === 'string') : [],
        mode: body.mode === 'quick' ? 'quick' : 'ecommerce',
        priority: priorities.includes(body.priority as Priority) ? (body.priority as Priority) : 'balanced',
        budget: typeof body.budget === 'number' && body.budget > 0 ? body.budget : null,
        includeDemo: body.demo === true,
      }));
    }

    if (path === '/integrations') {
      const live = await loadLive();
      return json({
        integrations: listIntegrations(),
        demoMode: demoEnabled(),
        live: { source: 'Open Prices (Open Food Facts)', priceCount: live.priceCount, storeCount: live.storeCount, fetchedAt: live.fetchedAt, error: live.error },
        generatedAt: new Date().toISOString(),
      });
    }

    return json({ error: 'Unknown endpoint.' }, 404);
  } catch (err) {
    return json({ error: 'Request failed.', detail: err instanceof Error ? err.message : 'unknown' }, 500);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    configure(env as Record<string, string | undefined>);
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api(request, url);

    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && request.method === 'GET') {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    }
    return res;
  },
};
