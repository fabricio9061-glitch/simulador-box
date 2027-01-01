// La fila de todos los animales: pone a cada especie de Vida sola, con el dibujo del juego, la mide y arma una lámina con una persona al lado.
//   node herramientas/fauna/fila.mjs /tmp/fila [especies,separadas] [--crias]      deja fila.png, fila.json (en puntos) y un PNG por animal
// Un punto es el del dibujo de cerca (32 por casilla). Necesita Playwright.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const RAIZ = process.env.ROOT ?? path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), { chromium } = createRequire(import.meta.url)('playwright');
const [out = '/tmp/fila', solo = ''] = process.argv.slice(2).filter(a => !a.startsWith('--')), crias = process.argv.includes('--crias'), P = 3;   // P: píxeles por punto
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
// Cómo posa cada criatura para que se vea entera (si no, sale volando o hecha un bollo).
const POSE = { squirrel: { s: 'sit', z: 0 }, hedgehog: { s: 'walk', z: 0 }, eagle: { s: 'eat', z: 0 }, owl: { s: 'roost', z: 0 }, heron: { s: 'wait', z: 0 }, vulture: { s: 'wait', z: 0 }, swallow: { s: 'roost', z: 0 }, duck: { s: 'rest', land: 1, z: 0 }, parrot: { s: 'rest', z: 0 }, toucan: { s: 'rest', z: 0 }, crab: { s: 'walk', z: 0 }, bee: { z: 0.1 }, butterfly: { z: 0.1 }, fly: { z: 0.1 }, dragonfly: { z: 0.1 }, turtle: { s: 'up' } };
const EXTRA = `
window.__put = (id, sx, sy) => { slices.finish(); const t = TOOLS.find(q => q.id === id), was = tool; tool = t; lastTile = null; try { t.spawn ? spawnAt(sx, sy) : bugTool(sx, sy, true); } finally { tool = was; } };
window.POSE = ${JSON.stringify(JSON.stringify(POSE))};
window.__solo = ctx => { const q = [viewW, viewH, performance.now()]; thing = null; selected = null; setPicked(null);
  drawBugs(ctx, grid, cam, ...q, 0, 'ground', null); drawCritters(ctx, grid, cam, ...q, 0, 'ground', null); drawEntities(ctx, world, cam, null, q[2], grid, 0);
  drawCritters(ctx, grid, cam, ...q, 0, 'farm', null); drawBugs(ctx, grid, cam, ...q, 0, 'air', null); drawCritters(ctx, grid, cam, ...q, 0, 'air', null); };
window.__life = TOOLS.filter(t => t.cat === 'life' && t.role !== 'nature').map(t => [t.id, t.label, t.spawn ?? null, t.role]);`;
const srv = http.createServer(async (q, r) => { try { const u = new URL(q.url, 'http://x').pathname, f = path.join(RAIZ, decodeURIComponent(u).replace(/\/$/, '/index.html')); let d = await readFile(f); if (u === '/src/main.js') d = d + EXTRA; r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const nav = await chromium.launch(), pg = await nav.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
pg.on('pageerror', e => console.log('ERR', e.message)); 
await pg.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 2026 } } };
  const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); window.__fake = null; performance.now = () => window.__fake ?? pn(); window.requestAnimationFrame = f => window.__fake != null ? 0 : raf(f); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pg.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
