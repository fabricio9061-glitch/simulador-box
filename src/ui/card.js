// La ficha de lo que se toca: la misma para un aldeano, una vaca, un nido, un árbol, una casa o un volcán (v336; «Escena» desde la v730).
// De arriba a abajo: la escena (ui/card-scene.js) con lo que piensa en un globo, el nombre en una tabla, qué hace (en ámbar), los estados como
// dibujos, las necesidades en cuadritos que se llenan, con sus palabras (tocar uno lo explica) y, si es un ser vivo, un botón por tema que abre
// su hoja con «Volver»; en las cosas, secciones plegables. Lo de adentro se arma con ui/card-bits.js. main.js solo dice qué va en cada parte:
//   { img, whole, being, title, sub, top, tags, act, tiles, secs }   (whole: el cuerpo entero para la escena, si no es img; being: es un ser vivo; top: una fila propia debajo del nombre)
// Las fichas que se abren desde Civilizaciones (pueblos, reinos, oficios, pedidos) no son algo del mapa: van sin escena (setStage(null)), con el retrato
// en una banda arriba y lo demás igual (v830, civCard): { civ: true, front, links }   (front: lo que se lee sin tocar nada; links: renglones que abren una hoja u otra ficha)
//     (body: texto suelto, que pasa a ser la sección «Qué es»)
import { iconURL } from './icons.js?v=951';
import { landIcon } from './icons-land.js?v=951';
import { cardIcon } from './icons-card.js?v=951';
import { points } from './card-bits.js?v=951';
import { showScene } from './card-scene.js?v=951';

const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const pct = v => `${Math.round(v * 100)}%`, unit = v => Math.max(0, Math.min(1, v || 0));
const plain = s => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export const ico = n => `<img class="ico" src="${n.startsWith('data:') ? n : iconURL(n)}" alt="">`;   // un ícono de ui/icons.js por su nombre, o la dirección de un dibujo
export const bar = (v, color) => `<span class="meter"><i style="width:${pct(v)};background:${color}"></i></span>`;
export const stat = (label, v, color) => `<div class="stat"><span>${label}</span>${bar(v, color)}<b>${pct(v)}</b></div>`;
export const tag = (text, color = '', icon = '') => `<span class="tag ${color}">${icon ? ico(icon) : ''}${text}</span>`;
export const why = t => t ? `<p class="why">${t}</p>` : '';
// Pares nombre y dato, en dos columnas (wide: en una).
export const kvs = (list, wide = false) => `<div class="kvs${wide ? ' wide' : ''}">${list.filter(Boolean).map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>`;
// Una sección: clave (con ella se recuerda si quedó abierta), nombre, resumen de una línea y lo de adentro. Sin nada adentro, no sale.
// icon: el dibujo, si no es el de siempre de esa sección (SEC_ICON).
// opens: en vez de una hoja, el botón abre otra ficha (el atributo que lo dice: data-jobs, data-asks).
export const sec = (k, name, sum, html, icon, opens) => html ? [k, name, sum, html, icon, opens] : null;

