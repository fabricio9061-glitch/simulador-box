// En una partida de verdad, ¿se ven los gestos? node herramientas/golpes.mjs [semilla] [días] [carpeta]
// Sin armar nada: deja correr la isla (con unos aldeanos) y, cuando alguien recibe un golpe, arranca carne a tirones, saca una foca del agua o la ballena pega un coletazo,
// le acerca la cámara y guarda la secuencia (hasta POR=3 de cada clase y especie). Al final cuenta cuántas veces pasó cada cosa. HIELO=1: además, gente en la isla de hielo.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla, dias, salida] = [+(process.argv[2] ?? 11), +(process.argv[3] ?? 2), process.argv[4] ?? '/tmp/golpes'], { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 560, height: 400 }, deviceScaleFactor: 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; localStorage.setItem('simuladorbox.shaders', '0'); const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); window.__fake = null; performance.now = () => window.__fake ?? pn(); window.requestAnimationFrame = f => (window.__fake != null ? 0 : raf(f)); }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
await pag.evaluate(async ({ hielo, por }) => {
  const S = __sb, w = S.world, g = S.grid; S.clock.speed = 0; window.__fake = performance.now(); S.simulate(1);
  const F = await import('/src/world/felt.js'), B = await import('/src/world/swim-blows.js'), isle = await import('/src/world/ice-isle.js');
  const put = ice => { for (let n = 0, k = 0; n < 6 && k < 40000; k++) { const x = Math.floor(Math.random() * g.w), y = Math.floor(Math.random() * g.h); if (!g.passable(x, y) || !!isle.isleAt(g, x, y) !== ice || window.H?.[+ice] && Math.hypot(x - H[+ice][0], y - H[+ice][1]) > 5) continue; ((window.H ??= [])[+ice] ??= [x, y]); S.summon(x, y); n++; } };
  try { put(false); if (hielo) put(true); } catch (e) { window.sinGente = String(e); }
  const count = {}, shots = {}, seen = new Map(); let pend = null;
  const name = o => typeof o === 'number' ? w.get(o, 'Species')?.id : o.k, pos = o => typeof o === 'number' ? w.get(o, 'Position') : o;
  const note = (k, o, at) => { const id = `${k}|${typeof o === 'number' ? o : o.e}`; if (S.clock.tick - (seen.get(id) ?? -99) < at) { seen.set(id, S.clock.tick); return; } seen.set(id, S.clock.tick); const c = `${k} ${name(o)}`; count[c] = (count[c] ?? 0) + 1; if (!pend && (shots[c] ?? 0) < por) { shots[c] = (shots[c] ?? 0) + 1; pend = { c, o, n: shots[c] }; } };
  window.G = { count, look() { const t = S.clock.tick;
    for (const e of w.query('Species', 'Brain', 'Position')) { if (w.has(e, 'Carcass')) continue; const f = F.feltOf(e, t), b = w.get(e, 'Brain'); if (f && f.u < 1) note('golpe', e, 0); if (b.job?.type === 'SealHunt' && b.job.reel) note('soga', e, 60); if (b.job?.eat && b.job?.type === 'Hunt') note('come', e, 200); }
    for (const c of g.critters) { if (c.gone) continue; const f = F.feltOf(c, t); if (f && f.u < 1) note('golpe', c, 0); if (c.k === 'whale' || c.k === 'orca') { const b = B.swimBlowOf(c); if (b && b.at === t) note(`pega-${b.way ?? 'nadando'}`, c, 0); } } },
    async run(n) { for (; n-- > 0;) { S.simulate(1); __fake += 100; this.look(); if (pend) { const p = pend; pend = null; const L = [], cv = document.createElement('canvas'); cv.width = 220 * 6; cv.height = 170; const k = cv.getContext('2d'), cam = S.cam, z0 = { ...cam }; S.clock.speed = 1;
      for (let i = 0; i < 24; i++) { const q = pos(p.o); if (!q) break; cam.z = 11; cam.x = 280 - q.x * 6 * cam.z * 1; cam.y = 200 - q.y * 6 * cam.z; __fake += 1000 / 30; const m = S.clock.advance(1000 / 30); for (let j = 0; j < m; j++) { S.simulate(1); n--; this.look(); } S.draw(); if (i % 4 === 1) { for (const c of document.querySelectorAll('canvas')) if (c.offsetWidth > 400 && c.offsetHeight > 300) k.drawImage(c, (c.width - 220 * c.width / 560) / 2, (c.height - 170 * c.height / 400) / 2, 220 * c.width / 560, 170 * c.height / 400, (i >> 2) * 220, 0, 220, 170); } }
      S.clock.speed = 0; Object.assign(cam, z0); return { left: n, name: `${p.c}-${p.n}`.replace(/ /g, '_'), img: cv.toDataURL() }; } } return { left: 0 }; } };
}, { hielo: !!process.env.HIELO, por: +(process.env.POR ?? 3) });
const { writeFile } = await import('node:fs/promises'); const fin = Date.now() + 1000 * +(process.env.SEGUNDOS ?? 540); let left = dias * 3600;
while (left > 0 && Date.now() < fin) { const r = await pag.evaluate(n => G.run(n), Math.min(left, 300)); left -= Math.min(left, 300) - Math.max(0, r.left); if (r.img) await writeFile(`${salida}/${r.name}.png`, Buffer.from(r.img.split(',')[1], 'base64')); }
console.log(`faltaron ${(left / 3600).toFixed(2)} días`, await pag.evaluate(() => [window.sinGente, G.count])); console.log(malo.length ? ['ERRORES', ...new Set(malo)].slice(0, 6) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
