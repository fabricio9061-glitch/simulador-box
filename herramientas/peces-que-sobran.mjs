// Quién deja tirado lo que caza: node herramientas/peces-que-sobran.mjs REPO SEMILLA DIAS
// Cuenta los cuerpos de criaturas chicas que quedan en el mundo, por especie y causa, y qué hicieron las nutrias con lo que pescaron.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ = '.', semilla = '2026', dias = '2'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 500, height: 400 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 120000 });
await pag.evaluate(() => { __sb.clock.speed = 0; window.requestAnimationFrame = () => 0; window.__q = { vistos: new Set(), cuerpos: {}, carne: {} }; });
for (let d = 1; d <= +dias; d++) {
  const r = await pag.evaluate(() => {
    const w = __sb.world, q = __q;
    for (let i = 0; i < 180; i++) { __sb.simulate(20); for (const e of w.query('Carcass')) { const c = w.get(e, 'Carcass'); if (!c.crit || q.vistos.has(c.kid)) continue; q.vistos.add(c.kid); const k = `${c.id} / ${c.cause}`; q.cuerpos[k] = (q.cuerpos[k] ?? 0) + 1; } }
    const nut = [...w.query('Species', 'Needs')].filter(e => w.get(e, 'Species').id === 'otter').map(e => +w.get(e, 'Needs').hunger.toFixed(2)), eth = Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /^(nutria(Pesca|Come|Convida|Deja(?!El)|Suelta|Falla)|marina(Pez|Cangrejo|Con|Sin|Suelta))/.test(k)));
    return { nut, marinas: __sb.grid.critters.filter(c => c.k === 'seaotter' && !c.gone).map(c => +(c.vf ?? 1).toFixed(2)), eth, cuerpos: q.cuerpos };
  });
  console.log(`isla ${semilla}, día ${d}`, JSON.stringify(r));
}
if (malo.length) console.log('ERRORES\n' + malo.slice(0, 3).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
