// ¿Quién come hongos? node herramientas/hongos.mjs [semilla] [días] [carpeta de las capturas] [human:8,orc:8,elf:8,dwarf:8,alien:8,neander:6]
// Con 0 días, dos de cada especie con hambre al lado de unos hongos. Con días, deja vivir la isla y cuenta quién los comió o los juntó, y cuántos quedan.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '2026', dias = '2', salida = '/tmp/hongos', grupos = 'human:8,orc:8,elf:8,dwarf:8,alien:8,neander:6'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, malo = new Set();
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1200, height: 860 }, locale: 'es' });
pag.on('pageerror', e => malo.add(String(e.stack ?? e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.add(m.text()));
await pag.addInitScript(s => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed: s } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 40000 }).catch(e => { console.log([...malo].join('\n').slice(0, 2000)); throw e; });
const foto = async (n, x, y) => { await pag.evaluate(([x, y]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = 6; c.x = s.clientWidth / 2 - x * 36; c.y = s.clientHeight * 0.45 - y * 36; }, [x, y]); await pag.waitForTimeout(700); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
// ---- la isla sola ----
await pag.evaluate(grupos => {
  const S = __sb, g = S.grid, w = S.world, W = g.w, gs = grupos.split(',').filter(Boolean), c = [], out = []; S.clock.speed = 0; window.H = [];
  for (let i = 0; i < W * g.h; i++) if (g.herb[i] === 7) H.push(i);
  // los pueblos, cada uno en un claro con hongos cerca
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (g.passable(x + a, y + b)) n++; const h = H.filter(i => Math.hypot(i % W - x, (i / W | 0) - y) < 16).length; if (n > 62 && h) c.push([Math.min(h, 8) + Math.sin(x * 9 + y), x, y]); }
  c.sort((a, b) => b[0] - a[0]);
  for (const min of [26, 20, 15]) for (const [, x, y] of c) if (out.length < gs.length && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]);
  out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1, r === 'human' ? undefined : r); });
  const M = window.M = { eat: {}, pick: {}, seen: new WeakSet(), ones: new Set(), foto: {} }, up = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };
  M.run = n => { for (let t = 0; t < n; t++) { S.simulate(1); if (S.clock.tick % 5) continue;
    for (const e of w.query('Brain', 'Position')) { const j = w.get(e, 'Brain').job; if (!j) continue;
      if (j.type === 'EatBerries' && j.fruit === 'shroom' && j.noted && !M.seen.has(j)) { M.seen.add(j); up(M.eat, w.get(e, 'Species').id); }
      if (j.type === 'PickFruit' && j.item === 'shroom' && j.got > 0 && !M.seen.has(j)) { M.seen.add(j); up(M.pick, w.get(e, 'Person')?.race ?? 'human'); } }
    for (const o of g.critters) if (!o.gone && ((o.k === 'monkey' && o.fr === 'shroom') || (o.k === 'tortoise' && o.s === 'eat' && o.ate === 'hongos'))) { if (!M.ones.has(o)) { M.ones.add(o); up(M.eat, o.k); } } else M.ones.delete(o); } };
}, grupos);
const cuenta = () => pag.evaluate(() => { const g = __sb.grid; let n = 0, s = 0; for (let i = 0; i < g.herb.length; i++) if (g.herb[i] === 7) { n++; s += g.fruit[i] + g.fallen[i]; } const v = {}; for (const e of __sb.world.query('Species', 'Needs')) { const id = __sb.world.get(e, 'Species').id; v[id] = (v[id] ?? 0) + 1; } for (const c of g.critters) if (!c.gone && ['monkey', 'tortoise'].includes(c.k)) v[c.k] = (v[c.k] ?? 0) + 1; return { matas: n, setas: +s.toFixed(1), vivos: v }; });
console.log('al empezar', JSON.stringify(await cuenta()));
for (let d = 1; d <= +dias; d++) { for (let k = 0; k < 36; k++) await pag.evaluate(() => M.run(100)); console.log('día', d, JSON.stringify(await cuenta()), 'comieron', JSON.stringify(await pag.evaluate(() => M.eat)), 'juntaron', JSON.stringify(await pag.evaluate(() => M.pick))); }
// ---- uno de cada uno, con hambre y con hongos al lado: todos a la vez, cada uno en los suyos ----
if (+dias === 0) {
  const r = await pag.evaluate(async () => { const S = __sb, g = S.grid, w = S.world, W = g.w, { spawnAnimal } = await import(location.origin + '/src/entities/spawn.js'), rng = (await import(location.origin + '/src/core/rng.js')).makeRng(5), yo = window.yo = [];
    for (let k = 0; k < 24 && Math.abs((S.clock.tick % 3600) / 150 - 9) > 1; k++) S.simulate(150);
    const free = H.filter(i => g.herb[i] === 7).map(i => { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (g.passable(i % W + a, (i / W | 0) + b)) n++; return [n, i]; }).sort((a, b) => b[0] - a[0]), used = [];
    for (const id of ['deer', 'moose', 'boar', 'pig', 'cerdoli', 'bear', 'mouse', 'rabbit', 'gorilla', 'tortoise', 'monkey', 'cow', 'sheep']) for (const vez of [1, 2]) {
      const q = free.find(([, i]) => used.every(j => Math.hypot(i % W - j % W, (i / W | 0) - (j / W | 0)) > (used.length < 12 ? 5 : 2))); if (!q) continue; const i = q[1], x = i % W, y = i / W | 0; free.splice(free.indexOf(q), 1); used.push(i); g.fruit[i] = 5; g.fallen[i] = 1;
      const sx = [x + 2, x - 2, x + 1, x - 1].find(a => g.passable(a, y)) ?? x, R = { id, x, y }; yo.push(R);
      if (id === 'tortoise' || id === 'monkey') { const o = g.critters.filter(c => c.k === id && !c.gone && !c.young && !yo.some(r => r.o === c))[0]; if (!o) continue; Object.assign(o, { x: sx + 0.5, y: y + 0.6, z: 0, s: id === 'monkey' ? 'forage' : 'walk', t: id === 'monkey' ? 300 : 0, via: null, next: null, vf: 0.35, vw: 0.95, tx: sx + 0.5, ty: y + 0.6 }); R.o = o; }
      else { R.e = spawnAnimal(w, rng, id, sx, y, { ageFrac: 0.4 }); Object.assign(w.get(R.e, 'Needs'), { hunger: 0.4, thirst: 0.95, energy: 0.95 }); } }
    for (let k = 0; k < 1000; k++) { S.simulate(1); for (const r of yo) { if (r.come != null) continue; const j = r.e != null && w.has(r.e, 'Brain') ? w.get(r.e, 'Brain').job : null;
      if (r.o ? r.o.fr === 'shroom' || (r.o.s === 'eat' && r.o.ate === 'hongos') : j?.type === 'EatBerries' && j.noted && j.fruit === 'shroom') { r.come = k; r.dice = j?.label ?? r.o.s; } else if (j && !(r.hizo ??= []).includes(j.type)) r.hizo.push(j.type); } }
    return yo.map(r => `${r.id}: ${r.come != null ? `comió a los ${r.come} pasos (${r.dice})` : `no · ${(r.hizo ?? [r.o?.s]).join(' ')}`}`); });
  console.log(r.join('\n'));
}
console.log(malo.size ? 'ERRORES\n' + [...malo].join('\n').slice(0, 3000) : 'sin errores'); await nav.close(); srv.close();
