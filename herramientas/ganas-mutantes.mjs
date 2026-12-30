// Cuándo le nacen a cada mutante las ganas de salir a romper un pueblo (src/ai/mutant-itch.js): node herramientas/ganas-mutantes.mjs quien [semilla] [días] [carpeta]
// quien: coloso, atomo, sobek, aracne, lobizon, kraken, camazotz, encono, engendro, socavon o raigon. Arma un pueblo, muta a uno cerca, anota cada salida, su motivo y lo que rompió, y al final guarda y abre la partida.
// La primera vez guarda la isla con el pueblo hecho en la carpeta (pueblo-SEMILLA.json) y después la abre de ahí. Mientras corre no dibuja: así va mucho más rápido.
// CARACTER=audaz o tranquilo: le pone ese carácter, para comparar.
// YA=1: empieza sin furia y con las ganas ya juntas, para ver una salida sin esperar. VER=1: anota cada paso.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { mutante } from './suelta-mutante.mjs';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), QUIEN = process.argv[2] ?? 'coloso', semilla = +(process.argv[3] ?? 11), dias = +(process.argv[4] ?? 3), salida = process.argv[5] ?? '/tmp/ganas', D = 3600;
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; const raf = window.requestAnimationFrame.bind(window), q = []; window.quieto = false; window.requestAnimationFrame = f => (window.quieto ? (q.push(f), 0) : raf(f)); window.dibuja = si => { window.quieto = !si; if (si) for (const f of q.splice(0)) raf(f); }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ev = (f, a) => pag.evaluate(f, a), sim = n => ev(n => __sb.simulate(n), n);
await ev(() => { const S = window.S = __sb; S.clock.speed = 0; window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }); });
await ev(() => dibuja(false)); const ISLA = `${salida}/pueblo-${semilla}.json`, hecha = await readFile(ISLA, 'utf8').catch(() => null);
if (hecha) await ev(s => { const o = JSON.parse(s); S.load(o.partida); S.simulate(5); window.PU = o.PU; }, hecha); else {
await ev(() => { const g = S.grid; let bd = 1e9, at; for (let y = 14; y < g.h - 14; y++) for (let x = 14; x < g.w - 14; x++) { let ok = true; for (let k = 0; ok && k < 25; k++) ok = g.passable(x - 4 + (k % 5) * 2, y - 4 + (k / 5 | 0) * 2); if (!ok) continue; let sea = 99; for (let r = 5; r < 16 && sea > 90; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const i = (y + b) * g.w + x + a; if (g.inside(x + a, y + b) && g.lakeWet[i] && g.lakes[g.lakeId[i]]?.sea) sea = r; } const d = Math.abs(sea - 7); if (d < bd) { bd = d; at = [x, y]; } } window.PU = at; for (let i = 0; i < 14; i++) S.summon(at[0] - 3 + i % 5, at[1] - 1 + (i / 5 | 0)); });
for (let k = 0; k < 60 && await ev(() => [...W.query('Structure')].filter(e => W.get(e, 'Structure').kind === 'hut').length) < 6; k++) await sim(300);
await writeFile(ISLA, await ev(() => JSON.stringify({ PU, partida: S.snapshot() }))); if (QUIEN === 'pueblo') { await nav.close(); srv.close(); process.exit(0); } }
const r = QUIEN === 'kraken' ? await ev(() => { const o = S.grid.critters.find(c => c.k === 'octopus' && !c.gone && !c.young); if (!o) return 'no hay pulpos'; window.X = o.e; const r = S.mutate(o); S.simulate(175); return r; }) : await ev(mutante, QUIEN);
console.log(QUIEN, r, 'pueblo en', await ev(() => PU));
await ev(car => { window.c = () => S.grid.critters.find(c => c.e === X && !c.gone && c.kr) ?? null; window.yo = () => { const k = c(); if (k) return { M: k.kr, x: k.x, y: k.y, job: k.kr.act?.k ?? k.s, h: k.vf, hp: k.vh }; if (!W.has(X, 'Brain')) return null; const p = W.get(X, 'Position'), b = W.get(X, 'Brain'); return { M: b.eth ?? {}, x: p.x, y: p.y, job: b.job?.type, h: W.get(X, 'Needs').hunger, hp: W.get(X, 'Health').hp }; };
  if (car) { const v = car === 'audaz' ? { bold: 0.9, active: 0.9 } : { bold: 0.1, active: 0.1 }, k = c(); if (k) { k.mi = k.mi.slice(); k.mi[0] = v.bold; k.mi[4] = v.active; } else Object.assign(W.get(X, 'Genes').mind ??= { bold: 0.5, curious: 0.5, nervous: 0.5, social: 0.5, active: 0.5 }, v); }
  window.roto = () => { const E = S.grid.eth ?? {}; return (E.colosoRompeCasa ?? 0) + (E.atomoDerrite ?? 0) + (E.krakenCasa ?? 0) + (E.krakenBarco ?? 0) + (E.camazotzCasa ?? 0) + (E.socavonRompeCasa ?? 0); }; }, process.env.CARACTER ?? null);
