// El ganado y quien lo cuida: un pueblo con corral, dos días. Cuenta a quién le tiene confianza cada animal, y qué pasa si uno lastima.
//   node herramientas/confianza.mjs [mundo.json] [días]     (el mundo.json lo deja herramientas/bebedero.mjs)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [mundo = '/tmp/bebedero/mundo.json', dias = '2'] = process.argv.slice(2);
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 } }); pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 500)));
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(t => { __sb.clock.speed = 0; __sb.load(t); __sb.clock.speed = 0; }, fs.readFileSync(mundo, 'utf8'));
const mirar = () => pag.evaluate(() => { const w = __sb.world, o = { dia: +(__sb.clock.tick / 3600).toFixed(1), ganado: 0, conDanger: 0, caras: [] };
  for (const e of w.query('Livestock', 'Brain')) { const b = w.get(e, 'Brain'); o.ganado++; if ((b.mem?.danger ?? []).some(m => m.k === 'human')) o.conDanger++; const F = b.eth?.faces; if (F) o.caras.push(w.get(e, 'Species').id + ':' + Object.values(F).map(f => f.v).sort((a, c) => c - a).slice(0, 3).join('/')); } o.caras = o.caras.slice(0, 8); return o; });
console.log(JSON.stringify(await mirar()));
for (let k = 0; k < +dias * 4; k++) { await pag.evaluate(() => { for (let i = 0; i < 15; i++) __sb.simulate(60); }); console.log(JSON.stringify(await mirar())); }
// Uno carnea a la vista de los demás: los que lo vieron le escapan a él y no a quien los cuida.
console.log(JSON.stringify(await pag.evaluate(async () => {
  const E = await import('/src/ai/ethology.js'), w = __sb.world, t = __sb.clock.tick;
  const L = [...w.query('Livestock', 'Brain')].filter(e => !w.get(e, 'Brain').asleep), e = L[0], P = [...w.query('Person', 'Brain')], malo = P[0], otro = P[1], F = o => E.faceOf(w.get(o, 'Brain'), malo), antes = L.map(F);
  E.sawHarm(w, malo, e, t); const r = { antes, despues: L.map(F), alOtro: L.map(o => E.faceOf(w.get(o, 'Brain'), otro)), ficha: L.map(o => E.ethologyText(w, o, t)).slice(0, 3) }; return r;
})));
await nav.close(); srv.close();
