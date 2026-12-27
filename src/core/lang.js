// Los idiomas del juego. Todo el código escribe en español y guarda en español; acá se traduce recién al mostrarlo.
//
// Un observador mira la página: cada texto nuevo (o cada cartel: title, aria-label...) se busca en el diccionario del idioma
// elegido (src/idiomas/en.js, pt.js, zh.js) y se cambia antes de que se dibuje el cuadro. En español no corre nada.
// Lo que se escribe dentro de un canvas no pasa por la página: ahí hay que usar tr('texto').
//
// La clave es el texto en español tal como está en el código, y lo que se completa va como {0}, {1}...:
//   'Murió de {0}': 'Died of {0}'
// Los pedazos se traducen solos ({0} puede ser 'hambre', que tiene su propia entrada) y se pueden cambiar de orden.
// Una terminación pegada a la palabra ('cansad{0}', 'casilla{0}') se puede dejar afuera o usar para el plural.
// Las traducciones que faltan: node herramientas/idiomas.mjs, o jugar con ?faltan y mirar __faltan en la consola.
export const LANGS = [['es', 'Español'], ['en', 'English'], ['pt', 'Português (Brasil)'], ['zh', '简体中文']];
const TAGS = { es: 'es', en: 'en', pt: 'pt-BR', zh: 'zh-Hans' };
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
const web = typeof document !== 'undefined';

let lang = 'es', dict = null, byWord = null, loose = null, cache = new Map(), watcher = null;
const names = new Set();                                                 // nombres propios: 'Rosa' es una persona, no una flor
export const missing = new Map();                                        // lo que quedó sin traducir, para la lista de ?faltan
let watchMissing = false;

export const langNow = () => lang;
// Sin nada elegido, el idioma del navegador si está entre los nuestros; si no, inglés.
export function guessLang(list = web ? navigator.languages ?? [navigator.language] : []) {
  for (const l of list) { const k = String(l).slice(0, 2).toLowerCase(); if (LANGS.some(([id]) => id === k)) return k; }
  return list.length ? 'en' : 'es';
}
export function properNames(list) { for (const n of list) names.add(n); cache.clear(); }

// La clave de un texto: sin los espacios, comas y puntos de los bordes.
export function clave(s) {
  return s.replace(/\s+/g, ' ').replace(/^[ ·,;:.)»]+(?=[^.]|$)/, '').replace(/[ ·,;:(«]+$/, '').replace(/([^.])\.$/, '$1').replace(/^\(([^()]*)\)$/, '$1').trim();
}

const L = /\p{L}/u, WORD = /\p{L}+/gu, SUFFIX = /^\p{L}{0,4}$/u;
const flip = s => { const c = s[0], u = c.toUpperCase(); return (u === c ? c.toLowerCase() : u) + s.slice(1); };
const capital = s => s && s[0].toUpperCase() + s.slice(1);
const small = s => (!s || /^(I\b|\p{Lu}{2})/u.test(s) ? s : s[0].toLowerCase() + s.slice(1));
const likeFirst = (key, out) => (!L.test(key[0]) ? out : key[0] === key[0].toUpperCase() ? capital(out) : small(out));   // la mayúscula del comienzo es la del original

function index(d) {
  dict = new Map(Object.entries(d)); byWord = new Map(); loose = [];
  for (const [key, out] of dict) {
    if (!/\{\d+\}/.test(key)) continue;
    const parts = key.split(/\{(\d+)\}/), slots = []; let re = '^', best = '', size = 0;
    for (let i = 0; i < parts.length; i++) {
      if (i % 2) {
        slots.push({ n: +parts[i], glued: L.test(parts[i - 1].slice(-1)), before: L.test(parts[i + 1][0] ?? '') }); re += '([\\s\\S]*?)';
      } else {
        const p = parts[i]; size += p.length; re += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        for (const m of p.matchAll(WORD)) {                              // palabra entera: no toca lo que se completa
          if ((m.index === 0 && i > 0) || (m.index + m[0].length === p.length && i < parts.length - 1)) continue;
          if (m[0].length > best.length) best = m[0];
        }
      }
    }
    const t = { re: null, src: re + '$', slots, out, size, first: parts[0] };
    if (best) { if (!byWord.has(best)) byWord.set(best, []); byWord.get(best).push(t); } else loose.push(t);
  }
  for (const l of byWord.values()) l.sort((a, b) => b.size - a.size);
  loose.sort((a, b) => b.size - a.size);
}

