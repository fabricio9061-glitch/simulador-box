// ¿Se pierde trigo o pan al guardar y abrir mientras alguien hornea? Pone un molino y trigo, espera a que alguien esté en cada momento de la hornada, y cuenta antes y después de abrir.
//   node herramientas/pan-guardar.mjs [semilla] [market para que cada cosa tenga dueño]      RAIZ=otra carpeta prueba otra versión
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', econ = ''] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 800, height: 600 }, locale: 'es' }); pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 400)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
pag.on('console', m => { if (/^·/.test(m.text())) console.log(m.text()); });
await pag.evaluate(async ([econ, fases]) => {
  const S = __sb, out = { push: t => console.log('· ' + t) }; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  const v0 = document.querySelector('script[src*="main.js"]').src.split('v=')[1], [W, H] = await Promise.all([`/src/world/workshops.js?v=${v0}`, '/src/world/housing.js'].map(p => import(p)));
  const g = S.grid, c = []; for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let k = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * g.w + x + a])) k++; if (k > 90) c.push([k, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const [, X, Y] = c[0]; for (let i = 0; i < 14; i++) S.summon(X + i % 5 - 2, Y + (i / 5 | 0) - 1);
  for (const e of [...S.world.query('Brain')]) if (!S.world.has(e, 'Person')) S.world.destroy(e);   // sin animales: más rápido y nadie los corre
  for (let i = 0; i < 400; i++) S.simulate(1);
  out.push('listo');
  const fill = () => { const v = S.village, s = v.mill == null && H.hutSite(S.grid, v, 'mill'); if (s) W.makeWorkshop(S.world, S.grid, v, s[0], s[1], 6); const st = S.world.get(v.storage, 'Structure'); if (st.kind === 'stash') st.kind = 'storage';
    const it = S.world.get(v.storage, 'Inventory').items; Object.assign(it, { wheat: 60, bread: 0, berries: 80, whoe: 4, axe: 4, pick: 4, spear: 6, rod: 4, wood: 20, basket: 4, knife: 8 });
    if (econ) { v.econ = { k: econ, at: S.clock.tick, n: 1, of: 1 }; v.own = {}; [...S.world.query('Person', 'Home')].forEach((e, i) => { v.own[e] = { g: { wheat: i < 5 ? 12 : 0 }, c: 0 }; }); } };
  const sum = () => { const n = { trigo: 0, pan: 0, enMano: 0, dueños: 0, deuda: 0 }, w = S.world; for (const e of w.query('Inventory')) { const it = w.get(e, 'Inventory').items; n.trigo += it.wheat ?? 0; n.pan += it.bread ?? 0; } for (const e of w.query('Brain', 'Person')) { const b = w.get(e, 'Brain'), j = b.job; if (j?.type === 'Craft' && j.paid?.wheat && !j.done) n.enMano += j.paid.wheat; for (const q of Object.values(b.loaves ?? {})) n.deuda += q; } for (const a of Object.values(S.village.own ?? {})) n.dueños += a.g.wheat ?? 0; return n; };
  for (const phase of fases) {
    fill(); let hit = false;
    for (let i = 0; i < 2500 && !hit; i++) { if (i % 50 === 0) for (const e of S.world.query('Person', 'Brain')) { S.world.get(e, 'Brain').task = 'crafter'; const n = S.world.get(e, 'Needs'); n.hunger = n.thirst = n.energy = 1; } S.simulate(1); hit = [...S.world.query('Person', 'Brain')].some(e => { const j = S.world.get(e, 'Brain').job; return j?.type === 'Craft' && j.recipe === 'bread' && j.phase === phase; }); }
    if (!hit) { out.push(`${phase}: nadie llegó a ese momento (panes ${S.grid.eth?.panes ?? 0}, hora ${(S.clock.tick / 3600 % 1).toFixed(2)}, en qué andan: ${[...S.world.query('Person', 'Brain')].map(e => S.world.get(e, 'Brain').job?.type).join(' ')})`); continue; }
    const a = sum(), s = S.snapshot(); S.load(s); S.clock.speed = 0; const b = sum();
    if (econ) out.push(phase + ' de quién: ' + JSON.stringify([...S.world.query('Person', 'Brain')].map(e => JSON.parse(s).world.stores.Brain.find(r => r[0] === e)?.[1].took).filter(Boolean)));
    out.push(`${phase}: trigo ${a.trigo} + ${a.enMano} en mano, pan ${a.pan}, con dueño ${a.dueños}, pan para otros ${a.deuda} → al abrir trigo ${b.trigo}, pan ${b.pan}, con dueño ${b.dueños}, pan para otros ${b.deuda} ${a.trigo + a.enMano === b.trigo && a.pan === b.pan && a.deuda === b.deuda ? 'BIEN' : 'SE PIERDE'}`);
  }
}, [econ, (process.env.FASES ?? 'fetch,grind,work,bring').split(',')]);
await nav.close(); srv.close();
