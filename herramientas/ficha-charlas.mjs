// Que la ficha de una persona abra siempre, le hayan contado lo que le hayan contado, despierta o dormida: node herramientas/ficha-charlas.mjs [semilla] [carpeta]. Toca de verdad, en pausa y andando, y también a los animales echados.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const RAIZ = path.resolve(import.meta.dirname, '..'), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, semilla = +(process.argv[2] ?? 31), dir = process.argv[3];
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': TIPO[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: dir ? 2 : 1, locale: 'es-UY' }), malo = new Set(); p.on('pageerror', x => malo.add(x.stack.split('\n').slice(0, 2).join(' '))); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && malo.add(m.text().slice(0, 300)));
await p.addInitScript(d => { window.claude = { hot: { data: d } }; }, { seed: semilla, size: 1, fauna: 1 });
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 120000 });
// Dos vecinos en la orilla, uno dormido.
const E = await p.evaluate(() => {
  const S = __sb, w = S.world, g = S.grid; S.clock.speed = 0; let c = null;
  for (let y = 5; y < g.h - 5 && !c; y++) for (let x = 5; x < g.w - 5; x++) { const i = y * g.w + x; if (S.map.bio && !g.lake?.[i] && !g.tree[i] && g.walk?.[i] !== 0) { const q = [...w.query('Species', 'Position')].some(e => w.get(e, 'Species').id === 'sheep' && Math.hypot(w.get(e, 'Position').x - x, w.get(e, 'Position').y - y) < 3); if (q) { c = [x, y]; break; } } }
  const old = new Set(w.query('Person')); S.summon(c[0], c[1]); S.summon(c[0] + 3, c[1]); const [a, b] = [...w.query('Person')].filter(e => !old.has(e)); S.simulate(5);
  return { a, b };
});
const abre = e => p.evaluate(e => { const S = __sb, w = S.world, el = document.getElementById('panel'); S.select(null); try { S.ficha(); S.select(e); S.ficha(); } catch (x) { return 'ERROR ' + x.message; } return el.hidden ? 'no abrió' : el.querySelector('h2,h3,.name')?.textContent ?? 'abrió'; }, e);
const CASOS = { dragón: { t: 'dragon', k: true }, 'dragón, no le cree': { t: 'dragon', k: false }, hadas: { t: 'fairy', k: true }, unicornio: { t: 'uni', k: true }, pedido: { t: 'want', k: 'flowers' }, 'Pie Grande': { t: 'big', k: true }, peligro: { t: 'danger', k: null }, duda: { t: 'doubt' }, pueblo: { t: 'aim' }, comida: { t: 'food', k: 'FishShore' }, lago: { t: 'lake', k: 'lago' }, oficio: { t: 'skill', k: 'fish' }, 'algo nuevo sin texto': { t: 'otra' } };
let mal = 0;
for (const [n, what] of Object.entries(CASOS)) for (const duerme of [false, true]) {
  await p.evaluate(([a, b, what, duerme]) => { const S = __sb, B = S.world.get(a, 'Brain'); (B.hum ??= { y: {} }).heard = { from: b, what, at: S.clock.tick }; B.asleep = duerme; if (duerme) { B.job = { type: 'Sleep' }; B.label = 'Durmiendo'; } }, [E.a, E.b, what, duerme]);
  const r = await abre(E.a), ok = !/ERROR|no abrió/.test(r); if (!ok) mal++; console.log(ok ? 'bien' : 'MAL ', n, duerme ? 'dormido' : 'despierto', '→', r);
}
// Los animales echados y la gente, todos, como los toca el dedo.
const R = await p.evaluate(() => { const S = __sb, w = S.world, el = document.getElementById('panel'), bad = [], n = {}; for (const e of w.query('Species', 'Brain', 'Position')) { const id = w.get(e, 'Species').id, B = w.get(e, 'Brain'), was = B.asleep; B.asleep = true; try { S.select(e); S.ficha(); if (el.hidden) bad.push(id); } catch (x) { bad.push(`${id}: ${x.message}`); } B.asleep = was; n[id] = (n[id] ?? 0) + 1; } return { bad, n }; });
console.log('Dormidos que abren:', JSON.stringify(R.n), R.bad.length ? `MAL: ${R.bad.join(', ')}` : 'todos bien'); mal += R.bad.length;
console.log(malo.size ? `Errores: ${[...malo].join('\n')}` : 'Sin errores'); await nav.close(); srv.close(); process.exit(mal || malo.size ? 1 : 0);
