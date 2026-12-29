// Los zombies: node herramientas/zombies.mjs [semilla] [carpeta de las capturas]
// PARTE=fotos: una tira por especie con la mordida de punta a punta (lista, atrás, encima, sacude, arranca, mastica). QUE=alien,bear,crab: solo esos.
// PARTE=todos: infecta a uno de cada especie y mira que se convierta, camine y muerda. Sin PARTE hace las dos.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/zombies', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
setTimeout(() => { console.log('tardó demasiado'); process.exit(1); }, 170000).unref();
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1500, height: 300 }, deviceScaleFactor: 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: +(process.env.ESPERA ?? 60) * 1000 }).catch(e => { console.log('no arrancó:', malo.slice(0, 5).join('\n') || e.message); process.exit(1); });
const parte = p => !process.env.PARTE || process.env.PARTE === p, que = process.env.QUE?.split(',');
await pag.evaluate(async () => {
  const S = __sb, g = S.grid; S.clock.speed = 0; for (let i = 0; i < 4000 && Math.abs(S.clock.hour - 11) > 0.1; i++) S.simulate(1);
  const z = await import('/src/world/zombie.js'), sp = await import('/src/entities/spawn.js'), cr = await import('/src/world/critters.js'), { B } = await import('/src/world/biomes.js'), { SPECIES } = await import('/src/data/species.js'), liso = new Set([B.meadow, B.savanna]);
  let best = null, bs = 1e9;
  for (let y = 6; y < g.h - 6; y += 2) for (let x = 4; x < g.w - 26; x += 2) { let bad = 0; for (let b = -3; b < 3; b++) for (let a = 0; a < 22; a++) { const i = (y + b) * g.w + x + a; bad += !g.passable(x + a, y + b) || g.lakeWet?.[i] || g.built[i] || !liso.has(g.map.bio[i]) ? 20 : g.tree[i] || g.bush?.[i] ? 3 : 0; } if (bad < bs) { bs = bad; best = [x, y]; } }
  for (let y = best[1] - 4; y < best[1] + 6; y++) for (let x = best[0] - 2; x < best[0] + 34; x++) if (g.inside(x, y)) { const i = y * g.w + x; g.tree[i] = 0; if (g.bush) g.bush[i] = 0; }   // despejado, para que se vea
  const rng = Object.assign(() => Math.random(), { gauss: () => 0 }), w = S.world;
  const Q = window.Q = { best, rng, z, all: [],
    clear() { for (const o of Q.all) if (typeof o === 'number') { if (w.has(o, 'Position')) w.destroy(o); } else o.gone = true; Q.all = []; const cerca = p => p && p.x > best[0] - 3 && p.x < best[0] + 32 && Math.abs(p.y - best[1]) < 6; for (const e of [...w.query('Species', 'Position')]) if (cerca(w.get(e, 'Position'))) w.destroy(e); for (const c of [...g.critters]) if (cerca(c)) c.gone = true; for (const c of [...(g.bugs ?? [])]) if (cerca(c)) c.gone = true; S.simulate(1); },
    make(k, x, y) { if (['human', 'alien', 'orc', 'dwarf', 'elf'].includes(k)) { const n0 = new Set(w.query('Person')); S.summon(Math.floor(x), Math.floor(y), k === 'human' ? undefined : k); const e = [...w.query('Person')].find(e => !n0.has(e)); const p = w.get(e, 'Position'); p.x = p.rx = x; p.y = p.ry = y; Q.all.push(e); return e; }
      const antes = new Set(g.critters), e = SPECIES[k] ? sp.spawnAnimal(w, rng, k, x, y, { ageFrac: 0.4 }) : null;
      if (e != null) { Q.all.push(e); return e; } ['duck', 'frog'].includes(k) ? cr.releaseCritters(g, k, Math.floor(x), Math.floor(y), rng) : k === 'pfish' ? cr.releaseFish(g, Math.floor(x), Math.floor(y), rng) : cr.releaseHunter(g, k, Math.floor(x), Math.floor(y), rng, w); const c = [...g.critters].find(c => !antes.has(c) && c.k === k); if (!c) return null; for (const o of [...g.critters]) if (!antes.has(o) && o !== c) o.gone = true; c.nb = c.deep = c.lab = c.sit = null; c.swim = false; c.x = x; c.y = y; c.z = 0; c.young = false; c.sz = 1; Q.all.push(c); return c; } };
});
const SOLOS = ['human', 'alien', 'orc', 'dwarf', 'elf', 'wolf', 'bear', 'lion', 'gorilla', 'elephant', 'cow', 'sheep', 'goat', 'pig', 'deer', 'moose', 'boar', 'fox', 'dog', 'cat', 'rabbit', 'mouse', 'chicken', 'meerkat', 'ratel', 'aardvark', 'otter', 'snake', 'cobra', 'boa', 'viper', 'jaguar', 'polar', 'caiman', 'anteater', 'monkey', 'crab', 'scorpion', 'tortoise', 'turtle', 'hedgehog', 'chameleon', 'mole', 'frog', 'duck', 'owl', 'eagle', 'vulture', 'heron', 'parrot', 'toucan', 'swallow', 'bat', 'seal', 'penguin', 'sloth', 'dragon'];
if (parte('fotos')) for (const k of que ?? SOLOS) {
  const ok = await pag.evaluate(async k => {
    const S = __sb, w = S.world, g = S.grid, [x0, y0] = Q.best, U = [null, -5, -1.2, 2, 5, 11, 15]; Q.clear(); const T = S.clock.tick, F = await import('/src/world/frenzy.js'), big = k === 'dragon' ? 4.2 : k === 'elephant' ? 3.2 : 2.9;
    for (const [i, u] of U.entries()) {
      const x = x0 + 1.2 + i * big, y = y0, o = Q.make(k, x, y); if (o == null) return false; const b = typeof o === 'number' ? w.get(o, 'Brain') : o;
      for (const q of ['canoe', 'job', 'perched']) if (typeof o === 'number') b[q] = null; o.nb = null;
      if (!Q.z.turn(w, g, o, T)) return 'no se convierte'; const M = b.mad; M.rise = T - 100; b.asleep = false; M.n = u == null ? 0 : 1; if (typeof o !== 'number') { o.s = F.GO[k]?.dry?.[0] ?? F.GO[k]?.air?.[0] ?? F.GO[k]?.wet?.[0] ?? 'home'; o.z = 0; }
      const v = Q.make(i % 2 && k !== 'human' ? 'human' : 'sheep', x + 1, y), hx = F.halfX(w, o), hv = F.halfX(w, v); M.foe = v; const A = await import('/src/world/melee.js?v=' + S.v).catch(() => null);
      const d = k === 'dragon' ? 1.12 + hv : typeof o === 'number' ? (A?.armReach?.(w, o, v) ?? hx + hv + 0.3) : (hx + hv + 0.08) * 0.9, p = w.get(v, 'Position'); p.x = p.rx = x + d; p.y = p.ry = y + 0.02; p.face = -1; if (typeof o === 'number') { const P = w.get(o, 'Position'); P.face = 1; P.dir = 'side'; P.x = P.rx = x; P.y = P.ry = y; w.get(o, 'Mover').path.length = 0; b.job = { type: 'Zombie', act: 'reach', hitAt: u >= 0 && u != null ? T - u : -1e9, next: u != null && u < 0 ? T - u : T + 1e6, foe: v }; } else { o.x = x; o.y = y + 0.35; o.rx = null; o.face = 1; o.hitAt = u != null && u >= 0 ? T - u : -1e9; M.blow = u != null && u < 0 ? T - u : T + 1e6; }
      w.get(v, 'Mover').path.length = 0; w.get(v, 'Brain').job = null;
    }
    const s = document.querySelector('.stage'), c = S.cam, z = k === 'dragon' || k === 'elephant' ? 7.5 : 11; c.z = Math.min(z, 12); c.x = s.clientWidth / 2 - (x0 + 1.7 + 3 * big) * 6 * c.z; c.y = s.clientHeight / 2 - (y0 - 0.3) * 6 * c.z; return true;
  }, k);
  if (ok !== true) { console.log('MAL ', k, ok); continue; }
  await pag.waitForTimeout(1300); await pag.addStyleTag({ content: 'body>*:not(.stage){visibility:hidden} .stage *:not(canvas){visibility:hidden!important}' }).catch(() => 0); await pag.screenshot({ path: `${salida}/${k}.png` }); console.log('foto', k);
}
if (parte('todos')) { const r = await pag.evaluate(async () => {
  const S = __sb, w = S.world, g = S.grid, F = await import('/src/world/frenzy.js'), out = [], mal = []; Q.clear(); const [bx, by] = Q.best;
  // 1) el dragón: por la mano, agarrado en pleno vuelo, mordido por otro, y curado
  const oveja = (x, y) => Q.make('sheep', x, y), dr = Q.make('dragon', bx + 5, by); for (let i = 0; i < 5; i++) oveja(bx + 12 + i, by + (i % 3) - 1);
  dr.z = 1.4; const r1 = Q.z.zombify(w, g, { c: dr }, S.clock.tick), p0 = [dr.x, dr.y]; let far = 0, top = 0, hits = 0; for (let i = 0; i < 40; i++) { S.simulate(50); far = Math.max(far, Math.hypot(dr.x - p0[0], dr.y - p0[1])); top = Math.max(top, dr.z); hits = Math.max(hits, dr.mad?.hits ?? 0); if (dr.mad?.n > 2) break; }
  out.push(`dragón por la mano: ${r1}, ¿zombie? ${!!dr.mad?.z}, voló ${far.toFixed(1)}, alto ${top.toFixed(1)}, mordidas a uno ${hits}, contagió ${dr.mad?.n}`); if (!dr.mad?.z || far < 2 || !hits) mal.push('dragón por la mano');
  const ok = Q.z.cureZ(w, g, S.village, { c: dr }, S.clock.tick); S.simulate(900); out.push(`dragón curado: ${ok}, zombie ${!!dr.mad?.z}, estado ${dr.s}, muerto ${!!dr.gone}`); if (dr.mad?.z || dr.gone) mal.push('dragón curado');
  const d2 = Q.make('dragon', bx + 8, by + 1); const r2 = Q.z.infectZ(w, g, d2, S.clock.tick); let t = 0; while (!d2.mad?.z && t < 9000 && !d2.gone) { S.simulate(100); t += 100; } out.push(`dragón mordido: ${r2}, se convirtió a los ${t} ticks: ${!!d2.mad?.z}${d2.zimm ? ' (se defendió solo)' : ''}`); if (!d2.mad?.z && !d2.zimm) mal.push('dragón mordido');
  // 2) uno de cada especie que haya en la isla
  const uno = new Map(), T0 = S.clock.tick; for (const e of w.query('Species', 'Brain', 'Position')) { const k = w.get(e, 'Species').id; if (!uno.has(k) && Q.z.canTurn(w, e) && !w.get(e, 'Brain').zv && !w.get(e, 'Brain').zimm) uno.set(k, e); }
  for (const c of [...g.critters]) if (!uno.has(c.k) && Q.z.canTurn(w, c) && !c.zimm && !c.zv && !F.stuck(c) && !c.young) uno.set(c.k, c); for (const c of [...(g.bugs ?? [])]) if (!uno.has(c.k) && Q.z.canTurn(w, c) && !c.zimm && !c.zv && !F.stuck(c)) uno.set(c.k, c);
  const st = new Map(), B = x => typeof x === 'number' ? w.get(x, 'Brain') : x, P = x => typeof x === 'number' ? w.get(x, 'Position') : x; for (const [k, x] of uno) { const p = P(x); st.set(k, { r: Q.z.zombify(w, g, typeof x === 'number' ? { e: x } : { c: x }, T0), x0: p.x, y0: p.y, mv: 0 }); }
  const vivo = x => typeof x === 'number' ? w.has(x, 'Brain') && !w.has(x, 'Carcass') : !x.gone;
  for (let i = 0; i < 60; i++) { S.simulate(50); for (const [k, x] of uno) if (vivo(x)) { const s = st.get(k), p = P(x), M = B(x).mad; s.z ||= !!M?.z; s.n = M?.n ?? s.n; s.mv = Math.max(s.mv, Math.hypot(p.x - s.x0, p.y - s.y0)); } else st.get(k).dead = true; }
  for (const [k, s] of st) { if (!s.z && !s.dead && !(typeof uno.get(k) !== 'number' && F.stuck(uno.get(k)))) mal.push(`${k} no se convirtió (${s.r})`); else if (s.mv < 0.3 && !s.dead && !['clam', 'coral', 'urchin', 'isoca', 'worm', 'maggot'].includes(k)) mal.push(`${k} no se mueve`); } out.push([...st].map(([k, s]) => `${k}:${s.z ? 'Z' : '-'}${s.mv.toFixed(1)}/${s.n ?? '-'}${s.dead ? '†' : ''}`).join(' '));
  // 3) guardar y cargar con zombies
  const n = () => [...w.query('Brain')].filter(e => w.get(e, 'Brain').mad?.z).length + [...g.critters].filter(c => c.mad?.z).length, a = n(), txt = S.snapshot(); S.load(txt); const W = S.world, G = S.grid, b = [...W.query('Brain')].filter(e => W.get(e, 'Brain').mad?.z).length + [...G.critters].filter(c => c.mad?.z).length; S.simulate(300); out.push(`guardar y cargar: ${a} zombies antes, ${b} después`); if (a !== b) mal.push('guardar y cargar');
  return { out, mal };
}); console.log(r.out.join('\n')); malo.push(...r.mal); }
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
