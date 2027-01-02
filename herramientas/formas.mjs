// ¿Todos los seres siguen teniendo la misma forma por dentro? (src/world/being.js) Juega varias islas y dice qué campos les aparecieron que no están en ninguna
// lista, y qué criaturas nacieron sin pasar por being(). Tiene que decir «todo en orden». No cambia lo que pasa en el juego, solo la velocidad.
//   node herramientas/formas.mjs [pasos] [semilla...]      (por defecto 3000 pasos en 2026, 11 y 777)
// Los que diga: a una clase de being.js si los usan muchos, o a RARE si los usa una especie.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [pasos = '3000', ...pedidas] = process.argv.slice(2), semillas = pedidas.length ? pedidas : ['2026', '11', '777'];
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
    window.requestAnimationFrame = () => 0; const A = {}, listas = new Map(), G = __sb.grid, deG = new Set(Object.getOwnPropertyNames(G));
    __sb.simulate(300); for (let k = 0, v = 0; v < 10 && k < 4000; k++) { const x = 60 + Math.floor(Math.random() * 90), y = 30 + Math.floor(Math.random() * 60); if (G.passable(x, y, false)) try { __sb.summon(x, y); v++; } catch { /* ahí no entra */ } }
    const mira = (que, c) => {
      const C = c.constructor; if (C === Object) { const q = `${que}: sin being()`; A[q] = (A[q] ?? 0) + 1; return; }
      if (!listas.has(C)) listas.set(C, new Set(Object.getOwnPropertyNames(new C())));
      for (const f of Object.getOwnPropertyNames(c)) if (!listas.get(C).has(f)) { const q = `${que}.${f}`; A[q] = (A[q] ?? 0) + 1; }
    };
    for (let i = 0; i < n; i += 60) {
      __sb.simulate(60); if (i % 120 === 0) __sb.draw();                  // el dibujo también les anota cosas
      for (const c of [...__sb.grid.critters, ...__sb.grid.bugs]) mira(c.k, c);
      for (const f of Object.getOwnPropertyNames(G)) if (!deG.has(f)) { deG.add(f); A[`grid.${f}`] = 1; }   // (van en la lista de grid.js)
      for (const t of ['Brain', 'Mover']) for (const c of __sb.world.stores.get(t).values()) mira(t, c);
    }
    return A;
  }, +pasos);
  for (const k in una) todo[k] = (todo[k] ?? 0) + una[k];
}));
await nav.close(); servidor.close();
const L = Object.entries(todo).sort((a, b) => b[1] - a[1]);
console.log(L.length ? L.map(([k, n]) => `${k}  (${n} veces)`).join('\n') : 'todo en orden');
