// shot.mjs SEED SAVE cond.js zoom out [max ticks] [celular]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla, save, conds, zoom, out, max = '7200', cel] = process.argv.slice(2), RAIZ = process.cwd();   // se corre desde la raíz del repositorio
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 780 } : { width: 1200, height: 760 }, deviceScaleFactor: 2, locale: process.env.LOC ?? 'es-AR', isMobile: !!cel, hasTouch: !!cel }); pag.on('pageerror', e => console.log('ERR', String(e.stack ?? e).slice(0, 500)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(s => { __sb.load(s); __sb.clock.speed = 0; }, fs.readFileSync(save, 'utf8'));
let n = 0; for (const [k, c] of conds.split('@@').entries()) {
  // cond: función (T, job, e, w) => bool sobre cada comerciante
  const r = await pag.evaluate(([c, max]) => { const f = eval(c), S = __sb, w = S.world; for (let i = 0; i < max; i += 5) { S.simulate(5); for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.trade && f(b.trade, b.job ?? {}, e, w)) { const p = w.get(e, 'Position'); return { e, x: p.x, y: p.y, day: S.clock.tick / 3600, label: b.label, T: b.trade }; } } } return null; }, [c, +max]);
  if (!r) { console.log(k, 'no pasó'); continue; } console.log(k, JSON.stringify(r).slice(0, 400));
  await pag.evaluate(([e, x, y, z, sel]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; if (sel) __sb.select(e); }, [r.e, r.x, r.y, +zoom, !!process.env.SEL]);
  await pag.waitForTimeout(3500); await pag.screenshot({ path: `${out}${k}.png` });
}
await nav.close(); srv.close();
