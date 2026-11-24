import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
const root = resolve('dist');
const base = '/studioflow-demo/';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.txt': 'text/plain',
  '.ico': 'image/x-icon',
};
createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(
      new URL(req.url, 'http://localhost').pathname,
    );
    if (pathname === base.slice(0, -1)) {
      res.writeHead(308, { Location: base });
      return res.end();
    }
    if (!pathname.startsWith(base) || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    let file = resolve(root, pathname.slice(base.length));
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    if (statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308, { Location: pathname + '/' });
        return res.end();
      }
      file = resolve(file, 'index.html');
    }
    const body = readFileSync(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(5175, '127.0.0.1', () =>
  console.log(
    'Static production QA: http://127.0.0.1:5175/studioflow-demo/ (no SPA rewrites)',
  ),
);
