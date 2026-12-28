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
const given = new Set();                                                 // los que puso quien juega. Si es también una palabra del juego («Oso»), manda la palabra: si no, el animal quedaría sin traducir
export function givenNames(list) { for (const n of list) given.add(n); cache.clear(); }
const isName = n => names.has(n) || (given.has(n) && !dict.has(n) && !dict.has(flip(n)));

// La clave de un texto: sin los espacios, comas y puntos de los bordes.
export function clave(s) {
  return s.replace(/\s+/g, ' ').replace(/^[ ·,;:.)»]+(?=[^.]|$)/, '').replace(/[ ·,;:(«]+$/, '').replace(/([^.])\.$/, '$1').replace(/^\(([^()]*)\)$/, '$1').trim();
}

const L = /\p{L}/u, WORD = /\p{L}+/gu, SUFFIX = /^\p{L}{0,4}$/u;
const flip = s => { const c = s[0], u = c.toUpperCase(); return (u === c ? c.toLowerCase() : u) + s.slice(1); };
const capital = s => s && s[0].toUpperCase() + s.slice(1);
const small = s => (!s || /^(I\b|\p{Lu}{2})/u.test(s) ? s : s[0].toLowerCase() + s.slice(1));
const likeFirst = (key, out) => (!L.test(key[0]) ? out : key[0] === key[0].toUpperCase() ? capital(out) : small(out));   // la mayúscula del comienzo es la del original

// Las fichas parten un texto largo y muestran las frases por separado. Si la traducción tiene las mismas frases, cada una vale sola.
const FRASES = /( · |(?<=[^.\s][.!?…]) +|(?<=[。！？…]))/;
const phrases = s => s.split(FRASES).filter((p, i) => i % 2 === 0 && p);
function index(d) {
  dict = new Map(Object.entries(d)); byWord = new Map(); loose = [];
  for (const [key, out] of Object.entries(d)) {
    const a = phrases(key); if (a.length < 2) continue;
    const b = phrases(out); if (a.length !== b.length) continue;
    a.forEach((p, i) => { const k = clave(p); if (L.test(k.replace(/\{\d+\}/g, '')) && k.length > 3 && !dict.has(k) && !dict.has(flip(k))) dict.set(k, b[i].replace(/([^.。])[.。]$/, '$1')); });
  }
  for (const [key, out] of dict) {
    if (!/\{\d+\}/.test(key)) continue;
    const parts = key.split(/\{(\d+)\}/), slots = []; let best = '', size = 0;
    for (let i = 0; i < parts.length; i++) {
      if (i % 2) {
        slots.push({ n: +parts[i], glued: L.test(parts[i - 1].slice(-1)), before: L.test(parts[i + 1][0] ?? '') });
      } else {
        const p = parts[i]; size += p.length;
        for (const m of p.matchAll(WORD)) {                              // palabra entera: no toca lo que se completa
          if ((m.index === 0 && i > 0) || (m.index + m[0].length === p.length && i < parts.length - 1)) continue;
          if (m[0].length > best.length) best = m[0];
        }
      }
    }
    const t = { lits: parts.filter((_, i) => i % 2 === 0), slots, out, size };
    if (best) { if (!byWord.has(best)) byWord.set(best, []); byWord.get(best).push(t); } else loose.push(t);
  }
  for (const l of byWord.values()) l.sort((a, b) => b.size - a.size);
  loose.sort((a, b) => b.size - a.size);
}

