// Prueba el pueblo de los aliens: node herramientas/aliens.mjs [semilla] [días] [aliens] [personas al lado] [carpeta de las capturas]
// Con IDIOMA=en (o pt, zh) lo abre en ese idioma y dice qué quedó sin traducir.
// Los pone, deja pasar los días, y mira: qué levantaron, si pasan hambre, la noche, la cuna y el nacimiento (apurados), guardar y abrir, y uno que muere.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla, dias, cuantos, gente] = [2026, 3, 6, 0].map((d, i) => +(process.argv[2 + i] ?? d)), salida = process.argv[6] ?? '/tmp/aliens', idioma = process.env.IDIOMA;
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
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'alien');
  for (let i = 0; i < gente; i++) S.summon(at[0] + 14 + i % 3, at[1] + (i / 3 | 0));
  const st = e => w.get(e, 'Structure');
  window.A = {
    towns: () => [S.village, ...(S.village.others ?? S.village.towns ?? [])],
    town: () => (S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(v => v?.race)),
    folk: () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === 'alien' && !w.has(e, 'Carcass')),
    built: k => [...w.query('Structure', 'Position')].filter(e => st(e).alien && (!k || st(e).kind === k)),
    state() { const o = {}; for (const e of A.built()) { const k = st(e).pod ? 'pod' : st(e).capsule ? 'capsule' : st(e).kind + (st(e).of ? ':' + st(e).of : ''); o[k] = (o[k] ?? 0) + 1; }
      return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), aliens: A.folk().length, gente: [...w.query('Person', 'Health')].length - A.folk().length, ...o, hongos: w.get(A.town().storage, 'Inventory')?.items, hambre: A.folk().map(e => +w.get(e, 'Needs').hunger.toFixed(2)), hacen: A.folk().map(e => w.get(e, 'Brain').label) }; },
    until(h) { for (let i = 0; i < 4000 && Math.abs(S.clock.hour - h) > 0.1; i++) S.simulate(1); },
  };
}, [cuantos, gente]);
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1500); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const lugar = e => pag.evaluate(e => { const p = __sb.world.get(e, 'Position'); return [p.x, p.y]; }, e);
for (let f = Math.round(dias * 3600), k = 0; f > 0; f -= 300) { await pag.evaluate(n => __sb.simulate(n), Math.min(300, f)); if (++k % 6 === 0) console.log(JSON.stringify(await pag.evaluate(() => A.state()))); }
ver(await pag.evaluate(n => A.folk().length >= n, cuantos), 'siguen vivos todos');
const enc = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(enc).length, 'nada encimado', JSON.stringify(enc));
const c = await pag.evaluate(() => A.town().center);
await pag.evaluate(() => A.until(12)); await foto('dia', c[0], c[1]);
await pag.evaluate(() => A.until(21)); await foto('noche', c[0], c[1]);
console.log('de noche:', JSON.stringify(await pag.evaluate(() => A.state().hacen)));
const cuna = await pag.evaluate(() => A.built('cradle')[0] ?? null);
if (cuna != null) {
  await pag.evaluate(() => A.until(10));
  const hay = await pag.evaluate(async cuna => {                                // si no hay cría, la pareja la hace ya
    const w = __sb.world, S = w.get(cuna, 'Structure'); if (!S.baby) { const v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], { cradleConceive } = await import(`/src/world/alien-folk.js${v}`), F = A.folk(), of = s => F.find(e => w.get(e, 'Sex').sex === s && w.get(e, 'Age')); cradleConceive(w, of('F'), of('M'), __sb.clock.tick); }
    if (S.baby) S.baby.dev = 0.6; __sb.select(cuna); return !!S.baby;
  }, cuna);
  ver(hay, 'hay una cría en la cuna'); const p = await lugar(cuna); await foto('cuna', p[0], p[1], 8);
  const antes = await pag.evaluate(cuna => { const w = __sb.world, n = A.folk().length; __sb.simulate(600); const B = w.get(cuna, 'Structure').baby; if (B) B.dev = 0.995; __sb.select(null); return { n, luz: B?.glow }; }, cuna);
  const nac = await pag.evaluate(([cuna]) => { const n = A.folk().length; for (let i = 0; i < 2000 && A.folk().length === n; i++) __sb.simulate(1); const k = A.folk().at(-1), w = __sb.world; __sb.select(k); return { n: A.folk().length, k, quien: w.get(k, 'Person'), etapa: w.get(k, 'Age') }; }, [cuna]);
  ver(nac.n > antes.n, 'nació y sale caminando', JSON.stringify({ ...antes, ...nac })); const q = await lugar(nac.k); await foto('cria', q[0], q[1], 8);
} else ver(dias < 3, 'todavía no hicieron la cuna');
const ab = await pag.evaluate(() => { const a = A.state(), s = __sb.snapshot(), t0 = performance.now(), ok = __sb.load(s), b = A.state(); return { ok, igual: JSON.stringify({ ...a, hacen: 0 }) === JSON.stringify({ ...b, hacen: 0 }), a, b }; });
ver(ab.igual, 'guardar y abrir deja todo igual', ab.igual ? '' : JSON.stringify([ab.a, ab.b])); await pag.evaluate(() => __sb.simulate(200));
await pag.evaluate(() => A.until(14));
const m = await pag.evaluate(() => { const w = __sb.world, e = A.folk()[0]; w.get(e, 'Health').hp = 0; w.get(e, 'Health').cause = 'prueba'; __sb.simulate(60); return { e, cuerpo: w.has(e, 'Carcass'), hay: w.has(e, 'Position') }; });
ver(m.cuerpo || !m.hay, 'el que muere deja su cuerpo', JSON.stringify(m)); if (m.hay) { const p = await lugar(m.e); await pag.evaluate(e => __sb.select(e), m.e); await foto('muerto', p[0], p[1], 8); }
await pag.evaluate(() => __sb.simulate(1500)); console.log(JSON.stringify(await pag.evaluate(() => A.state()))); console.log('crónica:', (await pag.evaluate(() => A.town().log.map(l => `${l.day}: ${l.text}`))).join('\n  '));
if (idioma) console.log('sin traducir:', await pag.evaluate(() => [...(window.__faltan ?? [])]));
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
