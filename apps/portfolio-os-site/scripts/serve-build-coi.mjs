#!/usr/bin/env node
/**
 * Serve the production client build with COOP/COEP on /modules/ecopunk/*
 * for local preview verification (SharedArrayBuffer / pthread Wasm).
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = resolve(__dirname, '../build/client');
const PORT = Number(process.env.PORT || 4200);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

if (!existsSync(ROOT)) {
  console.error(
    `[preview-coi] missing ${ROOT} — run nx run portfolio-os-site:build first`
  );
  process.exit(1);
}

createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  if (rel === '/') rel = '/index.html';

  const filePath = normalize(join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }

  const isEco = rel.startsWith('/modules/ecopunk/');
  const sendHeaders = (code, type, length) => {
    const headers = {
      'Content-Type': type,
      'Content-Length': length,
      'Cache-Control': isEco
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
      // Allow eco iframes to opt into cross-origin isolation without COEPing the shell.
      'Permissions-Policy': 'cross-origin-isolated=*',
    };
    if (isEco) {
      headers['Cross-Origin-Opener-Policy'] = 'same-origin';
      headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
      headers['Cross-Origin-Resource-Policy'] = 'cross-origin';
    }
    res.writeHead(code, headers);
  };

  const tryFile = (path, type) => {
    if (!existsSync(path) || !statSync(path).isFile()) return false;
    const st = statSync(path);
    sendHeaders(200, type, st.size);
    createReadStream(path).pipe(res);
    return true;
  };

  const type = TYPES[extname(filePath)] || 'application/octet-stream';
  if (tryFile(filePath, type)) return;

  // SPA fallback for DesktopOS routes — never for missing eco package files.
  if (isEco) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('ecopunk asset not found');
    return;
  }
  const index = join(ROOT, 'index.html');
  if (tryFile(index, 'text/html; charset=utf-8')) return;
  res.writeHead(404);
  res.end('not found');
}).listen(PORT, '127.0.0.1', () => {
  console.log(`[preview-coi] serving ${ROOT} on http://127.0.0.1:${PORT}/`);
});
