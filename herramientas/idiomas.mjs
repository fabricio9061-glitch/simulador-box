// Los textos del juego y sus traducciones (src/idiomas/). No necesita nada instalado.
//
//   node herramientas/idiomas.mjs               cuántos textos hay y cuántos le faltan a cada idioma
//   node herramientas/idiomas.mjs --faltan en   los textos que le faltan a ese idioma, listos para copiar (en, pt o zh)
//   node herramientas/idiomas.mjs --sobran      traducciones de textos que ya no están en el juego
//
// Saca de src/ cada texto entre comillas que se muestra. En una plantilla, lo que se completa queda como {0}, {1}...
// Una palabra suelta en minúscula puede ser un texto o un nombre interno, así que no se avisa: aparece en rojo al jugar con ?faltan.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { clave } = await import(pathToFileURL(path.join(RAIZ, 'src/core/lang.js')));
const SIN = /^(render\/(shaders|gpu)\.js|idiomas\/|core\/lang\.js|audio\/)/;   // código de la placa de video y de sonido, sin textos

// Recorre el código y devuelve [línea, texto] de cada cadena. Las plantillas de adentro de otra salen aparte.
export function cadenas(src) {
  const out = []; let i = 0, line = 1;
  const antes = () => { let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--; return j; };
  function code(end) {
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; i++; } else if (c === end) { i++; return; }
      else if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; }
      else if (c === '/' && src[i + 1] === '*') { const f = src.indexOf('*/', i + 2) + 2; line += src.slice(i, f).split('\n').length - 1; i = f; }
      else if (c === '/') {
        const j = antes(), p = src[j] ?? '(', word = /[\w$]/.test(p) ? src.slice(0, j + 1).match(/[\w$]+$/)[0] : '';
        if (word ? !/^(return|typeof|case|in|of)$/.test(word) : /[)\]}]/.test(p)) { i++; continue; }        // una división
        let set = false; i++;
        while (i < src.length && (set || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; i++; }
        i++;
      } else if (c === "'" || c === '"') {
        let s = ''; const l = line; i++;
        while (src[i] !== c) s += src[i] === '\\' ? esc() : src[i++];
        i++; out.push([l, s]);
      } else if (c === '`') template();
      else if (c === '{') { i++; code('}'); } else i++;
    }
  }
  function esc() {
    const c = src[i + 1]; i += 2;
    if (c === 'u') { const m = src.slice(i).match(/^\{([0-9a-f]+)\}|^([0-9a-f]{4})/i); i += m[0].length; return String.fromCodePoint(parseInt(m[1] ?? m[2], 16)); }
    if (c === 'x') { i += 2; return String.fromCharCode(parseInt(src.slice(i - 2, i), 16)); }
    if (c === '\n') { line++; return ''; }
    return { n: '\n', t: '\t' }[c] ?? c;
  }
  function template() {
    let s = '', n = 0; const l = line; i++;
    while (src[i] !== '`') {
      if (src[i] === '$' && src[i + 1] === '{') { i += 2; code('}'); s += `{${n++}}`; }
      else if (src[i] === '\\') s += esc(); else { if (src[i] === '\n') line++; s += src[i++]; }
    }
    i++; out.push([l, s]);
  }
  code(null); return out;
}
// Un texto con etiquetas se muestra de a pedazos: lo que hay entre una y otra, y sus carteles (title, aria-label...).
export function pedazos(s) {
  const out = [];
  if (/<[a-z/][^<>]*>/i.test(s)) {
    for (const m of s.matchAll(/(?:title|aria-label|placeholder|alt|data-tip|data-note)="([^"]*)"/g)) out.push(m[1]);
    out.push(...s.split(/<\/?[a-z][^<>]*>/i));
  } else out.push(s);
  return out.map(clave).filter(Boolean);
}
const codigo = s => /^[-.#\w[\]="':>~*(),{} ]*[=[\]#>*][-.#\w[\]="':>~*(),{} ]*$/.test(s) || /rgba?\(|hsla?\(|\dpx|ctx\.|\.js|https?:|^M\d|^[a-z-]+:|[{};]$|^\.|#[0-9a-f]{3,6}|\d(deg|vh|ms)\b/.test(s) || /^(?=.*[.])[.\w]+$/.test(s) && !/[a-z]\.\.\.$/.test(s);
export function esTexto(s) {
  const t = s.replace(/\{\d+\}/g, ' ');
  if (!/[a-záéíóúñü]{2}/i.test(t) || codigo(s.replace(/\{\d+\}/g, ''))) return false;
  if (/[áéíóúñ¿¡]/i.test(t) || /[a-záéíóúñ]\S* +\S*[a-záéíóúñ]/i.test(t)) return true;
  return /^[A-Z][a-z]{2,}/.test(t.trim()) || /\{\d+\}/.test(s) && /(^| )[a-z]{2,}/.test(t);
}
export function textos() {
  const all = new Map(), add = (f, l, s) => { for (const p of pedazos(s)) if (esTexto(p)) { if (!all.has(p)) all.set(p, []); all.get(p).push(`${f}:${l}`); } };
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name), r = path.relative(path.join(RAIZ, 'src'), p).replaceAll('\\', '/'); if (f.isDirectory()) walk(p); else if (r.endsWith('.js') && !SIN.test(r)) for (const [l, s] of cadenas(fs.readFileSync(p, 'utf8'))) add(r, l, s); } };
  walk(path.join(RAIZ, 'src'));
  add('index.html', 0, fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').replace(/<(style|script)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, ''));
  return all;
}

const IDIOMAS = ['en', 'pt', 'zh'];
const leer = async id => (await import(pathToFileURL(path.join(RAIZ, `src/idiomas/${id}.js`)))).default;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = textos(), i = process.argv.indexOf('--faltan'), uno = i > 0 ? process.argv[i + 1] : null;
  if (uno) {
    const d = await leer(uno);
    for (const [k, donde] of all) if (!(k in d)) console.log(`${donde[0]}\t${JSON.stringify(k)}`);
  } else if (process.argv.includes('--sobran')) {
    for (const k in await leer('en')) if (!all.has(k)) console.log(JSON.stringify(k));
  } else {
    console.log(`${all.size} textos en el juego (algunos son nombres internos o colores, y no se traducen)`);
    for (const id of IDIOMAS) { const d = await leer(id); console.log(`${id}: ${Object.keys(d).length} traducidos, faltan ${[...all.keys()].filter(k => !(k in d)).length}`); }
  }
}
