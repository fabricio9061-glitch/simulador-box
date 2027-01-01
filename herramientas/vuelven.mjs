// El que escapó de un peligro, ¿vuelve a caminar a su lado como si nada?: node herramientas/vuelven.mjs SEMILLA [DIAS]
// Sigue una hora de juego a cada animal que huyó de otro al que vio u oyó, desde que deja de correr, y cuenta cuántos se quedaron a CERCA (5) casillas de ese otro, despierto,
// haciendo su vida (comer, pasear, echarse). Lo mismo con las criaturas chicas (a 2) y con los que se echan a dormir, o se despiertan, al lado de una serpiente venenosa o de un
// cazador. Aparte: cómo anda la comida y de qué mueren, para ver que el miedo no los mate de hambre.
// RAIZ=otra copia del juego, para comparar. ESCENAS=1: solo las escenas armadas (un león que se despierta con una cobra al lado, y quién se corre según su carácter).
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const E = process.env, RAIZ = E.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), { chromium } = createRequire(import.meta.url)('playwright'), malo = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const d = await readFile(path.join(RAIZ, p)); r.writeHead(200, { 'content-type': T[path.extname(p)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }); pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);
await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 120000 });
const ev = (f, a) => pag.evaluate(f, a);
await ev(async () => { __sb.clock.speed = 0; const V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], r = performance.getEntriesByType('resource').find(r => r.name.includes('entities/spawn.js')); window.azar = (await import(performance.getEntriesByType('resource').find(r => r.name.includes('core/rng.js')).name)); window.spawnAnimal = (await import(r?.name ?? '/src/entities/spawn.js' + V)).spawnAnimal; });
if (E.ESCENAS) console.log(await ev(() => {
  const __azar = azar.makeRng(7), S = __sb, W = S.world, g = S.grid, out = [], at = e => W.get(e, 'Position'), D = (a, b) => Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y), libre = [];
  for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 8; x++) { let ok = true; for (let b = -5; b <= 5 && ok; b++) for (let a = -7; a <= 7 && ok; a++) ok = g.passable(x + a, y + b); if (ok) libre.push([x, y]); }
  const caso = (id, otro, d, duerme, otroDuerme, i) => {
    const [x, y] = libre[Math.floor(libre.length * (i * 0.137 % 1))], e = spawnAnimal(W, __azar, id, x + 0.5, y + 0.5, { ageFrac: 0.4 }), o = spawnAnimal(W, __azar, otro, x + 0.5 + d, y + 0.5, { ageFrac: 0.4 });
    for (const z of [e, o]) { W.get(z, 'Position').x = z === e ? x + 0.5 : x + 0.5 + d; W.get(z, 'Position').y = y + 0.5; const n = W.get(z, 'Needs'); n.hunger = n.thirst = n.energy = 0.95; n.sleep = z === e ? (duerme ? 0.4 : 1) : otroDuerme ? 0.05 : 1; }
    const b = W.get(e, 'Brain'), B = W.get(o, 'Brain'), t0 = S.clock.tick, l = []; if (duerme) { b.job = { type: 'Sleep', t: 1 }; b.asleep = true; } if (otroDuerme) { B.job = { type: 'Sleep', t: 1 }; B.asleep = true; }
    for (let k = 0; k < 200; k++) { S.simulate(1); if (!W.has(e, 'Health') || !W.has(o, 'Health')) break; if (k === 10 && duerme) W.get(e, 'Needs').sleep = 1; if (!l.length || l.at(-1)[1] !== b.label) l.push([S.clock.tick - t0, b.label, D(e, o).toFixed(1)]); }
    const m = W.get(e, 'Genes')?.mind; out.push(`${id} con ${otro} a ${d} (valiente ${m?.bold}, nervioso ${m?.nervous}): termina a ${W.has(e, 'Health') && W.has(o, 'Position') ? D(e, o).toFixed(1) : '-'}\n    ` + l.slice(0, 9).map(z => z.join(' ')).join(' | '));
    for (const z of [e, o]) if (W.has(z, 'Position')) W.destroy(z); S.simulate(2);
  };
  let i = 1; for (let k = 0; k < 4; k++) { caso('lion', 'cobra', 1.3, true, true, i++); caso('lion', 'viper', 1.3, true, false, i++); caso('cow', 'cobra', 1.5, false, false, i++); caso('deer', 'lion', 3, false, true, i++); caso('sheep', 'wolf', 4, true, false, i++); caso('ratel', 'cobra', 1.5, false, true, i++); caso('cobra', 'lion', 1.3, false, true, i++); }
  return out.join('\n');
}));
await ev(cerca => {
  const g = __sb.grid, W = __sb.world, TK = () => __sb.clock.tick, suma = (o, k) => { o[k] = (o[k] ?? 0) + 1; }, R = window.R = { huidas: 0, comoSiNada: 0, que: {}, quien: {}, chicos: { sustos: 0, comoSiNada: 0, quien: {} }, duermen: 0, duermenAlLado: {}, despiertanAlLado: {}, yNada: {} };
  const corre = window.corre = {}, visto = new WeakSet();
  const SUSTO = /^(Flee|FleeFire|Alert|Retreat|StepAside|Protect|Threaten|Charge|Stand|StandGround|FaceOff|Mob|Hold|LeadAway|Trodden|HoleUp|DenHide|StayIn|Brood|Swim)$/, VEN = new Set(['viper', 'cobra']), NO = new Set(['viper', 'cobra', 'boa', 'snake', 'ratel', 'meerkat', 'elephant', 'unicorn', 'bigfoot']);
  const prev = new Map(), seg = new Map(), dur = new Map(), des = new Map(), sc = new Map(), vis = new Map();
  const sierpe = (e, r) => { const p = W.get(e, 'Position'); if (NO.has(W.get(e, 'Species').id)) return null; for (const o of W.query('Species', 'Position', 'Health')) if (VEN.has(W.get(o, 'Species').id) && !W.get(o, 'Brain').buried && !W.get(o, 'Brain').inDen) { const q = W.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < r) return o; } return null; };
  window.mirar = () => {
    const t = TK();
    for (const e of W.query('Brain', 'Position', 'Species')) {
      if (W.has(e, 'Person') || W.has(e, 'Critter') || !W.has(e, 'Health')) continue;
      const b = W.get(e, 'Brain'), j = b.job?.type, p = W.get(e, 'Position'), id = W.get(e, 'Species').id;
      if (j === 'StepAside' && !visto.has(b.job)) { visto.add(b.job); suma(corre, `${id}<${b.job.k}`); }
      if (b.asleep && !b.inDen) { if (!dur.get(e)) { R.duermen++; const o = sierpe(e, 2.5); if (o != null) suma(R.duermenAlLado, id + '+' + W.get(o, 'Species').id); } dur.set(e, true); }
      else { if (dur.get(e) && !b.asleep) { const o = sierpe(e, 2.5); if (o != null) { suma(R.despiertanAlLado, id + '+' + W.get(o, 'Species').id); des.set(e, { o, t }); } } dur.set(e, false); }
      const Z = des.get(e); if (Z && t - Z.t >= 50) { des.delete(e); const q = W.get(Z.o, 'Position'); if (q && Math.hypot(q.x - p.x, q.y - p.y) < 2.5 && !SUSTO.test(j ?? '')) suma(R.yNada, id); }
      if (j === 'Flee') { if (b.aware) prev.set(e, b.aware.e); continue; }
      if (prev.has(e)) { const h = prev.get(e); prev.delete(e); if (W.has(h, 'Health')) { if (!seg.has(e)) R.huidas++; seg.set(e, { h, t, n: 0 }); } }
      const S = seg.get(e); if (!S) continue;
      if (t - S.t > 150 || !W.has(S.h, 'Health') || b.inDen) { seg.delete(e); continue; }
      const q = W.get(S.h, 'Position'), d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d <= cerca && !W.get(S.h, 'Brain').asleep && !SUSTO.test(j ?? 'Alert') && ++S.n === 4) { R.comoSiNada++; suma(R.que, j); suma(R.quien, id + '<' + W.get(S.h, 'Species').id); }
    }
    for (const c of g.critters) {
      if (c.gone || !c.mi) continue;
      if (c.scareAt > 0 && c.scareAt !== vis.get(c)) { const nuevo = t - (vis.get(c) ?? -999) > 150; vis.set(c, c.scareAt); const m = (c.mem?.danger ?? []).find(m => m.at === c.scareAt && m.k); if (m) { let h = null, bd = 9; for (const o of W.query('Position', 'Health', 'Species')) if (W.get(o, 'Species').id === m.k && !W.has(o, 'Critter')) { const q = W.get(o, 'Position'), d = Math.hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; h = () => W.has(o, 'Health') && !W.get(o, 'Brain')?.asleep && W.get(o, 'Position'); } } for (const o of g.critters) if (o.k === m.k && o !== c && !o.gone) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; h = () => !o.gone && o; } } if (h) { if (nuevo) { R.chicos.sustos++; sc.set(c, { h, k: m.k, t, n: 0 }); } else if (sc.has(c)) sc.get(c).t = t; } } }
      const S = sc.get(c); if (!S) continue; const q = S.h(); if (!q || t - S.t > 150) { sc.delete(c); continue; }
      if (t - S.t > 25 && Math.hypot(c.x - q.x, c.y - q.y) <= 2 && !/^(fly|flee|under|shell|hole|den|climb|home|hide|ball|water|dive)$/.test(c.s) && ++S.n === 4) { R.chicos.comoSiNada++; suma(R.chicos.quien, `${c.k}<${S.k} ${c.s}`); }
    }
  };
}, +(E.CERCA ?? 5));
for (let d = 1; d <= (E.ESCENAS ? 0 : dias); d++) { const t0 = Date.now(), r = await ev(() => { for (let i = 0; i < 720; i++) { __sb.simulate(5); mirar(); }
  const W = __sb.world, n = {}, f = {}; for (const e of W.query('Brain', 'Needs', 'Species', 'Health')) { if (W.has(e, 'Person') || W.has(e, 'Critter')) continue; const k = W.get(e, 'Species').id; n[k] = (n[k] ?? 0) + 1; f[k] = (f[k] ?? 0) + W.get(e, 'Needs').hunger; }
  const zz = [...__sb.world.query('Needs', 'Species')].map(e => __sb.world.get(e, 'Needs').sleep ?? 1);
  return { ...R, corre, sueño: +(zz.reduce((a, b) => a + b, 0) / zz.length).toFixed(3), rendidos: zz.filter(v => v < 0.15).length, media: +(Object.values(f).reduce((a, b) => a + b, 0) / Object.values(n).reduce((a, b) => a + b, 0)).toFixed(3), quedan: n, comida: Object.fromEntries(Object.keys(n).map(k => [k, +(f[k] / n[k]).toFixed(2)])), muertes: __sb.stats.deathsOf, cuenta: Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /^(noVuelve|seCorre|despiertaY|ruido)/.test(k))) }; });
  console.log(`día ${d} (${Math.round((Date.now() - t0) / 1000)} s)`); for (const k in r) console.log('  ' + k, JSON.stringify(r[k])); }
console.log(malo.length ? 'ERRORES\n' + [...new Set(malo)].join('\n').slice(0, 2000) : 'sin errores'); await nav.close(); srv.close();
