// ¿Decide cada uno? (world/own-call.js y ai/own-hours.js) Suelta dos pueblos en una isla, los enemista, deja pasar los días y cuenta quién dijo que sí y quién que no.
//   node herramientas/decide-cada-uno.mjs REPO SEMILLA DIAS
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }), errs = []; pag.on('pageerror', e => errs.push(String(e.stack ?? e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const uno = await pag.evaluate(async () => {
  const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0; const g = S.grid, c = [];
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (g.passable(x + a, y + b, false)) n++; c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const A = c[0], B = c.find(q => Math.hypot(q[1] - A[1], q[2] - A[2]) > 38) ?? c[1];
  for (const [, x, y] of [A, B]) for (let i = 0; i < 14; i++) S.summon(x + i % 4, y + (i / 4 | 0));
  S.simulate(300); const v = document.querySelector('script[src*="main.js"]')?.src.match(/v=(\d+)/)?.[1] ?? 0; let O = null;
  try { O = await import(`/src/world/own-call.js?v=${window.__v = [...performance.getEntriesByType('resource')].map(r => r.name).find(n => n.includes('own-call.js'))?.match(/v=(\d+)/)?.[1] ?? v}`); } catch { return 'sin own-call.js'; }
  const w = S.world, P = [...w.query('Person', 'Health', 'Brain')], pc = L => `${L.filter(Boolean).length}/${L.length}`, t = S.clock.tick, ev = k => ({ evac: { since: 1 + k, vx: 0, vy: 0, safe: k === 1, rad: k === 2 }, leader: null }), out = {};
  out.armas = pc(P.map(e => O.armsWill(w, e, null, false) > 0.46)); out.armasGuerra = pc(P.map(e => O.armsWill(w, e, null, true) > 0.5)); out.curar = pc(P.map(e => O.healWill(w, e) > O.HEALS)); out.mandar = pc(P.map(e => O.wantsRule(w, e)));
  for (const k of [0, 1, 2]) out['irse' + k] = pc(P.map(e => { const b = w.get(e, 'Brain'), s = b.evacSay, r = (b.evacSay = null, O.leavesTown(w, e, ev(k), t)); b.evacSay = s; return r; }));
  out.atacar = pc(P.map(e => { const b = w.get(e, 'Brain'), s = b.raidSay, r = O.joinsRaid(w, { leader: null, fear: 0.3 }, e, { until: 7 }, [], t); b.raidSay = s; return r; }));
  const M = P.filter(e => w.get(e, 'Sex').sex === 'M'), F = P.filter(e => w.get(e, 'Sex').sex === 'F'); out.parejas = pc(M.flatMap(m => F.map(f => O.fancies(w, m, f) && O.fancies(w, f, m)))); return out;
});
console.log(JSON.stringify(uno));
for (let d = 0; d < +dias; d++) console.log(JSON.stringify(await pag.evaluate(d => {
  const S = __sb, w = S.world, V = [S.village, ...(S.village?.rivals ?? [])];
  if (d === 1) for (const v of V) for (const u of V) if (v !== u) { const r = v.relations?.[u.id ?? 0]; if (r) r.opinion = -0.9; }   // al segundo día se odian
  for (let i = 0; i < 24; i++) S.simulate(150); const n = {}; for (const c of S.grid.critters) if (['lizard', 'chameleon', 'hedgehog', 'mole', 'octopus', 'seaotter', 'axolotl', 'scorpion'].includes(c.k) && !c.gone) { n[c.k] = (n[c.k] ?? 0) + 1; if (c.young) n[c.k + 'Cría'] = (n[c.k + 'Cría'] ?? 0) + 1; }
  const P = [...w.query('Person', 'Health')]; return { d: d + 1, gente: P.length, parejas: P.filter(e => w.get(e, 'Family')?.partner != null).length, soldados: P.filter(e => w.has(e, 'Soldier')).length, sanadores: P.filter(e => w.has(e, 'Healer')).length, lobos: [...w.query('Species')].filter(e => w.get(e, 'Species').id === 'wolf' && !w.has(e, 'Carcass')).length, n, diario: V.map(v => (v.log ?? []).slice(-14).map(l => l.text)) };
}, d)));
if (process.argv[5]) await pag.screenshot({ path: process.argv[5] });
console.log(errs.length ? 'ERRORES\n' + errs.slice(0, 5).join('\n') : 'Sin errores'); await nav.close(); srv.close();
