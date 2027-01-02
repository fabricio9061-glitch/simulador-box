// Cuánto suena el juego: cuántas voces y ruidos por minuto, cuántos a la vez y cuántos son de alguien que no se ve en pantalla.
//   node herramientas/sonidos.mjs [semilla=777] [segundos=30] [gente=20]     (RAIZ=otra carpeta mide otra versión; CASO=03, solo el primero y el último)
// Mira cuatro casos: de cerca, a media distancia y toda la isla a x1, y a media distancia a x10. Escucha el juego en tiempo real.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = 777, secs = 30, people = 20] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), pag = await nav.newPage({ viewport: { width: 1000, height: 640 } }); let bad = 0;
pag.on('pageerror', e => { bad++; console.log(String(e.stack).slice(0, 400)); }); pag.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { bad++; console.log(m.text().slice(0, 400)); } });
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 100000 });
await pag.keyboard.press('Shift'); await pag.waitForFunction(() => __sb.sound.engine.on, null, { timeout: 20000 });
const at = await pag.evaluate(people => {                                // un pueblo en la tierra firme más cercana al centro, medio día después
  const S = __sb, m = S.map, W = m.W, H = m.H; S.clock.speed = 0; let best = [W >> 1, H >> 1], d0 = 1e9;
  for (let i = 0; i < W * H; i++) { const d = Math.hypot(i % W - W / 2, (i / W | 0) - H / 2); if (m.bio[i] === 5 && d < d0) { d0 = d; best = [i % W, i / W | 0]; } }
  for (let i = 0; i < people; i++) S.summon(best[0] + i % 5, best[1] + (i / 5 | 0)); S.simulate(1500);
  const q = S.world.query('Person', 'Position'); let n = 0, x = 0, y = 0; for (const e of q) { const p = S.world.get(e, 'Position'); x += p.x; y += p.y; n++; } if (n) best = [x / n, y / n];
  const eng = S.sound.engine, was = eng.play; window.__log = [];
  eng.play = (q, o = {}) => { if (eng.on && q.t !== 'note' && (o.bus ?? 'life') === 'life') { const cam = S.cam, st = document.querySelector('.stage'), k = 6 * cam.z; let p = null;
    if (q.t === 'voice') p = S.world.get(q.who.seed, 'Position') ?? [...S.grid.critters, ...S.grid.bugs ?? []].find(c => c.e === q.who.seed);
    const out = p ? p.x * k + cam.x < -k || p.x * k + cam.x > st.clientWidth + k || p.y * k + cam.y < -k || p.y * k + cam.y > st.clientHeight + k : Math.abs(o.pan ?? 0) > 0.76;
    if (out && (window.__bad ??= []).length < 8) window.__bad.push([q.id, q.call, p ? ((p.x * k + cam.x) / k).toFixed(1) + ',' + ((p.y * k + cam.y) / k).toFixed(1) : 'pan ' + o.pan, (st.clientWidth / k).toFixed(1), (st.clientHeight / k).toFixed(1)].join(' '));
    window.__log.push({ t: performance.now(), q, out, rate: o.rate ?? 1, gain: o.gain ?? 1, who: q.t === 'voice' ? `${q.id}:${q.call}` : q.id }); } return was.call(eng, q, o); };
  return best;
}, +people);
console.log('caso | voces/min | ruidos/min | fuera de pantalla | a la vez (promedio y máximo) | lo que más suena');
for (const [name, tiles, speed] of [['de cerca', 24, 1], ['a media distancia', 70, 1], ['toda la isla', 0, 1], ['a media distancia, x10', 70, 10]].filter((_, i) => !process.env.CASO || process.env.CASO.includes(i))) {
  await pag.evaluate(([at, tiles, speed]) => { const S = __sb, st = document.querySelector('.stage'), w = st.clientWidth, h = st.clientHeight, c = S.cam, [x, y] = tiles ? at : [S.map.W / 2, S.map.H / 2]; c.z = tiles ? w / tiles / 6 : Math.min(w / S.map.W, h / S.map.H) / 6; c.x = w / 2 - x * 6 * c.z; c.y = h / 2 - y * 6 * c.z; S.clock.speed = speed; }, [at, tiles, speed]);
  await pag.waitForTimeout(3000); await pag.evaluate(() => { window.__log.length = 0; }); await pag.waitForTimeout(secs * 1000);
  const r = await pag.evaluate(secs => {
    const L = window.__log.splice(0), cache = __sb.sound.engine.cache, n = {}, t1 = performance.now(), t0 = t1 - secs * 1000; let most = 0, all = 0;
    const live = L.map(l => [l.t, l.t + (cache.get(l.q.key)?.buf?.duration ?? 0.5) * 1000 / l.rate]); for (let t = t0; t < t1; t += 50) { const k = live.filter(([a, b]) => a <= t && t < b).length; most = Math.max(most, k); all += k; }
    for (const l of L) n[l.who] = (n[l.who] ?? 0) + 1;
    return { voices: L.filter(l => l.q.t === 'voice').length, foley: L.filter(l => l.q.t !== 'voice').length, out: L.filter(l => l.out).length, most, mean: all * 50 / (t1 - t0), top: Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${v}`).join(', ') };
  }, +secs);
  const m = v => Math.round(v * 60 / secs); console.log(`${name} | ${m(r.voices)} | ${m(r.foley)} | ${m(r.out)} | ${r.mean.toFixed(1)} y ${r.most} | ${r.top}`);
}
const far = await pag.evaluate(() => window.__bad ?? []); if (far.length) console.log('Fuera de pantalla (dónde, y el tamaño de la pantalla, en casillas):\n  ' + far.join('\n  '));
await nav.close(); srv.close(); process.exit(bad ? 1 : 0);