// ---- los cuadros ----
const SHAPE = {
  hp: '<path d="M12 20s-7-4.4-9-8.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 9 4.4C19 15.6 12 20 12 20z"/>',
  food: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2.5-2 6.5 0 8v10"/>',
  nrg: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  sleep: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500zM15 4h5l-5 5h5"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2"/>',
  water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  pals: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c0-3 2-5 5-5s5 2 5 5m-2 0c0-3 2-5 5-5s5 2 5 5"/>',
  fat: '<ellipse cx="12" cy="13" rx="8" ry="7"/><path d="M9 11h.01M15 11h.01"/>',
  life: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
  clean: '<circle cx="9" cy="14" r="6"/><circle cx="18" cy="7" r="3"/><path d="M6 13a3 3 0 0 1 2-2"/>',
  fun: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  warm: '<path d="M10 13V5a2 2 0 0 1 4 0v8a4.5 4.5 0 1 1-4 0zM12 9v8M18 5h3M18 9h3"/>',
  wood: '<ellipse cx="6" cy="12" rx="3" ry="5"/><path d="M6 7h12M6 17h12M18 7c4 1 4 9 0 10"/>',
  stone: '<path d="M3 18l3-9 6-4 6 3 3 10zM6 9l6 3 6-4M12 12v6"/>',
  plant: '<path d="M12 21V10M12 13C6 13 4 9 4 5c5 0 8 3 8 8zM12 10c0-4 3-6 8-6 0 5-3 8-8 8"/>',
  fruit: '<path d="M12 8c-6-4-9 1-8 6 1 5 5 8 8 6 3 2 7-1 8-6 1-5-2-10-8-6zM12 8c0-3 1-4 3-5"/>',
  honey: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/>',
  bug: '<ellipse cx="12" cy="14" rx="4" ry="6"/><circle cx="12" cy="6" r="2"/><path d="M8 11 4 9M8 15H3M9 18l-4 3M16 11l4-2M16 15h5M15 18l4 3"/>',
  calma: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  calm: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>',
  cup: '<path d="M5 6h11v13H5zM16 9h4v7h-4M8.5 10v5M12.5 10v5"/>',
  home: '<path d="M3 12l9-8 9 8M6 10v10h12V10M10 20v-6h4v6"/>',
  star: '<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.200L12 17l-5.6 3 1.3-6.200L3 9.5l6.3-.7z"/>',
  build: '<path d="M4 20 14 10M11 5l8 8M12 6l3-3 6 6-3 3"/>',
  egg: '<path d="M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z"/>',
  dig: '<path d="M12 3v10M9 3h6M7 12h10v4c0 3-3 5-5 6-2-1-5-3-5-6z"/>',
  bed: '<path d="M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-8v6M6.5 11h.01"/>',
  fish: '<path d="M3 12c4-6 11-6 14 0-3 6-10 6-14 0zM17 12l4-4v8zM8 11h.01"/>',
  crack: '<path d="M13 2 9 9l5 3-4 4 2 6"/>',
  meat: '<path d="M14 4a6 6 0 0 1 4 10c-3 3-6 2-9 5M14 4c-5 0-6 4-7 7-1 2-1 3-1 5l3 3M6 16l-3 1 2 1 1 3 1-3"/>',
  bat: '<path d="M12 9l-2-3v4C7 8 4 8 2 10c2 0 3 2 3 4 2-1 4 0 5 2l2 3 2-3c1-2 3-3 5-2 0-2 1-4 3-4-2-2-5-2-8 0V6z"/>',
  flower: '<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5c-4-7 4-7 0 0zM12 14.5c-4 7 4 7 0 0zM9.5 12c-7-4-7 4 0 0zM14.5 12c7-4 7 4 0 0z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v8M8 12h8"/>',
  sword: '<path d="M20 4 9 15M20 4v4L11 17M20 4h-4L7 13M5 13l6 6M8 16l-5 5"/>',
  human: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
  danger: '<path d="M12 3 2 20h20zM12 10v4M12 17v.5"/>',
  sack: '<path d="M9 7c-5 4-6 8-5 12 1 3 15 3 16 0 1-4 0-8-5-12zM9 7 7 3h10l-2 4M9 7h6"/>',
  watch: '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="3"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  rock: '<path d="M3 18l3-9 6-4 6 4 3 9zM6 9l6 3 6-3M12 12v6"/>',
  heart: '<path d="M12 21C4 15 3 11 3 8a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3-1 7-9 13z"/>',
  heal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  fire: '<path d="M12 22c-4 0-7-3-7-7 0-3 2-4 3-7 1 1 2 2 2 3 1-3 1-6 4-9 0 5 5 7 5 13 0 4-3 7-7 7z"/>',
};
const picture = (k, c, n = 13) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SHAPE[k] ?? SHAPE.star}</svg>`;
// Una necesidad de un ser vivo: [clave, nombre, valor, color, palabra según el valor]. Se marca en amarillo cuando está baja.
export const tileOf = ([k, label, v, color, word]) => ({ k, icon: k, label, v: unit(v), color, word: word(unit(v)), warn: k === 'life' ? v < 0.15 : k === 'fat' ? v < 0.35 : v < 0.45 });
// Lo que tiene una cosa: ícono, nombre, valor de 0 a 1 (null: sin barra), color, número a mostrar (si no, el por ciento),
// qué significa al tocarlo y, si hace falta, la palabra de abajo y si está para preocuparse.
export const res = (icon, label, v, color, num, means, word = label, warn = false) => ({ k: `${icon}:${label}`, icon, label, v: v == null ? null : unit(v), color, num: num ?? pct(unit(v)), means, word, warn });
let tip = null;                                                        // qué cuadro se tocó
const number = t => t.num ?? Math.round(t.v * 100);
const cell = (t, on) => `<button class="ncell${t.warn ? ' warn' : ''}${on ? ' on' : ''}" data-tip="${t.k}" title="${t.label}: ${t.means}"><span class="nv">${picture(t.icon, t.color)}${number(t)}</span><span class="nw">${t.word}</span>${t.v == null ? '' : bar(t.v, t.color)}</button>`;
// De a tres por renglón; con cuatro o siete se reparten para que no quede uno suelto.
const ROWS = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [3, 4], 8: [4, 4] };
function tileGrid(T) {
  const shown = T.find(t => t.k === tip) ?? T.filter(t => t.warn).sort((x, y) => (x.v ?? 1) - (y.v ?? 1))[0] ?? (T.length < 2 ? T[0] : null), alive = T.some(t => t.icon === 'hp');
  let at = 0;
  const rows = (ROWS[T.length] ?? [T.length]).map(n => `<div class="nrow">${T.slice(at, at += n).map(t => cell(t, t.k === tip)).join('')}</div>`).join('');
  const head = shown && (shown.num == null ? `${shown.label} ${pct(shown.v)}` : `${shown.label} ${shown.num}`);
  return `<div class="ngrid">${rows}</div><p class="nexp">${shown ? `<b>${head}${shown.word !== shown.label ? ` · ${shown.word}` : ''}:</b> ${shown.means}` : `${alive ? 'Todo en orden. ' : ''}Tocá un cuadro para ver qué significa.`}</p>`;
}

// ---- las secciones ----
const OPEN = new Set(['que', 'peste', 'zombie', 'mutageno', 'lesfalta']);                                       // las que arrancan abiertas; '-que' recuerda que se cerró
let secsOpen = new Set(['piensa']);
try { const o = JSON.parse(localStorage.getItem('simuladorbox.secs') ?? 'null'); if (Array.isArray(o)) secsOpen = new Set(o); } catch {}
const starts = k => OPEN.has(k) || k.startsWith('of-');                // of-: los grupos de la ficha «Oficios»
const isOpen = k => starts(k) ? !secsOpen.has('-' + k) : secsOpen.has(k);
// El dibujo de cada sección: con él se la encuentra sin leer.
const SEC_ICON = { animo: 'calm', piensa: 'think', familia: 'heart', grupo: 'pals', come: 'berry', como: 'self', sabe: 'book', soldado: 'sword', organos: 'heart', sentidos: 'watch', casa: 'home', vida: 'life', que: 'info', es: 'info',
  viven: 'home', bolsa: 'sack', historia: 'scroll', despensa: 'chest', quejas: 'alarm', lealtad: 'crown', comida: 'bread', guarda: 'chest', utiles: 'axe', caza: 'meat', comercio: 'sack', manda: 'star', duelos: 'sword', trofeos: 'skull', cuentan: 'scroll', hacen: 'pals', agravios: 'danger', caidos: 'skull', obras: 'star', arbol: 'life', curo: 'heal', bosque: 'life' };
const secIcon = ([k, , , , icon]) => (icon?.startsWith('data:') ? icon : cardIcon(icon ?? SEC_ICON[k] ?? 'info')) ?? cardIcon('info');
function section(s) {
  const [k, name, sum, html] = s;
  const open = isOpen(k), short = plain(sum), twice = open && (k.startsWith('of-') || plain(html).includes(short.slice(0, 30)));   // abierta no repite lo que ya se lee abajo
  return `<div class="nsec${open ? ' open' : ''}"><button data-sec="${k}" aria-expanded="${open}"><span class="ni"><img class="pix" src="${secIcon(s)}" alt=""></span><span class="nt"><span class="nn">${name}</span>${twice || !short ? '' : `<span class="ns">${short}</span>`}</span><span class="na" aria-hidden="true"></span></button>${open ? `<div class="nb">${html}</div>` : ''}</div>`;
}

// ---- la escena (v738) ----
// Dónde está y qué es lo elegido: { who, look, float }. Al cambiar de quién es la ficha, vuelve a la portada.
let stage = null, tab = '';
export function setStage(s) { if (s && stage && s.who === stage.who) { s.seen = stage.seen; s.doors = stage.doors; } else if (s) { tip = null; tab = ''; } stage = s; }   // sin escena (Civilizaciones) no se borra lo que se tocó: eso lo hace forgetTip al abrir otra
// En qué hoja va cada sección de un ser vivo. Lo que no tiene hoja propia cae en «Vida»; lo de FRONT se lee entero en la portada.
const SHEETS = [['mente', 'Qué piensa', 'Mente', ['piensa', 'animo', 'mediavida', 'novedades', 'fe', 'luz', 'notas']], ['como', 'Cómo es', 'Carácter', ['como', 'caracter', 'sabe', 'losabe', 'fama', 'obras', 'arbol', 'curo', 'trofeos']], ['cuerpo', 'Qué tan fuerte es', 'Cuerpo', ['fuerza', 'organos', 'soldado', 'rad']],
  ['sentidos', 'Qué percibe', 'Sentidos', ['sentidos']], ['suyos', 'Los suyos', 'Los suyos', ['familia', 'grupo']], ['come', 'Qué come', 'Comida', ['come']], ['casa', 'Su lugar', 'Lugar', ['casa', 'suyo']], ['vida', 'Su vida', 'Vida', ['meta', 'vida', 'recuerda', 'suerte', 'volvio', 'antes']]];
const FRONT = ['peste', 'zombie', 'mutageno'], KNOWN = new Set([...FRONT, 'bolsa', ...SHEETS.flatMap(d => d[3])]);
const sheetsOf = S => SHEETS.map(([k, title, name, L]) => {
  const l = [...L.flatMap(q => S.filter(s => s[0] === q)), ...(k === 'vida' ? S.filter(s => !KNOWN.has(s[0])) : [])];
  return { k, name, title: l.length === 1 ? l[0][1] : title, l };
}).filter(d => d.l.length);
// El resumen no se repite si cada dato suyo ya se lee abajo (con su dibujo o su cuadro).
const said = (t, html) => { const h = plain(html).toLowerCase(); return h.includes(t.slice(0, 30).toLowerCase()) || t.toLowerCase().split(/, | · | y /).every(q => h.includes(q.trim())); };
const sheet = d => d.l.map((s, i) => { const t = plain(s[2]); return `<div class="nsec open"><div class="nb">${d.l.length > 1 && (i || s[1] !== d.title) ? `<h4 class="bh">${s[1]}</h4>` : ''}${t && !said(t, s[3]) ? `<p class="lead">${t[0].toUpperCase() + t.slice(1)}</p>` : ''}${s[3]}</div></div>`; }).join('');
const back = (icon, name) => `<button class="cback" data-tab=""><small>${CHEV.back}Volver</small><span></span>${icon ? `<img class="pix" src="${icon}" alt="">` : ''}<b>${name}</b></button>`;
const sheetOf = (s, name) => `${back(secIcon(s), name)}<div class="csheet">${sheet({ l: [s], title: s[1] })}</div>`;
// Un botón por tema, de a dos por fila: dibujo, nombre y, si es corto, su dato.
const door = s => { const t = plain(s[2]); return `<button data-tab="${s[0]}"><img class="pix" src="${secIcon(s)}" alt=""><span>${s[1]}${t && t.length < 45 ? `<small>${t[0].toUpperCase() + t.slice(1)}</small>` : ''}</span></button>`; };
export const doorsOf = D => (D.length ? `<div class="cdoors wide">${D.map(door).join('')}</div>` : '');
// Lo de una cosa (v834): lo que entra en un par de renglones se lee ahí mismo; lo largo es un botón con su dato, que abre su hoja. Lo que ya fue botón lo sigue siendo mientras la ficha esté abierta.
function things(S) {
  const was = (stage ?? {}).doors ??= new Set(), long = S.filter(s => !OPEN.has(s[0]) && s[3] && (was.has(s[0]) || plain(s[3]).length > 110));
  const D = long.length > 1 || (long.length && S.length > 2) ? long : [], flats = S.filter(s => !D.includes(s)); D.forEach(s => was.add(s[0]));
  const flat = s => { const t = plain(s[2]); return `<div class="cfeel"><h4 class="bh">${s[1]}</h4>${t && !said(t, s[3]) ? `<p class="lead">${t[0].toUpperCase() + t.slice(1)}</p>` : ''}${s[3]}</div>`; };
  return doorsOf(D) + flats.map(flat).join('');
}
// Un estado: solo su dibujo. Al tocarlo dice cuál es y por qué: el renglón que ya lo cuenta en alguna sección o, si no, el resumen de la suya.
const ABOUT = [[/^Bendecid|^Maldit/, 'suerte'], [/^Volvió de/, 'volvio'], [/radiación/, 'rad'], [/^Zombie|^Infectad|^Inmune a la infección/, 'zombie'], [/Mutágeno/, 'mutageno'], [/peste/i, 'peste']];
const readTag = t => ({ k: 'tag' + plain(t), name: plain(t), color: /class="tag (\w*)/.exec(t)?.[1] ?? '', style: /class="tag[^"]*" style="([^"]*)"/.exec(t)?.[1] ?? '', img: /src="([^"]+)"/.exec(t)?.[1] });
const SAYS = { Invisible: 'La gente y los animales miran y no ven a nadie. Se le pasa en un rato.' };   // los estados que no cuenta ninguna sección
function aboutTag(q, S, T) {                                              // [qué es, por qué]
  for (const s of S) for (const r of s[3].split(/(?=<div class="brow">)/)) if (plain(r).startsWith(q.name + ':')) return [q.name, (/^<div class="brow">.*?<\/span><\/div>/s.exec(r)?.[0] ?? r).replace(/<b>[^<]*:<\/b>\s*/, '')];
  const s = S.find(s => s[0] === ABOUT.find(a => a[0].test(q.name))?.[1]), t = T.find(t => t.word === q.name) ?? T.find(t => t.k === 'warm' && /calor|frío|hela/.test(q.name));
  return [q.name, (s ? plain(s[2]) : t?.means) ?? SAYS[q.name] ?? ''];
}
const jar = (t, on, word) => `<button class="jar${t.warn ? ' warn' : ''}${on ? ' on' : ''}" data-tip="${t.k}" title="${t.label}: ${t.word}"><i>${t.v == null ? '' : `<u style="height:${pct(t.v)};background:${t.color}"></u>`}${picture(t.icon, t.v == null ? t.color : '#fff8e8', 23)}</i><b>${number(t)}</b>${word ? `<small>${t.word}</small>` : ''}</button>`;
// Los botones de arriba a la derecha: seguir, plegar y cerrar.
const svg = (d, n = 18) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const CHEV = { back: svg('M14 6l-6 6 6 6'), on: svg('M10 6l6 6-6 6', 17) };
export const chev = CHEV.on;
const FOLD = `<button data-fold aria-label="Plegar ficha" title="Plegar ficha">${svg('M5 12h14')}</button>`, SHUT = `<button data-close aria-label="Cerrar ficha" title="Cerrar (Esc)">${svg('M6 6l12 12M18 6L6 18')}</button>`;
// El nombre con su lápiz: el lápiz va pegado a la última palabra (si es corta), así no queda solo en un renglón.
const named = (title, pen) => { const t = String(title), m = pen && /^(.*?)([^\s<>&;]{1,14})((?:<\/\w+>)*)$/s.exec(t); return m ? `${m[1]}<span class="lastw">${m[2]}${pencil(pen)}</span>${m[3]}` : t + pencil(pen); };
const pencil = pen => (pen ? `<button class="pen" data-rename aria-label="${pen}" title="${pen}">${PEN}</button>` : '');
// Plegada: el dibujo, el nombre y qué hace. Tocarla la vuelve a abrir.
const miniCard = ({ img, title, line }) => `<div class="cmini"><button data-fold aria-label="Ampliar ficha" title="Ampliar ficha">${img ? `<img src="${img}" alt="">` : ''}<span><b>${title}</b><small>${line}</small></span>${svg('M5 12h14M12 5v14')}</button>${SHUT}</div>`;
// Cuántos cuadritos por renglón: hasta cinco, uno solo; más, dos renglones.
const perRow = n => (n <= 5 ? n : n <= 10 ? 5 : Math.ceil(n / 2));
function sceneCard({ title, pen, sub, top, tags, act, T, S, being, bag, front: own }) {   // own: la portada propia de una cosa (casas y demás construcciones): sus secciones se abren desde ahí
  const mind = being && T.some(t => t.k === 'calma');                    // el que piensa lleva siempre el lugar del globo y la hoja de los suyos
  if (mind) { const has = SHEETS.filter(([k, , , L]) => k === 'suyos' || stage.seen?.has(k) ? !S.some(s => L.includes(s[0])) : false); S = [...S, ...has.map(([k, t, , L]) => [L[L.length - 1], t, k === 'suyos' ? 'Ahora no anda con nadie de los suyos' : 'Por ahora, nada', ''])]; }
  const D = being ? sheetsOf(S) : [], at = D.find(d => d.k === tab), thing = being && tab !== 'bolsa' ? null : S.find(s => s[0] === tab);   // la bolsa (ui/goods-card.js) no es un tema más: se abre desde su fila
  if (stage && !at) stage.seen = new Set(D.map(d => d.k));               // un botón que ya estaba no se va: correría a los demás
  const say = being && /<p class="say">(.*?)<\/p>/.exec(S.find(s => s[0] === 'piensa')?.[3] ?? '')?.[1].replace(/[«»]/g, '');
  const Q = [tags].flat().filter(Boolean).map(readTag).filter(q => being || !/^Tranquil[oa]$/.test(q.name));
  const states = Q.length || being ? `<div class="states">${Q.map(q => `<button class="st ${q.color}${tip === q.k ? ' on' : ''}" data-tip="${q.k}" title="${q.name}" aria-label="${q.name}"${q.style ? ` style="${q.style}"` : ''}>${q.img ? `<img src="${q.img}" alt="">` : `<img src="${cardIcon(q.style ? 'flag' : 'info')}" alt="">`}</button>`).join('')}</div>` : '';   // en la escena, debajo del globo: nunca al lado de un texto (v826)
  const arrow = d => (step ? `<button data-step="${d}" aria-label="${d < 0 ? 'El anterior de su especie' : 'El siguiente de su especie'}" title="${d < 0 ? 'El anterior' : 'El siguiente'}">${d < 0 ? CHEV.back : svg('M10 6l6 6-6 6')}</button>` : '');
  const head = `<div class="chead"><div class="cscene${say || mind ? ' says' : ''}"><i data-scene></i>${say ? `<p class="bub${say.length > 105 ? ' long xl' : say.length > 58 ? ' long' : ''}"><span>${say}</span></p>` : ''}<div class="cbt">${chase == null ? '' : `<button data-chase aria-pressed="${chase}" aria-label="${chase ? 'Dejar de seguirlo' : 'Seguir de cerca'}" title="${chase ? 'Dejar de seguirlo con la cámara (G)' : 'Seguirlo con la cámara (G)'}">${AIM}</button>`}${FOLD}${SHUT}</div>${states}</div>`
    + `<div class="plate">${arrow(-1)}<div><h2>${named(title, pen)}</h2>${sub ? `<p class="psub">${tie(sub)}</p>` : ''}</div>${arrow(1)}</div></div>`;
  if (thing) return head + `<div class="cin leaf">${sheetOf(thing, thing[1])}</div>`;
  if (at) { const i = D.indexOf(at), near = D.length > 2 ? [D.at(i - 1), D[(i + 1) % D.length]] : D.length > 1 ? [D[1 - i]] : [];
    return head + `<div class="cin leaf">${back(secIcon(at.l[0]), at.title)}<div class="csheet">${sheet(at)}</div><div class="cpair">${near.map(d => `<button data-tab="${d.k}"><img class="pix" src="${secIcon(d.l[0])}" alt="">${d.name}</button>`).join('')}</div></div>`; }
  const picked = T.find(t => t.k === tip), mark = Q.find(q => q.k === tip), few = T.length < 5, n = D.length;
  const [what, means] = picked ? [`${picked.label} · ${picked.num ?? number(picked)}${picked.word !== picked.label ? ` · ${picked.word}` : ''}`, picked.means] : mark ? aboutTag(mark, S, T) : [];
  const front = being ? S.filter(s => FRONT.includes(s[0])).map(s => `<div class="cfeel"><h4 class="bh">${s[1]}</h4>${s[3]}</div>`).join('') : '';
  const spot = being || act, about = what ? `<div class="cact about" aria-live="polite"><strong>${what}</strong>${means ? `<div>${means}</div>` : ''}<button data-tip="${tip}" aria-label="Volver a la actividad" title="Volver a la actividad">${svg('M6 6l12 12M18 6L6 18', 16)}</button></div>` : '';
  return head + `<div class="cin${being ? ' fixed' : ''}">${being ? '' : top ?? ''}${spot ? about || `<div class="act cact"><span>${act ?? ''}</span></div>` : ''}`   // lo que explica un cuadrito va en el lugar de la actividad
    + (T.length ? `<div class="jars${few ? ' few' : ''}" style="--n:${perRow(T.length)}">${T.map(t => jar(t, t === picked, being ? few && t.word === t.label : T.length < 6)).join('')}</div>` : '')
    + (spot ? '' : about) + (bag ?? '')
    + (n ? `<div class="cdoors">${D.map((d, i) => `<button data-tab="${d.k}" style="flex-basis:${n === 4 || n === 8 || (n === 7 && i < 4) ? 22 : 30}%"><img class="pix" src="${secIcon(d.l[0])}" alt="">${d.name}</button>`).join('')}</div>` : '')
    + (being ? top ?? '' : '') + front   // lo que aparece y desaparece va al final: no corre nada
    + (own ?? (!being && S.length ? things(S) : '')) + '</div>';
}
// ---- las fichas de Civilizaciones (v830) ----
// Un botón por tema, como en un ser vivo; el nombre corto de cada uno. Los de «of-» (oficios, quién contestó) quedan plegables ahí mismo.
const DOOR = { gobierno: 'Gobierno', economia: 'Economía', religion: 'Creencias', costumbres: 'Costumbres', noticias: 'Noticias', guia: 'Quién guía', etapa: 'Etapa', saberes: 'Saberes', trabajan: 'Oficios', pedidos: 'Pedidos', guarda: 'Guardado', comercio: 'Comercio' };
// pages(k): una página propia de esa ficha (una persona, un viaje, los avisos de un pueblo): { img, face, title, sub, html }. Si ya no existe, vuelve a la portada.
const band = ({ img, face, title, pen, sub }) => `<div class="civh">${img ? `<img class="pic${face ? ' face' : ''}" src="${img}" alt="">` : ''}<div class="pt"><h2>${named(title, pen)}</h2>${sub ? `<p class="psub">${tie(sub)}</p>` : ''}</div>${FOLD}${SHUT}</div>`;
// Un botón con dibujo del menú: a Oficios, al reino, al árbol. attr: a dónde lleva.
export const link = (attr, icon, text) => `<button ${attr}><img class="pix" src="${icon.startsWith('data:') ? icon : landIcon(icon) ?? cardIcon(icon)}" alt="">${text}</button>`;
export const pair = (...L) => `<div class="cpair">${L.filter(Boolean).join('')}</div>`;
function civCard({ img, face, title, pen, sub, top, act, T, S, front, links, body, full, pages, kind = '' }) {
  const page = tab && pages?.(tab); if (page) return band(page) + `<div class="cin cpage">${back('', page.head ?? '')}${page.html}</div>`;
  const at = S.find(s => s[0] === tab); if (at) return band({ img, face, title, sub }) + `<div class="cin leaf">${sheetOf(at, DOOR[at[0]] ?? at[1])}</div>`;
  const folds = S.filter(s => s[0].startsWith('of-') || full), D = S.filter(s => !folds.includes(s) && !s[0].startsWith('reino')), n = D.length, t = T.find(t => t.k === tip), spot = kind === 'realm';
  const rest = (links ?? '') + (n ? `<div class="cdoors">${D.map((s, i) => `<button ${s[5] ?? `data-tab="${s[0]}"`} style="flex-basis:${n === 4 || n === 8 || ((n === 7 || n === 10) && i < 4) || (n === 11 && i < 8) ? 22 : 30}%"><img class="pix" src="${s[0] === 'religion' ? cardIcon('want') : secIcon(s)}" alt="">${DOOR[s[0]] ?? s[1]}</button>`).join('')}</div>` : '') + (folds.length ? `<div class="cfolds">${folds.map(section).join('')}</div>` : '');
  const about = t ? `<div class="${spot ? 'cpeace ' : 'ccap '}about" aria-live="polite"><b>${t.label} · ${number(t)}:</b> ${t.means}</div>` : '', does = act ? `<p class="act${spot ? ' cpeace' : ''}"><span>${act}</span></p>` : '';
  return band({ img, face, title, pen, sub })
    + `<div class="cin ${kind}">${top ?? ''}${spot ? '' : does}${kind === 'town' ? front ?? '' : ''}`
    + (T.length ? spot ? `<div class="ctot">${T.map(q => `<button data-tip="${q.k}" class="${q.warn ? 'warn' : ''}" aria-pressed="${q === t}"><b>${picture(q.icon, q.color, 20)}${number(q)}</b>${q.label}</button>`).join('')}</div>` : `<div class="jars" style="--n:${perRow(T.length)}">${T.map(q => jar(q, q === t, true)).join('')}</div>` : '')
    + (spot ? about || does : about) + (kind === 'town' ? '' : front ?? '') + (body ? `<div class="ccap about">${body}</div>` : '')
    + (rest ? `<div class="crest">${rest}</div>` : '') + '</div>';
}
const tie = s => s.replace(/ (?=\d)|(?<=\d) /g, '&nbsp;');
export const firstLine = html => plain(html).split(/(?<=[.!?:]) /)[0].replace(/[.:]$/, '');

// ---- la ficha ----
// En el celular arranca plegada para no tapar el mapa (retrato, qué hace y los cuadros chicos) y se abre con «Más» (se recuerda).
let more = false, folded = false, step = false;
try { folded = localStorage.getItem('simuladorbox.folded') === '1'; } catch {}
export const setStep = on => { step = on; };                            // si hay otro de su especie para pasar con las flechas (data-step: lo atiende main.js)
// Con la ficha abierta nada se corre: la escena y la actividad guardan el alto más grande que hizo falta desde que se eligió a este ser.
// Antes, si el pensamiento no entra en el alto de siempre, va con letra más chica (dos pasos): recién si ni así entra crece la escena.
function keep(el, who) {
  const box = el.querySelector('.cscene'), bub = box?.querySelector('.bub'), st = box?.querySelector('.states');
  if (bub && st) {
    const css = getComputedStyle(box), low = parseFloat(css.minHeight), rest = parseFloat(css.rowGap) + Math.max(st.offsetHeight, 32) + parseFloat(getComputedStyle(st).marginBottom), stack = css.getPropertyValue('--stack').trim() === '1';
    for (const c of ['long', 'xl']) if (!stack && bub.offsetTop + bub.offsetHeight + rest > low + 0.5) bub.classList.add(c);
  }
  const w = el.clientWidth, K = el._keep && el._keep.who === who && el._keep.w === w ? el._keep : (el._keep = { who, w });
  for (const [k, q] of [['scene', '.cscene'], ['act', '.fixed .cact']]) { const n = el.querySelector(q); if (!n) continue; const h = n.offsetHeight; if (h > (K[k] ?? 0) && !n.classList.contains('about')) K[k] = h; if (K[k] > h) n.style.minHeight = `${K[k]}px`; }
}

try { more = localStorage.getItem('simuladorbox.panelOpen') === '1'; } catch {}
export const PEN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/></svg>';
export function setPanel(el, { img, whole, being = false, title, pen, sub, top, tags, act, tiles, secs, body, dead = false, face = false, full = false, civ = false, front, links, pages, kind, line, bag }) {   // full: en el celular va siempre entera, sin «Más» (adentro está todo lo que se vino a ver)
  const T = (tiles ?? []).filter(Boolean), S = (secs ?? []).filter(Boolean);
  el.hidden = false; el.classList.toggle('civ', civ);
  const size = `${innerWidth}x${innerHeight}`; if (el._size !== size) { el._size = size; el._html = ''; el._keep = null; }   // giraron el celular o achicaron la ventana: las medidas guardadas ya no valen
  const mini = folded && (civ || stage); el.classList.toggle('folded', !!mini);
  if (mini) {
    el.classList.remove('has-more'); el.classList.toggle('scened', !civ);
    const pic = img ?? (typeof whole === 'string' ? whole : null), html = miniCard({ img: pic, title: String(title).replace(/<(?!\/?span)[^>]*>/g, ''), line: line ?? (plain(String(act ?? '').split('<small')[0]) || plain(sub)) });
    if (el._html !== html) { el._html = html; el.innerHTML = html; } el._who = null; return;
  }
  if (civ) {
    el.classList.remove('has-more', 'scened'); el.classList.add('open');
    const html = civCard({ img, face, title, pen, sub, top, act, T, S, front, links, body, full, pages, kind });
    if (el._html !== html) {
      const x = el.querySelector('.flags')?.scrollLeft; el._html = html; el.innerHTML = html;
      const F = el.querySelector('.flags'), on = F?.querySelector('[aria-pressed=true]'); if (x) F?.scrollTo(x, 0);
      if (on && (on.offsetLeft < F.scrollLeft || on.offsetLeft + on.offsetWidth > F.scrollLeft + F.clientWidth)) F.scrollTo(on.offsetLeft - 20, 0);   // el elegido siempre a la vista
      if (el._tab !== tab) { el._tab = tab; el.scrollTop = 0; }
    }
    el._who = null; return;
  }
  if (body) S.push(['que', 'Qué es', firstLine(body), points(body)]);
  const any = T.length || S.length, labels = chaseTag() + [tags].flat().filter(Boolean).join('');
  el.hidden = false; el.classList.toggle('scened', !!stage);
  if (stage) {
    el.classList.add('open'); el.classList.remove('has-more');
    const html = sceneCard({ title, pen, sub, top, tags, act, T, S, being, bag, front });
    if (el._html !== html) { const who = stage.who; el._html = html; el.innerHTML = html; keep(el, who); if (el._tab !== tab || el._who !== who) { el._tab = tab; el._who = who; el.scrollTop = 0; } }
    showScene(el, { body: whole ?? img, look: stage.look, float: stage.float, dead, tight: !!el.querySelector('.says') });
    return;
  }
  el._who = null;
  el.classList.toggle('open', more || full); el.classList.toggle('has-more', !!any);
  const html = '<button class="pclose" data-close aria-label="Cerrar ficha" title="Cerrar (Esc)">×</button>'
    + (any && !full ? `<button class="pmore" data-more aria-expanded="${more}">${more ? 'Menos ▴' : 'Más ▾'}</button>` : '')
    + `<div class="ph">${img ? `<img class="pic${face ? ' face' : ''}${dead ? ' dead' : ''}" src="${img}" alt="">` : ''}<div class="pt"><h2>${title}${pen ? `<button class="pen" data-rename aria-label="${pen}" title="${pen}">${PEN}</button>` : ''}</h2>${sub ? `<p class="psub">${tie(sub)}</p>` : ''}</div></div>`
    + (top ?? '') + (labels ? `<div class="tags">${labels}</div>` : '') + (act ? `<p class="act">${act}</p>` : '')
    + (T.length ? `<div class="mini nrow">${T.slice(0, 4).map(t => cell(t, false)).join('')}</div>` : '')
    + (any ? `<div class="pd">${T.length ? tileGrid(T) : ''}${S.map(section).join('')}</div>` : '');
  if (el._html !== html) {
    const at = el.querySelector('.flags')?.scrollTop ?? 0;
    el._html = html; el.innerHTML = html;
    if (at) el.querySelector('.flags')?.scrollTo(0, at);
  }   // sin cambios no se toca: el dedo puede desplazar la ficha tranquilo
}
// El botón «Seguir» (render/follow.js): null si lo elegido no se mueve; si no, si la cámara lo está siguiendo.
let chase = null;
export const setChase = on => { chase = on; };
const AIM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/></svg>';
const chaseTag = () => chase == null ? '' : `<button class="tag chase" data-chase aria-pressed="${chase}" title="${chase ? 'Dejar de seguirlo con la cámara (G)' : 'Seguirlo con la cámara (G)'}">${AIM}<span>${chase ? 'Siguiendo' : 'Seguir de cerca'}</span></button>`;
export const forgetTip = () => { tip = null; tab = ''; };
// Lo que se tocó adentro de la ficha. Devuelve si hay que volver a dibujarla.
export function cardTap(target) {
  if (target.closest('[data-more]')) { more = !more; store('simuladorbox.panelOpen', more ? '1' : ''); return true; }
  if (target.closest('[data-fold]')) { folded = !folded; store('simuladorbox.folded', folded ? '1' : ''); return true; }
  const d = target.closest('[data-tab]');                              // la hoja de un tema, o volver a la portada
  if (d) { tab = d.dataset.tab; return true; }
  const t = target.closest('[data-tip]');                              // un cuadro: explica qué es (otra vez: vuelve al que preocupa)
  if (t) {
    const k = t.dataset.tip;
    if (t.closest('.mini')) { more = true; tip = k; store('simuladorbox.panelOpen', '1'); } else tip = tip === k ? null : k;
    return true;
  }
  const s = target.closest('[data-sec]');                              // abrir o cerrar una sección
  if (!s) return false;
  const k = starts(s.dataset.sec) ? '-' + s.dataset.sec : s.dataset.sec;
  secsOpen.has(k) ? secsOpen.delete(k) : secsOpen.add(k);
  store('simuladorbox.secs', JSON.stringify([...secsOpen]));
  return true;
}
