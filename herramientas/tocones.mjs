// Mira el tocón de cada árbol en el juego: node herramientas/tocones.mjs [semilla] [carpeta de las capturas]
// Con BIOMAS=1 saca además una foto por bioma (tarda dos minutos).
// Planta en un claro uno de cada especie, los corta y saca una foto de cerca y otra de lejos; después corta árboles silvestres de toda la isla.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/tocones';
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
const r = await pag.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, T = await import(location.origin + '/src/world/trees.js'), { stumpFrame } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /render\/plants\.js/.test(n))); S.clock.speed = 0;
  let at = null, bd = 1e9; const { atRock } = await import(location.origin + '/src/world/bare-rock.js'), ok = i => [3, 4, 5].includes(g.map.bio[i]) && !atRock(g, i % W, i / W | 0) && !g.built?.[i] && !g.ore?.[i] && !g.blocked[i];
  for (let y = 12; y < g.h - 12; y++) for (let x = 16; x < W - 16; x++) { let mal = 0; for (let b = -5; b <= 5; b++) for (let a = -9; a <= 9; a++) if (!ok((y + b) * W + x + a)) mal++; const d = mal * 1000 + Math.hypot(x - W / 2, y - g.h / 2); if (d < bd) { bd = d; at = [x, y]; } }
  for (let b = -6; b <= 6; b++) for (let a = -10; a <= 10; a++) { const i = (at[1] + b) * W + at[0] + a; g.tree[i] = 0; g.treeCutUntil[i] = 0; g.cleared[i] = 1; g.planted[i] = 0; if (g.bush?.[i]) { g.bush[i] = 0; const k = g.bushList.indexOf(i); if (k >= 0) g.bushList.splice(k, 1); } }
  const quedan = new Set(); let n = 0; const puestos = [];
  for (let k = 1; k < T.PLANTED.length; k++) { if (T.PLANTED[k][1] === 'autumn') continue; const i = (at[1] - 3 + (n / 6 | 0) * 3) * W + at[0] - 8 + (n % 6) * 3; n++; g.planted[i] = k; g.cleared[i] = 0; g.tree[i] = 1; puestos.push(i); }
  g.treeVersion++; let cortados = 0; for (const i of puestos) { const s = T.treeAt(g, i)?.[0]; if (T.cutTree(g, i, S.clock.tick)) { cortados++; quedan.add(s); } }
  const dibujos = new Map(); for (const s of ['oak', 'bush', 'birch', 'pine', 'acacia', 'apple', 'cherry', 'orange', 'walnut', 'olive', 'banana', 'palm', 'saguaro', 'date', 'mesquite', 'ceiba', 'mahogany', 'fern', 'baobab']) for (const nieve of [false, true]) { const f = stumpFrame(s, nieve), c = document.createElement('canvas'); c.width = f.width; c.height = f.height; c.getContext('2d').drawImage(f, 0, 0); const u = c.toDataURL(); if (!(nieve && s === 'saguaro')) dibujos.set(u, [...(dibujos.get(u) ?? []), s]); }
  return { at, cortados, n, iguales: [...dibujos.values()].filter(l => l.length > 1), puestos };
});
ver(r.cortados === r.n, 'se plantó y se cortó uno de cada uno', `${r.cortados} de ${r.n}`); ver(!r.iguales.length, 'ningún tocón es igual a otro', JSON.stringify(r.iguales));
await foto('cerca', r.at[0], r.at[1] + 0.5, 11); await foto('lejos', r.at[0], r.at[1], 3);
const s = await pag.evaluate(async () => { const S = __sb, g = S.grid, T = await import(location.origin + '/src/world/trees.js'), o = {}, donde = {}; for (let i = 0; i < g.tree.length; i++) if (g.tree[i] && i % 3 === 0) { const k = T.treeAt(g, i)[0]; if (T.cutTree(g, i, S.clock.tick)) { o[k] = (o[k] ?? 0) + 1; donde[g.map.bio[i]] ??= [i % g.w, i / g.w | 0]; } } S.simulate(20); return { o, donde }; });
console.log('silvestres cortados:', JSON.stringify(s.o)); if (process.env.BIOMAS) for (const [b, [x, y]] of Object.entries(s.donde)) await foto(`bioma-${b}`, x, y, 6);
ver(!malo.length, 'sin errores', malo.slice(0, 3).join(' | ')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