const ARTS = {
  el: { en: 'the ', pt: 'o ', zh: '' }, la: { en: 'the ', pt: 'a ', zh: '' }, los: { en: 'the ', pt: 'os ', zh: '' }, las: { en: 'the ', pt: 'as ', zh: '' },
  un: { en: 'a ', pt: 'um ', zh: '一个' }, una: { en: 'a ', pt: 'uma ', zh: '一个' }, ese: { en: 'that ', pt: 'esse ', zh: '那个' }, esa: { en: 'that ', pt: 'essa ', zh: '那个' },
  este: { en: 'this ', pt: 'este ', zh: '这个' }, esta: { en: 'this ', pt: 'esta ', zh: '这个' },
};
// «el rey Tomás», «Gobernadora Ana»: un cargo con el nombre de una persona.
const TITLES = { rey: { en: 'King', pt: 'rei', zh: '国王' }, reina: { en: 'Queen', pt: 'rainha', zh: '女王' }, gobernador: { en: 'Governor', pt: 'governador', zh: '总督' }, gobernadora: { en: 'Governor', pt: 'governadora', zh: '总督' }, líder: { en: 'Leader', pt: 'líder', zh: '首领' } };
const TITLED = /^(?:([Ee]l|[Ll]a) )?([Rr]ey|[Rr]eina|[Gg]obernadora?|[Ll]íder) ((\p{Lu}\p{L}*)(?: \p{Lu}\p{L}*)*)$/u;
function titled(s) {
  const m = TITLED.exec(s); if (!m || !isName(m[4])) return null;
  const word = TITLES[m[2].toLowerCase()][lang];
  if (lang === 'pt') return likeFirst(s, `${m[1] ? ARTS[m[1].toLowerCase()].pt : ''}${word} ${m[3]}`);
  return lang === 'zh' ? word + m[3] : `${word} ${m[3]}`;                   // en inglés va sin artículo y siempre con mayúscula
}
// ¿El texto calza en el molde? Devuelve lo que va en cada hueco, siempre lo más corto. A mano y no con una expresión regular:
// con cinco o seis huecos seguidos, una regular que no calza prueba todas las combinaciones y congela el juego.
function fit(t, s) {
  const l = t.lits, end = l[l.length - 1], z = s.length - end.length; let at = l[0].length;
  if (z < at || !s.startsWith(l[0]) || !s.endsWith(end)) return null;
  const got = [s];
  for (let i = 1; i < l.length - 1; i++) { const j = s.indexOf(l[i], at); if (j < 0 || j + l[i].length > z) return null; got.push(s.slice(at, j)); at = j + l[i].length; }
  got.push(s.slice(at, z)); return got;
}
const weigh = s => { let n = 0; for (const m of s.matchAll(WORD)) n += /^\p{Lu}/u.test(m[0]) ? 0.3 : m[0].length; return n; };   // cuánto queda en español; un nombre propio casi no cuenta
const zhDots = s => (lang === 'zh' ? s.replace(/,(?!\d) */g, '，').replace(/\. *$/g, '。').replace(/\. +/g, '。').replace(/; */g, '；').replace(/: */g, '：') : s);

