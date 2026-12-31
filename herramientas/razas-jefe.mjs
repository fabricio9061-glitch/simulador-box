// Quién manda a los guerreros en cada raza (world/war-chief.js).
//   PARTE=casos  arma un pueblo de cada raza con cinco guerreros y prueba: a quién eligen, el que manda dice que no, los que no van, y cómo vuelven
//   PARTE=dias   deja pasar los días sin tocar nada y cuenta qué quedó en el diario (GUERRA=1: los dos primeros pueblos empiezan peleados)
//   node herramientas/razas-jefe.mjs SEMILLA DIAS CARPETA      RAZAS=orc,dwarf   CUANTOS=12
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', dias = '2', salida = '/tmp/jefe'] = process.argv.slice(2), parte = process.env.PARTE ?? 'casos';
const razas = (process.env.RAZAS ?? 'orc,dwarf,elf,alien').split(','), cuantos = +(process.env.CUANTOS ?? 12), { chromium } = createRequire(import.meta.url)('playwright'); fs.mkdirSync(salida, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 760 } }), malo = []; pag.on('pageerror', e => malo.push(String(e.stack ?? e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log(await pag.evaluate(async ([razas, cuantos]) => {
  const S = __sb, g = S.grid, c = [], V = document.documentElement.innerHTML.match(/main\.js\?v=(\d+)/)[1], de = n => import(`/src/${n}?v=${V}`); S.clock.speed = 0; window.RAF = window.requestAnimationFrame; window.requestAnimationFrame = f => (window.QF = f, 0);
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (g.passable(x + a, y + b, false)) n++; if (n > 80) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const P = []; for (const q of c) if (P.length < razas.length && P.every(o => Math.hypot(o[1] - q[1], o[2] - q[2]) > 30)) P.push(q);
  P.forEach(([, x, y], k) => { for (let i = 0; i < cuantos; i++) S.summon(x + i % 4, y + (i / 4 | 0), razas[k] === 'human' ? null : razas[k]); });
  window.D = await de('world/discipline.js'); window.W = await de('world/war-chief.js'); window.F = await import('/src/world/family.js'); window.towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean); window.gente = v => [...S.world.query('Person', 'Health', 'Home')].filter(e => (S.world.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !S.world.has(e, 'Carcass'));
  S.simulate(600); return towns().map(v => `${v.faction?.name} (${v.race}) ${gente(v).length}`).join(' · ');
}, [razas, cuantos]));
if (parte === 'casos') for (const raza of razas) console.log(JSON.stringify(await pag.evaluate(raza => {
  const S = __sb, w = S.world, v = towns().find(v => v.race === raza), t0 = S.clock.tick - S.clock.tick % 150 + 150, n = e => F.nameOf(w, e), out = { raza }; let mark = 0; const news = () => { const L = v.log.slice(mark).map(q => q.text); mark = v.log.length; return L; };
  const A = gente(v).filter(e => w.get(e, 'Age').ticks > w.get(e, 'Age').max * 0.2), R = v.head ?? A[0]; v.head = R; const L = A.filter(e => e !== R).slice(0, 5), B = e => { if (!w.has(e, 'Bonds')) w.add(e, 'Bonds', { of: {} }); return w.get(e, 'Bonds').of; };
  for (const e of L) { w.get(e, 'Brain').hunts = L.indexOf(e); if (raza !== 'neander') { if (w.has(e, 'Soldier')) w.remove(e, 'Soldier'); w.add(e, 'Soldier', { xp: 30 * L.indexOf(e), weapon: null, kills: 0, since: t0 - 9000 }); } for (const o of L) if (o !== e) B(e)[o] = 0.2; B(e)[R] = 0.2; }
  v.log = []; v.captain = null; W.chiefSystem(w, [v], t0); out.eligen = news(); const C = v.captain; if (C == null) { out.sin = true; return out; } out.ficha = W.chiefRows(w, v, C, t0).concat(W.chiefRows(w, v, L.find(e => e !== C), t0)).map(q => q.join(': ')); out.pueblo = W.chiefLine(w, v);
  if (raza === 'neander') return out; const u = towns().find(x => x !== v), sano = () => true;
  B(C)[R] = 1; v.captain = C; out.pide1 = [W.asked(w, v, u, t0, false, sano) === C ? 'va quien manda' : 'otra cosa', ...news()]; B(C)[R] = -1; out.pide2 = [W.asked(w, v, u, t0, false, sano) ?? 'nadie', ...news()]; out.pide3 = [W.asked(w, v, u, t0, true, sano) === R ? 'los llama quien guía' : 'otra cosa', ...news()];
  const P = e => w.get(e, 'Person'), was = P(C).temper;
  for (const t of ['generoso', 'justo', 'tirano']) { P(C).temper = t; for (const e of L) { if (e !== C) B(e)[C] = 0.1; if (e !== C) B(C)[e] = 0; const h = w.get(e, 'Health'); h.hp = h.max; w.get(e, 'Brain').called = { at: t0, go: false, no: true }; } W.left(w, v, { at: t0, left: t0, to: u.id ?? 0, by: C }, t0); out['no van, ' + t] = [...news(), ...L.filter(e => e !== C).slice(0, 2).map(e => '«' + W.chiefThought(w, e, t0) + '»')]; }
  P(C).temper = was; for (const bien of [true, false]) { (v.relations ??= {})[u.id ?? 0] = { opinion: 0, state: 'neutral', since: 0, ...v.relations?.[u.id ?? 0], sated: bien ? t0 : null }; v.went = { at: t0, left: t0, to: u.id ?? 0, by: C, who: L, race: raza }; W.chiefSystem(w, [v], t0 + 10); out[bien ? 'vuelven bien' : 'vuelven sin nada'] = [...news(), '«' + W.chiefThought(w, L.find(e => e !== C), t0 + 20) + '»']; }
  if (raza === 'orc') for (const e of L) if (e !== C) B(e)[C] = -0.4; if (raza !== 'orc') for (const e of L) if (e !== C) B(e)[C] = -0.7; v.capAt = t0 - 9000; W.chiefSystem(w, [v], t0 + 150); out['ya no lo quieren'] = [...news(), v.captain === C ? 'sigue el mismo' : 'cambió'];
  for (const e of L) { w.get(e, 'Brain').called = undefined; const h = w.get(e, 'Brain').hum; if (h) h.scold = h.vow = h.led = undefined; } v.relations[u.id ?? 0].sated = null; return out;
}, raza), null, 1));
let visto = new Set();
if (parte === 'dias') for (let d = 0; d < +dias; d++) {
  const r = await pag.evaluate(([d, guerra]) => {
    const S = __sb, w = S.world, V = towns(); if (d === 0 && guerra) { const [a, b] = V, t = S.clock.tick; for (const [v, u] of [[a, b], [b, a]]) Object.assign((v.relations ??= {})[u.id ?? 0] ??= {}, { opinion: -0.8, state: 'war', since: t, began: 10, met: t, sent: true }); for (const v of [a, b]) gente(v).filter(e => e !== v.head && w.get(e, 'Age').ticks > w.get(e, 'Age').max * 0.2).slice(0, 5).forEach((e, i) => { if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { xp: 10 * i, weapon: null, kills: 0, since: t }); }); }
    for (let i = 0; i < 24; i++) { S.simulate(150); for (const v of V) if (guerra && d < 2) for (const e of gente(v)) { const n = w.get(e, 'Needs'); n.hunger = Math.max(n.hunger, 0.6); } }
    return { dia: S.clock.day, pueblos: towns().map(v => ({ pueblo: `${v.faction?.name} (${v.race ?? 'gente'})`, gente: gente(v).length, armados: gente(v).filter(e => w.has(e, 'Soldier')).length, manda: v.captain != null ? F.nameOf(w, v.captain) : null, log: (v.log ?? []).map(q => `${q.day}: ${q.text}`) })) };
  }, [d, !!process.env.GUERRA]);
  for (const p of r.pueblos) { const L = p.log.filter(t => !visto.has(p.pueblo + t)); L.forEach(t => visto.add(p.pueblo + t)); p.log = L.filter(t => /guerr|marcha|pelea|centinel|luz de|jur|caza|contra|llam|volvi|ataque|hazañ|burl/.test(t)); } console.log(JSON.stringify(r, null, 1));
}
const igual = await pag.evaluate(() => { const q = () => JSON.stringify(towns().map(v => [v.captain ?? null, v.capAt ?? null, v.went ?? null])), a = q(); __sb.load(__sb.snapshot()); return a === q() || [a, q()]; }); if (igual !== true) malo.push('guardar y abrir cambió algo: ' + igual);
if (process.env.FOTO) { const k = await pag.evaluate(() => { const v = towns().find(v => v.race && v.captain != null); window.requestAnimationFrame = window.RAF; if (window.QF) RAF(QF); const p = __sb.world.get(v.captain, 'Position'), c = __sb.cam, s = document.querySelector('.stage'); c.z = 5; c.x = s.clientWidth / 2 - p.x * 30; c.y = s.clientHeight / 2 - p.y * 30; return [v.race, F.nameOf(__sb.world, v.captain)]; }); await pag.waitForTimeout(800); const b = await pag.evaluate(() => { const r = document.querySelector('.stage').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2 - 6]; }); await pag.mouse.click(...b); await pag.waitForTimeout(1200); await pag.screenshot({ path: `${salida}/ficha.png` }); console.log('foto', k); }
console.log(malo.length ? 'MAL\n' + [...new Set(malo)].slice(0, 5).join('\n') : 'Todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
