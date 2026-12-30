// La ficha de lo que se toca: la misma para un aldeano, una vaca, un nido, un árbol, una casa o un volcán (v336).
// De arriba a abajo: retrato con nombre y un renglón, etiquetas, qué hace o cómo está ahora (en ámbar), los cuadros con ícono,
// número y palabra (tocar uno lo explica) y las secciones plegables: dibujo, nombre y resumen entero, sin cortar. Lo de adentro se arma con ui/card-bits.js. main.js solo dice qué va en cada parte:
//   { img, title, sub, top, tags, act, tiles, secs }   (top: una fila propia debajo del nombre, como las banderas de los reinos)
//     (body: texto suelto, que pasa a ser la sección «Qué es»)
import { iconURL } from './icons.js?v=711';
import { cardIcon } from './icons-card.js?v=711';
import { points } from './card-bits.js?v=711';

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
export const sec = (k, name, sum, html, icon) => html ? [k, name, sum, html, icon] : null;

// ---- los cuadros ----
const SHAPE = {
  hp: '<path d="M12 20s-7-4.4-9-8.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 9 4.4C19 15.6 12 20 12 20z"/>',
  food: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2.5-2 6.5 0 8v10"/>',
  nrg: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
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
  fire: '<path d="M12 22c-4 0-7-3-7-7 0-3 2-4 3-7 1 1 2 2 2 3 1-3 1-6 4-9 0 5 5 7 5 13 0 4-3 7-7 7z"/>',
};
const picture = (k, c) => `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SHAPE[k] ?? SHAPE.star}</svg>`;
// Una necesidad de un ser vivo: [clave, nombre, valor, color, palabra según el valor]. Se marca en amarillo cuando está baja.
export const tileOf = ([k, label, v, color, word]) => ({ k, icon: k, label, v: unit(v), color, word: word(unit(v)), warn: k === 'fat' ? v < 0.35 : v < 0.45 });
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
const SEC_ICON = { animo: 'calm', piensa: 'think', familia: 'heart', grupo: 'pals', come: 'berry', como: 'self', sabe: 'book', soldado: 'sword', sentidos: 'watch', casa: 'home', vida: 'life', que: 'info', es: 'info',
  viven: 'home', historia: 'scroll', despensa: 'chest', quejas: 'alarm', lealtad: 'crown', comida: 'bread', guarda: 'chest', utiles: 'axe', caza: 'meat', comercio: 'sack', manda: 'star', duelos: 'sword', trofeos: 'skull', cuentan: 'scroll', hacen: 'pals', agravios: 'danger', caidos: 'skull', obras: 'star', arbol: 'life', curo: 'heal', bosque: 'life' };
function section([k, name, sum, html, icon]) {
  const open = isOpen(k), short = plain(sum), twice = open && plain(html).includes(short.slice(0, 30));   // abierta no repite lo que ya se lee abajo
  return `<div class="nsec${open ? ' open' : ''}"><button data-sec="${k}" aria-expanded="${open}"><span class="ni"><img class="pix" src="${icon?.startsWith('data:') ? icon : cardIcon(icon ?? SEC_ICON[k] ?? 'info') ?? cardIcon('info')}" alt=""></span><span class="nt"><span class="nn">${name}</span>${twice || !short ? '' : `<span class="ns">${short}</span>`}</span><span class="na" aria-hidden="true"></span></button>${open ? `<div class="nb">${html}</div>` : ''}</div>`;
}
export const firstLine = html => plain(html).split(/(?<=[.!?:]) /)[0].replace(/[.:]$/, '');

// ---- la ficha ----
// En el celular arranca plegada para no tapar el mapa (retrato, qué hace y los cuadros chicos) y se abre con «Más» (se recuerda).
let more = false;
try { more = localStorage.getItem('simuladorbox.panelOpen') === '1'; } catch {}
export const PEN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/></svg>';
export function setPanel(el, { img, title, pen, sub, top, tags, act, tiles, secs, body, dead = false, face = false, full = false }) {   // full: en el celular va siempre entera, sin «Más» (adentro está todo lo que se vino a ver)
  const T = (tiles ?? []).filter(Boolean), S = (secs ?? []).filter(Boolean);
  if (body) S.push(['que', 'Qué es', firstLine(body), points(body)]);
  const any = T.length || S.length, labels = chaseTag() + [tags].flat().filter(Boolean).join('');
  el.hidden = false;
  el.classList.toggle('open', more || full); el.classList.toggle('has-more', !!any);
  const html = '<button class="pclose" data-close aria-label="Cerrar ficha" title="Cerrar (Esc)">×</button>'
    + (any && !full ? `<button class="pmore" data-more aria-expanded="${more}">${more ? 'Menos ▴' : 'Más ▾'}</button>` : '')
    + `<div class="ph">${img ? `<img class="pic${face ? ' face' : ''}${dead ? ' dead' : ''}" src="${img}" alt="">` : ''}<div class="pt"><h2>${title}${pen ? `<button class="pen" data-rename aria-label="${pen}" title="${pen}">${PEN}</button>` : ''}</h2>${sub ? `<p class="psub">${sub.replace(/ (?=\d)|(?<=\d) /g, '&nbsp;')}</p>` : ''}</div></div>`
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
const AIM = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/></svg>';
const chaseTag = () => chase == null ? '' : `<button class="tag chase" data-chase aria-pressed="${chase}" title="${chase ? 'Dejar de seguirlo con la cámara (G)' : 'Seguirlo con la cámara (G)'}">${AIM}<span>${chase ? 'Siguiendo' : 'Seguir de cerca'}</span></button>`;
export const forgetTip = () => { tip = null; };
// Lo que se tocó adentro de la ficha. Devuelve si hay que volver a dibujarla.
export function cardTap(target) {
  if (target.closest('[data-more]')) { more = !more; store('simuladorbox.panelOpen', more ? '1' : ''); return true; }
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
