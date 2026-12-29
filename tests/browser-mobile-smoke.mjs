import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (pathname === '/api/viewpoint' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, service: 'test', configured: false }));
  }
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  const full = path.resolve(root, file);
  if (!full.startsWith(root + path.sep) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404); return res.end('Not found');
  }
  const ext = path.extname(full);
  res.setHeader('Content-Type', ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'text/javascript; charset=utf-8' : ext === '.css' ? 'text/css; charset=utf-8' : ext === '.svg' ? 'image/svg+xml' : 'application/octet-stream');
  fs.createReadStream(full).pipe(res);
});
await new Promise(resolve => server.listen(4173, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/?selftest=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__BG_API__ && !!window.__BG_VIEWPOINT__, null, { timeout: 30000 });
  await page.waitForFunction(() => window.__BG_VIEWPOINT__.getApiState().configured === false, null, { timeout: 10000 });

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180"><rect width="240" height="180" fill="#fff"/><rect x="70" y="35" width="100" height="110" rx="12" fill="#1684c7"/></svg>';
  await page.locator('#file').setInputFiles({ name: 'mobile-smoke.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
  await page.waitForFunction(() => window.__BG_API__.getState().sourceW === 240, null, { timeout: 20000 });

  const upload = await page.evaluate(async () => {
    const blob = await window.__BG_VIEWPOINT__.viewpointInputBlob();
    return { type: blob.type, size: blob.size };
  });
  if (upload.type !== 'image/jpeg' || upload.size > 2.75 * 1024 * 1024) {
    throw new Error('Viewpoint source was not compressed to the API upload budget.');
  }
  if (!(await page.locator('#viewSendAI').isDisabled())) {
    throw new Error('AI generation must remain disabled while the provider API is unconfigured.');
  }

  await page.locator('#cropModeFree').click();
  const before = await page.evaluate(() => window.__BG_API__.getGeometryState().points[0]);
  const start = await page.locator('#cropOverlay').evaluate(svg => {
    const handle = svg.querySelector('circle[data-handle="TL"]');
    if (!handle) throw new Error('Top-left crop handle was not rendered.');
    const rect = handle.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  await page.evaluate(({ x, y }) => {
    const overlay = document.querySelector('#cropOverlay');
    const handle = overlay.querySelector('circle[data-handle="TL"]');
    const options = (clientX, clientY) => ({ bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX, clientY });
    handle.dispatchEvent(new PointerEvent('pointerdown', options(x, y)));
    overlay.dispatchEvent(new PointerEvent('pointermove', options(x + 24, y + 18)));
    overlay.dispatchEvent(new PointerEvent('pointerup', options(x + 24, y + 18)));
  }, start);
  const after = await page.evaluate(() => window.__BG_API__.getGeometryState().points[0]);
  if (Math.abs(after.x - before.x) < 1 || Math.abs(after.y - before.y) < 1) {
    throw new Error('Touch-pointer drag did not move the crop handle.');
  }
  if (errors.length) throw new Error('Browser runtime errors: ' + errors.join(' | '));
  console.log('PASS mobile smoke: API-unconfigured safety state, compressed viewpoint upload, touch crop drag, no page errors');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
