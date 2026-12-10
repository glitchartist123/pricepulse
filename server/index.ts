import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import type { BasketItem, Mode, Priority } from '../src/lib/types';
import { RETAILERS } from './catalog';
import { configure, demoEnabled } from './config';
import { listIntegrations } from './adapters';
import { catalogue, optimise, productDetail, search, suggest, type SortKey } from './engine';
import { loadLive } from './live';

configure(process.env);

const app = express();
app.use(express.json({ limit: '256kb' }));

const port = Number(process.env.PORT ?? 3000);
const isProd = process.env.NODE_ENV === 'production';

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

if (isProd) {
  const dist = path.resolve(process.cwd(), 'dist');
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, hmr: { port: 24678 } },
    appType: 'custom',
  });
  app.use(vite.middlewares);
  app.get('*', async (req, res, next) => {
    try {
      const html = await readFile(path.resolve('index.html'), 'utf-8');
      const template = await vite.transformIndexHtml(req.originalUrl, html);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e) {
      next(e);
    }
  });
}

app.listen(port, '0.0.0.0', () => {
  console.log(`PricePulse listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'}, demo=${demoEnabled()})`);
});