if (process.env.YA) await ev(() => { const M = yo().M; M.wild = 0; M.roar = false; M.itch = 1.2; M.raidAt = S.clock.tick; });
let sale = null, salidas = 0, furia = null, foto = false; const hizo = {};
for (let k = 0; k < dias * 90; k++) {
  await sim(40); const s = await ev(() => { const q = yo(); return q && { t: S.clock.tick, hora: +S.clock.hour.toFixed(1), it: q.M.itch, out: q.M.raidAt <= S.clock.tick, why: q.M.why, wild: S.clock.tick < (q.M.wild ?? 0), job: q.job, x: q.x | 0, y: q.y | 0, h: +(q.h ?? 0).toFixed(2), act: c()?.kr.act && JSON.stringify(c().kr.act).slice(0, 160), roto: roto(), casas: [...W.query('Structure')].filter(e => ['hut', 'house'].includes(W.get(e, 'Structure').kind)).length, gente: [...W.query('Person', 'Health')].filter(e => !W.has(e, 'Carcass')).length }; }); if (!s) { console.log('murió', (k * 40 / D).toFixed(2)); break; }
  const d = (k * 40 / D).toFixed(2); hizo[s.job] = (hizo[s.job] ?? 0) + 1;
  if (furia !== s.wild) { furia = s.wild; console.log(d, furia ? 'furioso' : 'se le pasa la furia', JSON.stringify(s)); }
  if (s.out && !sale) { sale = s; salidas++; console.log(d, '>> SALE', JSON.stringify(s)); if (!foto) { foto = true; await ev(() => { const k = c(); S.select(k ? null : X, k ? { k: 'critter', o: k } : null); dibuja(true); }); await pag.waitForTimeout(1500); await pag.screenshot({ path: `${salida}/${QUIEN}-sale.png` }); await ev(() => { S.select(null); dibuja(false); }); } }
  if (!s.out && sale) { console.log(d, `<< vuelve: ${((s.t - sale.t) / D).toFixed(2)} días afuera, rompió ${s.roto - sale.roto}`, JSON.stringify(s)); sale = null; }
  if (k % 45 === 0 || process.env.VER) console.log(d, JSON.stringify(s));
}
console.log('salidas', salidas, JSON.stringify(hizo));
const g = await ev(() => { const l = () => { const M = yo()?.M; return M && JSON.stringify([M.itch, M.raidAt, M.why, M.wild, M.lair]); }, a = l(); S.load(S.snapshot()); const b = l(); S.simulate(100); return [a === b, a, b]; }); if (g[1]) { console.log(g[0] ? 'bien se guarda y se abre igual' : 'MAL se guarda distinto', g[0] ? '' : JSON.stringify(g)); }
console.log(malo.length ? `${malo.length} problemas:\n${[...new Set(malo)].join('\n').slice(0, 3000)}` : 'Sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
