// Qué tan distintos salen unos de otros (world/mettle.js): cuánto se separan, cada cuánto nace un fuera de serie, cuánto se hereda, la vida de cada raza
// y cómo se ve en la ficha, en computadora y en celular. Saca capturas; tarda alrededor de un minuto.
//   node herramientas/individuos.mjs [carpeta] [semilla]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.resolve(process.argv[2] ?? '/tmp/individuos'), semilla = process.argv[3] ?? '2026';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(sale, { recursive: true });
const nav = await chromium.launch(), url = `http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`; let mal = 0;
await Promise.all([['pc', { width: 1280, height: 800 }], ['celular', { width: 390, height: 844 }]].map(async ([donde, viewport]) => {
  const pag = await nav.newPage({ viewport, locale: 'es', deviceScaleFactor: 2, hasTouch: donde === 'celular', isMobile: donde === 'celular' });
  pag.on('pageerror', e => { mal++; console.log('ERROR', donde, e.stack); });
  await pag.addInitScript(s => { window.claude = { hot: { data: { seed: +s } } }; }, semilla);
  await pag.goto(url); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
  if (donde === 'pc') console.log(await pag.evaluate(async () => {
    const v = document.querySelector('script[src*="main.js"]').src.match(/v=(\d+)/)[1], M = await import('/src/world/mettle.js?v=' + v), N = 40000, S = __sb; let star = 0, s = [0, 0, 0], q = [0, 0, 0], lo = 9, hi = 0, xy = 0, xx = 0;
    for (let i = 0; i < N; i++) { const a = M.bornWith(null, null, i + 1), b = M.bornWith(null, null, i + 1 + N), c = M.bornWith(a, b, i + 1 + 2 * N), p = (a[0] + b[0]) / 2 - 1.005; star += M.isStar(a); a.forEach((z, k) => { s[k] += z; q[k] += z * z; }); lo = Math.min(lo, a[0]); hi = Math.max(hi, a[0]); xy += p * (c[0] - 1); xx += p * p; }
    const vidas = ['orc', 'dwarf', 'elf', 'alien', null].map(r => { const L = []; for (let i = 0; i < 8; i++) { const e = S.summon(60 + i, 60, r ?? undefined); if (e != null) L.push(S.world.get(e, 'Health').max); } return `${r ?? 'persona'} ${L.map(Math.round).join('/')}`; });
    return [`fuera de serie: 1 de cada ${(N / star).toFixed(0)}`, `media y desvío (fuerza, aguante, maña): ${s.map((z, k) => `${(z / N).toFixed(2)}±${Math.sqrt(q[k] / N - (z / N) ** 2).toFixed(2)}`).join('  ')}`, `fuerza de ${lo} a ${hi}`, `parte de la fuerza que pasa a los hijos: ${(xy / xx).toFixed(2)}`, 'vida: ' + vidas.join(' · ')].join('\n');
  }));
  else await pag.evaluate(() => { for (let i = 0; i < 3; i++) __sb.summon(60 + i, 60); });
  await pag.evaluate(() => { __sb.simulate(40); __sb.clock.speed = 0; });
  for (const id of ['chicken', 'human', 'crab']) {
    const ok = await pag.evaluate(id => {
      const S = __sb, W = S.world, e = [...W.query('Species', 'Genes', 'Sex')].find(e => W.get(e, 'Species').id === id && (id !== 'chicken' || W.get(e, 'Sex').sex === 'M') && !W.has(e, 'Carcass')), c = id === 'crab' ? S.grid.critters.find(c => c.k === id && !c.gone) : null;
      if (e == null && !c) return false; if (id === 'chicken') { Object.assign(W.get(e, 'Genes'), { force: 1.4, grit: 1.15, skill: 1.6 }); W.get(e, 'Brain').feat = { eagle: 1, fox: 2 }; }
      const p = c ?? W.get(e, 'Position'); S.cam.x = p.x; S.cam.y = p.y; S.select(c ? null : e, c ? { k: 'critter', o: c } : null); return true;
    }, id);
    const toca = async sel => { const at = await pag.evaluate(sel => { const n = document.querySelector('#panel ' + sel); if (!n) return null; n.scrollIntoView({ block: 'center' }); const r = n.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); if (at) { await pag.mouse.click(...at); await pag.waitForTimeout(500); } return !!at; };
    await pag.waitForTimeout(700); if (donde === 'celular') await toca('[data-more][aria-expanded=false]');
    await toca('[data-sec=fuerza][aria-expanded=false]'); const hay = await pag.evaluate(() => { const n = document.querySelector('#panel [data-sec=fuerza][aria-expanded=true]'); n?.scrollIntoView({ block: 'center' }); return !!n; });
    if (!hay) mal++; console.log(donde, id, ok, hay ? 'está en la ficha' : 'NO SE VE'); await pag.waitForTimeout(200);
    await pag.screenshot({ path: path.join(sale, `${donde}-${id}.png`) });
  }
}));
await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
