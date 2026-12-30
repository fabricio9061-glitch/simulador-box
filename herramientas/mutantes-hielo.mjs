// Un mutante que nada y el hielo que flota (src/world/ice-meet.js): node herramientas/mutantes-hielo.mjs [semilla] [carpeta]
// QUIEN=atomo|coloso|sobek|lobizon|aracne|kraken · HIELO=placa|tempano|grande|varios: lo que se le pone en el camino · VALOR=0..1 y FURIA=1: su ánimo · NATURAL=1500: además, tantos ticks suelto entre el hielo del mundo.
// ARRIBA=1: con dos focas, cuatro pingüinos y un oso polar encima del hielo; cuenta qué hace cada uno antes, durante y después.
// Mira que nunca quede encima, que llegue al otro lado, y cuenta lo que eligió.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { mutante } from './suelta-mutante.mjs';
const E = process.env, RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/mutantes-hielo', QUIEN = E.QUIEN ?? 'atomo', HIELO = E.HIELO ?? 'placa';
const req = createRequire(import.meta.url); let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = req('/opt/node22/lib/node_modules/playwright')); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(E.DPR ?? 1), locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 }); await pag.evaluate(`window.MUTANTE = ${mutante}`);
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
const foto = async (n, z = 6) => { await pag.evaluate(z => { const p = P(), s = document.querySelector('.stage'), c = __sb.cam; document.querySelector('#toast').hidden = true; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y - 1) * 6 * z; }, z); await pag.waitForTimeout(450); await pag.screenshot({ path: `${salida}/${n}.png` }); };
const r = await pag.evaluate(async ([quien, hielo, valor, furia, arriba]) => {
  const S = __sb, g = S.grid, w = g.w, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; S.clock.speed = 0; window.W = S.world; S.simulate(60);
  window.I = await import('/src/world/icebergs.js' + V); window.Y = await import('/src/world/ice-meet.js' + V);
  const d = new Int16Array(w * g.h).fill(-1), L = []; for (let i = 0; i < d.length; i++) if (!g.lakeWet[i]) { d[i] = 0; L.push(i); } for (const i of L) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < d.length && d[j] < 0) { d[j] = d[i] + 1; L.push(j); }
  let at = null, bd = -1; for (let i = 0; i < d.length; i++) { const x = i % w, y = i / w | 0; if (x > 18 && y > 14 && x < w - 18 && y < g.h - 14 && g.lakes[g.lakeId[i]]?.sea && d[i] > bd) { bd = d[i]; at = [x + 0.5, y + 0.5]; } }
  if (quien === 'kraken') { const o = g.critters.find(c => c.k === 'octopus' && !c.gone && !c.young); o.x = at[0]; o.y = at[1]; S.mutate(o); for (let i = 0; i < 230; i++) { S.simulate(1); o.x = at[0]; o.y = at[1]; } window.X = o.e; window.K = o; }
  else { const q = await MUTANTE(quien); if (q !== 'ok') return q; }
  window.P = () => window.K ?? W.get(X, 'Position'); const p = P(); p.x = at[0] - (window.K ? 2.4 : 7); if (window.K && furia) K.kr.wild = S.clock.tick + 9000; if (window.K && valor != null) K.mi && ((await import('/src/world/critter-mind.js')).mindOfC(K).bold = +valor); p.y = at[1]; const cs = g.critterState; cs.bergs = (cs.bergs ?? []).filter(b => Math.hypot(b.x - at[0], b.y - at[1]) > 14);
  const put = (dx, dy, r, o = {}) => { const b = I.make(cs, at[0] + dx, at[1] + dy, r, 1, Math.random, S.clock.tick, o); cs.bergs.push(b); return b.id; }; window.HI = [];
  if (hielo === 'placa') HI.push(put(1, 0.3, 1.7, { flat: true, q: 0.8 })); if (hielo === 'tempano') HI.push(put(1, 0.3, 1.8)); if (hielo === 'grande') HI.push(put(1, 0.3, 3)); if (hielo === 'varios') for (let k = 0; k < 7; k++) put(-1 + k * 2, -4 + (k * 5) % 9, 1 + (k % 3) * 0.5, k % 2 ? { flat: true, q: 0.8 } : {});
  if (arriba && HI.length) { const b = cs.bergs.find(b => b.id === HI[0]), used = new Set(); window.ARR = []; const R = b.r * 0.55;
    for (const [k, n] of [['seal', 2], ['penguin', 4], ['polar', 1]]) for (let j = 0; j < n; j++) { const c = g.critters.find(c => (c.k === k || c.k === k + 'bear') && !c.gone && !c.young && !used.has(c)); if (!c) continue; used.add(c); const a = ARR.length * 0.9; c.x = b.x + Math.cos(a) * R; c.y = b.y + Math.sin(a) * R * 0.6; c.tx = c.ty = null; c.t = 60; ARR.push(c); } }
  if (!window.K) {
    const B = W.get(X, 'Brain'), M = B.eth, G = W.get(X, 'Mind') ?? W.get(X, 'Genes'); M.roar = false; M.sky = false; W.get(X, 'Mover').path = []; if (furia) M.wild = S.clock.tick + 9000; else { M.wild = 0; M.rage = 0; }
    if (valor != null) { (await import('/src/ai/mind.js')).mindOf(W, X).bold = +valor; }
    const way = []; for (let k = 0; k <= 15; k++) way.push(Math.floor(at[1]) * w + Math.floor(at[0] - 7 + k)); window.META = at[0] + 6;
    B.job = { type: 'MutantSwim', ok: true, phase: 'swim', t: 0, v: 0.05, at: 0, way, land: null, hot: !!furia }; W.get(X, 'Needs').energy = 0.9;
  }
  window.min = 9; window.encima = 0; window.VIO = {};
  window.paso = n => { for (let i = 0; i < n; i++) { S.simulate(1); if (!W.has(X, 'Position') && !window.K) return null; const q = P(), B = window.K ? { a: 1.9, up: 1.2 } : Y.bodyOf(W, X), wet = g.lakeWet[Math.floor(q.y) * w + Math.floor(q.x)] && !((window.K?.dp ?? 0) > 0.45); if (wet) for (const b of I.bergsOf(g)) if (I.firm(b)) { const u = Y.touchIce(b, B, q.x, q.y); min = Math.min(min, u); if (u < 0.93) encima++; } }
    const B = W.get(X, 'Brain')?.job, q = P(); return { t: S.clock.tick, x: +q.x.toFixed(1), y: +q.y.toFixed(1), lab: B?.label ?? B?.type, hit: B?.hitAt != null && S.clock.tick - B.hitAt < 5, near: Math.min(9, ...I.bergsOf(g).filter(I.firm).map(b => Y.touchIce(b, window.K ? { a: 1.9, up: 1.2 } : Y.bodyOf(W, X), q.x, q.y))) }; };
  return 'ok';
}, [QUIEN, HIELO, E.VALOR ?? null, !!E.FURIA, !!E.ARRIBA]);
ver(r === 'ok', `${QUIEN}, ${HIELO}: escena`, r);
if (r === 'ok') {
  let last = '', golpes = 0, cerca = 0, llego = false; await foto('0');
  for (let i = 0; i < +(E.PASOS ?? 220); i++) { const s = await pag.evaluate(() => paso(4)); if (!s) break; if (E.ARRIBA && i % 6 === 0) console.log('    ', await pag.evaluate(() => { const g = __sb.grid, q = P(); return ARR.map(c => c.gone ? `${c.k}:muerto` : `${c.k}:${c.s ?? '-'}${c.think ? '(' + c.think + ')' : ''} ${I.bergsOf(g).some(b => I.firm(b) && I.depthIn(b, c.x, c.y) <= 1.02) ? 'hielo' : g.lakeWet[Math.floor(c.y) * g.w + Math.floor(c.x)] ? c.under ? 'hondo' : 'agua' : 'tierra'} a${Math.hypot(c.x - q.x, c.y - q.y).toFixed(0)}`).join(' | '); })); if (s.lab !== last) { console.log(' ', JSON.stringify(s)); last = s.lab; } if (s.hit && ++golpes < 5) await foto(`golpe-${golpes}`, 7); else if (s.near < 1.15 && i % 14 === 0 && ++cerca < 5) await foto(`cerca-${cerca}`, 7); if (await pag.evaluate(() => window.META != null && P().x > META - 1.5)) { llego = true; await foto('llego', 5); break; } }
  const f = async () => pag.evaluate(() => ({ min: +min.toFixed(2), encima, hielo: Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /Hielo|EligeRomper/.test(k))), quedan: I.bergsOf(__sb.grid).filter(I.firm).length }));
  let e = await f(); console.log(JSON.stringify(e)); ver(e.encima < 3, 'no queda encima', `${e.encima} ticks, lo más cerca ${e.min}`); if (QUIEN !== 'kraken') ver(llego, 'llega al otro lado');
  if (E.NATURAL) { const s = await pag.evaluate(n => { const L = I.bergsOf(__sb.grid).filter(I.firm); if (!L.length) return 'sin hielo'; const q = P(), b = L[L.length >> 1]; q.x = b.x; q.y = b.y; min = 9; encima = 0; paso(40); const caso = { salio: +Y.touchIce(b, Y.bodyOf(W, X), q.x, q.y).toFixed(2) }; min = 9; encima = 0; paso(n); return { ...caso, min: +min.toFixed(2), encima, L: L.length }; }, +E.NATURAL); console.log('suelto', JSON.stringify(s), JSON.stringify(await f())); await foto('suelto', 4); ver(s.encima < E.NATURAL * 0.01, 'suelto entre el hielo no queda encima', `${s.encima} de ${E.NATURAL}`); }
}
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 2500)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
