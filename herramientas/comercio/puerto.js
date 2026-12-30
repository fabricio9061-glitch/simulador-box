// Un puerto con su barco de carga ya hecho, para ver el viaje por mar sin esperar a que el pueblo llegue solo a tenerlo. Les da de sobra unas cosas al
// pueblo del puerto y otras al de enfrente (el que queda más cerca por agua), y adelanta el reloj hasta el rato antes de que decidan salir.
(async () => {
  const S = __sb, w = S.world, g = S.grid, res = performance.getEntriesByType('resource').map(r => r.name), imp = n => import(res.find(r => r.includes('/' + n)));
  const F = await imp('world/fishing.js'), all = __towns().filter(v => v.center && v.storage != null && w.has(v.storage, 'Position'));
  let made = null; for (const r of [30, 45, 60]) for (const v of all) { if (made) break; const at = F.dockSite(g, v.center, r, true); if (!at) continue; F.makeDock(w, g, v, ...at); if (v.port != null) made = { v, at }; }
  if (!made) return 'ningún pueblo tiene costa cerca';
  const { v } = made, boat = F.makeBoat(w, g, v.port, 'cargo'), give = (t, o) => { const I = w.get(t.storage, 'Inventory').items; for (const k in o) I[k] = (I[k] ?? 0) + o[k]; };
  give(v, { iron: 14, spear: 6, coat: 9, wheat: 60 }); for (const u of all) if (u !== v) give(u, { wood: 60, honey: 14, stone: 50, wool: 14, wheat: 60 });
  while (S.clock.tick % 3600 < 880 || S.clock.tick % 3600 > 900) S.simulate(1);
  return { day: S.clock.tick / 3600, port: v.id ?? 0, at: made.at, boat, home: w.get(boat, 'Boat').home, towns: all.map(t => [t.id ?? 0, t.center, w.get(t.storage, 'Structure')?.kind]) };
})()
