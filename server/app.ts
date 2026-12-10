import express from 'express';
import type { BasketItem, Mode, Priority } from '../src/lib/types';
import { RETAILERS } from './catalog.js';
import { configure, demoEnabled } from './config.js';
import { listIntegrations } from './adapters.js';
import { catalogue, optimise, productDetail, search, suggest, type SortKey } from './engine.js';
import { loadLive } from './live.js';

configure(process.env);

/**
 * The API app. It holds routes only: no listen, no static files.
 * The local server (server/index.ts) and the Vercel function (api/index.ts)
 * both use this app.
 */
const app = express();
app.use(express.json({ limit: '256kb' }));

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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, demoMode: demoEnabled(), time: new Date().toISOString() });
});

app.get('/api/meta', async (_req, res) => {
  try {
    res.json(await meta());
  } catch (err) {
    res.status(500).json({ error: 'Metadata failed.', detail: err instanceof Error ? err.message : 'unknown' });
  }
});

app.get('/api/search', async (req, res) => {
  const q = String(req.query.q ?? '').slice(0, 160);
  const mode: Mode = req.query.mode === 'quick' ? 'quick' : 'ecommerce';
  const allowed: SortKey[] = ['lowest', 'discount', 'fastest', 'value'];
  const sort = (allowed.includes(String(req.query.sort) as SortKey) ? String(req.query.sort) : 'lowest') as SortKey;
  const budgetRaw = Number(req.query.budget);
  const budget = Number.isFinite(budgetRaw) && budgetRaw > 0 ? budgetRaw : null;
  const includeDemo = req.query.demo === 'true';
  try {
    res.json(await search({ q, mode, sort, budget, includeDemo }));
  } catch (err) {
    res.status(500).json({ error: 'Search failed.', detail: err instanceof Error ? err.message : 'unknown' });
  }
});

app.get('/api/suggest', (_req, res) => res.json({ popular: suggest() }));

app.get('/api/product/:id', async (req, res) => {
  try {
    const detail = await productDetail(req.params.id, req.query.demo === 'true');
    if (!detail) {
      res.status(404).json({ error: 'Product not found in the current data source.' });
      return;
    }
    res.json(detail);
  } catch (err) {
    res.status(500).json({ error: 'Product lookup failed.', detail: err instanceof Error ? err.message : 'unknown' });
  }
});

app.post('/api/basket/optimise', async (req, res) => {
  const body = req.body as { items?: BasketItem[]; mode?: Mode; priority?: Priority; budget?: number | null; demo?: boolean };
  const items = Array.isArray(body.items) ? body.items.filter((i) => i && typeof i.productId === 'string') : [];
  const mode: Mode = body.mode === 'quick' ? 'quick' : 'ecommerce';
  const priorities: Priority[] = ['cheapest', 'fastest', 'convenience', 'balanced'];
  const priority = priorities.includes(body.priority as Priority) ? (body.priority as Priority) : 'balanced';
  const budget = typeof body.budget === 'number' && body.budget > 0 ? body.budget : null;
  try {
    res.json(await optimise({ items, mode, priority, budget, includeDemo: body.demo === true }));
  } catch (err) {
    res.status(500).json({ error: 'Basket optimisation failed.', detail: err instanceof Error ? err.message : 'unknown' });
  }
});

app.get('/api/integrations', async (_req, res) => {
  const live = await loadLive();
  res.json({
    integrations: listIntegrations(),
    demoMode: demoEnabled(),
    live: { source: 'Open Prices (Open Food Facts)', priceCount: live.priceCount, storeCount: live.storeCount, fetchedAt: live.fetchedAt, error: live.error },
    generatedAt: new Date().toISOString(),
  });
});

export default app;
