// Mira cómo usan los aliens su ciudad: node herramientas/ciudad-aliens.mjs [semilla] [carpeta de las capturas]
// Pone la ciudad hecha y comprueba que entren y salgan por la puerta, que cosechen y rieguen al lado de cada jardín, que nadie quede encima de nada, y que una ciudad de la
// v634, que flotaba, abra apoyada en la tierra y con su nombre nuevo.
// PARTE=dia|puerta|cielo|vaina hace solo esa parte: las cuatro a la vez tardan mucho menos que una detrás de la otra.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), raza = 'alien', semilla = +(process.argv[2] ?? 2026), cuantos = 8, salida = process.argv[3] ?? '/tmp/ciudad-aliens', idioma = null, toca = p => !process.env.PARTE || process.env.PARTE === p;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: idioma ?? 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d${idioma ? '&faltan' : ''}`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(([raza, n]) => {
  const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }); S.clock.speed = 0; let at = null, bd = 1e9;
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza);
  const PLENTY = { dwarf: { stone: 60, wood: 40, iron: 12, coal: 12, gold: 6, shroom: 30 }, elf: { berries: 40, walnut: 30, apple: 20 }, orc: { meat: 60, hide: 30, wood: 40, bones: 30 }, alien: { glow: 40 } }[raza];
  window.A = { w,
    town: () => (S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(v => v?.race)),
    folk: () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === raza && !w.has(e, 'Carcass')),
    fill() { const I = w.get(A.town()?.storage, 'Inventory'); if (I) for (const [k, q] of Object.entries(PLENTY)) I.items[k] = Math.max(I.items[k] ?? 0, q); },
    hizo: {}, run(k) { for (let i = 0; i < k; i += 50) { A.fill(); S.simulate(50); if (S.clock.hour > 7 && S.clock.hour < 19) for (const e of A.folk()) { const t = w.get(e, 'Brain').job?.type ?? '-'; A.hizo[t] = (A.hizo[t] ?? 0) + 1; } } },
    until(h) { for (let i = 0; i < 4000 && Math.abs(S.clock.hour - h) > 0.1; i++) S.simulate(1); },
    state() { const v = A.town(), F = A.folk(); return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), son: F.length, etapa: v.stage, guia: v.head, votos: v.votes, saben: Object.fromEntries(Object.entries(v.lore ?? {}).map(([k, L]) => [k, L.n + (L.carved ? 't' : '')])), obra: v.aim?.of, tienen: [...w.query('Structure', 'Position')].map(e => w.get(e, 'Structure')).filter(s => s.folk === raza || (raza === 'alien' && s.alien)).map(s => s.name).sort().join(', '), hacen: F.map(e => w.get(e, 'Brain').label) }; },
  };
}, [raza, cuantos]);
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, `${n}.png`), timeout: 120000 }); };
await pag.evaluate(async () => {
  A.run(300); const S = __sb, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], g = S.grid, w = S.world, { raceFits, raiseRace } = await import('/src/world/race-works.js' + V), { RACE_WORKS } = await import('/src/data/race-works.js' + V), v = A.town(), work = RACE_WORKS.find(q => q.of === 'skycity');
  A.sol = (await import('/src/world/solid.js')); let at = null, bd = 1e9; for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < g.w - 12; x++) { const d = Math.hypot(x - v.center[0], y - v.center[1]); if (d > 5 && d < bd && raceFits(w, g, work, x, y)) { bd = d; at = [x, y]; } }
  A.C = raiseRace(w, g, v, work, at[0], at[1], S.clock.tick); A.at = at; S.simulate(20); A.st = () => w.get(A.C, 'Structure'); A.st().name = 'Ciudad que flota';
  A.who = f => A.folk().find(e => f(w.get(e, 'Brain'), w.get(e, 'Position'))); A.go = (n, f) => { for (let i = 0; i < n; i++) { if (i % 50 === 0) A.fill(); S.simulate(1); const e = A.who(f); if (e != null) { const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); return { dx: +(p.x - at[0] - 0.5).toFixed(2), dy: +(p.y - at[1] - 0.5).toFixed(2), que: b.label, hora: +S.clock.hour.toFixed(1), lit: A.st().lit ?? 0 }; } } return null; };
});
const at = await pag.evaluate(() => A.at), mira = (n, z = 9) => foto(n, at[0] + 0.5, at[1] - 1, z), nadie = async q => { const o = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(o).length, `${q}: nada encimado`, JSON.stringify(o)); };
if (toca('dia')) {
  await mira('dia', 6); await nadie('de día');
  const nom = await pag.evaluate(() => { for (let i = 0; i < 60 && A.st().name === 'Ciudad que flota'; i++) { A.fill(); __sb.simulate(100); } return [A.st().name, A.st().spire, A.w.get(A.town().storage, 'Structure').capsule, __sb.clock.tick, A.st().village, A.town().id]; }); ver(nom[0] === 'Ciudad de estrellas', 'la ciudad de la v634 cambia de nombre sola', JSON.stringify(nom));
  await pag.evaluate(() => { A.st().plants = [1, 1, 1, 1, 1, 1]; A.st().water = 4; A.w.get(A.town().storage, 'Inventory').items.glow = 6; A.fill = () => {}; });
  const cos = await pag.evaluate(() => A.go(3600, b => b.job?.type === 'TendDome' && b.job.on === A.C && b.job.phase === 'pick' && b.job.act === 'beam')); await pag.evaluate(() => __sb.simulate(8)); await mira('cosecha'); ver(cos && Math.abs(cos.dx) > 1.8 && Math.abs(cos.dx) < 5, 'cosecha parado al lado de un jardín', JSON.stringify(cos)); await nadie('cosechando');
  await pag.evaluate(() => { A.st().water = 0; }); const rie = await pag.evaluate(() => A.go(3600, b => b.job?.type === 'TendDome' && b.job.on === A.C && b.job.phase === 'pour' && b.job.act === 'beam')); await mira('riego'); ver(rie && Math.abs(rie.dx) > 1.8, 'riega parado al lado de un jardín', JSON.stringify(rie));
}
await pag.evaluate(() => { for (const e of A.folk()) { const h = A.w.get(e, 'Home'); h.hut = A.C; } A.st().owners = A.folk(); });
if (toca('puerta')) {
  const entra = await pag.evaluate(() => A.go(7200, b => b.sill?.in === 1 && [5, 6, 7].includes(__sb.clock.tick - b.sill.at))); await mira('entra'); ver(entra && Math.abs(entra.dx) < 0.95 && entra.dy > 0.1 && entra.dy < 2, 'entra por la puerta', JSON.stringify(entra));
  console.log('adentro:', await pag.evaluate(() => { for (let i = 0; i < 40 && (A.st().lit ?? 0) < 4; i++) __sb.simulate(50); return A.st().lit; })); await mira('noche', 7); await nadie('de noche');
  const sale = await pag.evaluate(() => A.go(7200, b => b.sill?.in === 0 && [5, 6, 7].includes(__sb.clock.tick - b.sill.at))); await mira('sale'); ver(sale && Math.abs(sale.dx) < 1.6 && sale.dy > 0, 'sale por la puerta', JSON.stringify(sale));
}
if (toca('cielo')) {
  const cielo = await pag.evaluate(() => (A.until(19.6), A.folk().forEach(e => { A.w.get(e, 'Needs').energy = 0.6; A.w.get(e, 'Brain').cooldown = {}; A.w.get(e, 'Mind') && (A.w.get(e, 'Mind').curious = 1); }), A.go(1800, b => b.job?.map && b.job.left < 80))); await mira('estrellas'); ver(cielo, 'de noche uno busca su mundo en el cielo del piso', JSON.stringify(cielo));
}
if (toca('vaina')) {                                                        // lo mismo en una vaina común
  const pod = await pag.evaluate(async () => {
    const S = __sb, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], g = S.grid, w = S.world, { raceFits, raiseRace } = await import('/src/world/race-works.js' + V), { RACE_WORKS } = await import('/src/data/race-works.js' + V), v = A.town(), work = RACE_WORKS.find(q => q.of === 'bigpod');
    let b = null, bd = 1e9; for (let y = 6; y < g.h - 6; y++) for (let x = 6; x < g.w - 6; x++) { const d = Math.hypot(x - A.at[0], y - A.at[1]); if (d < bd && raceFits(w, g, work, x, y)) { bd = d; b = [x, y]; } }
    A.C = raiseRace(w, g, v, work, b[0], b[1], S.clock.tick); A.at[0] = b[0]; A.at[1] = b[1]; const F = A.folk().slice(0, 4); for (const e of F) w.get(e, 'Home').hut = A.C; w.get(A.C, 'Structure').owners = F; return b;
  });
  for (const [k, n] of [[1, 'entra'], [0, 'sale']]) { const r = await pag.evaluate(k => A.go(7200, b => b.sill?.in === k && [5, 6, 7].includes(__sb.clock.tick - b.sill.at) && Math.hypot(A.w.get(A.folk().find(e => A.w.get(e, 'Brain') === b), 'Position').x - A.at[0] - 0.5, A.w.get(A.folk().find(e => A.w.get(e, 'Brain') === b), 'Position').y - A.at[1] - 0.5) < 3), k); await foto('vaina-' + n, pod[0] + 0.5, pod[1], 14); ver(r && Math.abs(r.dx) < 1.6 && r.dy > 0, `${n} por la puerta de la vaina`, JSON.stringify(r)); }
}
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${malo.join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
