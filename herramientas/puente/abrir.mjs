import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const RAIZ = process.env.R ?? process.cwd(), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
export async function open(seed, { cel, dsf = 1 } = {}) {
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
  await new Promise(o => srv.listen(0, '127.0.0.1', o));
  const nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 780 } : { width: 1100, height: 720 }, deviceScaleFactor: dsf, isMobile: !!cel, hasTouch: !!cel, locale: 'es-AR' });
  const errs = []; pag.on('pageerror', e => { errs.push(e.stack); if (errs.length < 5) console.log('ERR', e.stack.slice(0, 500)); }); pag.on('console', m => m.type() === 'error' && console.log('CON', m.text().slice(0, 300)));
  await pag.addInitScript(s => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed: s } } }; }, seed);
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  await pag.evaluate(() => { __sb.clock.speed = 0; });
  const shot = async (file, x, y, z, sel) => { await pag.evaluate(([x, y, z, sel]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; if (sel != null) __sb.select(sel); }, [x, y, z, sel]); await pag.waitForTimeout(2500); await pag.screenshot({ path: file }); };
  return { pag, shot, errs, close: async () => { await nav.close(); srv.close(); } };
}
