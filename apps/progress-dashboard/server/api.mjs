import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readWorkspace, readDocument, saveSnapshot } from './data.mjs';

export const repoRoot = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
export function createApi({ root = repoRoot, historyRoot = path.join(root, '.local/progress-dashboard') } = {}) {
  let cached; let readAt = 0; let pending;
  async function load() {
    if (cached && Date.now() - readAt < 3000) return cached;
    if (pending) return pending;
    pending = (async () => {
      const workspace = await readWorkspace(root);
      try { workspace.history = await saveSnapshot(historyRoot, workspace); }
      catch { workspace.history = []; workspace.warnings.push('Progress history could not be saved; live project data is still available.'); }
      cached = workspace; readAt = Date.now(); return workspace;
    })().finally(() => { pending = undefined; });
    return pending;
  }
  return async function api(req, res, next = () => { res.statusCode = 404; res.end('Not found'); }) {
    if (!req.url?.startsWith('/api/')) return next();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const send = (code, value) => { res.statusCode = code; res.end(JSON.stringify(value)); };
    const host = req.headers.host ?? '';
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) return send(403, { error: 'Local access only.' });
    if (req.headers.origin && req.headers.origin !== `http://${host}`) return send(403, { error: 'Same-origin access only.' });
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return send(405, { error: 'This dashboard is read-only.' }); }
    try {
      const url = new URL(req.url, `http://${host}`);
      if (url.pathname === '/api/dashboard') return send(200, await load());
      const match = url.pathname.match(/^\/api\/projects\/([a-z0-9-]+)\/documents\/([A-Za-z0-9_-]+)$/);
      if (match) {
        const document = await readDocument(root, match[1], match[2]);
        return document ? send(200, document) : send(404, { error: 'Public research document not found.' });
      }
      return send(404, { error: 'Not found.' });
    } catch { return send(500, { error: 'The project records could not be read. Retry after the current write completes.' }); }
  };
}
