import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const notFoundPage = readFileSync(resolve(root, '404.html'));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
};

createServer((req, res) => {
  function sendNotFound() {
    res.writeHead(404, { 'Content-Type': types['.html'] });
    res.end(req.method === 'HEAD' ? undefined : notFoundPage);
  }
  if (!['GET', 'HEAD'].includes(req.method)) return sendNotFound();
  try {
    const pathname = decodeURIComponent(
      new URL(req.url, 'http://localhost').pathname,
    );
    let file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) return sendNotFound();

    if (statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308, { Location: encodeURI(pathname) + '/' });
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
    sendNotFound();
  }
}).listen(5175, '127.0.0.1', () =>
  console.log('Static production preview: http://127.0.0.1:5175/'),
);
