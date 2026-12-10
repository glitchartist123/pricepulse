/**
 * Vercel function entry point.
 * Every request under /api goes to the Express app in server/app.ts.
 *
 * Vercel can hand the function either the real path (/api/search) or the
 * rewrite destination (/api). The rewrite also passes the real path as the
 * __pp query value, so the URL is rebuilt from it when it is there. This
 * keeps the API working with either routing behaviour.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import app from '../server/app';

const handler = (req: IncomingMessage, res: ServerResponse) => {
  const url = new URL(req.url ?? '/', 'http://vercel.local');
  const tail = url.searchParams.get('__pp');
  if (tail !== null) {
    url.searchParams.delete('__pp');
    const query = url.searchParams.toString();
    const path = tail.replace(/^\/+/, '');
    req.url = `/api${path ? `/${path}` : ''}${query ? `?${query}` : ''}`;
  }
  app(req as never, res as never);
};

export default handler;