const NONE = [];
const weigh = s => { let n = 0; for (const m of s.matchAll(WORD)) n += /^\p{Lu}/u.test(m[0]) ? 0.3 : m[0].length; return n; };   // cuánto queda en español; un nombre propio casi no cuenta
const zhDots = s => (lang === 'zh' ? s.replace(/, */g, '，').replace(/\. *$/g, '。').replace(/\. +/g, '。').replace(/; */g, '；').replace(/: */g, '：') : s);

function fill(t, m, depth) {
  let miss = 0; const got = {};
  for (let i = 0; i < t.slots.length; i++) {
    const { n, glued, before } = t.slots[i], v = m[i + 1];
    if ((glued || before) && SUFFIX.test(v)) { got[n] = !v || lang === 'zh' ? '' : lang === 'en' ? (/s$/.test(v) ? 's' : '') : v === 'es' ? 's' : v; continue; }
    if ((glued && L.test(v[0])) || (before && L.test(v.slice(-1)))) return null;
    if (!t.out.includes(`{${n}}`)) continue;
    const r = solve(v, depth + 1); miss += r[1]; got[n] = lang === 'zh' ? r[0].trim() : r[0];
  }
  return [t.out.replace(/\{(\d+)\}/g, (_, n) => got[n] ?? ''), miss];
}
function byTemplate(s, depth) {
  let best = null, tries = 0; const seen = new Set();
  const test = l => {
    for (const t of l) {
      if (tries > 60) return; if (seen.has(t)) continue; seen.add(t);
      const m = (t.re ??= new RegExp(t.src)).exec(s); if (!m) continue;
      tries++; const r = fill(t, m, depth);
      if (r && (!best || r[1] < best[1])) best = r;
      if (best?.[1] === 0) return;
    }
  };
  const lists = new Set(); for (const m of s.matchAll(WORD)) { const l = byWord.get(m[0]); if (l) lists.add(l); }
  test([...lists].flat().sort((a, b) => b.size - a.size));
  if (best?.[1] !== 0) test(loose);
  return best;
}
const CUTS = [/([.!?…] +)/, /( · )/, /(; )/, /(: )/, /( \(|\) ?)/, /(, )/, /( → | \+ | — )/, /( y | e )/];
const AND = { en: ' and ', pt: ' e ', zh: '和' };
function byParts(s, depth) {
  let best = null;
  for (const c of CUTS) {
    const p = s.split(c); if (p.length < 3) continue;
    let out = '', miss = 0.01;
    for (let i = 0; i < p.length; i++) {
      if (i % 2) { out += / [ye] /.test(p[i]) ? AND[lang] : p[i]; continue; }
      const r = solve(p[i], depth + 1); out += r[0]; miss += r[1];
    }
    if (!best || miss < best[1]) best = [out, miss];
    if (best[1] < 0.1) break;
  }
  return best;
}
// Devuelve [traducción, cuánto quedó sin traducir].
function solve(s, depth = 0) {
  if (!s || !L.test(s)) return [zhDots(s), 0];
  const had = cache.get(s); if (had) return had;
  const of = /^(\d+) de (\d+)$/.exec(s); if (of) return [of[1] + (lang === 'zh' ? '/' : lang === 'en' ? ' of ' : ' de ') + of[2], 0];   // «12 de 80»: en chino, el orden de siempre daría vuelta la cuenta
  const m = /^([\s·,;:.)»(«"“¡¿]*)([\s\S]*?)([\s·,;:.(«)»"”]*)$/.exec(s);
  let r = null;
  for (const [a, k, z] of [['', s, ''], [m[1], m[2], m[3]]]) {
    if (r && r[1] < 0.1) break;
    if (!k || (a === '' && z === '' && r)) continue;
    let q = null;
    const key = k.replace(/\s+/g, ' ');
    if (names.has(key)) q = [k, 0];
    else if (dict.has(key)) q = [dict.get(key), 0];
    else if (dict.has(flip(key)) && !names.has(flip(key))) q = [likeFirst(key, dict.get(flip(key))), 0];
    else if (depth < 7) {
      q = byTemplate(key, depth);
      if (!q || q[1] > 0) { const f = byTemplate(flip(key), depth); if (f && (!q || f[1] < q[1])) q = [likeFirst(key, f[0]), f[1]]; }
      if (!q || q[1] > 0) { const p = byParts(k, depth); if (p && (!q || p[1] < q[1])) q = p; }
    }
    if (!q || q[1] >= weigh(k)) q = [k, weigh(k)];
    if (!r || q[1] < r[1]) r = [zhDots(a) + q[0] + zhDots(z), q[1]];
  }
  if (lang === 'zh' && r[1] < 1) r = [zhDots(r[0]), r[1]];
  if (cache.size > 30000) cache.clear();
  cache.set(s, r); return r;
}
// Traduce un texto. Lo que no conoce lo deja en español.
export function tr(s) {
  if (lang === 'es' || !dict || typeof s !== 'string' || !L.test(s)) return s;
  const r = solve(s); if (watchMissing && r[1] >= 1) missing.set(s, r[0]);
  return r[0];
}

