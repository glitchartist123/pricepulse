import 'dotenv/config';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import express from 'express';
import app from './app.js';
import { demoEnabled } from './config.js';

const port = Number(process.env.PORT ?? 3000);
const isProd = process.env.NODE_ENV === 'production';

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
