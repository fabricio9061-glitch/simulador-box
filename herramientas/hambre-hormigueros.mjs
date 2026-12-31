// ¿El oso hormiguero pasa hambre teniendo hormigas cerca? Anota cada momento con la panza por debajo de 0,35: qué hacía, a cuánto estaba el hormiguero con comida
// más cercano al que se puede llegar caminando, y si lo conocía.  node herramientas/hambre-hormigueros.mjs [semilla] [días]   
// RAIZ=otra carpeta: mide otra versión. PANZA=0.3: empiezan todos con esa comida (se ve en 1 o 2 días lo que en una partida normal tarda 6). OLVIDO=1: además no conocen ningún hormiguero. VACIOS=25: a menos de esas casillas de cada uno, los hormigueros empiezan casi sin nadie. PASOS=1: cuenta a dónde fue cada uno y qué sacó.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '3'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 640, height: 400 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(async ([panza, olvido, vacios]) => {
  const S = __sb, g = S.grid; S.clock.speed = 0; const { groundVia } = await import('/src/world/ground-path.js');
  const M = window.__M = { seen: new Map(), out: {}, muertos: [], casos: [] };
  if (panza) for (const c of g.critters) if (c.k === 'anteater') { c.vf = panza; if (olvido) c.nests = []; if (vacios) for (const a of g.anthills) if (!a.dead && Math.hypot(a.x - c.x, a.y - c.y) < vacios) a.ants = Math.min(a.ants, 4); }
  M.pasos = []; M.largo = 0; M.iba = new Map();
  M.paso = () => { for (const c of g.critters) if (c.k === 'anteater' && !c.gone && !c.young) {
    const s = c.s === 'walk' ? c.want + (c.hill ? '>' + c.hill.x + ',' + c.hill.y : '') : c.s, w = M.iba.get(c.e);
    if (c.s === 'walk' && c.hill && (c.vf ?? 1) < 0.6 && S.clock.tick % 100 < 10) {   // va a uno lejano y pasa oliendo otro bueno que le queda mucho más cerca
      const d = Math.hypot(c.hill.x - c.x, c.hill.y - c.y); if (g.anthills.some(a => { const r = Math.hypot(a.x - c.x, a.y - c.y); return !a.dead && a !== c.hill && a.ants >= 9 && r < 10 + Math.min(14, a.ants * 0.45) && r < d * 0.6 && !c.skip?.has(a); })) M.largo++;
    }
    if (w?.s === s) continue;
    M.pasos.push(`${c.e} ${S.clock.tick} en ${c.x | 0},${c.y | 0} vf ${(c.vf ?? 1).toFixed(2)} sueño ${(c.vs ?? 1).toFixed(2)} ${s}${c.hill ? ` (${c.hill.ants} ${c.hill.sp}, a ${Math.hypot(c.hill.x - c.x, c.hill.y - c.y).toFixed(0)})` : ''}`); M.iba.set(c.e, { s });
  } };
  M.mira = () => {
    const vivos = new Set();
    for (const c of g.critters) if (c.k === 'anteater' && !c.gone && !c.young) {
      vivos.add(c.e); const vf = c.vf ?? 1, r = M.seen.get(c.e) ?? { min: 1, sum: 0, n: 0 }; r.min = Math.min(r.min, vf); r.sum += vf; r.n++; r.vf = vf; r.vh = c.vh; r.vw = c.vw; r.vs = c.vs; M.seen.set(c.e, r);
      if (vf >= 0.35) { r.tr = null; continue; }
      let best = null;
      for (const a of (g.anthills ?? []).filter(a => !a.dead && a.ants >= 9).map(a => [Math.hypot(a.x - c.x, a.y - c.y), a]).sort((x, y) => x[0] - y[0]).slice(0, 4)) if (a[0] < 45 && groundVia(g, c.x, c.y, a[1].x + 1.2, a[1].y + 0.7, 6000)) { best = a; break; }
      const N = c.nests ?? []; let i = -1; if (best) for (let k = 0; k < N.length; k += 4) if (N[k] === best[1].x && N[k + 1] === best[1].y) i = k;
      const zona = !best ? 'nada a 45' : best[0] < 12 ? 'a <12' : best[0] < 25 ? 'a 12-25' : 'a 25-45', sabe = !best ? '' : i < 0 ? 'no lo conoce' : N[i + 3] ? 'lo cree vacío' : 'lo conoce';
      const hace = c.s === 'walk' ? `${c.want}${c.hill ? '>nido' : ''}${c.mv ? '(se muda)' : ''}` : c.s, k = `${zona} | ${sabe}${best && c.skip?.has(best[1]) ? ' (descartado)' : ''} | ${hace}`; M.out[k] = (M.out[k] ?? 0) + 1;
      r.tr = [...(r.tr ?? []).slice(-7), `${S.clock.tick}:${vf.toFixed(2)} ${k} ${best ? best[0].toFixed(0) + '/' + best[1].ants : ''}`];
    }
    for (const [e, r] of M.seen) if (!vivos.has(e) && !r.fin) { r.fin = 1; M.muertos.push(`${e} vf ${r.vf.toFixed(2)} vh ${r.vh?.toFixed(2)} agua ${r.vw?.toFixed(2)}${r.tr ? '\n    ' + r.tr.join('\n    ') : ''}`); }
  };
}, [+(process.env.PANZA ?? 0), !!process.env.OLVIDO, +(process.env.VACIOS ?? 0)]);
for (let i = 0; i < +dias; i++) {
  for (let j = 0; j < 36; j++) await p.evaluate(() => { for (let k = 0; k < 10; k++) { __sb.simulate(10); __M.paso(); } __M.mira(); });
  console.log(i + 1, await p.evaluate(() => { const g = __sb.grid; return g.critters.filter(c => c.k === 'anteater' && !c.gone && !c.young).map(c => `${c.sex}${(c.vf ?? 1).toFixed(2)}`).join(' ') + ` | nidos ${g.anthills.filter(a => !a.dead).length}, con comida ${g.anthills.filter(a => !a.dead && a.ants >= 9).length}`; }));
}
const R = await p.evaluate(() => ({ out: Object.entries(__M.out).sort((a, b) => b[1] - a[1]), muertos: __M.muertos, min: [...__M.seen.values()].map(r => `${r.min.toFixed(2)}~${(r.sum / r.n).toFixed(2)}`), tot: [...__M.seen.values()].reduce((a, r) => a + r.n, 0) }));
console.log('pasó de largo', await p.evaluate(() => __M.largo)); console.log(`miradas ${R.tot}, con hambre ${R.out.reduce((a, q) => a + q[1], 0)}\nmínimo~promedio: ${R.min.join(' ')}`); for (const [k, n] of R.out) console.log(String(n).padStart(5), k); for (const m of R.muertos) console.log('MURIÓ', m);
if (process.env.PASOS) console.log((await p.evaluate(() => __M.pasos)).sort((a, b) => a.split(' ')[0] - b.split(' ')[0] || a.split(' ')[1] - b.split(' ')[1]).join('\n'));
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
