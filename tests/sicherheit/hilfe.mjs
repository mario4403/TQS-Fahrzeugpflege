/* Startet die App lokal (127.0.0.1) in einem echten Browser. Alle Anfragen nach außen sind gesperrt. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, extname, normalize } from 'node:path';
import { chromium } from 'playwright-core';
export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/json' };
export async function start({ mobile = false } = {}) {
  const srv = createServer(async (q, r) => { let p = normalize(decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    try { const b = await readFile(join(ROOT, p)); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : 'chrome' });
  const ctx = await br.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1360, height: 900 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  const extern = [];
  const alt = process.env.FB_ALT; // nur für den Vergleich mit der Fassung, die Firebase noch von gstatic lädt
  await ctx.route(u => !u.href.startsWith(url), async rt => { const u = rt.request().url(); extern.push(u);
    const f = u.match(/firebasejs\/[^/]+\/(firebase-[a-z]+-compat\.js)/);
    if (alt && f) return rt.fulfill({ path: join(alt, f[1]), contentType: 'text/javascript' });
    return rt.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
  page.on('dialog', d => d.accept());
  await page.goto(url); await page.waitForFunction(() => !document.getElementById('auth').hidden, null, { timeout: 15000 });
  return { page, errors, extern, url, stop: async () => { await br.close(); srv.closeAllConnections(); srv.close(); } };
}
export const GIFT = `x'"><img src=x onerror="window.__xss=1"><script>window.__xss=1</script>');window.__xss=1;//`;
/* Sucht nach eingeschleustem Markup und nach Werten, die aus onclick="…('…')" ausbrechen */
export const pruefen = page => page.evaluate(() => { const bad = [];
  if (window.__xss) bad.push('Skript ausgeführt');
  document.querySelectorAll('img[src="x"]').forEach(() => bad.push('fremdes Bild-Element'));
  document.querySelectorAll('*').forEach(e => { for (const a of e.attributes) if (/^on/.test(a.name) && a.value.includes("');window.__xss")) bad.push(a.name + ': ' + a.value.slice(0, 80)); });
  return bad; });
