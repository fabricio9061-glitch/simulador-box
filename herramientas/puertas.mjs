// Mira cómo se usan las construcciones: node herramientas/puertas.mjs [human|dwarf|orc|elf] [semilla] [carpeta]
// Pone hechas las de ese pueblo, deja pasar hasta dos días y saca una captura la primera vez que ve cada uso: entrar y salir de cada una, y el trabajo en cada taller.
// QUE=in:hut,Craft:mill mira solo esos. MAL si alguien entra estando lejos de la puerta o si queda alguien encima de algo.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), raza = process.argv[2] ?? 'human', semilla = +(process.argv[3] ?? 2026), salida = process.argv[4] ?? '/tmp/puertas';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 760, height: 620 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.addStyleTag({ content: '#menu,.dock,.hud,.top,.tip{opacity:0!important}' });
console.log('puestas:', await pag.evaluate(async raza => {
  const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H, g = S.grid, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1]; S.clock.speed = 0;
  const cargado = (n, v = V) => performance.getEntriesByType('resource').find(r => r.name.includes(n))?.name ?? '/src/' + n + v;
  const w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }), mundo = new Proxy(S.world, { get: (t, k) => (k === 'real' ? S.world : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }), out = [];
  let at = null, bd = 1e9; for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < 10; i++) raza === 'human' ? S.summon(at[0] + i % 4, at[1] + (i / 4 | 0)) : S.summon(at[0] + i % 4, at[1] + (i / 4 | 0), raza);
  S.simulate(600); const v = raza === 'human' ? S.village : S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(v => v?.race);
  const folk = () => [...w.query('Person', 'Health')].filter(e => (w.get(e, 'Person').race ?? 'human') === raza && !w.has(e, 'Carcass')), D = await import(cargado('ai/doorway.js'));
  const lejos = (x, y) => [...w.query('Structure', 'Position')].every(e => { const p = w.get(e, 'Position'), s = w.get(e, 'Structure'); return Math.abs(p.x - x) > (s.kind === 'camp' || s.deep || s.horde ? 8 : 6) || Math.abs(p.y - y) > (s.kind === 'camp' || s.deep || s.horde ? 9 : 7); });
  const near = f => { const c = v.center; const L = []; for (let y = c[1] - 28; y <= c[1] + 28; y++) for (let x = c[0] - 28; x <= c[0] + 28; x++) if (g.inside(x, y)) L.push([Math.hypot(x - c[0], y - c[1]), x, y]); L.sort((a, b) => a[0] - b[0]); return L.find(([, x, y]) => lejos(x, y) && f(x, y)); };
  if (raza === 'human') {
    const B = await import(cargado('world/build.js')), R = await import(cargado('world/raise-works.js')), HO = await import(cargado('world/housing.js'));   // con la misma cuenta que usa el juego: sin eso caían sobre lo que la gente ya había marcado
    for (const k of ['HUT', 'HUT', 'HUT', 'HUT', 'MILL', 'SMITHY', 'HEALER', 'TAVERN', 'PRESS', 'BARRACKS', 'GRANARY', 'APIARY']) { const q = near((x, y) => { const i = y * g.w + x; return HO.canHut(g, x, y) && R.lineFits(g, i, B.BUILD[k]) && B.placePlan(g, x, y, B.BUILD[k], v.id ?? 0); }); if (!q) { out.push(k + ': no entra'); continue; } R.buildNow(mundo, g, v, q[2] * g.w + q[1], S.clock.tick); out.push(k); }
    [...w.query('Structure')].map(e => w.get(e, 'Structure')).filter(s => s.kind === 'hut').forEach((s, i) => { s.level = 1 + i % 3; if (i === 3) s.brick = 1; });
  } else {
    const R = await import(cargado('world/race-works.js')), Q = (await import(cargado('data/race-works.js'))).RACE_WORKS.filter(q => q.race === raza && ['home', 'tent', 'bighome', 'bigtent', 'grove1', 'sacred', 'deep1', 'city', 'horde1', 'horde'].includes(q.of));
    for (const q of Q) { const p = near((x, y) => R.raceFits(S.world, g, q, x, y)); if (!p) { out.push(q.of + ': no entra'); continue; } R.raiseRace(mundo, g, v, q, p[1], p[2], S.clock.tick); out.push(q.of); }
  }
  const PLENTY = { wood: 60, stone: 40, iron: 8, wheat: 30, olive: 20, honey: 12, berries: 40, meat: 20, shroom: 30, glow: 20 };
  const casas = [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return s.kind === 'hut' && !s.of; }), F = folk(); casas.forEach(h => { w.get(h, 'Structure').owners = []; }); F.forEach((e, i) => { const h = casas[i % casas.length], H = w.get(e, 'Home'); H.hut = h; w.get(h, 'Structure').owners.push(e); });
  const nom = h => { const s = w.get(h, 'Structure'); return s.kind + (s.hall ? '-hall' : '') + (s.deep ? '-deep' + s.deep : '') + (s.grove ? '-grove' + s.grove : '') + (s.horde ? '-horde' + s.horde : '') + (raza === 'human' && s.kind === 'hut' ? (s.brick ? '3b' : s.level) : ''); };
  window.A = { w, folk, v, D, hizo: {}, lejos: [], turno: [['Craft', 'mill', 'bread'], ['Craft', 'press', 'oil'], ['Craft', 'smithy', 'axe'], ['Craft', 'tavern', 'beer'], ['Train', 'barracks'], ['ArmUp', 'smithy', 'espada'], ['ArmUp', 'barracks', 'lanza'], ['Craft', '', 'knife'], ['Craft', '', 'cord'], ['Craft', '', 'coat']], run(max, solo) {
    for (let t = 0; t < max; t++) {
      if (t % 50 === 0) { const I = w.get(v.storage, 'Inventory'); if (I) for (const [k, q] of Object.entries(PLENTY)) I.items[k] = Math.max(I.items[k] ?? 0, q); for (const e of folk()) { const n = w.get(e, 'Needs'); if (n && Math.random() < 0.01) n.thirst = 0.2; if (n && Math.random() < 0.004) n.clean = 0.1; } if (t === 100 && !A.mal && raza === 'human') { A.mal = folk()[3]; w.get(A.mal, 'Needs').hunger = 1; if (!w.has(A.mal, 'Sick')) S.world.add(A.mal, 'Sick', { kind: 'gripe', severity: 0.8 }); } }
      if (raza === 'human' && A.turno.length && t % 60 === 0 && S.clock.hour > 9 && S.clock.hour < 17) {   // los oficios salen cuando hacen falta: acá se le pide uno a cada uno, por turno
        const e = folk().find(o => o !== A.mal && w.get(o, 'Brain').job && !w.get(o, 'Brain').visit && !w.get(o, 'Brain').inside && !w.get(o, 'Brain').asleep && !w.get(o, 'Brain').job.enter && (w.get(o, 'Needs').energy ?? 1) > 0.4 && (w.get(o, 'Brain').pedido ?? 0) < S.clock.tick), [tipo, kind, rec] = A.turno[0], on = kind && [...w.query('Structure', 'Position')].find(q => w.get(q, 'Structure').kind === kind);
        const seña = tipo === 'Craft' ? 'Craft:' + (kind || 'camp') + (kind ? ':' + rec : '') : tipo; if (Object.keys(A.hizo).some(k => k.startsWith(seña))) A.turno.shift(); else if (e != null) { const T = A.turno.shift(); if ((T[3] = (T[3] ?? 0) + 1) < 8) A.turno.push(T); if (on != null || !kind) { const b = w.get(e, 'Brain'); w.get(e, 'Mover').path = []; b.pedido = S.clock.tick + 500; b.nextThink = S.clock.tick + 460; b.job = tipo === 'Craft' ? { type: 'Craft', ok: true, recipe: rec, on: on ?? w.get(e, 'Home').storage, st: w.get(e, 'Home').storage, left: 200, label: 'Trabajando', phase: kind ? 'fetch' : null } : { type: tipo, ok: true, on, weapon: rec, left: 299 }; if (tipo !== 'Craft') D.goFront({ w, grid: g }, e, on); else if (kind) D.goFront({ w, grid: g }, e, b.job.st); } }
      }
      S.simulate(1);
      for (const e of folk()) { const b = w.get(e, 'Brain'), s = b.sill, j = b.job, p = w.get(e, 'Position'); let k = null, h = null;
        if (s?.h != null && w.has(s.h, 'Structure') && s.in !== 2) { h = s.h; const pass = D.doorOf(w, h).pass ?? 12, u = S.clock.tick - s.at; const F = w.get(h, 'Structure').grove ? [0.2, 0.45, 0.6, 0.8] : [0.5], n = F.findIndex(f => u === Math.round(pass * f)); if (n >= 0) k = (n ? 'paso' + n + ':' : '') + (s.in ? 'in:' : 'out:') + nom(h) + (b.visit ? ':visita' : ''); if (u === 1 && s.in) { const [dx, dy] = D.doorTile(w, h); if (Math.hypot(p.x - dx - 0.5, p.y - dy - 0.5) > 1.3) A.lejos.push(nom(h)); } }
        else if (b.visit?.act && S.clock.tick - b.visit.at === 6) { h = b.visit.h; k = 'manos:' + nom(h); }
        else if (j?.type === 'Craft' && j.phase !== 'fetch' && !b.visit && !w.get(e, 'Mover').path.length && j.left % 40 === 0) { h = j.on; if (h != null) k = 'Craft:' + nom(h) + ':' + j.recipe; }
        else if (['Train', 'ArmUp', 'TreatPatient', 'Honey', 'DrinkWater', 'Bathe'].includes(j?.type) && j.act && !w.get(e, 'Mover').path.length && !b.visit) k = j.type + ':' + j.act + (j.src ? ':' + j.src.kind : '');
        if (!k) continue; const nuevo = !A.hizo[k]; A.hizo[k] = (A.hizo[k] ?? 0) + 1; if (nuevo && (!solo || solo.includes(k))) return { k, x: p.x, y: p.y, t, h: +S.clock.hour.toFixed(1), que: b.label }; }
    } return null; } };
  return out.join(', ');
}, raza));
const foto = async (n, x, y, z = 11) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight * 0.6 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, `${raza}-${n.replace(/:/g, '_')}.png`) }); };
let quedan = 7200; const solo = process.env.QUE?.split(','), t0 = Date.now(); while (quedan > 0 && Date.now() - t0 < 540000) { const r = await pag.evaluate(([n, s]) => A.run(n, s), [Math.min(200, quedan), solo]); quedan -= r ? r.t + 1 : 200; if (r) { console.log('visto', r.k, 'a las', r.h, '·', r.que); await foto(r.k, r.x, r.y); } }
console.log(JSON.stringify(await pag.evaluate(() => A.hizo))); const L = await pag.evaluate(() => A.lejos); ver(!L.length, 'todos cruzan parados en la puerta', L.join(' '));
const o = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(o).length, 'nada encimado', JSON.stringify(o).slice(0, 300));
ver(!malo.length, 'sin errores', malo.slice(0, 4).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
