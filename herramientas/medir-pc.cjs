// La medición de Opciones → Gráficos, sola y sin tocar nada: abre una partida guardada en el Edge o el Chrome instalado, con la placa de verdad, y escribe el resultado.
//   NODE_PATH=... node herramientas/medir-pc.cjs CARPETA partida.json [ancho=1536] [alto=748] [nitidez=1.25] [navegador=msedge]
// Tarda cerca de un minuto. Con otras pruebas corriendo a la vez los números bajan: para comparar dos versiones, turnarlas varias veces.
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [,, RAIZ, PARTIDA, W = '1536', H = '748', D = '1.25', NAV = 'msedge'] = process.argv, TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const s = http.createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname, f = path.join(path.resolve(RAIZ), p === '/' ? '/index.html' : p); fs.readFile(f, (e, d) => { if (e) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }).end(d); }); });
s.listen(0, async () => {
  const b = await chromium.launch({ channel: NAV }), g = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +D });
  g.on('pageerror', e => console.log('ERR', e.message));
  await g.addInitScript(() => { localStorage.setItem('simuladorbox.opciones', JSON.stringify({ autosave: 0, mute: true })); });
  await g.goto(`http://127.0.0.1:${s.address().port}/?jugar`); await g.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
  await g.evaluate(p => __sb.load(p), fs.readFileSync(PARTIDA, 'utf8'));
  await g.waitForTimeout(4000);                                           // los primeros segundos engañan: se arman los sprites y el oleaje
  await g.evaluate(() => { localStorage.removeItem('simuladorbox.medicion'); __sb.measure('short'); });
  await g.waitForFunction(() => localStorage.getItem('simuladorbox.medicion'), null, { timeout: 180000, polling: 500 });
  console.log(await g.evaluate(() => localStorage.getItem('simuladorbox.medicion')));
  await b.close(); s.close();
});
