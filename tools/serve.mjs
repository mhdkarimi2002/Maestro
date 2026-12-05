import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { loadLessons } from './lesson-library.mjs';

const root = new URL('../', import.meta.url);
const types = {
  '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.md': 'text/plain', '.txt': 'text/plain', '.log': 'text/plain', '.bats': 'text/plain', '.yml': 'text/plain',
  '.ini': 'text/plain', '.j2': 'text/plain', '.service': 'text/plain',
  '.py': 'text/plain', '.c': 'text/plain', '.sh': 'text/plain', '.pcap': 'application/octet-stream',
};
const allowedAsset = /^\/(?:app|content|fixtures)\/[a-zA-Z0-9_-]+(?:\.[a-z0-9]+){1,2}$/;
const library = JSON.stringify(await loadLessons());
const resourcePaths = ['/infrastructure-curriculum.json', '/STATUS.md'];
const port = Number(process.env.ACADEMY_PORT ?? 4173);
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
  const path = pathname === '/' ? '/index.html' : pathname;
  const type = types[path.slice(path.lastIndexOf('.'))];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (path === '/lesson-library.json') {
    res.writeHead(200, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-cache'});
    res.end(req.method==='HEAD' ? undefined : library);
    return;
  }
  if (!type || !(path === '/index.html' || resourcePaths.includes(path) || allowedAsset.test(path))) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(new URL('.' + path, root));
    res.writeHead(200, { 'Content-Type': type + (type === 'application/octet-stream' ? '' : '; charset=utf-8'), 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});
server.listen(port, '127.0.0.1', () => {
  console.log('Local: http://127.0.0.1:' + server.address().port);
});
