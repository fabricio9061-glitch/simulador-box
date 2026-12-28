// Fotos de las fichas del comercio: el barco, el comerciante, el almacén y los reinos.   node herramientas/comercio/fichas.mjs SEMILLA PARTIDA SALIDA [celular]   (LOC=en-US para otro idioma)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla, partida, sal, cel] = process.argv.slice(2), RAIZ = process.cwd();
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 780 } : { width: 1100, height: 760 }, deviceScaleFactor: 2, locale: process.env.LOC ?? 'es-AR', isMobile: !!cel, hasTouch: !!cel }); pag.on('pageerror', e => console.log('ERR', String(e.stack ?? e).slice(0, 500)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(s => { __sb.load(s); __sb.clock.speed = 0; __sb.simulate(2); }, fs.readFileSync(partida, 'utf8'));
for (const que of ['barco', 'comerciante', 'almacen', 'reino']) {
  await pag.evaluate(([que, cel]) => {
    const S = __sb, w = S.world, L = [S.village, ...(S.village.rivals ?? [])], e = [...w.query('Person', 'Brain')].find(o => w.get(o, 'Brain').trade?.sea) ?? [...w.query('Person', 'Brain')].find(o => w.get(o, 'Brain').trade), T = w.get(e, 'Brain').trade, v = L.find(t => (t.id ?? 0) === T.from), o = que === 'almacen' ? v.storage : que === 'barco' && T.sea ? T.sea.ship : e;
    S.select(que === 'reino' ? null : o, que === 'reino' ? { k: 'realm', id: v.realm ?? v.id ?? 0 } : null);
    const p = w.get(o, 'Position'), s = document.querySelector('.stage'), c = S.cam; c.z = que === 'reino' ? 2 : 6; c.x = s.clientWidth / 2 - p.x * 6 * c.z - (cel ? 0 : 150); c.y = s.clientHeight * (cel ? 0.25 : 0.5) - p.y * 6 * c.z;
  }, [que, cel]);
  await pag.waitForTimeout(2500); await pag.evaluate(([que, cel]) => { const q = { barco: /En la bodega|Lleva/, almacen: /^\s*Comercio/, reino: /Reino de Sauceda/ }[que], tocar = (sel, re) => [...document.querySelectorAll('#panel ' + sel)].find(b => re.test(b.textContent))?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if (cel) tocar('button', /^\s*Más/); if (q) setTimeout(() => tocar('[data-sec]', q), 600); }, [que, cel]);
  await pag.waitForTimeout(2000); await pag.screenshot({ path: `${sal}-${que}${cel ? '-cel' : ''}.png` });
}
await nav.close(); srv.close();
