// Prueba el campamento de los orcos: node herramientas/orcos.mjs [semilla] [días] [orcos] [personas al lado] [carpeta de las capturas]
// Con IDIOMA=en (o pt, zh) lo abre en ese idioma y dice qué quedó sin traducir.
// Con PARTE=pelea (o lobos, mudanza, fin) hace solo esa parte después de los días: así se pueden correr a la vez.
// Los pone, deja pasar los días, y mira: qué armaron, si comen, el tambor de noche, una pelea por el mando, un lobo para el tótem, una mudanza, guardar y abrir, y uno que muere.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla, dias, cuantos, gente] = [2026, 3, 6, 0].map((d, i) => +(process.argv[2 + i] ?? d)), salida = process.argv[6] ?? '/tmp/orcos', idioma = process.env.IDIOMA;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: idioma ?? 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d${idioma ? '&faltan' : ''}`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(([n, gente]) => {
  const S = __sb, m = S.map, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }), W = m.w ?? m.W, H = m.h ?? m.H; S.clock.speed = 0; let at = null, bd = 1e9;
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'orc');
  for (let i = 0; i < gente; i++) S.summon(at[0] + 14 + i % 3, at[1] + (i / 3 | 0));
  const st = e => w.get(e, 'Structure');
  window.A = {
    town: () => (S.village.race ? S.village : (S.village.rivals ?? []).find(v => v?.race)),
    folk: () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === 'orc' && !w.has(e, 'Carcass')),
    built: k => [...w.query('Structure', 'Position')].filter(e => st(e).folk && (!k || st(e).kind === k)),
    state() { const o = {}, v = A.town(); for (const e of A.built()) { const k = (st(e).totem ? 'totem' : st(e).kind) + (st(e).of ? ':' + st(e).of : '') + (st(e).loose ? ' suelto' : ''); o[k] = (o[k] ?? 0) + 1; }
      return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), orcos: A.folk().length, gente: [...w.query('Person', 'Health')].length - A.folk().length, ...o, guardan: { ...w.get(v.storage, 'Inventory')?.items }, asando: A.built('pit').map(e => st(e).meat), manda: v.chief, trofeos: (v.trophies ?? []).map(t => t.id), peleas: (v.duels ?? []).length, mudanzas: v.moves ?? 0, poca: v.leanAt ?? 0,
        hambre: A.folk().map(e => +w.get(e, 'Needs').hunger.toFixed(2)), vida: A.folk().map(e => Math.round(w.get(e, 'Health').hp)), lanzas: A.folk().filter(e => w.has(e, 'Spear')).length, hacen: A.folk().map(e => w.get(e, 'Brain').label) }; },
    until(h) { for (let i = 0; i < 4000 && Math.abs(S.clock.hour - h) > 0.1; i++) S.simulate(1); },
  };
}, [cuantos, gente]);
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1500); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const lugar = e => pag.evaluate(e => { const p = __sb.world.get(e, 'Position'); return [p.x, p.y]; }, e);
const sim = n => pag.evaluate(n => __sb.simulate(n), n), estado = () => pag.evaluate(() => A.state()), centro = () => pag.evaluate(() => A.town().center);
const parte = q => !process.env.PARTE || process.env.PARTE === q;
let vioPelea = 0, vioMudanza = 0, vioTrofeo = 0;
async function mirar() {                                                    // si justo está pasando algo que cuesta ver, lo fotografía
  const q = await pag.evaluate(() => { const w = __sb.world, F = A.folk(), J = t => F.find(e => { const j = w.get(e, 'Brain').job; return j?.type === t && (t !== 'Duel' || j.phase === 'fight') && (t !== 'Decamp' || j.st === 'drag'); }), P = e => (e == null ? null : { e, ...w.get(e, 'Position') }); return { d: P(J('Duel')), m: P(J('Decamp')), t: P(J('TrophyHunt')) }; });
  if (q.d && vioPelea++ < 2) await foto('duelo' + vioPelea, q.d.x, q.d.y, 5); if (q.m && vioMudanza++ < 3) await foto('mudanza' + vioMudanza, q.m.x, q.m.y, 5); if (q.t && vioTrofeo++ < 2) await foto('trofeo' + vioTrofeo, q.t.x, q.t.y, 5);
}
for (let f = Math.round(dias * 3600), k = 0; f > 0; f -= 150) { await sim(Math.min(150, f)); await mirar(); if (++k % 6 === 0) console.log(JSON.stringify(await estado())); }
ver(await pag.evaluate(n => A.folk().length >= n, cuantos), 'siguen vivos todos');
await sim(10); const enc = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(enc).length, 'nada encimado', JSON.stringify(enc));
let c = await centro();
if (parte('noche')) {
await pag.evaluate(() => A.until(12)); await foto('dia', c[0], c[1]);
await pag.evaluate(() => A.until(20.5)); { const p = await pag.evaluate(() => A.built('pit')[0] ?? null); if (p != null) { const q = await lugar(p); await foto('noche', q[0], q[1], 5); } }
console.log('de noche:', JSON.stringify((await estado()).hacen), await pag.evaluate(() => A.built('pit').map(e => __sb.world.get(e, 'Structure').tale)));
}
if (parte('pelea')) await pag.evaluate(() => A.until(10));
if (parte('pelea') && await pag.evaluate(() => { const w = __sb.world, v = A.town(), F = A.folk(); if (F.length < 2 || !A.built('ring').length || v.move) return false; v.duel = null; const a = F.find(e => e !== v.chief); v.duel = { a, b: v.chief ?? F.find(e => e !== a), at: __sb.clock.tick, until: __sb.clock.tick + 1600, hurt: {} }; return true; })) {   // una pelea ya, sin esperar a que alguien se anime
  const antes = (await estado()).peleas; vioPelea = 0; for (let k = 0; k < 40 && (await estado()).peleas === antes; k++) { await sim(40); await mirar(); }
  ver((await estado()).peleas > antes, 'la pelea del círculo termina con un ganador'); ver(await pag.evaluate(n => A.folk().length >= n, cuantos), 'nadie muere en el círculo');
}
if (parte('lobos')) {
await pag.evaluate(() => A.until(9));
await pag.evaluate(async () => { const w = __sb.world, e = A.folk()[0], p = w.get(e, 'Position'), { spawnAnimal } = await import('/src/entities/spawn.js'); for (let i = 0; i < 5; i++) spawnAnimal(w, Object.assign(() => Math.random(), { gauss: () => 0 }), 'wolf', Math.floor(p.x) + 6 + i % 2, Math.floor(p.y) + (i >> 1)); });
vioTrofeo = 0; const t0 = (await estado()).trofeos.length; for (let k = 0; k < 40; k++) { await sim(40); await mirar(); }
console.log('trofeos después de los lobos:', t0, '→', JSON.stringify((await estado()).trofeos), 'salieron a buscarlo:', vioTrofeo > 0);
}
if (parte('mudanza')) await pag.evaluate(() => A.until(7));
if (parte('mudanza') && await pag.evaluate(() => { const m = __sb.map, v = A.town(), W = m.w ?? m.W; if (v.move) return false; let best = null, bd = 1e9; for (let y = 4; y < (m.h ?? m.H) - 4; y++) for (let x = 4; x < W - 4; x++) { const d = Math.hypot(x - v.center[0], y - v.center[1]); if (m.bio[y * W + x] === 5 && d > 18 && d < bd) { bd = d; best = [x, y]; } } if (!best) return false; v.duel = null; v.move = { at: best, since: __sb.clock.tick, from: [...v.center] }; return true; })) {   // la orden de mudarse, ya dada
  vioMudanza = 0; const antes = c = await centro(); for (let k = 0; k < 90 && !(await estado()).mudanzas; k++) { await sim(60); await mirar(); }
  const e = await estado(); c = await centro(); ver(e.mudanzas > 0 && Math.hypot(c[0] - antes[0], c[1] - antes[1]) > 8, 'el campamento se muda', JSON.stringify([antes, c, e])); await foto('nuevo', c[0], c[1]);
  await sim(10); const enc = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(enc).length, 'nada encimado en el lugar nuevo', JSON.stringify(enc));
}
if (parte('fin')) {
await pag.evaluate(() => A.until(12)); await pag.evaluate(() => __sb.select(A.town().storage)); await foto('totem', c[0], c[1], 6);
for (const k of ['pit', 'ring', 'hut']) { const e = await pag.evaluate(k => { const e = A.built(k)[0] ?? null; __sb.select(e); return e; }, k); if (e != null) { const p = await lugar(e); await foto(k, p[0], p[1], 6); } }
await pag.evaluate(() => __sb.select(A.town().chief ?? A.folk()[0])); { const p = await lugar(await pag.evaluate(() => A.town().chief ?? A.folk()[0])); await foto('ficha', p[0], p[1], 8); }
const ab = await pag.evaluate(() => { const a = A.state(), s = __sb.snapshot(), t0 = performance.now(), ok = __sb.load(s), b = A.state(); return { ok, igual: JSON.stringify({ ...a, hacen: 0 }) === JSON.stringify({ ...b, hacen: 0 }), a, b }; });
ver(ab.igual, 'guardar y abrir deja todo igual', ab.igual ? '' : JSON.stringify([ab.a, ab.b])); await pag.evaluate(() => __sb.simulate(200));
await pag.evaluate(() => A.until(14));
const m = await pag.evaluate(() => { const w = __sb.world, e = A.folk()[0]; w.get(e, 'Health').hp = 0; w.get(e, 'Health').cause = 'prueba'; __sb.simulate(60); return { e, cuerpo: w.has(e, 'Carcass'), hay: w.has(e, 'Position') }; });
ver(m.cuerpo || !m.hay, 'el que muere deja su cuerpo', JSON.stringify(m)); if (m.hay) { const p = await lugar(m.e); await pag.evaluate(e => __sb.select(e), m.e); await foto('muerto', p[0], p[1], 8); }
await pag.evaluate(() => __sb.simulate(1500));
}
console.log(JSON.stringify(await estado())); console.log('crónica:', (await pag.evaluate(() => A.town().log.map(l => `${l.day}: ${l.text}`))).join('\n  '));
if (idioma) console.log('sin traducir:', await pag.evaluate(() => [...(window.__faltan ?? [])]));
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
