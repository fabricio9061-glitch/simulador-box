// (Anda igual con los saltos de línea de Windows.) Rehace en index.html la lista de módulos del juego. Con ella, los que se importan sin `?v=` también se piden con el número de la versión, así el navegador
// nunca mezcla uno viejo que tenía guardado con los nuevos. Correla cuando agregues o saques un archivo de src. (Uno que falte en la lista anda igual, sin esa red.)
//   node herramientas/modulos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), src = path.join(RAIZ, 'src'), index = path.join(RAIZ, 'index.html');
const de = {};
for (const f of fs.readdirSync(src, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => f.endsWith('.js') && f !== 'main.js').sort()) {
  const i = f.lastIndexOf('/'); (de[f.slice(0, i + 1)] ??= []).push(f.slice(i + 1, -3));
}
const lista = Object.entries(de).map(([d, l]) => `  '${d}': '${l.join(' ')}',`).join('\n');
const html = fs.readFileSync(index, 'utf8'), nuevo = html.replace(/(const MODULOS = \{\r?\n)[\s\S]*?(\r?\n\};)/, (_, a, z) => a + lista + z);
if (!html.includes('const MODULOS = {')) throw new Error('index.html ya no tiene la lista MODULOS');
fs.writeFileSync(index, nuevo); console.log(Object.values(de).flat().length, 'módulos', nuevo === html ? '(sin cambios)' : '(lista rehecha)');
