// El jefe de los soldados y lo que pasa cuando le dicen que no (world/discipline.js). Dos pueblos en guerra: arma cada caso cambiando el carácter de quien guía y
// del jefe, y muestra qué quedó en el diario. Después deja pasar los días sin tocar nada.
//   node herramientas/soldados.mjs REPO SEMILLA DIAS [captura.png]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }), errs = []; pag.on('pageerror', e => errs.push(String(e.stack ?? e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async () => {
  const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0; const g = S.grid, c = [];
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (g.passable(x + a, y + b, false)) n++; c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const A = c[0], B = c.find(q => Math.hypot(q[1] - A[1], q[2] - A[2]) > 38) ?? c[1];
  for (const [, x, y] of [A, B]) for (let i = 0; i < 16; i++) S.summon(x + i % 4, y + (i / 4 | 0));
  S.simulate(300); for (let i = 0; i < 30 && S.village?.leader == null; i++) S.simulate(150); const v = document.documentElement.innerHTML.match(/main\.js\?v=(\d+)/)[1]; window.D = await import(`/src/world/discipline.js?v=${v}`); window.towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(v => !v.race);
});
for (const [jefe, guia, amor] of [['generoso', 'justo', -0.5], ['justo', 'justo', -0.3], ['tirano', 'tirano', -0.5], ['tirano', 'generoso', -0.5], ['tirano', 'justo', -0.5], ['pide', 'tirano', -1], ['pide', 'justo', -1]]) console.log(JSON.stringify(await pag.evaluate(([jefe, guia, amor]) => {
  const S = __sb, w = S.world, v = towns()[0], t0 = S.clock.tick, people = [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && w.get(e, 'Age').ticks > w.get(e, 'Age').max * 0.15), saved = JSON.stringify([v.log, v.fear]);
  const L = people.filter(e => e !== v.leader).slice(0, 5); for (const e of people) { if (w.has(e, 'Soldier')) w.remove(e, 'Soldier'); w.get(e, 'Brain').raidSay = undefined; }
  for (const e of L) w.add(e, 'Soldier', { xp: 10, weapon: null, kills: 0, since: t0 }); v.captain = L[0]; v.capAt = t0; v.capNo = null; v.raidRest = 0; v.sentence = null; v.log = [];
  const P = e => w.get(e, 'Person'), was = [P(v.leader).temper, P(L[0]).temper], B = e => (w.has(e, 'Bonds') ? w.get(e, 'Bonds') : (w.add(e, 'Bonds', { of: {} }), w.get(e, 'Bonds'))).of, pone = (a, b, x) => { B(a)[b] = x; };
  P(v.leader).temper = guia; if (jefe !== 'pide') P(L[0]).temper = jefe; pone(L[0], v.leader, jefe === 'pide' ? -1 : 1); if (jefe === 'pide') for (const o of L.slice(1)) pone(L[0], o, -1); else for (const o of L.slice(1)) pone(L[0], o, 1);
  for (const o of L.slice(1)) { pone(o, L[0], amor); pone(o, v.leader, 0); } w.get(v.leader, 'Brain').hum && (w.get(v.leader, 'Brain').hum.defied = {}); w.get(L[0], 'Brain').hum && (w.get(L[0], 'Brain').hum.defied = {});
  const H = L.map(e => w.get(e, 'Health')); H.forEach(h => { h.hp = h.max; }); const out = [];
  for (let k = 0; k < 4; k++) { v.raidRest = 0; const S2 = L.filter(e => w.has(e, 'Soldier')); if (S2.length < 2 || v.captain == null) break; const tk = t0 + k * 10; out.push(D.muster(w, S.grid, v, { target: 1, until: tk + 5 + k }, S2, tk, 'el otro pueblo').length); if (v.sentence) out.push(v.sentence.kind); v.sentence = null; }
  const pens = L.map(e => D.disciplineThought(w, e, t0)).filter(Boolean).slice(0, 3), txt = v.log.map(q => q.text), filas = D.armyRows(w, v, L[1], t0).map(q => q.join(': ')); [P(v.leader).temper, P(L[0]).temper] = was; [v.log, v.fear] = JSON.parse(saved); v.log ??= []; v.raidRest = 0;
  for (const e of L) { w.get(e, 'Brain').raidSay = undefined; const h = w.get(e, 'Brain').hum; if (h) h.scold = h.duty = undefined; for (const o of L) if (o !== e) B(e)[o] = 0.1; B(e)[v.leader] = 0.1; } return { jefe, guia, van: out, txt, pens, filas };
}, [jefe, guia, amor]), null, 1));
let visto = [];
for (let d = 0; d < +dias; d++) { const r = await pag.evaluate(d => {
  const S = __sb, w = S.world, V = towns(); if (d === 0) for (const v of V) for (const u of V) if (v !== u) { const r = v.relations?.[u.id ?? 0]; if (r) r.opinion = -0.9; }
  const feas = {}; for (let i = 0; i < 24; i++) { S.simulate(150); for (const e of w.query('Soldier', 'Brain')) if (D.dutyOf(w.get(e, 'Brain'), S.clock.tick)) { const k = w.get(e, 'Brain').job?.type; feas[k] = (feas[k] ?? 0) + 1; } }
  return { d: d + 1, feas, gente: [...w.query('Person', 'Health')].length, pueblos: V.map(v => ({ sold: D.soldiersOf(w, v).length, jefe: D.captainOf(w, v), log: (v.log ?? []).filter(q => /oldado|atac|mando|guerra|amenaz|perdon|conden|echó|armas/.test(q.text)).map(q => `${q.day}: ${q.text}`) })) };
}, d); r.pueblos.forEach(p => { p.log = p.log.filter(t => !visto.includes(t)); visto.push(...p.log); }); console.log(JSON.stringify(r, null, 1)); }
if (process.argv[5]) await pag.screenshot({ path: process.argv[5] });
console.log(errs.length ? 'ERRORES\n' + errs.slice(0, 5).join('\n') : 'Sin errores'); await nav.close(); srv.close();
