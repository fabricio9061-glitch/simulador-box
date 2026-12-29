// El puesto de mercado, de punta a punta: dos grupos de aldeanos, uno con su puesto ya hecho, y un comerciante que sale para allá.
//   node herramientas/comercio/puesto.mjs SEMILLA CARPETA      anota cada paso y deja capturas (atiende.png, trato.png, ficha.png...)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla = '11', out = '/tmp/puesto'] = process.argv.slice(2), RAIZ = process.cwd(); fs.mkdirSync(out, { recursive: true });
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2, locale: 'es-AR' }); let bad = 0; pag.on('pageerror', e => { bad++; console.log('ERR', String(e.stack ?? e).slice(0, 700)); });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const shot = async (n, x, y, z = 6, sel = null) => { await pag.evaluate(([x, y, z, sel]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; __sb.select(sel); }, [x, y, z, sel]); await pag.waitForTimeout(2500); await pag.screenshot({ path: `${out}/${n}.png` }); };
const A = await pag.evaluate(async () => {
  const S = __sb; S.clock.speed = 0; const w = S.world, g = S.grid, W = g.w, ver = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], src = await (await fetch('src/main.js' + ver)).text(), imp = n => import(new URL('src/' + n + (src.includes(n + ver) ? ver : ''), location.href));
  const C = []; for (let y = 10; y < g.h - 10; y += 2) for (let x = 10; x < W - 10; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.passable(x + a, y + b) && !g.tree[(y + b) * W + x + a] && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; C.push([n, x, y]); }
  C.sort((a, b) => b[0] - a[0]); const a = C[0], P = await imp('ai/pathfinding.js'), b = C.find(c => { const d = Math.hypot(c[1] - a[1], c[2] - a[2]); return d > 28 && d < 60 && P.findPath(g, a[1], a[2], c[1], c[2], { adjacent: true, maxNodes: 20000 }); });
  for (const c of [a, b]) for (let i = 0; i < 9; i++) S.summon(c[1] + i % 3, c[2] + (i / 3 | 0));
  S.simulate(3600 + 1500); const M = window.__M = { stall: await imp('world/stall.js'), raise: await imp('world/raise-works.js'), trade: await imp('world/trade.js'), plan: await imp('world/townplan.js'), housing: await imp('world/housing.js'), K: await imp('world/kingdoms.js') };
  const towns = M.towns = M.K.allVillages(S.village).filter(v => v.center && v.storage != null), [v, u] = towns, give = (t, o) => { const I = w.get(t.storage, 'Inventory').items; for (const k in o) I[k] = (I[k] ?? 0) + o[k]; };
  give(v, { iron: 14, spear: 6, coat: 9, wheat: 90, wood: 40 }); give(u, { wood: 90, honey: 20, stone: 70, wool: 24, wheat: 90 });
  for (const t of towns) if (w.get(t.storage, 'Structure').kind === 'stash') w.get(t.storage, 'Structure').kind = 'camp';
  u.guests = { [v.id ?? 0]: v.center }; const at = M.housing.hutSite(g, u, 'market'); if (!at) return { towns: towns.length, at: 'sin lugar' };
  for (let b = -4; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = (at[1] + b) * W + at[0] + a; g.tree[i] = 0; g.bush[i] = 0; }
  const t = M.t = M.stall.makeMarket(w, g, u, at[0], at[1]); w.get(t, 'Structure').why = at.why; g.buildVersion++;
  return { day: S.clock.tick / 3600, towns: towns.map(t => [t.id ?? 0, t.center, w.get(t.storage, 'Structure').kind, t.huts.length]), at, why: at.why };
});
console.log(JSON.stringify(A)); if (typeof A.at === 'string' || !A.at) process.exit(1);
await shot('vacio', A.at[0], A.at[1]);
// sale uno para allá
await pag.evaluate(HORA => { const S = __sb, w = S.world, M = __M, [v, u] = M.towns; while (S.clock.tick % 3600 > HORA + 100 || S.clock.tick % 3600 < HORA) S.simulate(1);
  const e = [...w.query('Person', 'Home', 'Brain')].find(o => (w.get(o, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(o, 'Leader') && !w.has(o, 'Soldier') && w.get(o, 'Age').ticks > 20 * 3600 && !w.has(o, 'Pregnancy')); M.e = e;
  w.get(e, 'Needs').hunger = w.get(e, 'Needs').energy = 1; w.get(e, 'Brain').trade = { from: v.id ?? 0, to: u.id ?? 0, phase: 'load', bag: {}, got: {}, food: {}, at: S.clock.tick, want: null, sea: null }; v.caravan = { trader: e, to: u.id ?? 0, at: S.clock.tick }; }, process.argv[4] === 'nadie' ? 2700 : 1100);
// ya llegó, con su fardo, y sin animales ni hambre ni frío que corten: lo que se mira es el puesto
await pag.evaluate(() => { const S = __sb, w = S.world, M = __M;
    for (const o of [...w.query('Species')]) if (!w.has(o, 'Person')) w.destroy(o);
    { const T = w.get(M.e, 'Brain').trade, q = M.stall.frontOf(w, S.grid, M.t), p = w.get(M.e, 'Position'); Object.assign(T, { phase: 'visit', bag: { iron: 5, coat: 2, spear: 2 }, food: { bread: 4 }, left: S.clock.tick }); p.x = q[0] + 0.5; p.y = q[1] + 0.5; w.get(M.e, 'Mover').path = []; w.get(M.e, 'Brain').job = null; w.get(M.e, 'Brain').nextThink = 0; }
});
// node herramientas/comercio/puesto.mjs SEMILLA CARPETA nadie: nadie del pueblo se acerca, desde la tarde. Tiene que esperar toda la noche en el puesto, irse al almacén recién a los 700 pasos de día, y ahí cerrar el trato.
if (process.argv[4] === 'nadie') {
  const r = await pag.evaluate(() => { const S = __sb, w = S.world, M = __M, L = []; let last = '';
for (let i = 0; i < 5000; i++) { const b = w.get(M.e, 'Brain'), T = b?.trade; if (!T) { L.push('fin ' + (S.clock.tick / 3600).toFixed(3) + ' ' + (b?.label ?? 'murió')); break; }
      if (T.phase === 'deal' && !T.direct) { if (b.job) { b.job.busy ??= {}; for (const o of w.query('Person')) b.job.busy[o] = 1e12; } }
      else if (T.direct && b.job?.busy && !M.libre) { b.job.busy = {}; M.libre = 1; }
      S.simulate(1); const n = w.get(M.e, 'Needs'); if (n && !T.direct) { n.hunger = n.energy = n.thirst = 1; if (n.warm != null) n.warm = 1; }
      const k = [T.phase, !!T.direct, S.clock.isNight, b.label].join('|'); if (k !== last) { last = k; L.push([(S.clock.tick / 3600).toFixed(3), k, 'de día ' + (T.idle ?? 0), 'espera ' + (T.wait ?? 0)].join('  ')); } }
    return [...L, ...M.towns.map(v => (v.log ?? []).slice(-3).map(l => l.text).join(' / '))]; });
  console.log(r.join('\n'), '\nerrores:', bad); await nav.close(); srv.close(); process.exit(bad ? 1 : 0);
}
const done = new Set();
for (let k = 0; k < 90; k++) {
  const R = await pag.evaluate(() => { const S = __sb, w = S.world, M = __M, foto = [];
    for (let n = 0; n < 60; n++) { S.simulate(2); if (S.clock.tick % 20 < 2) for (const o of w.query('Person', 'Needs')) { const q = w.get(o, 'Needs'); q.hunger = q.energy = 1; if (q.thirst != null) q.thirst = 1; if (q.warm != null) q.warm = 1; }
      const b = w.get(M.e, 'Brain'), st = w.get(M.t, 'Structure'), h = M.stall.keeperOf(w, M.t), hb = h != null && w.get(h, 'Brain'), was = M.h != null && M.h !== h ? w.get(M.h, 'Brain')?.job : null; if (h != null) M.h = h;
      const r = { d: (S.clock.tick / 3600).toFixed(3), T: b?.trade && b.trade.phase, l: b?.label, h, in: M.stall.keeperIn(w, M.t) != null, hl: hb && hb.job.type + ' ' + (hb.job.phase ?? '') + ': ' + (hb.job.label ?? ''), box: JSON.stringify(w.get(M.t, 'Inventory').items), deals: st.deals, due: !!st.due, dejó: was?.type }, k = [r.T, r.l, r.hl, r.box].join('|');
      if (k !== M.k) { M.k = k; foto.push(r); if (/Llevando al puesto|Tend mind|Llevando al almacén/.test(r.hl || '') || /Regateando/.test(r.l ?? '')) break; } }
    return foto; });
  if (k === 0) await pag.evaluate(() => { __sb.clock.speed = 0; });
  for (const r of R) console.log(JSON.stringify(r));
  const r = R.at(-1); if (!r) continue;
  for (const [n, ok] of [['trae', /Llevando al puesto/.test(r.hl ?? '')], ['atiende', r.in && /Tend mind/.test(r.hl ?? '')], ['trato', /Regateando/.test(r.l ?? '')], ['guarda', /Llevando al almacén/.test(r.hl ?? '')]]) if (ok && !done.has(n)) { done.add(n); await shot(n, A.at[0], A.at[1], 9); if (n === 'atiende') await shot('ficha', A.at[0], A.at[1], 5, await pag.evaluate(() => __M.t)); }
  if (r.T === null || r.T === undefined) if (done.has('trato') && done.has('guarda')) break;
}
console.log(await pag.evaluate(() => JSON.stringify(__M.towns.map(v => (v.log ?? []).slice(-7).map(l => l.day + ' ' + l.text)), null, 1)), 'errores:', bad);
await pag.evaluate(() => __sb.load(__sb.snapshot())).catch(e => console.log('guardar:', String(e).slice(0, 200)));
await nav.close(); srv.close();
