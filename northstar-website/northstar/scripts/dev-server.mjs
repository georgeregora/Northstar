// Local preview with a working form: serves public/, runs the real submit function and
// stores entries in .local-data/ instead of Netlify. Netlify's rate limit is not imitated.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT || 8888);
const token = 'local-only';
const blobs = new BlobsServer({ directory: join(root, '.local-data'), token });
const { port: blobPort } = await blobs.start();
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${blobPort}`, siteID: 'local', token })).toString('base64');
const { default: submit } = await import('../netlify/functions/submit.mjs');

// Apply the same security headers as netlify.toml.
const toml = await readFile(join(root, 'netlify.toml'), 'utf8');
const headers = {};
for (const block of toml.split('[[headers]]').slice(1)) {
  if (!block.includes('for = "/*"')) continue;
  for (const [, key, value] of block.matchAll(/^\s+([A-Za-z-]+) = "(.*)"$/gm)) headers[key] = value;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const site = join(root, 'public');

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/submit') {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size <= 20_000) chunks.push(chunk); }
    const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const response = await submit(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    return res.end(await response.text());
  }
  const path = normalize(url.pathname === '/' ? '/index.html' : url.pathname);
  try {
    const body = await readFile(join(site, path));
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { ...headers, 'Content-Type': TYPES['.html'] });
    res.end(await readFile(join(site, '404.html')));
  }
}).listen(port, () => console.log(`Northstar running at http://localhost:${port}`));