// ---- La página ----
const texts = new WeakMap(), attrs = new WeakMap();                      // nodo → { es, out }: el original, para poder cambiar de idioma jugando
const skip = el => !el || el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE' || el.closest?.('[data-nolang]');
function doText(n) {
  const rec = texts.get(n); if (rec && n.data === rec.out) return;       // lo escribimos nosotros
  if (!L.test(n.data) || skip(n.parentElement)) return;
  const es = n.data, out = tr(es); texts.set(n, { es, out }); if (out !== es) n.data = out;
}
function doAttr(el, a) {
  const v = el.getAttribute(a); if (!v || !L.test(v) || skip(el)) return;
  let all = attrs.get(el); if (all?.[a] && all[a].out === v) return;
  if (!all) attrs.set(el, all = {});
  const out = tr(v); all[a] = { es: v, out }; if (out !== v) el.setAttribute(a, out);
}
function walk(n) {
  if (n.nodeType === 3) { doText(n); return; }
  if (n.nodeType !== 1) return;
  const w = document.createTreeWalker(n, 5); let c = n;
  do { if (c.nodeType === 3) doText(c); else for (const a of ATTRS) if (c.hasAttribute(a)) doAttr(c, a); } while ((c = w.nextNode()));
}
function changed(list) {
  for (const m of list) {
    if (m.type === 'characterData') doText(m.target);
    else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
    else for (const n of m.addedNodes) if (n.isConnected) walk(n);
  }
}
function back(root) {                                                    // vuelve todo al español
  const w = document.createTreeWalker(root, 5); let c = root;
  do {
    if (c.nodeType === 3) { const r = texts.get(c); if (r) { if (c.data === r.out) c.data = r.es; texts.delete(c); } }
    else { const r = attrs.get(c); if (r) { for (const a in r) if (c.getAttribute(a) === r[a].out) c.setAttribute(a, r[a].es); attrs.delete(c); } }
  } while ((c = w.nextNode()));
}
export async function setLang(id) {
  if (!LANGS.some(([k]) => k === id)) id = guessLang();
  let d = null;
  if (id !== 'es') try { d = (await import(`../idiomas/${id}.js${new URL(import.meta.url).search}`)).default; } catch { id = 'es'; }   // sin el archivo, en español antes que nada
  watcher?.disconnect(); if (web && lang !== 'es') back(document.body);
  lang = id; cache.clear();
  if (d) index(d); else dict = null;
  if (!web) return id;
  document.documentElement.lang = TAGS[id]; watchMissing = new URLSearchParams(location.search).has('faltan'); if (watchMissing) globalThis.__faltan = missing;
  if (id !== 'es') {
    walk(document.body);
    watcher ??= new MutationObserver(changed);
    watcher.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  return id;
}