const life = await pg.evaluate(P => {
  const S = __sb, g = S.grid, m = S.map, w = S.world; S.clock.speed = 0; window.__fake = performance.now(); Math.random = () => 0.5;
  while (S.clock.hour < 11 || S.clock.hour > 13) S.simulate(60);
  const far = ok => { let b = null, n0 = -1; for (let y = 9; y < g.h - 9; y++) for (let x = 12; x < g.w - 12; x++) { if (!ok(y * g.w + x)) continue; let n = 0; for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) if (ok((y + j) * g.w + x + i)) n++; if (n > n0) { n0 = n; b = [x, y]; } } return b; };
  const sea = far(i => m.bio[i] === 1), low = far(i => m.bio[i] === 2), bio = m.bio[Math.floor(g.h / 2) * g.w + Math.floor(g.w / 2)];
  const land = far(i => m.bio[i] === 5 && g.passable(i % g.w, i / g.w | 0) && !(g.lakeWet?.[i])); let lake = far(i => g.lakeWet?.[i]);
  for (const [a, b] of [sea, low, land, lake]) for (let y = b - 9; y <= b + 9; y++) for (let x = a - 12; x <= a + 12; x++) if (g.inside(x, y)) { g.tree[y * g.w + x] = 0; g.berries[y * g.w + x] = 0; g.grass[y * g.w + x] = 0; g.grassMax[y * g.w + x] = 0; } g.flower?.fill?.(0); g.grass?.fill?.(0.2);
  window.__spots = { sea, low, land, lake };
  window.__clear = () => { for (const e of [...w.query('Species')]) w.destroy?.(e) ?? w.remove?.(e); g.critters.length = 0; g.bugs.length = 0; S.select(null); };
  window.__cv = () => { const t0 = __fake; const c = document.createElement('canvas'); c.width = 1200; c.height = 800; const k = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < 4; i++) { __fake += 40; k.clearRect(0, 0, 1200, 800); __solo(k); } __fake = t0; return k; };
  window.__aim = ([x, y]) => { S.cam.z = 32 * P / 6; S.cam.x = 600 - (x + 0.5) * 32 * P; S.cam.y = 480 - (y + 0.5) * 32 * P; };
  console.log(JSON.stringify(window.__spots)); return window.__life;
}, P);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const SEA = new Set(['shark', 'orca', 'whale', 'krill']), LOW = new Set(['fish', 'octopus', 'seaotter', 'urchin', 'clam', 'coral', 'turtle']), LAKE = new Set(['piranha', 'nymph']), todo = [];
for (const [id, label, spawn, role] of [...life].sort((a, b) => (a[0] === 'human') - (b[0] === 'human'))) {   // la persona, última: su campamento taparía a los demás
  if (solo && !solo.split(',').includes(id)) continue;
  const r = await pg.evaluate(async ({ id, spawn, at, crias, P }) => {
    const S = __sb, g = S.grid, w = S.world, spot = __spots[at] ?? __spots.land, R = [];
    __clear(); __aim(spot); __fake += 2000; __put(id, 600, 480);
    const es = [...w.query('Species')], cs = [...g.critters, ...g.bugs], seen = new Set();
    const list = es.length ? es : cs.filter(c => { const k = c.k + (c.sex ?? '') + (c.sp ?? c.c ?? ''); return !seen.has(k) && seen.add(k); }).slice(0, 14);
    const versions = es.length ? ['M', 'F'].flatMap(sex => crias ? [[sex, 0], [sex, 1]] : [[sex, 0]]) : [null];
    if (!es.length) for (const o of list) o.__a = g.bugs.includes(o) ? 'bugs' : 'critters';
    const set = (window.__pose ??= JSON.parse(POSE))[id];
    for (let o of list) for (const v of versions) {
      if (v) { __clear(); __put(id, 600, 480); S.select(null); o = [...w.query('Species')][0]; }
      else if (set) Object.assign(o, set);
      if (v) { w.get(o, 'Sex').sex = v[0]; w.get(o, 'Age').ticks = v[1] ? 10 : w.get(o, 'Age').ticks || 1; if (!v[1]) { const { SPECIES } = await import('/src/data/species.js'); w.get(o, 'Age').ticks = (SPECIES[id].adultDays ?? 3) * 3600 * 1.3; } const p = w.get(o, 'Position'); p.x = spot[0] + .5; p.y = spot[1] + .5; p.face = 1; const b = w.get(o, 'Brain'); b.job = null; b.asleep = false; }
      else { o.x = spot[0] + .5; o.y = spot[1] + .5; o.face = 1; o.rx = null; }
      if (!v) { g.critters.length = 0; g.bugs.length = 0; g[o.__a].push(o); }
      const away = v ? w.get(o, 'Position') : o; away.x += 200; const A = __cv().getImageData(0, 0, 1200, 800).data; away.x -= 200; away.rx = away.ry = v ? undefined : null;
      const d = __cv().getImageData(0, 0, 1200, 800).data; let x0 = 1e4, x1 = -1, y0 = 1e4, y1 = -1; const I = new ImageData(1200, 800);
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 110 || (d[i] === A[i] && d[i + 1] === A[i + 1] && d[i + 2] === A[i + 2] && d[i + 3] === A[i + 3])) continue; const x = i / 4 % 1200, y = i / 4 / 1200 | 0; if (Math.abs(x - 600) > 330 || y < 60) continue;
        I.data[i] = d[i]; I.data[i + 1] = d[i + 1]; I.data[i + 2] = d[i + 2]; I.data[i + 3] = 255; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const n = (id + (v ? '-' + v[0] + (v[1] ? '-cria' : '') : [o.k === id ? '' : o.k, o.sex, o.sp ?? o.c, o.young ? 'cria' : ''].filter(q => q != null && q !== '').map(q => '-' + q).join('')));
      if (x1 < 0) { R.push({ n, l: 0, h: 0, s: o.s }); continue; }
      const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; const q = document.createElement('canvas'); q.width = 1200; q.height = 800; q.getContext('2d').putImageData(I, 0, 0); c.getContext('2d').drawImage(q, -x0, -y0);
      R.push({ n, l: +(c.width / P).toFixed(1), h: +(c.height / P).toFixed(1), s: v ? undefined : o.s, png: c.toDataURL() });
    }
    return R;
  }, { id, spawn, at: SEA.has(id) ? 'sea' : LOW.has(id) ? 'low' : LAKE.has(id) ? 'lake' : 'land', crias, P }).catch(e => (console.log(id, e.message.split('\n').slice(0, 3).join(' ')), []));
  for (const q of r) { todo.push({ id, label, role, ...q }); if (q.png) fs.writeFileSync(`${out}/${q.n}.png`, Buffer.from(q.png.split(',')[1], 'base64')); console.log(q.n.padEnd(20), 'largo', String(q.l).padStart(6), 'alto', String(q.h).padStart(6), q.s ?? ''); }
  if (!r.length) console.log(id, 'NADA');
}
fs.writeFileSync(`${out}/fila.json`, JSON.stringify(todo.map(({ png, ...q }) => q), null, 1));
await nav.close(); srv.close();
