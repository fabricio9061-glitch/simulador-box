// Mira en uso lo que casi nunca se ve: node herramientas/usos.mjs iglu|granero|almacen|colmenar|torre [semilla] [carpeta]
// Arma el pueblo con esa construcción, deja pasar hasta un día y saca una captura de cada uso (entrar, salir, sacar miel). Termina apenas los vio todos. MAL si falta alguno o si alguien entra lejos de la puerta.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), que = process.argv[2] ?? 'granero', semilla = +(process.argv[3] ?? 2026), salida = process.argv[4] ?? '/tmp/usos', T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await createRequire(import.meta.url)('playwright').chromium.launch(), pag = await nav.newPage({ viewport: { width: 760, height: 620 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.addStyleTag({ content: '#menu,.dock,.hud,.top,.tip{opacity:0!important}' });
const falta = await pag.evaluate(async que => {
  const S = __sb, g = S.grid, m = S.map, W = g.w, H = g.h, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], de = n => import(performance.getEntriesByType('resource').find(r => r.name.includes(n))?.name ?? '/src/' + n + V); S.clock.speed = 0;
  const w = new Proxy(S.world, { get: (t, k) => (k === 'real' ? S.world : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }), D = await de('ai/doorway.js'), isla = await import('/src/world/ice-isle.js'), J = (await de('ai/jobs/villager-jobs.js')).VILLAGER_JOBS;
  let at = null, bd = 1e9; const hielo = []; for (let i = 0; i < W * H; i++) if (isla.isleTile(m, i)) hielo.push(i);
  const mx = que === 'iglu' ? hielo.reduce((n, i) => n + i % W, 0) / hielo.length : W / 2, my = que === 'iglu' ? hielo.reduce((n, i) => n + (i / W | 0), 0) / hielo.length : H / 2;
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - mx, y - my); if ((que === 'iglu' ? isla.isleTile(m, y * W + x) : m.bio[y * W + x] === 5) && d < bd) { bd = d; at = [x, y]; } }
  for (const e of [...w.query('Species', 'Position')]) if (['lion', 'wolf', 'bear', 'polar'].includes(w.get(e, 'Species').id)) w.destroy(e);   // sin fieras: acá se mira el uso
  for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0)); S.simulate(que === 'iglu' ? 100 : 500); const v = S.village, folk = () => [...w.query('Person', 'Health')].filter(e => !w.has(e, 'Carcass')), store = w.get(v.storage, 'Structure');
  let obra = null;
  if (que === 'iglu') {
    const H = await de('world/housing.js'), I = await de('world/ice-folk.js'); obra = [];
    for (let k = 0; k < 3; k++) { let q = null, b = 1e9; for (let y = v.center[1] - 12; y < v.center[1] + 12; y++) for (let x = v.center[0] - 12; x < v.center[0] + 12; x++) { const d = Math.hypot(x - v.center[0], y - v.center[1]); if (d > 4 && d < b && isla.isleAt(g, x, y) && H.canHut(g, x, y)) { b = d; q = [x, y]; } } if (!q) continue;
      const e = w.create(); w.add(e, 'Position', { x: q[0] + 0.5, y: q[1] + 0.5, face: 1 }); w.add(e, 'Structure', { kind: 'igloo', name: 'Iglú a medio hacer', blocks: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 }); g.blocked[q[1] * W + q[0]] = 1; g.buildVersion++; I.iglooDone(w, g, v, e, S.clock.tick, [folk()[0]]); obra.push(e); }
  } else if (que === 'almacen') { store.kind = 'storage'; store.name = 'Almacén'; delete store.hall; obra = [v.storage]; }
  else if (que === 'torre') {
    const B = await de('world/build.js'), R = await de('world/raise-works.js'), Sp = await import('/src/entities/spawn.js'), { makeRng } = await import('/src/core/rng.js'), rng = makeRng(5), [cx, cy] = v.center; let q = null, b = 1e9;
    const libre = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) if (!g.passable(x + i, y + j) || g.built[(y + j) * W + x + i]) return false; return true; };
    for (let y = cy - 14; y < cy + 14; y++) for (let x = cx - 14; x < cx + 14; x++) { const d = Math.hypot(x - cx, y - cy); if (d > 5 && d < b && libre(x, y)) { b = d; q = [x, y]; } }
    B.placePlan(g, q[0], q[1], 17, v.id ?? 0); R.buildNow(w, g, v, q[1] * W + q[0], S.clock.tick); obra = [v.lookout]; window.fiera = () => { const p = w.get(v.lookout, 'Position'); for (let r = 9; r > 4; r--) for (let a = 0; a < 6.3; a += 0.4) { const x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r); if (g.passable(x, y)) { Sp.spawnAnimal(w, rng, 'lion', x, y, { ageFrac: 0.4 }); return; } } };
  }
  else { const B = await de('world/build.js'), HO = await de('world/housing.js'), R = await de('world/raise-works.js'), C = await de('world/commons.js'), s = que === 'granero' ? HO.hutSite(g, v, 'granary') : C.apiarySite(g, v.center); B.placePlan(g, s[0], s[1], que === 'granero' ? 12 : 13, v.id ?? 0); R.buildNow(w, g, v, s[1] * W + s[0], S.clock.tick); obra = [v.granary ?? v.apiary]; }
  window.U = { visto: {}, lejos: 0, saltos: [], fin: [], falta: que === 'torre' ? ['sube', 'mira', 'avisa', 'baja'] : que === 'colmenar' ? ['smoke', 'reach'] : ['in', 'out'], run(max) {
    for (let t = 0; t < max; t++) {
      if (t % 50 === 0) { const I = w.get(v.storage, 'Inventory'); for (const k of ['berries', 'meat', 'fish', 'wood', 'blubber']) I.items[k] = Math.max(I.items[k] ?? 0, 30); for (const h of g.hives ?? []) if (h.kept) { h.honey = Math.max(h.honey, 8); } for (const e of folk()) { const n = w.get(e, 'Needs'); if (n && n.thirst < 0.4) n.thirst = 0.9; } }
      if (que === 'colmenar' && t % 60 === 0 && S.clock.hour > 9 && S.clock.hour < 17 && !folk().some(e => w.get(e, 'Brain').job?.type === 'Honey')) {   // la miel les tira poco: se le pide a uno
        const e = folk().find(o => { const b = w.get(o, 'Brain'); return b.job && !b.inside && !b.asleep && !b.visit; }), h = g.hives.find(q => q.kept && !q.dead); if (e != null && h) { h.harvestedAt = -1e9; w.get(e, 'Mover').path = []; const b = w.get(e, 'Brain'); b.nextThink = S.clock.tick + 400; b.job = { type: 'Honey' }; J.Honey.start({ w, grid: g, tick: S.clock.tick, village: v, rng: Math.random }, e, b.job); }
      }
      S.simulate(1);
      for (const e of folk()) { const b = w.get(e, 'Brain'), s = b.sill, p = w.get(e, 'Position'), j = b.job; let k = null;
        if (s?.h != null && obra.includes(s.h) && s.in !== 2) { const u = S.clock.tick - s.at; if (u === 6) k = s.in ? 'in' : 'out'; if (u === 1 && s.in) { const [x, y] = D.doorTile(w, s.h); if (Math.hypot(p.x - x - 0.5, p.y - y - 0.5) > 1.3) U.lejos++; } }
        if (que === 'colmenar' && j?.type === 'Honey' && j.hv?.kept && (j.t === 25 || j.t === 65)) k = j.act;
        if (que === 'torre') { const a = U.arriba?.[e]; if (a && !(j === a.j && b.inside)) { if (a.k > 2) U.saltos.push([a.k, a.t, b.label]); else U.fin.push(`arriba ${S.clock.tick - a.t} tics, ${a.j.cry ? 'avisó' : 'sin avisar'}`); delete U.arriba[e]; } if (j?.type === 'Lookout' && b.inside) { const o = ((U.arriba ??= {})[e] ??= { j, t: S.clock.tick }); o.k = j.k; } }
        if (que === 'torre' && j?.type === 'Lookout' && b.inside) { k = j.down ? 'baja' : j.up < 1 ? 'sube' : j.cry > S.clock.tick ? 'avisa' : 'mira'; if (k === 'mira' && !U.visto.mira) fiera(); }
        if (k && !U.visto[k]) { U.visto[k] = 1; return { k, x: p.x, y: p.y, h: +S.clock.hour.toFixed(1), que: b.label, tipo: j?.type, left: j?.left, n: JSON.stringify(w.get(e, 'Needs')), e, nom: w.get(s?.h ?? obra[0], 'Structure')?.name }; } }
    } return null; } };
  return { gente: folk().length, obra: obra.map(e => w.get(e, 'Structure').kind + ' ' + w.get(e, 'Structure').name), ice: v.ice };
}, que); console.log(JSON.stringify(falta));
for (let n = 0; n < 7200 && (await pag.evaluate(() => U.falta.some(k => !U.visto[k])));) { const r = await pag.evaluate(() => U.run(150)); n += 150; if (!r) continue; console.log('visto', JSON.stringify(r)); await pag.evaluate(([x, y]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = 11; c.x = s.clientWidth / 2 - x * 66; c.y = s.clientHeight * 0.6 - y * 66; }, [r.x, r.y]); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, `${que}-${r.k}.png`) }); }
const f = await pag.evaluate(() => ({ faltan: U.falta.filter(k => !U.visto[k]), lejos: U.lejos, saltos: U.saltos, fin: U.fin, encimado: __sb.overlaps(), trabajos: [...__sb.world.query('Person', 'Brain')].map(e => __sb.world.get(e, 'Brain').label) }));
const bien = !f.faltan.length && !f.lejos && !f.saltos.length && !malo.length && !Object.keys(f.encimado).length; console.log(bien ? 'bien ' : 'MAL  ', que, JSON.stringify(f), malo.slice(0, 3).join('\n')); await nav.close(); srv.close(); process.exit(bien ? 0 : 1);
