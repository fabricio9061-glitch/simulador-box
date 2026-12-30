// Sujetar con una mano y pegar con el arma en la otra: node herramientas/sujetar-armado.mjs [carpeta] [caso ...]
// Un caso es quién-contra-quién: sword-man, knife-wolf, sword-orcclub, gorilla-sword... (los nombres del simulador; knife: un hombre con cuchillo; knifedwarf: un enano con cuchillo). Los pone de a uno, hace que se agarren seguido y no los deja morir.
// Guarda una tira de cada caso con los momentos en que el que sujeta (o el sujetado, con SUYO=1) tira el golpe, y avisa si una mano va para atrás al pegar o el brazo se estira.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/sujetar', casos = process.argv.slice(3), { chromium } = createRequire(import.meta.url)('playwright'); if (!casos.length) casos.push('sword-man', 'knife-man', 'sword-sword', 'knife-wolf', 'gorilla-sword');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { let d = await readFile(f); if (f.endsWith('rig-human.js')) d = String(d).replace(/folkGesture\((G\.way.*?, G)\)/, '(globalThis.MIDE ?? ((g) => g))(folkGesture($1), B, G)'); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/404|favicon/.test(m.text() + m.location().url) && malo.push(m.text()));
await pag.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 11 } } }; const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); window.__fake = null; performance.now = () => window.__fake ?? pn(); window.__cola = []; window.requestAnimationFrame = f => (window.__fake != null ? __cola.push(f) : raf(f)); window.__suelta = () => { window.__fake = null; for (const f of __cola.splice(0)) raf(f); }; });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
for (const caso of casos) {
  const [a, b] = caso.split('-'), que = k => (k === 'knife' ? 'man' : k.replace(/^knife/, ''));
  await pag.evaluate(([a, b]) => { window.VIEJA = __sb.grid.arena; __sb.fight({ sides: [[[a, 1]], [[b, 1]]], place: 'meadow', mode: 'end' }); }, [que(a), que(b)]);
  await pag.waitForTimeout(1200); await pag.waitForFunction(() => __sb.grid.arena && __sb.grid.arena !== VIEJA && __sb.playing, null, { timeout: 60000 });
  const R = await pag.evaluate(async ({ a, b, suyo, max }) => {
    const S = __sb, w = S.world, v = (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], C = await import('/src/world/clinch.js?v=' + v); C.EAGER.k = 9; S.clock.speed = 0; window.__fake = performance.now();
    const L = S.grid.arena.list, por = s => L.find(f => f.side === s), F = [por(0), por(1)], id = f => f.c?.e ?? f.e, pos = f => f.c ?? w.get(f.e, 'Position');
    F.forEach((f, i) => { if ([a, b][i].startsWith('knife')) { w.add(f.e, 'Knife', { uses: 25 }); f.arm = 'chop'; f.reach = 0.42; } });
    const M = { golpes: 0, atras: 0, largo: 0, sujeta: 0, ticks: 0 }; window.MIDE = (z, B, G) => { if (!z.arm) return z; const l = Math.max(Math.hypot(z.far[0], z.far[1] - 1), Math.hypot(z.near[0], z.near[1] - 1)) / B.arm; if (l > 1.2) M.largo++; if (G.u > -0.5 && G.u < 1.5) { M.golpes++; if (z.near[0] < 0) M.atras++; } return z; };
    const cv = document.createElement('canvas'), N = 8, W = 170, H = 170; cv.width = W * N; cv.height = H * 3; const k = cv.getContext('2d'); k.imageSmoothingEnabled = false; let n = 0, was = null, left = 0;
    for (let i = 0; i < max && n < N * 3; i++) {
      S.simulate(1); M.ticks++; for (const f of F) { f.hp = f.max; f.flee = false; f.tired = 0; if (f.c) { if (f.c._H) f.c._H.hp = f.c._H.max; f.c.vh = 1; } else { const h = w.get(f.e, 'Health'); if (!h) { M.murio = i; continue; } h.max = h.hp = 5000; const s = w.get(f.e, 'Soldier'); if (s?.shield) s.shield = 130; } }
      const G = C.gripBy(id(F[0])); if (G && G !== was) M.sujeta++; was = G; const p = pos(F[0]), q = pos(F[1]), c = S.cam; if (!p || !q) break;
      c.z = 20; c.x = innerWidth / 2 - (p.x + q.x) / 2 * 6 * c.z; c.y = innerHeight * 0.6 - p.y * 6 * c.z; __fake += 100; S.draw();
      const e = w.get(id(F[suyo ? 1 : 0]), 'Brain'), u = G && e ? S.clock.tick - (e.strike ?? -99) : 99; if (u === 0 && n % N === 0) left = N; if (left > 0 && G) { left--; for (const d of document.querySelectorAll('canvas')) if (d.offsetWidth > 400 && d.offsetHeight > 300) k.drawImage(d, d.width / 2 - W / 2, d.height * 0.55 - H / 2, W, H, n % N * W, Math.floor(n / N) * H, W, H); n++; } else if (left > 0) { n = Math.ceil(n / N) * N; left = 0; }
    }
    __suelta(); return { M, C: { ...C.COUNT }, img: n ? cv.toDataURL() : null };
  }, { a, b, suyo: !!process.env.SUYO, max: +(process.env.PASOS ?? 900) });
  console.log(caso, JSON.stringify(R.M), JSON.stringify(R.C)); if (R.M.atras) malo.push(`${caso}: ${R.M.atras} golpes con la mano para atrás`); if (R.M.largo) malo.push(`${caso}: ${R.M.largo} cuadros con el brazo estirado`);
  if (R.img) await writeFile(`${salida}/${caso}${process.env.SUYO ? '-suyo' : ''}.png`, Buffer.from(R.img.split(',')[1], 'base64'));
}
await nav.close(); srv.close(); console.log(malo.length ? 'MAL: ' + [...new Set(malo)].slice(0, 6).join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
