// Una multitud contra un mutante (los FPS que mostró el dueño el 30 dic: 728 hombres y 17 cuadros): cuánto tarda cada paso y cada cuadro, y en qué se va.
//   NODE_PATH=$(npm root -g) node herramientas/multitud.cjs . 1000 [antes]      (carpeta, cuántos hombres; con otra carpeta las mide por turnos y dice si la pelea salió idéntica)
//   PERFIL=1: las funciones que más pesan (con CUADROS=1, las del juego andando) · FOTO=ruta.png: cómo se ve · PASOS=500: cuánto se pelea antes de medir · ZOOM=0: con la isla entera a la vista · VECES=2: menos vueltas (para miles) · CPU=4: con el procesador tantas veces más lento · CUADROS=1: además, los FPS de verdad del bucle entero
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'); const { chromium } = require('playwright');
const [A, N = '1000', B] = process.argv.slice(2), PASOS = +(process.env.PASOS ?? 500), ZOOM = +(process.env.ZOOM ?? 12), V = +(process.env.VECES ?? 10), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const servir = R => new Promise(ok => { const s = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(path.resolve(R), p === '/' ? '/index.html' : p); fs.readFile(f, (e, d) => { if (e) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }).end(d); }); }); s.listen(0, '127.0.0.1', () => ok(s)); });
const medio = v => [...v].sort((a, b) => a - b)[v.length >> 1], f2 = n => n.toFixed(2);
(async () => {
  const L = [];
  for (const raiz of [A, B].filter(Boolean)) {
    const s = await servir(raiz), b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1917, height: 922 } }); g.on('pageerror', e => { console.log('ERROR', raiz, e.message, e.stack); process.exit(1); });
    await g.addInitScript(() => {
      localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 11 } } };
      let a = 12345; const mul = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; window.azar = v => { a = v; }; Math.random = mul;
    });
    // Acá no hay placa de video y el procesador la imita, que tapa todo lo demás: se le saca la parte de pintar puntos y queda lo que cuesta el código del juego.
    if (!process.env.FOTO) await g.addInitScript(() => { for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; });
    await g.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=placa`); await g.waitForFunction(() => window.__sb?.playing, null, { timeout: 40000 });
    // Sin cuadros corriendo, para que nadie use el azar en el medio y las dos versiones armen la misma pelea.
    await g.evaluate(() => { window.raf = window.requestAnimationFrame; window.requestAnimationFrame = f => (window.sigue = f, 0); }); await g.waitForTimeout(150);
    await g.evaluate(n => { window.antes = __sb.grid; window.azar(777); __sb.fight({ sides: [[['man', n]], [['coloso', 1]]], place: 'meadow', mode: 'end' }); }, +N);
    await g.waitForFunction(() => __sb.playing && __sb.grid !== antes && __sb.grid.arena, null, { timeout: 60000, polling: 100 });
    await g.evaluate(() => { __sb.clock.speed = 0; });
    // El mutante aguanta para siempre: lo que se mide es la multitud alrededor.
    await g.evaluate(() => { window.azar(4242); window.foe = __sb.grid.arena.list.find(f => f.kind === 'coloso'); const h = __sb.world.get(foe.e, 'Health'); h.max = h.hp = 1e7; foe.max = 1e7; });
    const huella = () => g.evaluate(() => JSON.stringify(__sb.grid.arena.list.map(f => { const p = f.c ?? __sb.world.get(f.e, 'Position'); return [f.dead, p?.x, p?.y, p?.face, f.hp, f.next, f.tired]; }))).then(t => crypto.createHash('sha1').update(t).digest('hex').slice(0, 10));
    const x = { raiz, s, b, g, huella, paso: [], cuadro: [], h: [] }; L.push(x);
  }
  for (const x of L) for (let i = 0; i < PASOS; i += 50) { await x.g.evaluate(() => __sb.simulate(50)); x.h.push(await x.huella()); }
  if (L[1]) console.log(L[0].h.join() === L[1].h.join() ? 'La pelea sale igual paso a paso' : `La pelea CAMBIA: ${L[0].h.join(' ')} / ${L[1].h.join(' ')}`);
  for (const x of L) {
    await x.g.evaluate(([z, V]) => { const s = document.querySelector('.stage'), c = __sb.cam, p = __sb.world.get(foe.e, 'Position'); if (z) { c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - p.y * 6 * z; } for (let i = 0; i < V / 2; i++) __sb.draw(); }, [ZOOM, V]);
    x.vivos = await x.g.evaluate(() => __sb.grid.arena.list.filter(f => !f.dead).length);
    x.c = await x.g.context().newCDPSession(x.g); if (process.env.CPU) await x.c.send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU });
  }
  const pasos = x => x.g.evaluate(V => { const o = []; for (let i = 0; i < V; i++) { const a = performance.now(); __sb.simulate(1); o.push(performance.now() - a); } return o; }, V);
  const lista = x => x.g.evaluate(() => { __sb.draw(); return `${__sb.gpu.quads} piezas${__sb.gpu.spilled ? ', NO ENTRAN en la lista (sin relevos)' : ''}`; });
  const cuadros = x => x.g.evaluate(async V => { const o = []; for (let i = 0; i < V; i++) { __sb.simulate(1); await new Promise(k => setTimeout(k, 16)); const a = performance.now(); __sb.draw(); o.push(performance.now() - a); } return o; }, V);
  for (let i = 0; i < 4; i++) for (const x of i & 1 ? [...L].reverse() : L) { x.paso.push(...await pasos(x)); x.cuadro.push(...await cuadros(x)); }
  for (const x of L) console.log(`${x.raiz}: ${x.vivos} en pie · paso ${f2(medio(x.paso))} ms · cuadro ${f2(medio(x.cuadro))} ms · ${await lista(x)}`);
  const bucle = x => x.g.evaluate(async () => { window.requestAnimationFrame = window.raf; __sb.clock.speed = 1; let n = 0; const raf = window.raf; if (!window.va) { window.va = 1; raf(window.sigue); await new Promise(k => setTimeout(k, 3000)); } const t0 = performance.now(), k0 = __sb.clock.tick; await new Promise(k => { const v = () => { n++; performance.now() - t0 < 5000 ? raf(v) : k(); }; raf(v); }); return { fps: +(n / 5).toFixed(1), velocidad: +((__sb.clock.tick - k0) / 50).toFixed(2) }; });
  if (process.env.CUADROS) for (const x of L) console.log(x.raiz, 'el juego andando:', JSON.stringify(await bucle(x)));
  if (process.env.PERFIL) for (const [que, f] of process.env.CUADROS ? [['BUCLE (ms por segundo)', bucle]] : [['PASO', pasos], ['CUADRO', cuadros]]) {
    const x = L[0]; await x.c.send('Profiler.enable'); await x.c.send('Profiler.setSamplingInterval', { interval: 200 }); await x.c.send('Profiler.start'); for (let i = 0; i < (f === bucle ? 1 : 4); i++) await f(x); const { profile } = await x.c.send('Profiler.stop');
    const self = new Map(), tot = new Map(), by = new Map(profile.nodes.map(n => [n.id, n])), cuenta = new Map(); profile.samples.forEach((id, i) => cuenta.set(id, (cuenta.get(id) ?? 0) + profile.timeDeltas[i] / 1000));
    const nom = n => `${n.callFrame.functionName || '(anónima)'} ${n.callFrame.url.split('/').pop().replace(/\?.*/, '')}:${n.callFrame.lineNumber + 1}`;
    const baja = (n, pila) => { const k = nom(n), t = cuenta.get(n.id) ?? 0; self.set(k, (self.get(k) ?? 0) + t); const nueva = !pila.has(k); if (nueva) pila.add(k); for (const q of pila) tot.set(q, (tot.get(q) ?? 0) + t); for (const h of n.children ?? []) baja(by.get(h), pila); if (nueva) pila.delete(k); };
    baja(profile.nodes[0], new Set()); const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 32).map(([k, v]) => `  ${(v / (f === bucle ? 5 : 4 * V)).toFixed(2)} ms  ${k}`).join('\n'); console.log(`\n${que} · propio\n${top(self)}\n${que} · con lo que llama\n${top(tot)}`);
  }
  if (process.env.FOTO) for (const [i, x] of L.entries()) { await x.g.evaluate(() => __sb.draw()); await x.g.screenshot({ path: process.env.FOTO.replace(/(\.\w+)$/, `-${i}$1`) }); }
  for (const x of L) { await x.b.close(); x.s.close(); }
})().catch(e => { console.error(e); process.exit(1); });
