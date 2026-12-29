// Mira cómo cada raza USA su torre, su defensa, su taller, su mercado y su puente: node herramientas/pueblos-usos.mjs [raza] [semilla] [carpeta]
// Las pone hechas alrededor del campamento, deja pasar hasta un día y medio, y saca una captura la primera vez que ve a alguien usando cada una. A la defensa le arrima un lobo.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), raza = process.argv[2] ?? 'dwarf', semilla = +(process.argv[3] ?? 2026), salida = process.argv[4] ?? '/tmp/usos';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 760, height: 620 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.addStyleTag({ content: '#menu,.dock,.hud,.top,.tip{opacity:0!important}' });
const pone = await pag.evaluate(async raza => {
  const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1]; S.clock.speed = 0; let at = null, bd = 1e9;
  const w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < 8; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza); S.simulate(300);
  const { LORE } = await import('/src/world/race-lore.js' + V), R = await import('/src/world/race-works.js' + V), D = await import('/src/data/race-works.js' + V), v = S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(v => v?.race), g = S.grid;
  const folk = () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === raza && !w.has(e, 'Carcass'));
  for (const e of folk()) w.get(e, 'Brain').lore = Object.fromEntries(Object.keys(LORE[raza]).map(k => [k, { at: 0, own: 1 }])); for (const k of Object.keys(LORE[raza])) (v.lore ??= {})[k] = { n: 1, by: 'Prueba', day: 1 };
  const mundo = new Proxy(S.world, { get: (t, k) => (k === 'real' ? S.world : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }), out = [];
  for (const of of ['market', 'lookout', 'shop', 'guard']) { const q = D.RACE_WORKS.find(z => z.race === raza && z.of === of); if (!q) continue; let best = null, b = 99; for (let y = v.center[1] - 14; y <= v.center[1] + 14; y++) for (let x = v.center[0] - 14; x <= v.center[0] + 14; x++) { const d = Math.hypot(x - v.center[0], y - v.center[1]); if (d > 3 && d < b && R.raceFits(S.world, g, q, x, y)) { b = d; best = [x, y]; } } if (!best) { out.push(of + ': no entra'); continue; } R.raiseRace(mundo, g, v, q, ...best, S.clock.tick); out.push(of); }
  { const B = await import('/src/world/bridge.js' + V), b = B.bridgePlan(mundo, g, Object.assign(Object.create(v), { huts: [1, 2], bridgeAt: 0 }), S.clock.tick, { items: { wood: 99 } }); if (b) b.race = raza; out.push(b ? 'puente marcado' : 'puente: no hay dónde'); }
  const st = k => [...w.query('Structure', 'Position')].find(e => { const s = w.get(e, 'Structure'); return s.kind === k && (s.folk === raza || s.alien) && !s.loose; });
  const PLENTY = { dwarf: { stone: 60, wood: 40, iron: 12, coal: 12, gold: 6, shroom: 30 }, elf: { berries: 40, walnut: 30, apple: 20 }, orc: { meat: 60, hide: 30, wood: 40, bones: 30 }, alien: { glow: 40, shroom: 20 } }[raza], jobs = () => folk().map(e => [e, w.get(e, 'Brain').job]).filter(([, j]) => j);
  window.A = { w, st, folk, v: () => v, hizo: {}, usos: {
    lookout: () => jobs().some(([, j]) => j.type === 'Lookout' && j.up >= 1) && w.get(st('lookout'), 'Position'), subiendo: () => jobs().some(([, j]) => j.type === 'Lookout' && j.up > 0.3 && j.up < 0.7) && w.get(st('lookout'), 'Position'),
    shop: () => jobs().some(([, j]) => j.type === 'Workbench' && j.act && j.phase === 'make') && w.get(st('shop'), 'Position'), market: () => jobs().some(([, j]) => j.type === 'Barter' && j.left < 100) && w.get(st('market'), 'Position'),
    guard: () => { const s = w.get(st('guard'), 'Structure'); return S.clock.tick - (s.hitAt ?? -99) < 24 && w.get(st('guard'), 'Position'); }, arreglar: () => jobs().some(([, j]) => j.type === 'Ward' && j.phase === 'fix' && j.act) && w.get(st('guard'), 'Position'),
    bridge: () => { const j = jobs().find(([, j]) => j.type === 'Span' && j.phase === 'lay' && j.act); return j && w.get(j[0], 'Position'); },
  }, run(list, max) { for (let t = 0; t < max; t += 10) { if (t % 50 === 0) { const I = w.get(v.storage, 'Inventory'); if (I) for (const [k, q] of Object.entries(PLENTY)) I.items[k] = Math.max(I.items[k] ?? 0, q); } S.simulate(10); for (const [, j] of jobs()) A.hizo[j.type] = (A.hizo[j.type] ?? 0) + 1; for (const k of list) { const p = A.usos[k](); if (p) return { k, x: p.x, y: p.y, t, h: +S.clock.hour.toFixed(1), hacen: folk().map(e => w.get(e, 'Brain').label) }; } } return null; } };
  return out;
}, raza);
console.log('puestas:', pone.join(', ')); let faltan = ['market', 'lookout', 'subiendo', 'shop', 'arreglar', 'bridge'].filter(k => !(raza === 'dwarf' && k === 'shop'));
const foto = async (n, x, y, z = 9) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight * 0.55 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(700); await pag.screenshot({ path: path.join(salida, `${raza}-${n}.png`) }); };
// Primero, el lobo contra la defensa.
await pag.evaluate(async () => { const { makeRng } = await import('/src/core/rng.js'); const p = A.w.get(A.st('guard'), 'Position'), V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], ruta = performance.getEntriesByType('resource').find(r => /entities\/spawn\.js/.test(r.name))?.name ?? '/src/entities/spawn.js', { spawnAnimal } = await import(ruta); spawnAnimal(__sb.world, makeRng(5), 'wolf', Math.floor(p.x) + 2.5, Math.floor(p.y) + 3.5, { sex: 'M', ageFrac: 0.5 }); }); const g = await pag.evaluate(() => A.run(['guard'], 600)); ver(!!g, 'la defensa espanta al lobo', JSON.stringify(g)); if (g) await foto('guard', g.x, g.y);
let quedan = 3600 * 1.5; while (faltan.length && quedan > 0) { const r = await pag.evaluate(([L, n]) => A.run(L, n), [faltan, Math.min(300, quedan)]); quedan -= r ? r.t + 10 : 300; if (!r) continue; console.log('visto', r.k, 'a las', r.h, '·', r.hacen.join(' | ')); await foto(r.k, r.x, r.y - 1); faltan = faltan.filter(k => k !== r.k); }
for (const k of faltan) console.log('no se vio:', k);
console.log(JSON.stringify(await pag.evaluate(() => A.hizo)), JSON.stringify(await pag.evaluate(() => ['lookout', 'guard', 'shop', 'market'].map(k => { const e = A.st(k); if (e == null) return k; const { by, owners, ...s } = A.w.get(e, 'Structure'); return s; }))), 'puente', JSON.stringify(await pag.evaluate(() => ((__sb.grid.bridges ?? []).map(b => [b.race, b.n])))));
ver(!malo.length, 'sin errores', malo.slice(0, 4).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
