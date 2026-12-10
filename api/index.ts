/**
 * Vercel function entry point.
 * Every request under /api goes to the Express app in server/app.ts.
 *
 * Vercel can hand the function either the real path (/api/search) or the
 * rewrite destination (/api). The vercel.json rewrite passes the real path as
 * the __pp query value, so the URL is rebuilt from it when it is there.
 *
 * This file is written to survive the ways a Vercel build can differ:
 * - the app module can arrive as a default export or as the module itself
 *   (CJS/ESM interop), so both shapes are accepted;
 * - the import is lazy and tries several paths, so a load error returns JSON
 *   with the reason instead of a bare 500;
 * - the body may already be parsed by Vercel, so Express must not read it again.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

type Handler = (req: IncomingMessage, res: ServerResponse) => unknown;

const sendJson = (res: ServerResponse, status: number, body: unknown) => {
  if (res.headersSent) return;
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
};

const pickApp = (mod: unknown): Handler => {
  let value: unknown = mod;
  for (let i = 0; i < 4; i++) {
    if (typeof value === 'function') return value as Handler;
    if (value && typeof value === 'object' && 'default' in (value as Record<string, unknown>)) {
      value = (value as Record<string, unknown>).default;
      continue;
    }
    break;
  }
  throw new Error(`API app module is not callable (got ${typeof mod}).`);
};

let cached: Handler | null = null;
const loadApp = async (): Promise<Handler> => {
  if (cached) return cached;
  const attempts = ['../server/app.js', '../server/app.ts', '../server/app'];
  let last: unknown = null;
  for (const spec of attempts) {
    try {
      cached = pickApp(await import(spec));
      return cached;
    } catch (err) {
      last = err;
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
};

const handler = async (req: IncomingMessage, res: ServerResponse) => {
  try {
    const url = new URL(req.url ?? '/', 'http://vercel.local');
    const tail = url.searchParams.get('__pp');
    if (tail !== null) {
      url.searchParams.delete('__pp');
      const query = url.searchParams.toString();
      const path = tail.replace(/^\/+/, '');
      req.url = `/api${path ? `/${path}` : ''}${query ? `?${query}` : ''}`;
    }
    const body = (req as IncomingMessage & { body?: unknown }).body;
    if (body !== undefined && body !== null) {
      (req as IncomingMessage & { _body?: boolean })._body = true;
    }
    const app = await loadApp();
    await app(req, res);
  } catch (err) {
    sendJson(res, 500, {
      error: 'API function failed to start.',
      detail: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    });
  }
};

export default handler;
