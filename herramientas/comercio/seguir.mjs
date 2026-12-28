// run.mjs REPO SEED DAYS SAVE|- [setup.js] : anota comercio y errores
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias, desde, antes, out] = process.argv.slice(2);
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 } }); pag.on('pageerror', e => console.log('ERR', String(e.stack ?? e).slice(0, 600)));
pag.on('console', m => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 300)); });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);
await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (desde !== '-') await pag.evaluate(s => __sb.load(s), fs.readFileSync(desde, 'utf8'));
await pag.evaluate(() => { const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0; window.__L = []; const seen = new WeakSet(), st = new Map();
  window.__towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean);
  window.__scan = q => { const w = S.world, d = (S.clock.tick / 3600).toFixed(2); for (const v of __towns()) for (const n of v.log ?? []) if (!seen.has(n)) { seen.add(n); if (!q && /comerci|cambió|zarpó|llevó|dejó|trato|atend|carga|barco|bote|socios|guerra|paz|alianza/.test(n.text)) __L.push(`${d} [${v.id ?? 0}] ${n.text}`); }
    for (const e of w.query('Person', 'Brain')) { const T = w.get(e, 'Brain').trade; const k = T ? `${T.phase}/${T.fails ?? 0}` : null; if (T && st.get(e) !== k) __L.push(`   ${d} #${e} ${T.from}>${T.to} ${k}${T.sea ? ' MAR' : ''} job ${w.get(e, 'Brain').job?.type} ham ${w.get(e, 'Needs').hunger.toFixed(2)} en ${w.get(e, 'Needs').energy.toFixed(2)} warm ${(w.get(e,'Needs').warm??1).toFixed(2)}`); if (T && S.clock.tick % 180 === 0) { const b = w.get(e,'Brain'), p = w.get(e,'Position'); __L.push(`        ${d} #${e} ${T.phase} ${b.job?.type} ${b.label} @${p.x.toFixed(0)},${p.y.toFixed(0)} camino ${w.get(e,'Mover').path.length} t${T.wait ?? ''} why ${JSON.stringify(b.why)}`); } if (T || st.has(e)) st.set(e, k); } }; __scan(1); });
if (antes && antes !== '-') console.log(JSON.stringify(await pag.evaluate(fs.readFileSync(antes, 'utf8'))));
for (let d = 0; d < +dias * 4; d++) {
  const t0 = Date.now(), L = await pag.evaluate(() => { for (let i = 0; i < 90; i++) { __sb.simulate(10); __scan(); } const L = __L; __L = []; return L; });
  if (L.length) console.log(L.join('\n')); if (d % 4 === 3) console.log('--- día', await pag.evaluate(() => (__sb.clock.tick / 3600).toFixed(2) + ' ' + __towns().map(v => `${v.id ?? 0}:${__sb.villagersOf ?? ''}${v.seaTrade ? 'mar ' : ''}${v.port != null ? 'puerto ' : ''}${JSON.stringify(Object.fromEntries(Object.entries(v.ways ?? {}).map(([k, x]) => [k, [x.land, x.sea?.len]])))}`).join(' ')), Date.now() - t0, 'ms/cuarto');
}
if (out) fs.writeFileSync(out, await pag.evaluate(() => __sb.snapshot()));
await nav.close(); srv.close();
