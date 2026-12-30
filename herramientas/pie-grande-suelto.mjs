// Prueba al Pie Grande que aparece solo (src/world/bigfoot-visit.js): node herramientas/pie-grande-suelto.mjs [semilla] [días] [carpeta]
// TRAMO=llega|mira|toca|gente hace solo ese tramo de las reglas (se pueden correr a la vez).
// PARTE=reglas (adelanta su llegada y prueba cada regla) o solo (deja correr la isla y anota cuándo viene y se va). VENTANA=390x844 para la pantalla de un celular.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 3), salida = process.argv[4] ?? '/tmp/pie-suelto';
const { chromium } = createRequire(import.meta.url)('playwright'), [ancho, alto] = (process.env.VENTANA ?? '1280x800').split('x').map(Number);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2, hasTouch: ancho < 600, isMobile: ancho < 600, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 30000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const parte = q => (process.env.PARTE ?? 'reglas').split(',').includes(q), sim = n => pag.evaluate(n => __sb.simulate(n), n);
await pag.evaluate(() => {
  __sb.clock.speed = 0; window.W = new Proxy({}, { get: (_, k) => (typeof __sb.world[k] === 'function' ? __sb.world[k].bind(__sb.world) : __sb.world[k]) });
  window.V = () => __sb.grid.bigVisit; window.lejos = () => { const c = __sb.cam; c.z = 6; c.x = 1e5; c.y = 1e5; };          // la cámara mira a otro lado
  window.mira = (z = 6, e = V().e) => { const p = W.get(e, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - p.y * 6 * z; };
  window.dato = () => { const v = V(), e = v?.e; if (e == null) return { fuera: 1, faltan: +((v?.next - __sb.clock.tick) / 3600).toFixed(2) }; const b = W.get(e, 'Brain'), p = W.get(e, 'Position'), n = W.get(e, 'Needs'); return { e, hora: +__sb.clock.hour.toFixed(1), x: Math.round(p.x), y: Math.round(p.y), lab: b.label, job: b.job?.type, h: +n.hunger.toFixed(2), faltan: +((b.eth.visit.until - __sb.clock.tick) / 3600).toFixed(2), visto: !!b.eth.seen }; };
  lejos();
});
const foto = async n => { await pag.waitForTimeout(300); await pag.screenshot({ path: `${salida}/${n}.png` }); }, dato = () => pag.evaluate(() => dato());
// Se adelanta el reloj hasta la tardecita: así cada tramo tarda un minuto.
const llega = async () => { await pag.evaluate(() => { lejos(); __sb.simulate(20); V().next = 0; V().odd = false; const c = __sb.clock, h = c.hour; c.tick += Math.round(((18.4 - h + 24) % 24) * 150); }); for (let k = 0; k < 40; k++) { await sim(20); if (await pag.evaluate(() => V().e != null)) return true; } return false; };
if (parte('reglas')) {
  ver(await llega(), 'llega solo', JSON.stringify(await dato()));
  const d = await dato(), tramo = q => !process.env.TRAMO || process.env.TRAMO === q;
  if (tramo('llega')) {
  ver(d.hora >= 18.4 && d.hora < 21.6 || await pag.evaluate(() => __sb.grid.weather === 'rain'), 'al anochecer o con lluvia', d.hora);
  ver(await pag.evaluate(() => { const p = W.get(V().e, 'Position'), g = __sb.grid; let n = 0; for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if (g.tree[(Math.floor(p.y) + a) * g.w + Math.floor(p.x) + c]) n++; return n; }) >= 5, 'entre los árboles');
  ver(!(await pag.evaluate(() => __sb.grid.eth.pieGrandeGrita)), 'todavía no gritó'); await sim(1400); ver(await pag.evaluate(() => __sb.grid.eth.pieGrandeGrita > 0), 'grita de noche'); ver(await pag.evaluate(() => __sb.grid.bigSteps?.length > 0), 'deja huellas');
  // Guardar y abrir con él ahí.
  ver(await pag.evaluate(() => { const a = JSON.stringify(dato()); __sb.load(__sb.snapshot()); lejos(); return JSON.parse(a).e === V().e && W.has(V().e, 'Health'); }), 'guarda y abre con él en la isla');
  }
  if (tramo('mira')) {
  // Mientras se lo ve, no desaparece, aunque ya sea su hora.
  await pag.evaluate(() => { __sb.clock.speed = 0; W.get(V().e, 'Brain').eth.visit.until = __sb.clock.tick; });
  let sigue = true; const labs = new Set(); for (let k = 0; k < 90 && sigue; k++) { sigue = await pag.evaluate(() => { mira(); __sb.simulate(20); return V().e != null; }); if (sigue) labs.add((await dato()).lab); } ver(sigue, 'en pantalla durante medio día, no desaparece', [...labs].join(' · ')); await pag.evaluate(() => mira(8)); await foto('1-en-pantalla');
  }
  if (tramo('toca')) {
  // El que toca al del menú no gana; el que toca a este, sí.
  const ficha = () => pag.evaluate(() => (document.querySelector('#panel').hidden ? '' : document.querySelector('#panel h2')?.textContent ?? ''));
  const toca = async e => {                                                // busca con el dedo una parte de él que no tape un árbol
    for (const [dx, dy] of [[0, -1], [0, -1.6], [0.3, -1.2], [-0.3, -1.2], [0, -0.5], [0.4, -0.7], [-0.4, -0.7], [0, -2]]) {
      const q = await pag.evaluate(([e, dx, dy]) => { mira(8, e); const p = W.get(e, 'Position'), r = document.querySelector('.stage').getBoundingClientRect(), c = __sb.cam; return [r.left + c.x + (p.x + dx) * 6 * c.z, r.top + c.y + (p.y + dy) * 6 * c.z]; }, [e, dx, dy]); await pag.waitForTimeout(250);
      await (ancho < 600 ? pag.touchscreen.tap(...q) : pag.mouse.click(...q)); await pag.waitForTimeout(350); if (/Pie Grande/.test(await ficha())) return `Pie Grande, en ${dx},${dy}`; await pag.evaluate(() => __sb.select(null));
    } return 'no se pudo: ' + await ficha(); };
  const gano = () => pag.evaluate(() => /piegrande/.test(localStorage.getItem('simuladorbox.logros') ?? '') && JSON.parse(localStorage.getItem('simuladorbox.logros')).won?.piegrande != null || JSON.stringify(localStorage.getItem('simuladorbox.logros')).includes('"piegrande'));
  const menu = await pag.evaluate(async () => { const M = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /entities\/spawn\.js/.test(n))), R = await import('/src/core/rng.js'), g = __sb.grid; const v = W.get(V().e, 'Position'); let b = null, bs = -1; for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 8; x++) { const d = Math.hypot(x - v.x, y - v.y); if (d < 30 || !g.passable(x, y, false)) continue; let t = 0; for (let a = -3; a <= 5; a++) for (let c = -3; c <= 3; c++) if (g.tree[(y + a) * g.w + x + c] || g.bush[(y + a) * g.w + x + c]) t++; if (30 - t > bs) { bs = 30 - t; b = [x, y]; } } return M.spawnAnimal(__sb.world, R.makeRng(5), 'bigfoot', ...b, { ageFrac: 0.3 }); });
  await sim(4); { const q = await toca(menu); await foto('0-menu'); console.log(JSON.stringify(await pag.evaluate(e => [W.get(e, 'Position'), W.get(e, 'Brain').label], menu))); ver(/^Pie/.test(q), 'se toca al del menú', q); } ver(!(await gano()), 'el del menú no da el logro');
  { const q = await toca(d.e); ver(/^Pie/.test(q), 'se toca al suelto', q); } await foto('2-logro'); ver(await gano(), 'tocar al que anda suelto da el logro'); await sim(20);
  ver(await pag.evaluate(() => { lejos(); for (let k = 0; k < 40; k++) __sb.simulate(20); return V().e != null; }), 'con la ficha abierta no se va, aunque la cámara mire a otro lado');
  // Al perderlo de vista, se va.
  await pag.evaluate(() => { __sb.select(null); lejos(); W.get(V().e, 'Brain').eth.visit.until = __sb.clock.tick; }); let n = 0; for (; n < 400 && await pag.evaluate(() => V().e != null); n++) { await sim(20); if (n % 25 === 24) console.log(JSON.stringify(await dato()), await pag.evaluate(() => JSON.stringify([W.get(V().e, 'Brain').eth.visit, __sb.clock.tick, document.querySelector('#panel').hidden]))); }
  ver(await pag.evaluate(() => V().e == null && !W.has(V().was.e, 'Position')), 'sin que nadie lo mire, desaparece', `a los ${(n * 20 / 3600).toFixed(2)} días`); ver(await pag.evaluate(m => W.has(m, 'Health'), menu), 'el del menú sigue'); console.log('vuelve en', (await dato()).faltan, 'días');
  await sim(3); ver(await pag.evaluate(() => { __sb.load(__sb.snapshot()); lejos(); return V().was?.e != null; }), 'guarda y abre mientras no está');
  await pag.evaluate(() => { __sb.clock.speed = 0; }); ver(await llega() && (await dato()).e === d.e, 'vuelve, y es el mismo'); await sim(400); console.log(JSON.stringify(await dato()));
  }
  if (tramo('gente')) {
  // Lo ve una persona: se escapa y se va antes.
  await pag.evaluate(() => { __sb.clock.speed = 0; const p = W.get(V().e, 'Position'), g = __sb.grid; let b = null, bs = 99; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const X = Math.floor(p.x) + x, Y = Math.floor(p.y) + y, d = Math.hypot(x, y); if (d > 3 && d < bs && g.passable(X, Y, false)) { bs = d; b = [X, Y]; } } window.P = __sb.summon(...b); lejos(); });
  const que = new Set(); let v0 = null; for (let k = 0; k < 400 && await pag.evaluate(() => V().e != null); k++) { await sim(10); const q = await dato(); if (q.lab) que.add(q.lab); if (q.visto) v0 ??= k; } console.log([...que].join(' · '));
  ver(v0 != null, 'una persona lo vio'); ver(await pag.evaluate(() => V().e == null), 'se escapó y se fue'); console.log('gente', JSON.stringify(await pag.evaluate(() => [...W.query('Person', 'Brain')].map(e => W.get(e, 'Brain').bigfoot?.st))), await pag.evaluate(() => Object.fromEntries(Object.entries(__sb.grid.eth).filter(([k]) => /pieGrande/.test(k)))));
}
}
if (parte('solo')) {                                                       // sin tocar nada: cuándo viene, cuánto se queda y qué deja
  if (process.env.GENTE) await pag.evaluate(n => { const g = __sb.grid; let b = null, bs = -1; for (let y = 12; y < g.h - 12; y += 3) for (let x = 12; x < g.w - 12; x += 3) { let k = 0, t = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (g.passable(x + u, y + v, false)) k++; if (k < 66) continue; for (let v = -14; v <= 14; v++) for (let u = -14; u <= 14; u++) if (g.inside(x + u, y + v) && g.tree[(y + v) * g.w + x + u]) t++; if (t > bs) { bs = t; b = [x, y]; } } for (let i = 0; i < n; i++) __sb.summon(b[0] + i % 4, b[1] + (i / 4 | 0)); lejos(); }, +process.env.GENTE);
  if (process.env.YA) await pag.evaluate(() => { lejos(); __sb.simulate(20); V().next = 0; });
  let was = null; const lab = {}; for (let k = 0; k < dias * 180; k++) { await sim(20); const q = await dato(), e = q.e ?? null; if (q.lab) lab[q.lab] = (lab[q.lab] ?? 0) + 1; if (e !== was) { console.log(`día ${(await pag.evaluate(() => __sb.clock.tick / 3600)).toFixed(2)}`, e ? 'llega' : 'se va', JSON.stringify(q)); was = e; } }
  console.log(lab); console.log(await pag.evaluate(() => Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /pieGrande|bigfoot/i.test(k)))), 'saben', JSON.stringify(await pag.evaluate(() => [...W.query('Person', 'Brain')].map(e => W.get(e, 'Brain').bigfoot?.st).filter(Boolean))));
}
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 3000)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
