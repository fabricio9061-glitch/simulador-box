// Moscas y mosquitos de cerca: suelta de cada uno desde Vida, saca fotos en el agua, en la bosta y en vuelo, abre sus fichas y guarda y abre la partida.
//   node herramientas/moscas-mosquitos.mjs [semilla] [carpeta]            (cómo se multiplican, por cuarto de día:  DIAS=3 node herramientas/moscas-mosquitos.mjs 2026)
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(process.env.REPO ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), [semilla = '2026', dir = '/tmp/moscas'] = process.argv.slice(2), DIAS = +(process.env.DIAS ?? 0), QUIEN = ['fly', 'maggot', 'mosquito', 'wriggler'];
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: DIAS ? 1 : 2, locale: 'es-UY' }); let mal = 0;
p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.panelOpen', '1'); localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
await p.evaluate(() => { __sb.clock.speed = 0; window.requestAnimationFrame = () => 0; });
const cuenta = () => p.evaluate(Q => { const g = __sb.grid, n = {}; for (const b of g.bugs) if (!b.gone && Q.includes(b.k)) { const k = b.k + (b.s === 'pupa' ? '-pupa' : ''); n[k] = (n[k] ?? 0) + 1; } const L = g.bugLife ?? {}, s = a => (a ?? []).reduce((t, e) => t + e.n, 0); return { dia: +(__sb.clock.tick / 3600).toFixed(2), ...n, huevosMosca: s(L.flyEggs), huevosMosquito: s(L.mosqEggs), bosta: L.dung?.length ?? 0 }; }, QUIEN);
if (DIAS) {
  await p.evaluate(Q => { const M = window.__mu = {}, d = globalThis.__sbDeath; globalThis.__sbDeath = (c, por) => { if (Q.includes(c.k)) (M[c.k] ??= {})[por] = (M[c.k][por] ?? 0) + 1; return d?.(c, por); }; }, QUIEN);
  for (let k = 0; k < DIAS * 4; k++) { for (let q = 0; q < 3; q++) await p.evaluate(() => __sb.simulate(300)); console.log(JSON.stringify(await cuenta())); }
  console.log('MUERTES', JSON.stringify(await p.evaluate(() => __mu))); await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
}
await p.evaluate(() => __sb.simulate(300));
const foto = async (n, x, y, z) => { await p.evaluate(([x, y, z]) => { const c = __sb.cam; c.z = z; c.x = 500 - x * 6 * z; c.y = 320 - y * 6 * z; __sb.select(null, null); __sb.draw(); }, [x, y, z]); await p.screenshot({ path: path.join(dir, n + '.png') }); };
const suelta = (k, x, y) => p.evaluate(async ([k, x, y]) => (await import(new URL('src/world/release-more.js', location.href).href)).releaseSmall(__sb.grid, k, x, y, __sb.clock.tick), [k, x, y]);
// la orilla de una laguna: agua quieta con tierra al lado
const [ox, oy] = await p.evaluate(() => { const g = __sb.grid; const L = g.lakes.filter(L => !L.sea && L.level > 30).sort((a, b) => b.size - a.size)[0]; for (const i of L.tiles) { const x = i % g.w, y = i / g.w | 0; if (g.lakeWet[i] && g.lakeWet[i + 1] && g.lakeWet[i - g.w] && g.terrainPassable(x, y + 1) && !g.lakeWet[i + g.w]) return [x, y]; } });
console.log('orilla', ox, oy); for (const [k, x, y] of [['wriggler', ox, oy], ['mosquito', ox + 1, oy + 1], ['maggot', ox + 1, oy], ['fly', ox - 1, oy + 2]]) console.log(k, '→', await suelta(k, x, y));
await p.evaluate(() => __sb.simulate(60)); await foto('orilla', ox + 0.5, oy + 0.5, 14);
const caca = await p.evaluate(() => { const D = __sb.grid.bugLife.dung, B = __sb.grid.bugs; return D.map(d => [d.x, d.y, B.filter(b => !b.gone && (b.k === 'fly' || b.k === 'maggot') && Math.hypot(b.x - d.x, b.y - d.y) < 1.5).length + d.big * 6]).sort((a, b) => b[2] - a[2])[0]; });
if (caca) await foto('bosta', caca[0], caca[1], 14);
await p.evaluate(() => { while (__sb.clock.tick % 3600 / 150 % 24 < 0.01) __sb.simulate(1); });
// de tarde, cuando bailan
await p.evaluate(async () => { const { hourOf } = await import(new URL('src/core/calendar.js', location.href).href); for (let k = 0; k < 4000 && !(hourOf(__sb.clock.tick) >= 18.5 && hourOf(__sb.clock.tick) < 19); k += 20) __sb.simulate(20); });
const nube = await p.evaluate(() => { const m = __sb.grid.bugs.filter(b => b.k === 'mosquito' && !b.gone && b.s !== 'rest'); return m.map(b => [b.x, b.y, m.filter(o => Math.hypot(o.x - b.x, o.y - b.y) < 2).length]).sort((a, b) => b[2] - a[2])[0]; });
if (nube) { console.log('nube de', nube[2]); await foto('nube', nube[0], nube[1], 14); }
// las fichas
const casos = { mosquito: 'b.k==="mosquito"&&b.sex==="M"', mosquita: 'b.k==="mosquito"&&b.sex==="F"', larvaMosquito: 'b.k==="wriggler"&&b.s!=="pupa"', pupaMosquito: 'b.k==="wriggler"&&b.s==="pupa"', mosca: 'b.k==="fly"', larvaMosca: 'b.k==="maggot"&&b.s!=="pupa"', pupaMosca: 'b.k==="maggot"&&b.s==="pupa"' };
for (const [n, f] of Object.entries(casos)) {
  const t = await p.evaluate(f => { const o = __sb.grid.bugs.find(b => !b.gone && !b.em && eval(f)); if (!o) return null; __sb.select(null, { k: 'bug', o }); __sb.ficha(); return document.getElementById('panel').innerText.replace(/\s+/g, ' ').slice(0, 260); }, f);
  console.log(n, '→', t); if (t) { await p.waitForTimeout(120); await p.locator('#panel').screenshot({ path: path.join(dir, `ficha-${n}.png`) }); }
}
// guardar y abrir
const antes = await cuenta(); await p.evaluate(() => { __sb.select(null, null); __sb.load(__sb.snapshot()); }); await p.waitForFunction(() => __sb.playing && __sb.grid?.bugs); const luego = await cuenta();
console.log('antes de guardar', JSON.stringify(antes)); console.log('al abrir        ', JSON.stringify(luego)); if (JSON.stringify(antes) !== JSON.stringify(luego)) { mal++; console.log('NO ES IGUAL'); }
await p.evaluate(() => __sb.simulate(600)); console.log('600 pasos después', JSON.stringify(await cuenta()));
await nav.close(); srv.close(); console.log(mal ? `${mal} errores` : 'sin errores'); process.exit(mal ? 1 : 0);
