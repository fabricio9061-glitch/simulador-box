// ¿El ruido despierta al dormido? Un animal (o una persona) duerme y otro le pasa a dos casillas: corriendo, caminando o al acecho. Cuenta cuántas veces se despierta.
//   node herramientas/despertar.mjs [VECES]
import { createRequire } from 'node:module'; import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), VECES = +(process.argv[2] ?? 10);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const d = await readFile(path.join(R, p)); r.writeHead(200, { 'content-type': T[path.extname(p)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ locale: 'es' }), malos = []; pag.on('pageerror', e => malos.push(e.stack));
await pag.addInitScript(() => { window.claude = { hot: { data: { seed: 2026 } } }; }); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 60000 });
const out = await pag.evaluate(async VECES => {
  const S = __sb, W = S.world, g = S.grid, im = n => import(performance.getEntriesByType('resource').find(r => r.name.includes(n)).name), { spawnAnimal } = await im('entities/spawn.js'), { makeRng } = await im('core/rng.js'), rng = makeRng(5);
  S.clock.speed = 0; let at; for (let y = 10; y < g.h - 10 && !at; y++) for (let x = 12; x < g.w - 12 && !at; x++) { let ok = true; for (let b = -4; b <= 4 && ok; b++) for (let a = -7; a <= 7 && ok; a++) ok = g.passable(x + a, y + b) && !g.tree[(y + b) * g.w + x + a]; if (ok) at = [x, y]; }
  for (const e of [...W.query('Species', 'Health')]) W.destroy(e);
  const res = [];
  for (const [id, by, how, sleep] of [['deer', 'boar', 'run', 0.5], ['deer', 'boar', 'walk', 0.5], ['deer', 'boar', 'sneak', 0.5], ['lion', 'elephant', 'run', 0.5], ['lion', 'elephant', 'walk', 0.5], ['lion', 'elephant', 'walk', 0.1], ['lion', 'cobra', 'walk', 0.5], ['lion', 'lion', 'walk', 0.5], ['human', 'cow', 'run', 0.5], ['human', 'cow', 'walk', 0.5]]) {
    let n = 0, label = '', back = 0;
    for (let i = 0; i < VECES; i++) {
      const e = spawnAnimal(W, rng, id, at[0] + .5, at[1] + .5, { ageFrac: .4 }), o = spawnAnimal(W, rng, by, at[0] - 5, at[1] + 2.3, { ageFrac: .4 }), b = W.get(e, 'Brain'), N = W.get(e, 'Needs');
      const keep = () => { N.hunger = N.energy = .95; if (N.thirst != null) N.thirst = .95; };
      keep(); N.sleep = sleep; b.job = id === 'human' ? { type: 'Rest', t: 1, going: false } : { type: 'Sleep', t: 1 }; b.asleep = true; b.nextThink = S.tick + 1e6; let hit = false;
      for (let t = 0; t < (how === 'run' ? 35 : 90); t++) {
        const M = W.get(o, 'Mover'), q = W.get(o, 'Position'), B = W.get(o, 'Brain'); B.job = null; B.nextThink = S.tick + 1e6; B.asleep = false; M.run = how === 'run'; M.sneak = how === 'sneak';
        q.x = at[0] - 5 + t * (how === 'run' ? .28 : .11); q.y = at[1] + 2.3; M.path = [[Math.floor(q.x) + 1, at[1] + 2], [Math.floor(q.x) + 2, at[1] + 2]]; keep(); S.simulate(1);
        if (/despertó el ruido/.test(b.job?.label ?? '')) { hit = true; label = b.job.label; break; }
      }
      W.destroy(o); b.nextThink = 0; if (hit) { n++; for (let t = 0; t < 120; t++) { keep(); N.sleep = Math.min(N.sleep, sleep); S.simulate(1); } if (b.asleep) back++; }
      W.destroy(e);
    }
    res.push(`${id} dormido (sueño ${sleep}), ${by} ${{ run: 'corriendo', walk: 'caminando', sneak: 'al acecho' }[how]}: se despierta ${n} de ${VECES}${n ? `, vuelve a dormir ${back} · «${label}»` : ''}`);
  }
  return res;
}, VECES);
console.log(out.join('\n')); console.log(malos.length ? 'ERRORES\n' + malos.slice(0, 3).join('\n') : 'sin errores'); await nav.close(); srv.close();
