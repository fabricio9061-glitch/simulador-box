// Al que echan de un pueblo de la isla de hielo: ¿cambia de pueblo sin moverse? ¿Se va en el bote de cuero y recién ahí es del otro?
//   node herramientas/echado.mjs [semilla] [con|sin|armar] [días] [carpeta] [solo|grupo] [guardar]
//   carga en lugar de con: el que se va es de tierra firme, y cruza a la isla de hielo en un barco de carga. espera: sin bote, y adelanta los ocho días de espera.
//   muere en lugar de guardar: en mitad del mar se muere el que rema (con grupo: ¿qué hacen los demás que iban a bordo?)
//   GUARDA=archivo: guarda la partida cuando alguien va en barco a comerciar, y termina; si nadie sale, la guarda al final (de ahí parte comercio/percances.mjs … armar)
// con: ya tienen el bote. sin: ni bote ni con qué. armar: hay madera y cueros, y alguien sabe hacerlo. guardar: guarda y abre en mitad del mar.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla = '2026', caso = 'con', dias = '2', carpeta = '/tmp/echado', quienes = 'solo', guardar] = process.argv.slice(2), RAIZ = process.cwd();
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(carpeta, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 2 }), malo = []; pag.on('pageerror', e => { malo.push(1); console.log('ERROR', String(e.stack ?? e).slice(0, 700)); });
await pag.addInitScript(seed => { performance.setResourceTimingBufferSize(3000); window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(() => { __sb.clock.speed = 0; window.__raf = window.requestAnimationFrame.bind(window); window.__q = []; window.requestAnimationFrame = f => (window.__go ? __raf(f) : (__q.push(f), 0)); window.__dibujar = v => { window.__go = v; if (v) for (const f of __q.splice(0)) __raf(f); }; window.__towns = () => [__sb.village, ...(__sb.village?.rivals ?? [])].filter(Boolean); });
// un pueblo en tierra firme, lo más cerca de la isla que se pueda, y después el del hielo
console.log('tierra', JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, g = S.grid, res = performance.getEntriesByType('resource').map(r => r.name), imp = n => import(res.find(r => r.includes('/' + n))), I = await imp('world/ice-isle.js'); window.__imp = imp;
  const isle = []; for (let y = 4; y < g.h - 4; y += 3) for (let x = 4; x < g.w - 4; x += 3) if (I.isleAt(g, x, y)) isle.push([x, y]); if (!isle.length) return 'sin isla';
  let at = null, bd = 1e9; for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (g.passable(x + a, y + b) && !I.isleAt(g, x + a, y + b)) n++; if (n < 112) continue; const d = Math.min(...isle.map(q => Math.hypot(q[0] - x, q[1] - y))); if (d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < 8; i++) S.summon(at[0] + i % 4, at[1] + (i / 4 | 0)); S.simulate(100); return { at, lejos: Math.round(bd) };
})));
if (caso === 'carga') console.log('puerto', JSON.stringify(await pag.evaluate(async () => {   // un puerto con su barco en el pueblo de tierra
  const S = __sb, w = S.world, g = S.grid, F = await __imp('world/fishing.js'), v = __towns()[0]; for (const r of [30, 45, 60]) { const at = F.dockSite(g, v.center, r, true); if (!at) continue; F.makeDock(w, g, v, ...at); if (v.port != null) return { at, barco: F.makeBoat(w, g, v.port, 'cargo') }; } return 'sin lugar';
})));
console.log('hielo', JSON.stringify(await pag.evaluate(fs.readFileSync(path.join(RAIZ, 'herramientas/comercio/pueblo-de-hielo.js'), 'utf8'))));
console.log('echan a', JSON.stringify(await pag.evaluate(async ([caso, quienes]) => {
  const S = __sb, w = S.world, g = S.grid, U = await __imp('world/umiak.js'), Z = await __imp('world/settlers.js'), I = await __imp('world/ice-isle.js'), v = __towns().find(t => (caso === 'carga' ? t.port != null && !t.ice : t.ice)), tick = S.clock.tick;
  const b = U.boatOf(w, v), inv = w.get(v.storage, 'Inventory').items;
  if (['con', 'carga'].includes(caso)) for (const o of w.query('Boat')) { const B = w.get(o, 'Boat'); if ((B.village ?? 0) !== (v.id ?? 0) || B.out == null) continue; const O = w.get(B.out, 'Brain'); O.job = O.trade = O.trip = null; O.canoe = null; B.out = B.crew = null; }   // que nadie lo tenga tomado
  if (caso === 'sin' || caso === 'espera') { if (b != null) w.destroy(b); v.lore.bote = null; for (const e of w.query('Person', 'Brain')) if (w.get(e, 'Brain').ice) w.get(e, 'Brain').ice.bote = undefined; }
  if (caso === 'armar') { if (b != null) w.get(b, 'Boat').built = 1; inv.wood = 8; inv.hide = 10; }
  const mine = [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0)), who = mine.find(e => !w.has(e, 'Leader')); window.__ice = v.id ?? 0; window.__e = who; window.__mine = mine;
  if (quienes === 'grupo') { const o = mine.find(o => o !== who && !w.has(o, 'Leader') && w.get(o, 'Sex').sex !== w.get(who, 'Sex').sex); w.get(who, 'Family').partner = o; w.get(o, 'Family').partner = who; const R = await __imp('world/social.js'); R.bond(w, o, who, 1); }
  (v.banish ??= []).push({ who, fled: false, by: v.leader }); S.simulate(40); if (caso === 'espera') { const X = w.get(who, 'Brain').exit; window.__espera = !!X; if (X) X.at -= 8 * 3600 - 400; }
  window.__line = () => __mine.map(e => { if (!w.has(e, 'Home')) return `#${e} ya no está`; const b = w.get(e, 'Brain'), p = w.get(e, 'Position'); return e === __e || (w.get(e, 'Home').village ?? 0) !== __ice || b.trade ? `#${e} pueblo ${w.get(e, 'Home').village ?? 0}${w.has(e, 'Carcass') ? ' MUERTO' : ''} ${I.isleAt(g, p.x, p.y) ? 'en el hielo' : b.canoe != null ? 'en el bote' : w.get(e, 'Mover').swim ? 'nadando' : 'en tierra'} ${p.x.toFixed(0)},${p.y.toFixed(0)} | ${b.label ?? ''} ${b.trade ? b.trade.phase : ''}` : ''; }).filter(Boolean).join(' · ');
  return { who, pueblos: __towns().map(t => [t.id, t.center, !!t.ice]), ya: __line(), ...(caso === 'espera' && { espera: __espera }) };
}, [caso, quienes])));
let last = '', mar = false; const foto = async n => { await pag.evaluate(() => { __dibujar(true); const p = __sb.world.get(__e, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = 6; c.x = s.clientWidth / 2 - p.x * 6 * c.z; c.y = s.clientHeight / 2 - p.y * 6 * c.z; }); await pag.waitForTimeout(1200); await pag.screenshot({ path: `${carpeta}/${n}.png` }); await pag.evaluate(() => __dibujar(false)); };
for (let i = 0; i < +dias * 72; i++) {
  const s = await pag.evaluate(() => { __sb.simulate(50); return `${(__sb.clock.tick / 3600).toFixed(2)} ${__line()}`; }), k = s.replace(/^\S+ /, '').replace(/\d+,\d+/g, ''); if (k !== last) console.log(s); last = k;
  if (process.env.GUARDA && /Navegando hacia/.test(s)) { await pag.evaluate(() => __sb.simulate(250)); fs.writeFileSync(process.env.GUARDA, await pag.evaluate(() => __sb.snapshot())); console.log('guardada'); break; }
  if (/bote/.test(s.split('·')[0]) && s.includes('en el bote') && !mar) { mar = true; await pag.evaluate(() => __sb.simulate(150)); await foto('en-el-mar'); if (guardar === 'muere') console.log('-- se muere el que rema', JSON.stringify(await pag.evaluate(() => { const w = __sb.world, b = w.get(__e, 'Brain').canoe, B = w.get(b, 'Boat'), a = [...w.query('Person', 'Brain')].filter(e => w.get(e, 'Brain').canoe === b), h = w.get(B.crew ?? __e, 'Health'), q = w.get(b, 'Position'); h.hp = 0; h.cause = 'frío'; return { muere: B.crew ?? __e, abordo: a, bote: [q.x, q.y, B.kind] }; })));
    else if (guardar) { await pag.evaluate(() => __sb.load(__sb.snapshot())); console.log('-- guardada y abierta'); } }
}
if (process.env.GUARDA && !fs.existsSync(process.env.GUARDA)) fs.writeFileSync(process.env.GUARDA, await pag.evaluate(() => __sb.snapshot())); await foto('final'); console.log((await pag.evaluate(() => __towns().flatMap(v => (v.log ?? []).slice(-14).map(n => `[${v.id ?? 0}] ${n.day} ${n.text}`)))).join('\n'));
await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
