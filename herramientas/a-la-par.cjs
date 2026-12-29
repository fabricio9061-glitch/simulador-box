// ¿Cuánto más rápido va el mundo con un cambio? Abre la misma partida en dos copias del juego y las hace avanzar por turnos, 50 pasos cada una: así lo que
// varía la máquina les toca a las dos. Antes corré igual.cjs: si el mundo no sale idéntico, la comparación no vale.
//   NODE_PATH=$(npm root -g) node herramientas/a-la-par.cjs /tmp/antes . partida.json 20      (dos carpetas, una partida guardada, cuántos turnos)
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [,, A, B, PARTIDA, N = '20'] = process.argv, TIPOS = { '.html': 'text/html', '.js': 'text/javascript' };
const servir = raiz => new Promise(ok => { const s = http.createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname, f = path.join(path.resolve(raiz), p === '/' ? '/index.html' : p); fs.readFile(f, (e, d) => { if (e) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }).end(d); }); }); s.listen(0, () => ok(s)); });
(async () => {
  const partida = fs.readFileSync(PARTIDA, 'utf8'), nav = [], sv = [], pag = [], T = [[], []];
  for (const raiz of [A, B]) {
    const s = await servir(raiz), b = await chromium.launch(), g = await b.newPage({ viewport: { width: 600, height: 400 } }); g.on('pageerror', e => console.log('ERR', e.message));
    await g.addInitScript(() => { window.claude = { hot: { data: { seed: 2026 } } }; localStorage.setItem('simuladorbox.shaders', '0'); let a = 12345; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await g.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`); await g.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
    await g.evaluate(p => { window.requestAnimationFrame = () => 0; __sb.load(p); __sb.simulate(300); }, partida); nav.push(b); sv.push(s); pag.push(g);
  }
  for (let i = 0; i < +N; i++) for (const k of i & 1 ? [1, 0] : [0, 1]) T[k].push(await pag[k].evaluate(() => { const a = performance.now(); __sb.simulate(50); return (performance.now() - a) / 50; }));
  const medio = v => [...v].sort((x, y) => x - y)[v.length >> 1];
  console.log(`antes ${medio(T[0]).toFixed(2)} ms por paso, ahora ${medio(T[1]).toFixed(2)}: ${(medio(T[0].map((x, i) => x / T[1][i]))).toFixed(2)} veces más rápido`);
  for (const b of nav) await b.close(); for (const s of sv) s.close();
})();
