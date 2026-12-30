// Los renacuajos: node herramientas/renacuajos.mjs CARPETA [semilla] [días]
// Sin días: saca la ficha de cada etapa (ficha-0 a ficha-3) y las cuatro juntas en el agua, de lejos y de cerca, de día y de noche, quietas y cazando.
// Con días: pone hasta 24 por laguna, de varias edades, y mide por día cuántos renacuajos hay por etapa, su hambre, qué hacen, cuántas larvas comió cada etapa, de qué murieron y
// cuántos salieron ranas; y cuántas ranas, larvas y mosquitos quedan. Con SOLOS=1 no junta puestas: cuenta los que nacen solos. Con NOCHE=1 saca también la de noche. CEL=1: pantalla de celular.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [dir = '/tmp/renacuajos', semilla = '2026', dias = '0'] = process.argv.slice(2);
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: process.env.CEL ? { width: 390, height: 844 } : { width: 1200, height: 750 }, isMobile: !!process.env.CEL, hasTouch: !!process.env.CEL, deviceScaleFactor: +dias ? 1 : 2, locale: 'es-UY' }), errs = [];
p.on('pageerror', e => errs.push(String(e.stack ?? e))); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && errs.push(m.text()));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 120000 });
await p.evaluate(async () => {
  __sb.clock.speed = 0; const de = n => import(new URL('src' + n, location.href).href);
  const L = window.__L = await de('/world/pond-life.js'), R = await de('/world/tadpoles.js'), g = __sb.grid;
  window.__R = R; window.__lago = () => g.lakes.filter(q => !q.sea && q.level > 40).sort((a, b) => b.size - a.size)[0];
  window.__pon = (x, y, k) => { const c = L.newTadpole(__lago(), x, y, k % 2 ? 'M' : 'F', Math.random, { g: [0.04, 0.35, 0.72, 0.93][k % 4], born: __sb.clock.tick }); g.critters.push(c); return c; };
});
if (!+dias) {
  const mira = (x, y, z) => p.evaluate(([x, y, z]) => { const t = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = t.clientWidth / 2 - x * 6 * z; c.y = t.clientHeight / 2 - y * 6 * z; }, [x, y, z]);
  while (await p.evaluate(() => { const h = (__sb.clock.tick % 3600) / 150; __sb.simulate(50); return h < 11 || h > 13; }));
  const at = await p.evaluate(() => { const g = __sb.grid, L = __lago(), ok = L.tiles.filter(i => [0, 1, 2, g.w, g.w + 1, g.w + 2].every(d => g.lakeWet[i + d] && g.lakeId[i + d] === L.id)).sort((a, b) => g.lakeRank[a] - g.lakeRank[b])[0], x = ok % g.w, y = ok / g.w | 0; window.__t = [0, 1, 2, 3].map(k => __pon(x + 0.4 + k * 0.62, y + 0.7 + (k % 2) * 0.6, k)); return [x + 1.4, y + 1]; });
  await p.evaluate(() => { __sb.simulate(2); });
  for (let k = 0; k < 4; k++) { await p.evaluate(k => { __sb.select(null, { k: 'critter', o: __t[k] }); __sb.ficha(); }, k); await p.waitForTimeout(700); await p.locator('#panel').screenshot({ path: `${dir}/ficha-${k}.png` }); }
  await p.evaluate(() => { __sb.select(null, null); __sb.ficha(); });
  for (const [n, z] of [['cerca', 22], ['normal', 9]]) { await mira(...at, z); await p.evaluate(() => { __sb.clock.speed = 1; }); await p.waitForTimeout(1500); await p.evaluate(() => { __sb.clock.speed = 0; }); await p.screenshot({ path: `${dir}/agua-${n}.png` }); }
  await p.evaluate(() => { for (const c of __t) { c.s = 'gulp'; c.t = 12; } }); await mira(...at, 22); await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/agua-aire.png` });
  if (process.env.NOCHE) while (await p.evaluate(() => { __sb.simulate(50); return (__sb.clock.tick % 3600) / 150 < 21.5; }));
  const q = process.env.NOCHE && await p.evaluate(() => { const c = __t.find(c => !c.gone); return c && [c.x, c.y]; }); if (q) { await mira(...q, 18); await p.waitForTimeout(600); await p.screenshot({ path: `${dir}/agua-noche.png` }); }
} else {
  await p.evaluate(solos => { const g = __sb.grid, d0 = globalThis.__sbDeath, M = window.__m = { muertes: {}, larvas: [0, 0, 0, 0], hace: {}, bajo: 0, n: 0, larvasMuertas: {} };
    globalThis.__sbDeath = (c, w) => { if (c.k === 'tadpole') { const k = `${__R.tadStage(c)} ${w}`; M.muertes[k] = (M.muertes[k] ?? 0) + 1; } if (c.k === 'wriggler') M.larvasMuertas[w] = (M.larvasMuertas[w] ?? 0) + 1; return d0?.(c, w); };
    if (!solos) for (const L of g.lakes) if (!L.sea && L.level > 30) for (let k = 0, n = Math.min(24, L.size); k < n; k++) { const q = __L.spot(g, L, Math.random, L.tiles[k * 7 % L.tiles.length] % g.w + 0.5, (L.tiles[k * 7 % L.tiles.length] / g.w | 0) + 0.5, 1, true); if (q) g.critters.push(__L.newTadpole(L, q[0], q[1], k % 2 ? 'M' : 'F', Math.random, { g: Math.random() * 0.6, born: __sb.clock.tick })); }
    M.dia = () => { const t = g.critters.filter(c => c.k === 'tadpole' && !c.gone), de = [0, 0, 0, 0]; for (const c of t) de[__R.tadStage(c)]++; const n = k => g.critters.filter(c => c.k === k && !c.gone).length, b = k => g.bugs.filter(c => c.k === k && !c.gone).length;
      return { renacuajos: t.length, porEtapa: de, panza: +(t.reduce((a, c) => a + (c.vf ?? 0), 0) / (t.length || 1)).toFixed(2), conHambre: t.filter(c => (c.vf ?? 1) < 0.25).length, ranas: n('frog'), ranitas: g.critters.filter(c => c.k === 'frog' && !c.gone && c.young).length, larvas: b('wriggler'), mosquitos: b('mosquito'), moscas: b('fly'), larvasComidasPorEtapa: M.larvas, hace: M.hace, muertes: M.muertes, larvasMuertas: M.larvasMuertas }; }; }, !!process.env.SOLOS);
  console.log('al empezar', JSON.stringify(await p.evaluate(() => __m.dia())));
  for (let d = 1; d <= +dias; d++) {
    for (let h = 0; h < 12; h++) await p.evaluate(() => { const g = __sb.grid, M = __m; for (let i = 0; i < 30; i++) { __sb.simulate(10); for (const c of g.critters) if (c.k === 'tadpole' && !c.gone) { const k = `${__R.tadStage(c)}${c.s}`; M.hace[k] = (M.hace[k] ?? 0) + 1; if (c.nabAt > (c.visto ?? 0)) { c.visto = c.nabAt; M.larvas[__R.tadStage(c)]++; } } } });
    console.log(`isla ${semilla} día ${d}`, JSON.stringify(await p.evaluate(() => __m.dia())));
  }
}
if (errs.length) console.log('ERRORES', [...new Set(errs)].slice(0, 6)); else console.log('sin errores');
await nav.close(); srv.close();
