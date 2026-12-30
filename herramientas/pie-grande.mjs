// Prueba a Pie Grande en el juego: node herramientas/pie-grande.mjs [semilla] [días] [carpeta de las capturas]
// Arma un pueblo, suelta a Pie Grande en el monte y mira qué hace cada noche, quién lo ve, qué hace la gente y qué se cuentan. Al final guarda, abre y lo vuelve zombie.
// Con MUNDO=archivo guarda ahí el pueblo ya armado y la vez siguiente arranca de ese (así se pueden correr varias partes a la vez).
// Con PARTE=vida (o gestos, guardar) hace solo esa parte.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/pie-grande';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: +(process.env.ESCALA ?? 1), locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 30000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q), sim = n => pag.evaluate(n => __sb.simulate(n), n);
await pag.evaluate(() => {
  __sb.clock.speed = 0; window.W = new Proxy({}, { get: (_, k) => (typeof __sb.world[k] === 'function' ? __sb.world[k].bind(__sb.world) : __sb.world[k]) });
  window.gente = () => [...W.query('Person', 'Brain', 'Health')].filter(e => !W.has(e, 'Carcass'));
  window.st = () => { const b = W.get(X, 'Brain'), n = W.get(X, 'Needs'), H = W.get(X, 'Health'), p = W.get(X, 'Position'); return !H ? 'murió' : { hora: +__sb.clock.hour.toFixed(1), hp: Math.round(H.hp), h: +n.hunger.toFixed(2), sed: +(n.thirst ?? 1).toFixed(2), en: +n.energy.toFixed(2), job: b.job?.type, lab: b.label, x: Math.round(p.x), y: Math.round(p.y), harto: Math.round(b.eth?.bother ?? 0) }; };
});
ver(await pag.evaluate(() => ![...W.query('Species')].some(e => W.get(e, 'Species').id === 'bigfoot')), 'la isla empieza sin Pie Grande');
const foto = async (n, z = 11, dy = -2) => { await pag.evaluate(([z, dy]) => { const p = W.get(window.FOCO ?? X, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y + dy) * 6 * z; }, [z, dy]); await pag.waitForTimeout(250); await pag.screenshot({ path: `${salida}/${n}.png` }); };
const hasta = (a, b) => pag.evaluate(([a, b]) => { for (let i = 0; i < 200 && !(__sb.clock.hour >= a && __sb.clock.hour < b); i++) __sb.simulate(20); }, [a, b]);
const mundo = process.env.MUNDO, guardado = mundo ? await readFile(mundo, 'utf8').catch(() => null) : null;
if (guardado) await pag.evaluate(t => __sb.load(t), guardado);
else {
  // Un pueblo al lado del monte.
  const sitio = await pag.evaluate(() => {
    const S = __sb, m = S.map, g = S.grid, WW = g.w, HH = g.h; let best = null, bs = -1;
    for (let y = 12; y < HH - 12; y += 3) for (let x = 12; x < WW - 12; x += 3) { let k = 0, t = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (g.passable(x + u, y + v, false)) k++; if (k < 66) continue; for (let v = -14; v <= 14; v++) for (let u = -14; u <= 14; u++) if (g.inside(x + u, y + v) && g.tree[(y + v) * WW + x + u]) t++; if (t > bs) { bs = t; best = [x, y]; } }
    for (let i = 0; i < 10; i++) S.summon(best[0] + i % 4, best[1] + (i / 4 | 0)); return [...best, bs];
  });
  console.log('pueblo en', sitio); await hasta(19, 19.5);
  await sim(5400); await hasta(19, 19.6);
  if (mundo) await writeFile(mundo, await pag.evaluate(() => __sb.snapshot()));
}
// Se suelta con la herramienta del menú, como lo haría quien juega.
await pag.evaluate(() => { const g = __sb.grid, v = [__sb.village, ...(__sb.village.rivals ?? [])].find(q => q?.center)?.center ?? [g.w / 2, g.h / 2]; let b = null, bs = 1e9; for (let y = 5; y < g.h - 5; y++) for (let x = 5; x < g.w - 5; x++) { const d = Math.hypot(x - v[0], y - v[1]); if (d < 12 || !g.passable(x, y, false)) continue; let t = 0; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (g.tree[(y + a) * g.w + x + c]) t++; if (t < 4 || d >= bs) continue; bs = d; b = [x, y]; } window.PIE = b; });
await pag.evaluate(async () => { const M = await import('/src/entities/spawn.js'), R = await import('/src/core/rng.js'); window.X = M.spawnAnimal(__sb.world, R.makeRng(5), 'bigfoot', PIE[0], PIE[1], { ageFrac: 0.3 }); });
await sim(3); console.log(JSON.stringify(await pag.evaluate(() => st()))); await foto('0-llega');
const hizo = {}, dichos = new Set();
if (parte('vida')) {
  const sacada = {}, quiero = (process.env.FOTOS ?? 'BfHide,BfWatch,BfKnock,BfThrow,BfHowl,BfForage,BfFish,BfNet,BfRest,Sleep').split(','); let gfoto = {};
  for (let k = 0; k < dias * 180; k++) {
    await sim(20); const s = await pag.evaluate(() => { const s = st(); if (s === 'murió') return s; s.g = gente().map(e => [e, W.get(e, 'Brain').job?.type, W.get(e, 'Brain').label]).filter(q => /Bigfoot|Pie Grande/.test(`${q[1]} ${q[2]}`)); s.quieto = !W.get(X, 'Mover').path.length; return s; });
    if (s === 'murió') { ver(false, 'murió', await pag.evaluate(() => JSON.stringify(W.get(X, 'Carcass') ?? null))); break; }
    hizo[s.job] = (hizo[s.job] ?? 0) + 1; if (k % 8 === 0) console.log(JSON.stringify(s));
    if (quiero.includes(s.job) && s.quieto && (sacada[s.job] ?? 0) < 2) { sacada[s.job] = (sacada[s.job] ?? 0) + 1; await foto(`1-${s.job}-${sacada[s.job]}`); }
    for (const [e, j, l] of s.g) { const q = j ?? l; if ((gfoto[q] ?? 0) < 2 && l) { gfoto[q] = (gfoto[q] ?? 0) + 1; await pag.evaluate(e => { window.FOCO = e; }, e); await foto(`2-gente-${q}-${gfoto[q]}`); await pag.evaluate(() => { window.FOCO = null; }); } dichos.add(l); }
  }
  console.log('hizo', hizo, '\ngente', [...dichos]);
  console.log('cuentas', await pag.evaluate(() => Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /pieGrande/.test(k)))));
  console.log('saben', JSON.stringify(await pag.evaluate(() => gente().map(e => W.get(e, 'Brain').bigfoot).filter(Boolean).map(k => [k.st, k.n, k.proof ? 'huellas' : '', k.believe ?? '']))));
  console.log('noticias', await pag.evaluate(() => document.body.innerText.split('\n').filter(l => /Pie Grande/.test(l)).slice(0, 5)), 'huellas', await pag.evaluate(() => __sb.grid.bigSteps?.length));
  const s = await pag.evaluate(() => st()); ver(s !== 'murió' && s.h > 0.1, 'vive y no pasa hambre', JSON.stringify(s));
}
if (parte('cerca')) {                                                      // cada cosa que hace, en un claro y con luz para mirar el dibujo
  await hasta(20.5, 22);
  await pag.evaluate(() => {
    const g = __sb.grid, p = W.get(X, 'Position'); let b = null, bs = 1e9;
    for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 8; x++) { if (!g.tree[y * g.w + x]) continue; let k = 0, l = 0; for (let v = -4; v <= 6; v++) for (let u = -5; u <= 5; u++) { const i = (y + v) * g.w + x + u; if (g.tree[i]) k++; if (g.passable(x + u, y + v, false)) l++; } const s = k * 3 + (121 - l) + Math.hypot(x - p.x, y - p.y) * 0.1; if (s < bs) { bs = s; b = [x, y]; } }
    window.CLARO = b; window.pon = j => { const B = W.get(X, 'Brain'), M = (B.eth ??= {}), N = W.get(X, 'Needs'); for (const k of ['knockAt', 'howlAt', 'watchAt', 'fishAt', 'netAt', 'leafAt', 'throwAt', 'pickAt']) M[k] = 1e9; if (j) M[j] = 0; M.seen = null; M.bother = 0; N.hunger = 0.95; N.thirst = 1; N.energy = 1; B.asleep = false; B.job = null; B.nextThink = 0; const q = W.get(X, 'Position'); q.x = CLARO[0] + 2.5; q.y = CLARO[1] + 1.5; W.get(X, 'Mover').path = []; };
  });
  const luz = async n => { await pag.evaluate(() => { __sb.clock.tick -= 1500; }); await foto(n); await pag.evaluate(() => { __sb.clock.tick += 1500; }); };
  for (const [j, k] of [['BfKnock', 'knockAt'], ['BfHowl', 'howlAt'], ['BfForage', 'leafAt']]) {
    await pag.evaluate(([k, j]) => { pon(k); if (j === 'BfForage') W.get(X, 'Needs').hunger = 0.4; }, [k, j]); let n = 0; const otras = {}; for (let i = 0; i < 150 && n < 4; i++) { await sim(4); const s = await pag.evaluate(() => { const j = W.get(X, 'Brain').job; return { j: j?.type, on: !W.get(X, 'Mover').path.length && (j?.type !== 'BfKnock' || !!j.at0) && (j?.type !== 'BfHowl' || j.t > 28) }; }); otras[s.j] = (otras[s.j] ?? 0) + 1; if (s.j === j && s.on && (i % 2 || j === 'BfForage')) await luz(`6-${j}-${++n}`); } ver(n > 0 || j === 'BfForage' && otras.EatBerries > 50, `hace ${j}`, JSON.stringify(otras));   // con bayas cerca, come bayas en vez de hojas
  }
  await pag.evaluate(() => { pon(); const g = gente()[0], p = W.get(g, 'Position'), q = W.get(X, 'Position'); p.x = q.x - 5; p.y = q.y + 1; W.get(g, 'Brain').job = null; const B = W.get(X, 'Brain'); B.eth.aim = { who: g, x: p.x, y: p.y }; B.eth.seen = { who: g, x: p.x, y: p.y, d: 5, at: __sb.clock.tick }; B.eth.bother = 200; B.eth.throwAt = 0; });
  { let n = 0; for (let i = 0; i < 40 && n < 6; i++) { await sim(4); if (await pag.evaluate(() => W.get(X, 'Brain').job?.type === 'BfThrow') && (i % 2 === 0 || await pag.evaluate(() => __sb.grid.tossed?.length > 0))) await luz(`6-BfThrow-${++n}`); } ver(n > 1, 'tira la piedra'); }
}
if (parte('huellas')) {                                                    // camina de un lado a otro: que el rastro se entienda
  await pag.evaluate(() => { const g = __sb.grid, p = W.get(X, 'Position'); let b = null, bs = 1e9; for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 8; x++) { let l = 0; for (let v = -4; v <= 5; v++) for (let u = -5; u <= 5; u++) { const i = (y + v) * g.w + x + u; if (g.passable(x + u, y + v, false) && !g.tree[i] && !g.bush[i] && g.grass[i] > 0.1) l++; } const s = 110 - l + Math.hypot(x - p.x, y - p.y) * 0.02; if (s < bs) { bs = s; b = [x, y]; } } window.C = b; });
  await pag.evaluate(() => { const p = W.get(X, 'Position'), m = W.get(X, 'Mover'), b = W.get(X, 'Brain'); p.x = C[0] - 4; p.y = C[1] - 2; b.job = null; b.nextThink = 1e9; const P = []; for (let x = -4; x <= 4; x++) P.push([C[0] + x, C[1] - 2]); for (let k = 1; k <= 4; k++) P.push([C[0] + 4 - k, C[1] - 2 + k]); for (let k = 1; k <= 2; k++) P.push([C[0], C[1] + 2 + k]); m.path = P; }); await sim(340);
  await foto('7-antes'); await pag.waitForTimeout(1200); await pag.evaluate(() => { __sb.clock.tick -= (__sb.clock.hour > 19 ? 1300 : 0); }); await foto('7-huellas', 11, -5); console.log('huellas', JSON.stringify(await pag.evaluate(() => [C, W.get(X, 'Position'), W.get(X, 'Mover').path.length, __sb.grid.bigSteps?.map(s => [s.x, s.y, s.a, __sb.clock.tick - s.at])]))); await pag.evaluate(() => { W.get(X, 'Brain').nextThink = 0; });
}
if (parte('gestos')) {                                                     // de cerca: con alguien enfrente, cada carácter hace lo suyo
  await hasta(9, 17); const r = [];
  for (const [n, m] of [['corre', { bold: 0.05, curious: 0.1, nervous: 0.95 }], ['espia', { bold: 0.8, curious: 0.95, nervous: 0.1 }], ['esconde', { bold: 0.3, curious: 0.2, nervous: 0.5 }]]) {
    const q = await pag.evaluate(m => { const g = gente().filter(e => W.get(e, 'Age').ticks > 60000 || true), e = g.find(e => !window['usado' + e] && !W.get(e, 'Brain').asleep && !W.get(e, 'Brain').inside); if (e == null) return null; window['usado' + e] = 1; W.get(e, 'Genes').mind = { social: 0.5, active: 0.5, ...m }; W.get(e, 'Brain').bigfoot = { st: 'told', at: 0, n: 1, believe: true }; const p = W.get(e, 'Position'), x = W.get(X, 'Position'); x.x = p.x + 5; x.y = p.y + 0.2; const b = W.get(X, 'Brain'); b.job = null; b.asleep = false; W.get(X, 'Mover').path = []; p.face = 1; W.get(e, 'Mover').hd = 0; window.FOCO = e; return e; }, m); if (q == null) continue;
    const L = []; for (let k = 0; k < 12; k++) { await sim(8); L.push(await pag.evaluate(e => W.get(e, 'Brain')?.label, q)); if (k === 2 || k === 7) await foto(`3-${n}-${k}`); } r.push([n, await pag.evaluate(e => W.get(e, 'Brain').bigfoot, q), [...new Set(L)]]); await pag.evaluate(() => { window.FOCO = null; });
  }
  console.log(JSON.stringify(r, null, 1));
}
if (parte('guardar')) {
  await pag.evaluate(() => { __sb.select(X); }); await foto('4-ficha', 3);
  const ab = await pag.evaluate(() => { const a = st(), n = __sb.grid.bigSteps?.length, k = gente().filter(e => W.get(e, 'Brain').bigfoot).length, ok = __sb.load(__sb.snapshot()), b = st(); return [a.x === b.x && a.h === b.h && n === __sb.grid.bigSteps?.length && k === gente().filter(e => W.get(e, 'Brain').bigfoot).length, n, k]; }); ver(ab[0], 'guarda y abre igual', JSON.stringify(ab)); await sim(300);
  await pag.evaluate(() => { W.get(X, 'Brain').asleep = false; __sb.god('zombie', { e: X }); }); await sim(120); await foto('5-zombie'); console.log(JSON.stringify(await pag.evaluate(() => st())));
}
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 3000)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
