// Vuelve a guardar todos los tamaños del ícono (web, celular y Windows) a partir de dibujo.js: node herramientas/icono/generar.mjs
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const servidor = http.createServer(async (req, res) => {
  const f = path.join(RAIZ, new URL(req.url, 'http://x').pathname);
  if (f === RAIZ + path.sep) return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>');
  try { res.writeHead(200, { 'content-type': 'text/javascript' }).end(await readFile(f)); } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const nav = await chromium.launch(), pag = await nav.newPage();
await pag.goto(`http://127.0.0.1:${servidor.address().port}/`);
const png = async (n, redondo) => Buffer.from((await pag.evaluate(async ([n, r]) => (await import('/herramientas/icono/dibujo.js')).icon(n, r), [n, redondo])).split(',')[1], 'base64');

for (const n of [180, 192, 512]) await writeFile(path.join(RAIZ, `assets/icono/icono-${n}.png`), await png(n, false));
await writeFile(path.join(RAIZ, 'assets/icono/icono-32.png'), await png(32, true));
await writeFile(path.join(RAIZ, 'escritorio/icono.png'), await png(256, true));
// .ico: una lista de PNG con su encabezado
const lados = [16, 24, 32, 48, 64, 256], fotos = [];
for (const n of lados) fotos.push(await png(n, true));
const cab = Buffer.alloc(6 + 16 * lados.length); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(lados.length, 4);
let en = cab.length;
lados.forEach((n, i) => { const o = 6 + 16 * i; cab[o] = cab[o + 1] = n % 256; cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6); cab.writeUInt32LE(fotos[i].length, o + 8); cab.writeUInt32LE(en, o + 12); en += fotos[i].length; });
await writeFile(path.join(RAIZ, 'escritorio/icono.ico'), Buffer.concat([cab, ...fotos]));
await nav.close(); servidor.close();
