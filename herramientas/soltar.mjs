// Los suyos van a soltar al que quedó pegado (src/ai/jobs/unbind-jobs.js): node herramientas/soltar.mjs [semilla] [carpeta]
// CASO=gente, raza (RAZA=dwarf|orc|elf|alien), boar, gorilla · RAICES=1: en vez de la telaraña, las raíces del Raigón · CERCA=1: con Aracne al lado · ENVUELTO=1: ya envuelto en seda · VALOR=0..1: el de los que ayudan
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { mutante } from './suelta-mutante.mjs';
const E = process.env, RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/soltar', caso = E.CASO ?? 'gente', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true }); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(E.DPR ?? 1), locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text())); await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 }); await pag.evaluate(`window.MUTANTE = ${mutante}`);
const nombre = [caso, E.RAZA, E.RAICES && 'raices', E.CERCA && 'cerca', E.ENVUELTO && 'envuelto'].filter(Boolean).join('-'), ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
const r = await pag.evaluate(async ([caso, raza, raices, cerca, envuelto, valor]) => {
  const S = __sb, g = S.grid, W = window.W = S.world, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], N = await import('/src/world/snares.js' + V), R = await import('/src/world/roots.js' + V), M = await import('/src/ai/mind.js'); S.clock.speed = 0; S.simulate(40);
  if (cerca) { const q = await MUTANTE('aracne'); if (q !== 'ok') return q; }
  const w = g.w, libre = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = (y + b) * w + x + a; if (!g.passable(x + a, y + b, false) || g.tree[i] || g.bush[i] || g.lakeWet[i] || g.blocked[i]) return false; } return true; };
  let at, bd = 1e9; for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < w - 12; x++) { const d = Math.hypot(x - w / 2, y - g.h / 2); if (d < bd && libre(x, y, 3)) { bd = d; at = [x, y]; } } if (!at) return 'sin claro';
  let L; if (caso === 'gente' || caso === 'raza') { for (let i = 0; i < 5; i++) S.summon(at[0] - 2 + i, at[1] + 3, raza ?? undefined); S.simulate(200); L = [...W.query('Person', 'Age')]; }
  else { L = [...W.query('Species', 'Age', 'Health')].filter(e => W.get(e, 'Species').id === caso && !W.has(e, 'Carcass')); const kid = L.find(e => { const m = W.get(e, 'Family')?.mother; return m != null && L.includes(m) && W.get(e, 'Health').max < 400; }), o = kid ?? L.sort((a, b) => W.get(a, 'Health').max - W.get(b, 'Health').max)[0]; L = [o, ...L.filter(e => e !== o)].slice(0, 5); }
  if (L.length < 2) return 'no hay dos'; L.forEach((e, i) => { const p = W.get(e, 'Position'), n = W.get(e, 'Needs'), b = W.get(e, 'Brain'); p.x = at[0] + 0.5 + (i ? Math.cos(i * 1.5) * 6 : 0); p.y = at[1] + 0.5 + (i ? Math.sin(i * 1.5) * 4 : 0); if (!g.passable(Math.floor(p.x), Math.floor(p.y))) { p.x = at[0] + (i % 2 ? 3 : -2); p.y = at[1] + 0.5; } n.hunger = n.energy = 1; if (n.thirst != null) n.thirst = 1; b.job = null; b.inside = b.asleep = false; W.get(e, 'Mover').path = []; if (valor != null && i) M.mindOf(W, e).bold = +valor; });
  const o = window.O = L[0]; window.L = L; let k = -1; if (cerca) { k = X; const p = W.get(X, 'Position'); p.x = at[0] + 4; p.y = at[1] - 3; }
  if (raices) R.grab(W, g, o, k, S.clock.tick, null, 260); else { const q = N.newSnare(g, at[0] + 0.5, at[1] + 0.5, k, S.clock.tick, 1); N.stick(W, g, o, q, k, S.clock.tick, 260); if (envuelto) { W.get(o, 'Brain').silk.wrap = 1; W.get(o, 'Brain').silk.str = 260; (g.wrapped ??= []).push(o); } }
  window.foco = () => { const p = W.get(O, 'Position'), s = document.querySelector('.stage'), c = S.cam; document.querySelector('#toast').hidden = true; c.z = 9; c.x = s.clientWidth / 2 - p.x * 54; c.y = s.clientHeight / 2 - (p.y - 0.5) * 54; };
  return W.get(o, 'Brain').silk ? 'ok' : 'no se pegó';
}, [caso, E.RAZA ?? null, !!E.RAICES, !!E.CERCA, !!E.ENVUELTO, E.VALOR ?? null]);
ver(r === 'ok', nombre, r);
if (r === 'ok') {
  let last = '', fotos = 0, libre = null, fue = false;
  for (let i = 0; i < +(E.PASOS ?? 200); i++) {
    const s = await pag.evaluate(() => { __sb.simulate(3); const S = W.get(O, 'Brain')?.silk; return { str: S ? Math.round(S.str) : null, vivo: W.has(O, 'Health') && !W.has(O, 'Carcass'), otros: L.slice(1).map(e => { const j = W.get(e, 'Brain')?.job; return j?.type === 'Unbind' ? `${j.label} [${j.phase}]` : (W.get(e, 'Brain')?.silk ? 'PEGADO ' : '') + (j?.type ?? '-'); }) }; });
    if (s.otros.some(q => /\[free/.test(q))) { fue = true; if (fotos++ % 5 === 0 && fotos < 16) { await pag.evaluate(() => foco()); await pag.waitForTimeout(250); await pag.screenshot({ path: `${salida}/${nombre}-${fotos}.png` }); } }
    const k = JSON.stringify(s.otros); if (k !== last) { console.log(i * 3, s.str, k); last = k; } if (s.str == null) { libre = i * 3; ver(s.vivo, 'sale vivo'); break; }
  }
  console.log('libre a los', libre, 'pasos'); ver(fue || !!E.CERCA, 'alguno va y lo ayuda'); await pag.evaluate(() => __sb.simulate(200));
  console.log(await pag.evaluate(() => JSON.stringify([Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /olta|suelta|sePega|tela|raigon|aracne/i.test(k)), [__sb.village, ...(__sb.village?.rivals ?? [])].flatMap(v => (v?.log ?? []).slice(-3).map(l => l.text)), L.map(e => !!W.get(e, 'Brain')?.silk)])));
}
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 2500)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
