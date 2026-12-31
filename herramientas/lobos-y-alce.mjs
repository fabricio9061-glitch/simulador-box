// Lobos contra un alce, en casos armados: cuántos se animan, cómo termina y a cuántos lastima el alce.
//   node herramientas/lobos-y-alce.mjs 777 (RAIZ=otra carpeta mide otra versión; VUELTAS=2)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 500, height: 400 }, locale: 'es' }), malo = []; pag.on('pageerror', e => malo.push(String(e.stack ?? e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
// caso: [nombre, lobos, hambre, vida del alce, edad del alce]
const CASOS = [['uno, alce sano', 1, 0.45, 1, 0.4], ['uno muerto de hambre, alce sano', 1, 0.08, 1, 0.4], ['uno, alce muy lastimado', 1, 0.45, 0.25, 0.4], ['dos, alce sano', 2, 0.45, 1, 0.4], ['cuatro, alce sano', 4, 0.45, 1, 0.4], ['cuatro, alce viejo y flojo', 4, 0.45, 0.6, 0.95], ['seis, alce sano', 6, 0.45, 1, 0.4], ['uno, cría con su madre', 1, 0.45, 1, 0.4, true], ['tres, cría con su madre', 3, 0.45, 1, 0.4, true]].filter(c => !process.env.CASO || c[0].includes(process.env.CASO));
for (const caso of CASOS) console.log(semilla, caso[0].padEnd(32), JSON.stringify(await pag.evaluate(async ([[, n, ham, vida, edad, cria], vueltas]) => {
  const S = __sb, w = S.world, g = S.grid, { spawnAnimal } = await import('/src/entities/spawn.js'), { makeRng } = await import('/src/core/rng.js'), rng = makeRng(5);
  S.clock.speed = 0; window.requestAnimationFrame = () => 0; S.simulate(1); g.critters.length = 0; g.eth = {};
  const sitios = []; for (let i = 0; i < 6000 && sitios.length < 8; i++) { const x = 12 + rng() * (g.w - 24) | 0, y = 12 + rng() * (g.h - 24) | 0; let k = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b)) k++; if (k > 120 && !sitios.some(q => Math.hypot(q[0] - x, q[1] - y) < 30)) sitios.push([x, y]); }
  const R = { casos: 0, fueron: 0, mataron: 0, lobosHeridos: 0, lobosMuertos: 0 };
  for (let v = 0; v < vueltas; v++) {
    for (const e of [...w.query('Species')]) w.destroy(e);
    const L = sitios.map(([x, y]) => { const mom = cria ? spawnAnimal(w, rng, 'moose', x - 1, y, { sex: 'F', ageFrac: 0.4 }) : null, a = spawnAnimal(w, rng, 'moose', x, y, { sex: rng() < 0.5 ? 'M' : 'F', ageFrac: cria ? 0.03 : edad, mother: mom }), H = w.get(a, 'Health'); if (mom != null && w.get(a, 'Family')) w.get(a, 'Family').mother = mom; H.hp = H.max * vida; const ls = []; for (let i = 0; i < n; i++) { let X = x + 7, Y = y + (i % 3) - 1; X += i / 3 | 0; if (!g.passable(X, Y)) { X = x - 6; } ls.push(spawnAnimal(w, rng, 'wolf', X, Y, { sex: i % 2 ? 'F' : 'M', ageFrac: 0.4 })); } for (const e of ls) { const N = w.get(e, 'Needs'); N.hunger = ham; N.thirst = N.energy = N.sleep = 1; } return { a, ls, toco: false, hp: ls.map(e => w.get(e, 'Health').hp) }; });
    for (let i = 0; i < 100; i++) { S.simulate(10); for (const c of L) if (w.has(c.a, 'Health') && c.ls.some(e => { const j = w.get(e, 'Brain')?.job, p = w.get(e, 'Position'), q = w.get(c.a, 'Position'); return j?.type === 'Hunt' && j.target === c.a && Math.hypot(p.x - q.x, p.y - q.y) < 3; })) c.toco = true; }
    for (const c of L) { R.casos++; if (c.toco) R.fueron++; if (!w.has(c.a, 'Health') || w.has(c.a, 'Carcass')) R.mataron++; c.ls.forEach((e, i) => { if (!w.has(e, 'Health') || w.has(e, 'Carcass')) R.lobosMuertos++; else if (w.get(e, 'Health').hp < c.hp[i] * 0.85) R.lobosHeridos++; }); }
  }
  return { ...R, ...Object.fromEntries(Object.entries(g.eth).filter(([k]) => /lobo|Lugar|Cansa/.test(k))) };
}, [caso, +(process.env.VUELTAS ?? 2)])));
if (malo.length) console.log('ERRORES', malo[0]); await nav.close(); srv.close();
