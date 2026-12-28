(async () => {
  const S = __sb, w = S.world, g = S.grid, res = performance.getEntriesByType('resource').map(r => r.name), imp = n => import(res.find(r => r.includes('/' + n)));
  const I = await imp('world/ice-isle.js'), U = await imp('world/umiak.js'), F = await imp('world/fishing.js');
  // el lugar del hielo más cerca de la costa y con lugar
  const W = g.w, C = []; for (let y = 4; y < g.h - 4; y += 2) for (let x = 4; x < W - 4; x += 2) if (I.isleAt(g, x, y)) { let n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (I.isleAt(g, x + a, y + b) && g.passable(x + a, y + b)) n++; if (n > 70) C.push([x, y]); }
  if (!C.length) return 'sin isla'; const T = __towns().map(v => v.center), d = c => Math.min(...T.map(t => Math.hypot(t[0] - c[0], t[1] - c[1]))); C.sort((a, b) => d(a) - d(b)); const [x, y] = C[0];
  for (let i = 0; i < 7; i++) S.summon(x + i % 4, y + (i / 4 | 0)); S.simulate(200);
  const v = __towns().find(t => t.center && I.isleAt(g, ...t.center)); if (!v) return 'no se fundó ' + JSON.stringify([x, y, __towns().map(t => [t.id, t.center])]);
  const inv = w.get(v.storage, 'Inventory').items; Object.assign(inv, { fish: 45, meat: 25, blubber: 22, hide: 16, bones: 12, wood: 4 });
  (v.lore ??= {}).bote = 1; for (const e of w.query('Person', 'Home')) if (w.get(e, 'Home').village === v.id) { (w.get(e, 'Brain').ice ??= {}).bote = 1; w.get(e, 'Needs').hunger = 1; }
  while (S.clock.tick % 100) S.simulate(1); S.simulate(100);
  const b = U.boatOf(w, v); if (b != null) { w.get(b, 'Boat').built = U.PARTS; }
  const port = __towns().find(t => t.port != null && !t.ice); let c = null; if (port) c = F.makeBoat(w, g, port.port, 'cargo');
  return { at: [x, y], id: v.id, ice: v.ice, kind: w.get(v.storage, 'Structure')?.kind, umiak: b, port: port?.id, cargo: c, day: S.clock.tick / 3600 };
})()
