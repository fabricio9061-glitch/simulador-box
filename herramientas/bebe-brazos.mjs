// Quien lleva un bebé en brazos: cómo se ve en tierra, vadeando y nadando, en cada raza; y que no haga guardia mientras lo lleva.
//   node herramientas/bebe-brazos.mjs carpeta [semilla]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [sale = '/tmp/bebe', semilla = '777'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/json' }); r.end(e ? '' : d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 420 }, deviceScaleFactor: 2, locale: 'es' }), errs = new Set(); pag.on('pageerror', e => errs.add(String(e.stack ?? e).slice(0, 300)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const dato = await pag.evaluate(async () => {
  const S = __sb, w = S.world, g = S.grid, m = S.map; S.clock.speed = 0;
  const V = (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], mod = n => import(`/src/${n}?v=${V}`);   // los dos módulos que usa se importan con versión
  const { wadeRows } = await mod('render/wade.js');
  let C = null, bd = 1e9; for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 8; x++) { const d = Math.hypot(x - g.w / 2, y - g.h / 2); let ok = d < bd; for (let a = -4; ok && a <= 4; a++) ok = m.bio[y * g.w + x + a] === 5; if (ok) { bd = d; C = [x, y]; } }
  const razas = [undefined, 'orc', 'elf', 'dwarf', 'neander'], moms = [];
  for (const r of razas) { const old = new Set(w.query('Person')); for (let i = 0; i < 6; i++) S.summon(C[0] + i % 3, C[1] + (i / 3 | 0), r); const L = [...w.query('Person')].filter(e => !old.has(e)), f = L.find(e => w.get(e, 'Sex').sex === 'F') ?? L[0], k = L.find(e => e !== f); w.get(f, 'Sex').sex = 'F'; moms.push([f, k]); }
  for (const [f, k] of moms) {
    w.add(f, 'Soldier', { xp: 0, weapon: 'lanza', kills: 0, since: 0 }); w.add(f, 'Basket', { left: 50 });
    w.add(k, 'Family', { ...(w.get(k, 'Family') ?? {}), mother: f }); w.get(k, 'Age').ticks = 100; w.get(k, 'Age').stage = 'young';
  }
  const quedan = new Set(moms.flat()); for (const e of w.query('Person')) if (!quedan.has(e)) { const p = w.get(e, 'Position'); p.x = p.px = C[0]; p.y = p.py = C[1] + 9; }
  const wet = []; for (let y = 4; y < g.h - 4; y++) for (let x = 4; x < g.w - 4; x++) { const i = y * g.w + x; wet.push([x, y, wadeRows(g, x + 0.5, y + 0.85, i, true, true), g.lakeWet?.[i]]); }
  const hondo = new Map(wet.map(q => [q[1] * g.w + q[0], q[2]])), spot = lo => wet.filter(q => { for (let a = -2; a <= 2; a++) { const d = hondo.get(q[1] * g.w + q[0] + a) ?? 0; if (d < lo || d > lo + 4) return false; } return true; }).sort((a, b) => Math.hypot(a[0] - C[0], a[1] - C[1]) - Math.hypot(b[0] - C[0], b[1] - C[1]))[0];
  window.__bebe = { moms, C, wade: spot(4) ?? spot(2), pon(x, y, how) { moms.forEach(([f, k], i) => { const M = w.get(f, 'Mover'), B = w.get(f, 'Brain'); for (const e of [f, k]) { const p = w.get(e, 'Position'); p.x = x + (i - 2) * (how === 'tierra' ? 1.5 : 1.1); p.y = y; p.px = p.x; p.py = p.y; p.face = i % 2 ? -1 : 1; w.get(e, 'Mover').path.length = 0; }
      M.swim = how === 'nada' ? 2 : 0; M.ford = how === 'vadea' ? 1 : 0; B.babe = how === 'sin' ? -99 : S.clock.tick; B.inside = B.asleep = false; B.job = { type: 'Idle' }; w.get(k, 'Brain').inside = false; w.get(k, 'Brain').asleep = false; w.get(k, 'Brain').job = { type: 'InArms', mom: f }; });
    S.cam.z = 14; S.cam.x = 450 - x * 6 * 14; S.cam.y = 215 - y * 6 * 14; } };
  // ¿cuántas ganas de guardia le quedan?
  const { offDuty, dutyScores, DUTY } = await mod('world/motherhood.js'), f = moms[0][0], t = S.clock.tick, full = () => Object.fromEntries(DUTY.map(k => [k, 1])), ctx = { w, tick: t, village: S.village };
  const B = w.get(f, 'Brain'); B.babe = t; const con = full(); dutyScores(ctx, f, con); B.babe = -99; const suelta = offDuty(w, f, t + 100);
  w.add(f, 'Pregnancy', { since: t, dueAt: t + 1000, father: {} }); const prenada = full(); dutyScores(ctx, f, prenada); w.get(f, 'Pregnancy').dueAt = t + 9000; const pronto = full(); w.get(moms[0][1], 'Family').mother = null; dutyScores(ctx, f, pronto); w.get(moms[0][1], 'Family').mother = f; w.remove(f, 'Pregnancy');
  const { staysHome } = await mod('world/motherhood.js'); let queda = 0; for (let d = 0; d < 20; d++) for (const [q] of moms) queda += staysHome(w, q, t + d * 3600) ? 1 : 0;
  return { con, prenada, pronto, suelta, sequedan: queda + ' de 100', vadeo: window.__bebe.wade, C };
});
console.log(JSON.stringify(dato));
await pag.addStyleTag({ content: '#menu,.toolbar,.side,.dock,.hud,.top,.tip,#toasts{opacity:0!important} body > *:not(canvas):not(:has(canvas)){opacity:0!important}' });
for (const how of ['tierra', 'vadea', 'nada']) { await pag.evaluate(how => { const b = __bebe, [x, y] = how === 'tierra' ? b.C : b.wade; b.pon(x + 0.5, y + 0.5, how); }, how); await pag.waitForTimeout(1500); await pag.screenshot({ path: `${sale}/${how}.png` }); }
// Un lobo: lejos, encima del bebé, y encima de otra persona. «planta» es cuántas ganas tiene de hacerle frente (0: escapa o sigue en lo suyo).
console.log('lobo', JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, w = S.world, { standScore } = await import('/src/ai/stand.js'), { mindOf } = await import('/src/ai/mind.js'), [[f, k], [otra]] = __bebe.moms, R = {}; let t = S.clock.tick;
  __bebe.pon(__bebe.C[0], __bebe.C[1], 'tierra'); const p = w.get(f, 'Position'), L = [...w.query('Species', 'Brain', 'Position')].find(e => w.get(e, 'Species').id === 'wolf'), q = w.get(L, 'Position');
  for (const [n, d, quien, bebe] of [['lejos', 5, k, 1], ['encimaDelBebe', 1, k, 1], ['deOtraConBebe', 1, otra, 1], ['deOtraSinBebe', 1, otra, 0]]) {
    t += 10; q.x = p.x + d; q.y = p.y; w.get(L, 'Brain').job = { type: 'Hunt', target: quien }; w.get(f, 'Brain').babe = bebe ? t : -99; w.get(f, 'Brain').job = null; w.get(f, 'Brain').alertUntil = t + 99;
    const o = { Flee: 1 }; R[n] = { planta: +standScore({ w, tick: t, village: S.village, grid: S.grid }, f, o).toFixed(2), escapar: o.Flee };
  }
  w.get(L, 'Brain').job = null; q.x += 20; w.get(f, 'Brain').babe = -99; w.get(f, 'Brain').job = null; return { ...R, coraje: +mindOf(w, f).bold.toFixed(2) };
})));
// Medio día por su cuenta, en un pueblo nuevo con embarazadas que son guerreras: ninguna hace guardia mientras espera o lleva al bebé.
console.log('partida', JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, w = S.world, T = 3600, V = (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], { unfit, laden, DUTY } = await import(`/src/world/motherhood.js?v=${V}`), R = { guardia: {}, conBebe: {}, otros: {}, partos: 0 };
  window.requestAnimationFrame = () => 0; for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.job?.type === 'Idle') b.job = null; } const F = [...w.query('Person', 'Sex', 'Brain')].filter(e => w.get(e, 'Sex').sex === 'F' && w.get(e, 'Age').stage !== 'young' && !w.has(e, 'Pregnancy')).slice(0, 8), dad = [...w.query('Person', 'Sex')].find(e => w.get(e, 'Sex').sex === 'M');
  F.forEach((e, i) => { w.get(e, 'Brain').babe = -99; if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { xp: 0, weapon: 'lanza', kills: 0, since: 0 }); w.add(e, 'Pregnancy', { since: S.clock.tick - 2 * T, dueAt: S.clock.tick + 150 + i * 60, father: { ...w.get(dad, 'Genes') }, fatherId: dad, dadKind: 'human' }); });
  const before = new Set(w.query('Person')), end = performance.now() + 30000; let n = 0;
  while (n < 2400 && performance.now() < end) { S.simulate(10); n += 10;
    for (const e of w.query('Person', 'Brain')) { if (w.has(e, 'Carcass')) continue; const t = S.clock.tick, j = w.get(e, 'Brain').job?.type ?? '-'; if (!unfit(w, e, t)) { if (DUTY.includes(j)) R.otros[j] = (R.otros[j] ?? 0) + 1; continue; } if (DUTY.includes(j)) R.guardia[j] = (R.guardia[j] ?? 0) + 1; else if (laden(w, e, t)) R.conBebe[j] = (R.conBebe[j] ?? 0) + 1; } }
  R.partos = [...w.query('Person')].filter(e => !before.has(e)).length; R.ticks = n; return R;
})));
console.log('errores', [...errs]); await nav.close(); srv.close();
