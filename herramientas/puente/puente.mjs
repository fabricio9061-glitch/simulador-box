import { open } from './abrir.mjs';
const seed = +process.argv[2] || 11, { pag, shot, close } = await open(seed);
const r = await pag.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, w = S.world; const src = await (await fetch('src/main.js')).text(), mod = n => import(new URL('src/' + src.match(new RegExp("'(\\./[^']*/" + n + "\\.js[^']*)'"))[1].slice(2), location.href));
  const Br = await mod('bridge'), Bl = await import(new URL('src/world/build.js', location.href)), P = await import(new URL('src/ai/pathfinding.js', location.href)), out = [];
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const L = []; for (let y = 5; y < g.h - 5; y++) for (let x = 5; x < W - 5; x++) { const s = Br.spanFrom(g, x, y, dx, dy); if (s && s.n >= 3 && s.n <= 5) L.push(s); }
    if (!L.length) { out.push(null); continue; } const s = L[L.length >> 1], b = Br.layBridge(g, s, 0, S.clock.tick), e = [s.x + s.dx * (s.n + 1), s.y + s.dy * (s.n + 1)];
    const before = P.findPath(g, s.x, s.y, ...e, { maxNodes: 20000 })?.length; for (const [x, y] of Br.spansOf(b)) { g.built[y * W + x] = 18; const k = g.planList.indexOf(y * W + x); if (k >= 0) { g.planList.splice(k, 1); g.plan[y * W + x] = 0; } }
    const after = P.findPath(g, s.x, s.y, ...e, { maxNodes: 20000 })?.length; const f = [S.summon(s.x, s.y), S.summon(s.x - s.dx, s.y - s.dy)];
    out.push({ s, before, after, f, e, n: L.length }); }
  return out;
});
console.log(JSON.stringify(r));
for (const [q, o] of r.entries()) { if (!o) continue;
  const mid = await pag.evaluate(([o]) => { const S = __sb, w = S.world; o.f.forEach((e, k) => { const m = w.get(e, 'Mover'), b = w.get(e, 'Brain'), p = w.get(e, 'Position'), s = o.s; p.x = s.x + 0.5; p.y = s.y + 0.5; b.nextThink = 1e9; b.job = null; m.path = Array.from({ length: s.n + 1 }, (_, i) => [s.x + s.dx * (i + 1), s.y + s.dy * (i + 1)]); }); const p = w.get(o.f[0], 'Position'), t = o.s.n / 2 + 1, L = []; for (let i = 0; i < 300; i++) { S.simulate(1); L.push([p.x.toFixed(1), p.y.toFixed(1)].join()); if (Math.abs(p.x - o.s.x) + Math.abs(p.y - o.s.y) > t) break; } return [L.at(-1), L.length, w.get(o.f[0], 'Mover').swim, S.grid.bridges.map(b => [b.folk, b.done])]; }, [o]);
  console.log(mid); await shot(`p${q}.png`, o.s.x + o.s.dx * 2.5, o.s.y + o.s.dy * 2.5, 14); if (q === 0) await shot('p9.png', o.s.x + 2, o.s.y, 3); }
await pag.evaluate(([o]) => { const S = __sb, g = S.grid, s = o.s; for (let k = 3; k <= s.n; k++) g.built[(s.y + s.dy * k) * g.w + s.x + s.dx * k] = 0; }, [r[0]]); await shot('p5.png', r[0].s.x + 2.5, r[0].s.y, 14);
await close();
