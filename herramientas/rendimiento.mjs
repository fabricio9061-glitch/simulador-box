// Corre herramientas/prueba.html en un navegador sin ventana, en varios aparatos simulados, y guarda los números.
//
//   node herramientas/rendimiento.mjs                          la escalera en todos los aparatos
//   node herramientas/rendimiento.mjs --aparato celular        uno solo
//   node herramientas/rendimiento.mjs --prueba calor --minutos 3 --tope 30
//   --semilla 777   --salida carpeta
//
// OJO: sin placa de video de verdad, lo que tarda la placa no vale nada (la imita el procesador), así que acá no pinta
// nada (hueco=1) y las capturas muestran el primer cuadro, congelado. Los cuadros por segundo tampoco dicen cómo anda en un aparato. Valen «procesador»
// (el código que arma el cuadro), «mundo» (la simulación), y cuántos sprites, llamadas y copias pide cada cuadro. El
// procesador de un celular se imita frenando este 4 o 6 veces: es una aproximación. El calor solo se ve en un aparato real.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, def) => { const i = process.argv.indexOf('--' + n); return i < 0 ? def : process.argv[i + 1]; };
const prueba = arg('prueba', 'escalera'), minutos = +arg('minutos', 3), salida = path.resolve(arg('salida', path.join(os.tmpdir(), 'simulador-box')));
const APARATOS = {
  pc: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, freno: 1 },
  celular: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, freno: 4 },
  modesto: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, freno: 6 },
};
const { chromium } = createRequire(import.meta.url)('playwright');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const servidor = http.createServer(async (req, res) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
await mkdir(salida, { recursive: true });
let mal = 0;
for (const nombre of arg('aparato', null)?.split(',') ?? Object.keys(APARATOS)) {
  const { freno, ...pantalla } = APARATOS[nombre], nav = await chromium.launch(), pag = await nav.newPage(pantalla);
  pag.on('pageerror', e => { mal++; console.error(e.stack ?? e); });
  await (await pag.context().newCDPSession(pag)).send('Emulation.setCPUThrottlingRate', { rate: freno });
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/herramientas/prueba.html?auto=${prueba}&placa=1&hueco=1&minutos=${minutos}&tope=${arg('tope', 0)}&semilla=${arg('semilla', 2026)}`);
  await pag.waitForFunction(() => window.resultado, null, { timeout: 30 * 60000, polling: 1000 });
  const s = await pag.evaluate(() => window.resultado), f = path.join(salida, `rendimiento-${prueba}-${nombre}.json`);
  if (s.error) { mal++; console.error(s.error); }
  await writeFile(f, JSON.stringify(s, null, 1)); await pag.screenshot({ path: f.replace('.json', '.png') });
  console.log(`\n== ${nombre} (procesador frenado x${freno}) ==\n${s.texto ?? ''}\n${f}`);
  await nav.close();
}
servidor.close(); process.exit(mal ? 1 : 0);
