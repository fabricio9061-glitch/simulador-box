// Arma la lista de campos de cada criatura chica (src/world/shapes.js): juega varias islas, anota qué campos tiene cada especie y escribe el archivo.
//   node herramientas/formas.mjs [pasos] [semilla...]      (por defecto 7200 pasos en 2026, 11 y 777; tarda alrededor de un minuto)
// Corrélo al agregar una especie o muchos campos nuevos. No cambia lo que pasa en el juego, solo la velocidad.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ARCHIVO = path.join(RAIZ, 'src/world/shapes.js');
const [pasos = '7200', ...pedidas] = process.argv.slice(2), semillas = pedidas.length ? pedidas : ['2026', '11', '777'];
const pedir = createRequire(import.meta.url);
let pw; try { pw = pedir('playwright'); } catch { pw = pedir(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript' };
const servidor = createServer(async (req, res) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const nav = await pw.chromium.launch(), todo = {};
await Promise.all(semillas.map(async semilla => {
  const pag = await nav.newPage();
  await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; localStorage.setItem('simuladorbox.shaders', '0'); }, +semilla);
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/?jugar&sprites=2d`);
  await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
  const una = await pag.evaluate(n => {
    window.requestAnimationFrame = () => 0; const A = {};
    for (let i = 0; i < n; i += 60) {
      __sb.simulate(60); if (i % 120 === 0) __sb.draw();                  // el dibujo también les anota cosas
      for (const c of [...__sb.grid.critters, ...__sb.grid.bugs]) { const m = A[c.k] ??= {}; for (const f of Object.keys(c)) if (c[f] !== undefined) m[f] = (m[f] ?? 0) + 1; }
    }
    return A;
  }, +pasos);
  for (const k in una) for (const f in una[k]) (todo[k] ??= {})[f] = (todo[k][f] ?? 0) + una[k][f];
}));
await nav.close(); servidor.close();
const lineas = Object.keys(todo).filter(k => !['ring', 'fish', 'stranded'].includes(k)).sort()
  .map(k => `  ${k}: '${Object.keys(todo[k]).filter(f => f !== 'k' && todo[k][f] >= todo[k].k * 0.02).join(' ')}',`);   // lo que aparece menos del 2 % del tiempo no ocupa lugar
const viejo = await readFile(ARCHIVO, 'utf8');
await writeFile(ARCHIVO, viejo.replace(/(const FIELDS = \{\n)[^]*?(\n\};)/, (_, a, b) => a + lineas.join('\n') + b));
console.log(`${lineas.length} especies, ${lineas.join(' ').split(' ').length} campos, en src/world/shapes.js`);
