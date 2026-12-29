// Pone a los primeros de una raza y mira que no aparezca nada hecho y que levanten todo ellos: node herramientas/razas-empiezan.mjs [orc|elf|dwarf|alien|human] [semilla] [días] [cuántos] [carpeta]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), raza = process.argv[2] ?? 'orc', semilla = +(process.argv[3] ?? 11), dias = +(process.argv[4] ?? 1), cuantos = +(process.argv[5] ?? 4), salida = process.argv[6] ?? '/tmp/empiezan';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const foto = async (n, x, y, z) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1500); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
let s0; const n0 = await pag.evaluate(async ([raza, n]) => {
  const { treeAt } = await import([...performance.getEntriesByType('resource')].map(r => r.name).find(n => n.includes('/world/trees.js'))), claro = (x, y) => { for (let b = -3; b <= 4; b++) for (let a = -4; a <= 4; a++) if (treeAt(__sb.grid, (y + b) * W0 + x + a)) return false; return true; }, W0 = __sb.map.w ?? __sb.map.W;   // en un claro, así se ve
  const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H; S.clock.speed = 0; let at = null, bd = 1e9; for (let y = 8; y < H - 8; y++) for (let x = 8; x < W - 8; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if ([4, 5].includes(m.bio[y * W + x]) && S.grid.passable(x, y) && d < bd && claro(x, y)) { bd = d; at = [x, y]; } }
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza === 'human' ? undefined : raza);
  window.A = () => { const w = S.world, v = S.village.race || raza === 'human' ? S.village : S.village.rivals.find(v => v?.race), st = w.get(v.storage, 'Structure'), f = [...w.query('Person', 'Health')].filter(e => !w.has(e, 'Carcass'));
    return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), centro: [w.get(v.storage, 'Position').x, w.get(v.storage, 'Position').y], hecho: !!(st.capsule || st.gate || st.totem || st.heart || st.kind === 'camp'), deposito: v.storage, partes: st.rise?.n ?? 0, nombre: st.name, vivos: f.length, guardan: { ...w.get(v.storage, 'Inventory').items }, cosas: [...w.query('Structure', 'Position')].map(e => w.get(e, 'Structure').name), hambre: f.map(e => +w.get(e, 'Needs').hunger.toFixed(2)), hacen: f.map(e => w.get(e, 'Brain').label), pueblo: v.name }; };
  return A();
}, [raza, cuantos]);
ver(!n0.hecho && n0.cosas.length === 1 && !Object.keys(n0.guardan).length, 'al ponerlos no aparece nada hecho', JSON.stringify([n0.cosas, n0.guardan]));
const c = n0.centro; await pag.evaluate(() => __sb.simulate(12)); await foto(`${raza}-llega`, c[0], c[1], 9); await pag.evaluate(() => { __sb.simulate(160); __sb.select(A().deposito); }); s0 = await pag.evaluate(() => A()); ver(Object.values(s0.guardan).some(n => n > 3), 'dejó la carga en el suelo', JSON.stringify(s0.guardan)); await foto(`${raza}-carga`, c[0], c[1], 9); let s = n0, mitad = false, tardo = null;
for (let t = 0; t < dias * 3600; t += 60) {
  await pag.evaluate(() => __sb.simulate(60)); s = await pag.evaluate(() => A());
  if (!mitad && (s.partes >= 2 || (raza === 'human' && s.hecho))) { mitad = true; await pag.evaluate(() => __sb.select(A().deposito)); await foto(`${raza}-mitad`, c[0], c[1], 7); }
  if (s.hecho && tardo == null) { tardo = t; console.log('terminada a los', +(t / 3600).toFixed(2), 'días'); await foto(`${raza}-hecha`, c[0], c[1], 7); }
  if (t % 900 === 0) console.log(JSON.stringify(s));
}
console.log(JSON.stringify(s)); ver(mitad, 'se la vio a medio hacer'); ver(tardo != null, 'la terminaron', tardo); ver(s.vivos >= cuantos, 'siguen vivos todos', s.vivos); ver(s.cosas.length > 1, 'y siguieron construyendo', s.cosas.join(', '));
const enc = await pag.evaluate(() => { __sb.simulate(10); return __sb.overlaps(); }); ver(!Object.keys(enc).length, 'nada encimado', JSON.stringify(enc)); await foto(`${raza}-fin`, c[0], c[1], 5);
ver(!malo.length, 'sin errores', malo.slice(0, 3).join(' | ')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