function fill(t, m, depth) {
  let miss = 0; const got = {};                                          // un molde de una sola palabra («los {0}») no se traga una lista entera
  for (let i = 0; i < t.slots.length; i++) {
    const { n, glued, before } = t.slots[i], v = m[i + 1];
    if ((glued || before) && SUFFIX.test(v)) { got[n] = !v || lang === 'zh' ? '' : lang === 'en' ? (/s$/.test(v) ? 's' : '') : v === 'es' ? 's' : v; continue; }
    if ((glued && L.test(v[0])) || (before && L.test(v.slice(-1)))) return null;
    if (!t.out.includes(`{${n}}`)) continue;
    if (i === t.slots.length - 1 && /[^.][.:,;]$/.test(v) && !t.lits.at(-1) && !t.out.endsWith(`{${n}}`)) return null;   // el punto del final es de la frase, no de lo que se completa: se prueba de nuevo sin él
    const r = solve(v, depth + 1); miss += r[1] + (v.includes(' · ') || /[^.][.!?] /.test(v) || (t.size < 5 && / y |, |[.,;:]$/.test(v)) ? 0.5 : 0); got[n] = lang === 'zh' ? r[0].trim() : r[0];
  }
  const out = t.out.replace(/\{(\d+)\}/g, (_, n) => got[n] ?? '');
  if (lang === 'en') return [out.replace(/(?<!\p{L})([Aa]) (?=[aeio](?!ne\b))/gu, '$1n '), miss];   // «a {0}» con elefante: «an elephant»
  return [lang === 'pt' ? out.replace(/(^| )(de|em|por) (os?|as?) (?=\p{L}{3})/gu, (_, b, p, a) => b + { de: 'd', em: 'n', por: 'pel' }[p] + a + ' ') : out, miss];   // «medo de {0}» con «os leões»: «dos leões»
}
function byTemplate(s, depth) {
  let best = null, tries = 0; const seen = new Set();
  const test = l => {
    for (const t of l) {
      if (tries > 60) return; if (seen.has(t)) continue; seen.add(t);
      const m = fit(t, s); if (!m) continue;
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
const CUTS = [/([.!?…] +)/, /(\s·\s)/, /(; )/, /(: )/, /( \(|\) ?)/, /(, )/, /( → | \+ | — )/, /( y | e )/];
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
// Un nombre que escribió quien juega, adentro de una frase («Ganó Oso»): va entre dos marcas que no se ven (asOwn, en ui/arena-hud.js), y no se traduce aunque sea una palabra conocida.
const OWN = '\u2060';
// Devuelve [traducción, cuánto quedó sin traducir].
function solve(s, depth = 0) {
  if (s?.[0] === OWN && s.indexOf(OWN, 1) === s.length - 1) return [s, 0];
  if (!s || !L.test(s)) return [zhDots(s), 0];
  const had = cache.get(s); if (had && (!had[1] || had[2] <= depth)) return had;   // lo que muy adentro de otra frase salió a medias (a esa hondura ya no se busca), afuera se vuelve a probar
  const of = /^(\d+) de (\d+)$/.exec(s); if (of) return [of[1] + (lang === 'zh' ? '/' : lang === 'en' ? ' of ' : ' de ') + of[2], 0];   // «12 de 80»: en chino, el orden de siempre daría vuelta la cuenta
  const goods = /^(?:\d+|una?) \p{Ll}[^.:;·]*$/u.test(s) ? s.split(/, | y (?=\d|una? )/) : [];   // lo que lleva un comerciante: «6 de madera, 3 lanzas y un hacha»
  if (goods.length > 1 && goods.every(g => /^(?:\d+|una?) \p{Ll}/u.test(g))) {
    const got = goods.map(g => solve(g, depth + 1)), last = got.pop()[0], miss = got.reduce((n, g) => n + g[1], 0);
    if (!miss) return [got.map(g => g[0]).join(lang === 'zh' ? '、' : ', ') + AND[lang] + last, 0];
  }
  const mass = /^(\d+) de (\p{Ll}(?:(?! y )[^\d.,:;·])*)$/u.exec(s), thing = mass && solve(mass[2], depth + 1);   // «6 de madera»: solo la cantidad y la cosa
  if (thing?.[1] === 0) return [`${mass[1]}${lang === 'zh' ? '' : lang === 'en' ? ' ' : ' de '}${thing[0]}`, 0];
  const m = /^([\s·,;:.)»(«"“¡¿]*)([\s\S]*?)([\s·,;:.(«)»"”]*)$/.exec(s);
  let r = null;
  const q0 = /^([«"“(]+)([\s\S]*?)([.»"”)]+)$/.exec(s);                    // «¡Fuera!»: las comillas afuera, los signos adentro
  const bare = [m[1], m[2], m[3]], sure = dict.has(m[2]) || dict.has(flip(m[2]));   // «Nivel del mar » con un espacio al final: está entero en el diccionario, va antes que cualquier molde
  for (const [a, k, z] of [...(sure ? [bare] : []), ['', s, ''], q0 ? q0.slice(1) : ['', '', ''], bare]) {
    if (r && r[1] < 0.1) break;
    if (!k || (a === '' && z === '' && r)) continue;
    let q = null;
    const key = k.replace(/\s+/g, ' ');
    const who = titled(key);
    if (isName(key)) q = [k, 0];
    else if (who) q = [who, 0];
    else if (dict.has(key)) q = [dict.get(key), 0];
    else if (dict.has(flip(key)) && !names.has(flip(key))) q = [likeFirst(key, dict.get(flip(key))), 0];
    else if (depth < 7) {
      q = byTemplate(key, depth);
      if (!q || q[1] > 0) { const f = byTemplate(flip(key), depth); if (f && (!q || f[1] < q[1])) q = [likeFirst(key, f[0]), f[1]]; }
      if (!q || q[1] > 0) { const p = byParts(k, depth); if (p && (!q || p[1] < q[1])) q = p; }
    }
    if ((!q || q[1] > 0.1) && depth < 7) {                               // «los girasoles», «esa vaca»: el artículo aparte (una lista ya resuelta por partes no: cada uno lleva el suyo)
      const art = /^(el|la|los|las|un|una|ese|esa|este|esta) (\p{Ll}[^.,:;·]*)$/iu.exec(key), r2 = art && ARTS[art[1].toLowerCase()][lang], rest = r2 != null && solve(art[2], depth + 1);
      const num = /^(<?[\d.,]+) (\p{Ll}[^.,:;·]*)$/u.exec(key), what = num && solve(num[2], depth + 1);   // «45 bayas»
      const tail = /^(\p{L}[^\d.,:;·]*) ([\d.,]+%?)$/u.exec(key), word = tail && (dict.get(tail[1]) ?? dict.get(flip(tail[1])));   // «Guerras 1»
      if (word) q = [likeFirst(key, word) + ' ' + tail[2], 0];
      if (what?.[1] === 0) q = [num[1] + (lang === 'zh' ? '' : ' ') + what[0], 0];
      if (rest && rest[1] === 0) q = [likeFirst(key, (r2 === 'a ' && /^[aeiou]/i.test(rest[0]) ? 'an ' : r2) + rest[0]), 0];
    }
    if (!q || q[1] > weigh(k) * 0.5) q = [k, weigh(k)];                       // a medias es peor que en español
    if (!r || q[1] < r[1]) r = [zhDots(q[0] === k ? a : a.replace(/[¡¿]/g, '')) + q[0] + zhDots(z), q[1]];   // el signo que abre es solo del español
  }
  if (lang === 'zh' && r[1] < 1) r = [zhDots(r[0]), r[1]];
  if (cache.size > 30000) cache.clear();
  r[2] = depth; cache.set(s, r); return r;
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
