// La ficha «Escena» (ui/card.js) de una de cada criatura, y de las cosas del mapa: saca la foto de cada una y avisa de lo que no entra,
// de los dibujos que faltan y de los errores.   node herramientas/fichas-escena.mjs [semilla] [carpeta] [cel]    SOLO=lion,bee  HOJAS=1 (cada tema)
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '11', dir = '/tmp/fichas', cel] = process.argv.slice(2), solo = process.env.SOLO?.split(',');
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage(cel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-UY' } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5, locale: 'es-UY' }); let mal = 0;
p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.panelOpen', '1'); localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
await p.evaluate(() => { const S = __sb, W = S.world; S.clock.speed = 0; const m = S.map; let b = null, d0 = 1e9; for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) { const d = Math.hypot(x - m.W / 2, y - m.H / 2); if (m.bio[y * m.W + x] === 5 && d < d0) { d0 = d; b = [x, y]; } } for (let i = 0; i < 4; i++) S.summon(b[0] + i, b[1]); S.simulate(+(new URLSearchParams(location.search).get('t') ?? 900)); });
await p.evaluate(() => { window.requestAnimationFrame = f => { window.__cuadro = f; return 0; }; });   // desde acá el juego no dibuja más: solo la ficha
await p.waitForTimeout(500);
// Los casos raros: otras razas, mutantes, zombies, una preñada, con peste, un cuerpo y un barco.
await p.evaluate(() => { const S = __sb, W = S.world; window.__extra = () => {
  const L = {}, all = [...W.query('Species', 'Health')], de = id => all.filter(e => W.get(e, 'Species').id === id && !W.has(e, 'Carcass')), P = [...W.query('Person', 'Health')];
  const [a, b, c] = P; if (c != null) { S.zombify(c); L['persona-infectada'] = { e: c }; } if (b != null) { S.mutate(b); L['persona-mutageno'] = { e: b }; }
  for (const id of ['bear', 'lion', 'cow', 'gorilla']) { const e = de(id)[1]; if (e != null) { S.mutate(e); L['mutageno-' + id] = { e }; } }
  const w = de('deer')[1]; if (w != null) { S.zombify(w); L['zombie-deer'] = { e: w }; }
  const h = de('sheep').find(e => W.get(e, 'Sex').sex === 'F'); if (h != null) { W.add(h, 'Pregnancy', { dueAt: S.clock.tick + 4000, father: null }); L['prenada'] = { e: h }; }
  let i = 0; for (const r of ['alien', 'orc', 'elf', 'dwarf']) { const q = P[0] != null && W.get(P[0], 'Position'); if (q) S.summon(Math.floor(q.x) + i++, Math.floor(q.y) + 1, r); const e = [...W.query('Person', 'Health')].find(e => W.get(e, 'Person').race === r); if (e != null) L['raza-' + r] = { e }; }
  S.simulate(260); return L; }; });
const lista = await p.evaluate(() => {
  const X = window.__extra(), { world: W, grid: G } = __sb, L = {}; for (const e of W.query('Species', 'Position')) { const id = W.get(e, 'Species').id; if (!W.has(e, 'Carcass')) L[id] ??= { e }; else L['muerto-' + id] ??= { e }; }
  G.critters.forEach((c, i) => { if (!c.gone) L[(c.young ? 'cria-' : '') + c.k + (c.f ?? '')] ??= { k: 'critter', i }; }); G.bugs.forEach((c, i) => { if (!c.gone) L[c.k] ??= { k: 'bug', i }; });
  for (const e of W.query('Structure', 'Position')) L['casa-' + W.get(e, 'Structure').kind] ??= { e };
  for (const [k, l] of [['hive', G.hives], ['anthill', G.anthills], ['burrow', G.burrows], ['volcano', G.volcanoes], ['web', G.webs]]) if (l?.length) L[k] = { k, l: k === 'volcano' ? 'volcanoes' : k + 's', i: 0 };
  const t = G.tree?.findIndex?.(v => v); if (t > 0) L.tree = { k: 'tree', t }; const b = G.berries?.findIndex?.(v => v > 1); if (b > 0) L.bush = { k: 'bush', t: b }; return { ...X, ...L };
});
const parte = process.env.PARTE?.split('/').map(Number); let nro = 0;   // PARTE=0/3: un tercio, para correr tres a la vez
for (const [n, s] of Object.entries(lista)) {
  if (parte && nro++ % parte[1] !== parte[0]) continue;
  if (solo && !solo.includes(n)) continue;
  if (!await p.evaluate(s => s.e == null || __sb.world.has(s.e, 'Position'), s)) continue;
  await p.evaluate(s => { const G = __sb.grid; window.__que = s; if (s.e != null) __sb.select(s.e); else __sb.select(null, s.t != null ? { k: s.k, i: s.t } : { k: s.k, o: (s.l ? G[s.l] : s.k === 'bug' ? G.bugs : G.critters)[s.i] }); __sb.ficha(); }, s);
  await p.waitForTimeout(60);
  const r = await p.evaluate(() => { const P = document.getElementById('panel'); if (P.hidden) return null; const out = []; for (const n of P.querySelectorAll('.cdoors button,.jar b,.plate h2,.st,.jar small')) if (n.scrollWidth > n.clientWidth + 1 && n.clientWidth) out.push(`${n.className || n.tagName}: ${n.textContent}`); for (const i of P.querySelectorAll('img')) if (!i.complete || !i.naturalWidth) out.push('sin dibujo: ' + i.outerHTML.slice(0, 80)); if (P.scrollWidth > P.clientWidth + 1) out.push('se sale a lo ancho'); return { out, alto: P.scrollHeight, ve: P.clientHeight, botones: P.querySelectorAll('.cdoors button').length, estados: [...P.querySelectorAll('.st')].map(b => b.title) }; });
  if (!r) { console.log(n, 'sin ficha'); continue; }
  console.log(n, await p.evaluate(() => document.querySelector('#panel .psub')?.textContent ?? ''), `${r.alto}/${r.ve}`, r.botones, r.estados.join(' | '), r.out.length ? 'OJO ' + r.out.join(' · ') : ''); mal += r.out.length;
  await p.locator('#panel').screenshot({ path: path.join(dir, `${n}.png`) });
  if (process.env.HOJAS) for (const k of await p.evaluate(() => [...document.querySelectorAll('.cdoors button')].map(b => b.dataset.tab))) { await p.locator(`#panel [data-tab=${k}]`).dispatchEvent('pointerdown'); await p.waitForTimeout(150); await p.locator('#panel').screenshot({ path: path.join(dir, `${n}-${k}.png`) }); await p.locator('#panel .cback').dispatchEvent('pointerdown'); await p.waitForTimeout(80); }
}
await nav.close(); srv.close(); console.log(mal ? `${mal} cosas para mirar` : 'todo bien'); process.exit(mal ? 1 : 0);
