// La serpiente a la que pisan (ai/trodden.js): node herramientas/vibora-pisada.mjs SEMILLA CARPETA
// PARTE=pisa (un león le camina por encima N veces, y N veces le pasa cerca: qué hace) · fotos (la secuencia de una picadura) · dias (DIAS=2: cuántas pisadas, qué decidieron y quién murió)
// CERCA=0 (sin la parte de pasarle cerca)
// BICHO=viper · QUIEN=lion · DORMIDA=1 (echada y dormida, en vez de enterrada) · RAIZ=otra copia del juego, para comparar con una versión anterior
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const E = process.env, RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 777), dir = process.argv[3] ?? '/tmp/vibora', partes = (E.PARTE ?? 'pisa,fotos').split(','), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true }); const nav = await chromium.launch(), malo = [];
for (const parte of partes) {
  const pag = await nav.newPage({ viewport: { width: 640, height: 420 }, deviceScaleFactor: 1.5, locale: 'es' }); pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 40000 }).catch(e => { console.log('no arrancó:', [...new Set(malo)].join('\n').slice(0, 1500)); throw e; });
  await pag.evaluate(async () => {
    const S = __sb, g = S.grid; V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; azar = Object.assign(() => Math.random(), { gauss: () => 0 }); S.clock.speed = 0; window.g = g; window.W = S.world; window.T = () => S.clock.tick; const { spawnAnimal } = await import('/src/entities/spawn.js' + V);
    window.hora = h => { for (let k = 0; k < 400 && Math.abs((T() % 3600) / 150 - h) > 0.3; k++) S.simulate(40); };
    window.llano = (() => { let at, bd = 1e9; const libre = (x, y) => { const i = y * g.w + x; return g.passable(x, y, false) && !g.tree[i] && !g.bush[i] && !g.lakeWet[i] && !g.built[i]; }; for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 8; x++) { let ok = true; for (let b = -1; b <= 1 && ok; b++) for (let a = -4; a <= 4 && ok; a++) ok = libre(x + a, y + b); if (!ok) continue; const d = Math.hypot(x - g.w / 2, y - g.h / 2); if (d < bd) { bd = d; at = [x, y]; } } return at; })();
    window.pone = (id, x, y) => { const e = spawnAnimal(W, azar, id, x, y, {}), n = W.get(e, 'Needs'); n.hunger = 0.95; n.thirst = 0.95; n.energy = 0.9; return e; };
    window.quita = e => { if (e != null && W.has(e, 'Position')) W.destroy ? W.destroy(e) : W.remove(e); };
    window.arma = (bicho, quien, dormida, cerca) => {                      // la serpiente quieta en el medio y el otro a dos casillas, por caminar derecho
      const [x, y] = llano, s = window.O = pone(bicho, x, y), b = W.get(s, 'Brain'); S.simulate(1);
      b.nextThink = T() + 5000; W.get(s, 'Mover').path = []; if (dormida) { b.job = { type: 'Sleep', t: 1 }; b.asleep = true; } else { b.job = { type: 'BurySand', ok: true, t: 0, dug: 40 }; b.buried = true; }
      const o = window.P = pone(quien, x - 2, y + (cerca ? 1 : 0)), ob = W.get(o, 'Brain'); ob.nextThink = T() + 5000; ob.job = null; W.get(o, 'Mover').path = [-1, 0, 1, 2, 3].map(a => [x + a, y + (cerca ? 1 : 0)]);
    };
  });
  const di = (...a) => console.log(`[${parte}]`, ...a), ev = (f, a) => pag.evaluate(f, a), arg = { bicho: E.BICHO ?? 'viper', quien: E.QUIEN ?? 'lion', dormida: !!E.DORMIDA, N: +(E.N ?? 60) };
  if (parte === 'pisa') for (const cerca of E.CERCA === '0' ? [false] : [false, true]) di(cerca ? 'le pasa a una casilla' : 'le pasa por encima', await ev(({ bicho, quien, dormida, N, cerca }) => {
    const r = { nada: 0, veneno: 0 }; let dicho = {};
    for (let n = 0; n < N; n++) {
      arma(bicho, quien, dormida, cerca); let how = 'nada', v = 0; const raspa = g.eth?.viboraRaspa ?? 0;
      for (let k = 0; k < 150; k++) { __sb.simulate(1); if (!W.has(O, 'Brain')) break; const f = W.get(O, 'Brain').fight; if (f && how === 'nada') { how = f.role; } v = Math.max(v, W.get(P, 'Health')?.venom ?? 0); if (f && f.at < T() - 5) break; }
      if (how === 'nada' && (g.eth?.viboraRaspa ?? 0) > raspa) how = 'raspó antes de que llegue';
      r[how] = (r[how] ?? 0) + 1; if (v) r.veneno++; quita(O); quita(P); __sb.simulate(1);
    }
    return JSON.stringify(r);
  }, { ...arg, cerca }));
  else if (parte === 'fotos') {
    await ev(() => hora(11)); const foto = async n => { await ev(() => { const s = document.querySelector('.stage'), c = __sb.cam, p = W.get(O, 'Position'); document.querySelector('#toast').hidden = true; c.z = 14; c.x = s.clientWidth / 2 - p.x * 6 * c.z; c.y = s.clientHeight / 2 - p.y * 6 * c.z; }); await pag.waitForTimeout(500); await pag.screenshot({ path: `${dir}/${n}.png` }); };
    for (const quiere of ['trod', 'trod-warn']) di(quiere, await (async () => { for (let i = 0; i < 40; i++) {
      await ev(a => arma(a.bicho, a.quien, a.dormida, false), arg); if (!i) { await ev(() => __sb.simulate(8)); await foto(`${quiere}-0`); }
      const role = await ev(() => { for (let k = 0; k < 150; k++) { __sb.simulate(1); const f = W.get(O, 'Brain').fight; if (f) return f.role; } return null; });
      if (role === quiere) { await ev(() => __sb.simulate(3)); await foto(`${quiere}-1`); await ev(() => __sb.simulate(30)); await foto(`${quiere}-2`); const t = await ev(() => JSON.stringify([W.get(O, 'Brain').job?.label, W.get(P, 'Brain').job?.type, W.get(P, 'Health').venom])); await ev(() => __sb.simulate(200)); await ev(() => { quita(O); quita(P); __sb.simulate(1); }); return t; }
      await ev(() => { quita(O); quita(P); __sb.simulate(1); });
    } return 'no salió'; })());
  } else if (parte === 'dias') {
    const cuenta = () => { const r = {}; for (const e of W.query('Species', 'Health')) { const id = W.get(e, 'Species').id; if (/^(viper|cobra|snake|boa|lion|meerkat|elephant)$/.test(id) && !W.has(e, 'Carcass')) r[id] = (r[id] ?? 0) + 1; } return JSON.stringify({ r, hechos: Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => /^pisada|vibora/.test(k))), peleas: Object.fromEntries(Object.entries(globalThis.__sbFights ?? {}).filter(([k]) => /^pis/.test(k)).map(([k, v]) => [k, [v.n, v.dead]])) }); };
    di('día 0', await ev(cuenta)); for (let d = 1; d <= +(E.DIAS ?? 2); d++) { await ev(() => { for (let i = 0; i < 72; i++) __sb.simulate(50); }); di(`día ${d}`, await ev(cuenta)); }
  }
  await pag.close();
}
console.log(malo.length ? 'ERRORES\n' + [...new Set(malo)].join('\n').slice(0, 2500) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
