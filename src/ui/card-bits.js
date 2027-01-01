// Las piezas con que se arman las secciones de la ficha (v342): lo que antes era un párrafo acá es un dibujo, un dato corto o una barra.
// Todas devuelven HTML; ninguna mira el mundo. Cómo se pliegan las secciones: ui/card.js. Los dibujos: ui/icons-card.js.
import { cardIcon } from './icons-card.js?v=880';
import { lifeIcon } from './icons-life.js?v=880';
import { iconHD } from './icons-hd.js?v=880';
import { FOODWEB, PRODUCERS } from '../data/foodweb.js';
import { ONLY_YOUNG, preyLabel } from '../data/prey-age.js';
import { GOODS } from '../data/harvest.js';
import { MEAT_GOODS } from '../data/meats.js';

const pct = v => `${Math.round(v * 100)}%`, unit = v => Math.max(0, Math.min(1, v || 0));
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
// Un dibujo de 16 puntos: el nombre de uno de ui/icons-card.js o la dirección de una imagen.
export const pix = (n, tint) => { const u = n?.startsWith?.('data:') ? n : cardIcon(n, tint); return u ? `<img class="pix" src="${u}" alt="">` : ''; };

// Un título chico adentro de una sección.
export const head = t => `<h4 class="bh">${t}</h4>`;
// Un renglón con su dibujo. Con título, el título va en claro y lo demás en gris.
export const row = (icon, text, title = '') => text || title ? `<div class="brow">${pix(icon)}<span>${title ? `<b>${title}</b>${text ? ' ' : ''}` : ''}${text ?? ''}</span></div>` : '';
// Un texto largo, partido en renglones cortos: uno por oración (o por cada « · »). No corta adentro de un paréntesis.
export function split(text) {
  const out = []; let deep = 0, at = 0; const s = String(text ?? '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') deep++; else if (c === ')') deep = Math.max(0, deep - 1);
    if (deep) continue;
    if (s.startsWith(' · ', i)) { out.push(s.slice(at, i)); at = i + 3; i += 2; }
    else if (/[.!?]/.test(c) && /^\s+(<b>)?[A-ZÁÉÍÓÚÑ¡¿]/.test(s.slice(i + 1))) { out.push(s.slice(at, i + 1)); at = i + 1; }
  }
  out.push(s.slice(at));
  return out.map(t => cap(t.trim().replace(/\.$/, ''))).filter(Boolean);
}
export const rows = (icon, text) => split(text).map(t => row(icon, t)).join('');
// Los párrafos de «Qué es» y de las cosas: la primera oración entera y las demás en puntos.
export function points(html) {
  if (/<(div|ul|button|table)/.test(html)) return html;
  const ps = [...html.matchAll(/<p[^>]*>(.*?)<\/p>/gs)].map(m => m[1]), all = (ps.length ? ps : [html]).flatMap(split);
  return all.length < 2 ? `<p class="lead">${all[0] ?? ''}</p>` : `<p class="lead">${all[0]}</p><ul class="pts">${all.slice(1).map(t => `<li>${t}</li>`).join('')}</ul>`;
}
// Fichitas en fila: [dibujo, texto, nota, si va destacada].
const chip = ([icon, text, note, on]) => `<span class="chip${on ? ' on' : ''}">${pix(icon)}<span>${text}${note ? `<small>${note}</small>` : ''}</span></span>`;
export const chips = list => list.length ? `<div class="chips">${list.map(chip).join('')}</div>` : '';
// Cuadros de dato: [dibujo, número o palabra, qué es].
export const facts = list => { const L = list.filter(Boolean); return `<div class="facts" style="--n:${L.length === 4 ? 2 : Math.min(3, L.length)}">${L.map(([icon, v, name]) => `<div class="fact">${pix(icon)}<b>${v}</b><small>${name}</small></div>`).join('')}</div>`; };

// Una marca entre dos puntas: a la izquierda un extremo y a la derecha el otro (el carácter). Pintado desde el medio hasta el puntito.
export const pole = (left, right, v, color) => `<div class="pole" title="${pct(unit(v))}"><span class="${v < 0.38 ? 'on' : ''}">${left}</span><i style="--v:${unit(v).toFixed(2)};--c:${color}"><s></s><u></u></i><span class="${v > 0.62 ? 'on' : ''}">${right}</span></div>`;
// Un gen contra el promedio de su especie (la raya del medio es 100%): pintado desde el medio hasta su puntito, cada uno con su color.
const GENE = { Fuerza: '#e8a45a', Aguante: '#7ac0d8', Maña: '#c08ae0', Velocidad: '#f2c94c', Resistencia: '#7ac0d8', Tamaño: '#e8a45a' };
export const gene = (name, v, color = GENE[name] ?? '#8fd45f') => `<div class="gene"><span>${name}</span><i style="--v:${unit(0.5 + (v - 1) / 1.2).toFixed(3)};--c:${color}"><s></s><u></u></i><b>${pct(v)}</b></div>`;
// Lo vivido contra lo que puede vivir.
export const ageBar = (now, max, text = `${now} ${now === 1 ? 'día' : 'días'}`, end = `llegaría a ${max}`) => `<div class="agebar"><i><u style="width:${pct(unit(now / Math.max(1, max)))}"></u></i><span><b>${text}</b><em>${end}</em></span></div>`;

// «paseando 40% · comiendo 30%»: una barra por cada gana, la primera es la que gana.
export function wantBars(text) {
  const L = String(text ?? '').split(' · ').map(t => /^(.*) (\d+)%$/.exec(t)).filter(m => m && +m[2] > 0);
  return L.length ? `<div class="wants">${L.map(([, name, n], i) => `<div class="want${i ? '' : ' on'}"><span>${cap(name)}</span><i><u style="width:${n}%"></u></i><b>${n}%</b></div>`).join('')}</div>` : '';
}
// «Por qué: esto ✓ → aquello (ahora) → lo otro.» (ai/inner.js planText): los pasos, uno debajo del otro.
export function planSteps(text) {
  if (!text) return '';
  const parts = text.replace(/\.$/, '').split(' → '); if (parts.length < 2) return row('plan', text.replace(/\.$/, ''));
  const cut = parts[0].lastIndexOf(': '), title = parts[0].slice(0, cut), steps = [parts[0].slice(cut + 2), ...parts.slice(1)];
  return `${title ? row('plan', '', title) : ''}<ol class="steps">${steps.map(s => { const done = / ✓$/.test(s), now = / \(ahora\)$/.test(s); return `<li class="${done ? 'done' : now ? 'now' : ''}">${cap(s.replace(/ (✓|\(ahora\))$/, ''))}${now ? ' <small>ahora</small>' : ''}</li>`; }).join('')}</ol>`;
}

// ---- comida y cosas guardadas ----
const FOOD = { pasto: 'grass', sol: 'flower', hojas: 'leaf', frutos: 'fruit', bayas: 'berry', hongos: 'shroom', semillas: 'seed', nectar: 'flower', algas: 'algae', plancton: 'algae', miel: 'honey', huevos: 'egg', huevas: 'egg', alevines: 'fish', cultivos: 'wheat', sangre: 'blood', carroña: 'bone', bosta: 'leaf' };
const SHORT = { sol: 'Luz del sol', frutos: 'Frutos', nectar: 'Néctar', plancton: 'Plancton', miel: 'Miel', huevos: 'Huevos', huevas: 'Huevos de peces', alevines: 'Alevines', sangre: 'Sangre', hojas: 'Hojas', carroña: 'Carroña', bosta: 'Bosta' };
<<<<<<< db1474b7b07bbe75889b4307d4a03911cfa97b3d
const THINGS = { pea: ['pod'], bean: ['pod', '#a8b060'], carrot: ['carrot'], cabbage: ['cabbage'], squash: ['squash'], vseeds: ['seed', '#b89a6a'], berries: ['berry'], bread: ['bread'], wheat: ['wheat'], meat: ['meat'], fish: ['fish'], dmeat: ['meat', '#8c4a36'], dfish: ['fish', '#c88a48'], ...Object.fromEntries(Object.entries(MEAT_GOODS).map(([k, g]) => [k, ['meat', g.color]])), milk: ['milk'], egg: ['egg'], honey: ['honey'], fat: ['sack', '#e8d8a0'], mead: ['milk', '#e8a83a'], beer: ['milk', '#d8b04a'], oil: ['milk', '#d8c23c'],
  wood: ['log'], stone: ['rock'], iron: ['rock', '#c08a6a'], coal: ['rock', '#4c4c5a'], gold: ['rock', '#f0c040'], coin: ['coin'], obsidian: ['rock', '#6a4c9a'], clay: ['rock', '#8a5a40'], rawpot: ['pot', '#8a6048'], pot: ['pot', '#b86848'], rawbrick: ['brick', '#8a6048'], brick: ['brick', '#a85440'], hide: ['hide'], blubber: ['sack', '#f0d9c4'], bones: ['bone'], uhorn: ['bone', '#f2e2a8'], feather: ['tuft', '#a8c8dc'], wool: ['tuft'], cotton: ['tuft'], seeds: ['seed'], sunseed: ['seed'],
  axe: ['axe'], pick: ['pick'], saxe: ['axe'], spick: ['pick'], ihoe: ['hoe'], hoe: ['hoe'], bhoe: ['hoe'], whoe: ['hoe'], spear: ['spear'], knife: ['knife'], bow: ['bow'], arrow: ['arrow'], net: ['net'], rod: ['rod'], cord: ['cord'], coat: ['coat', '#a8604a'], lamp: ['fire'], basket: ['basket'], chamomile: ['flower'], mint: ['leaf'], aloe: ['leaf'], walnut: ['seed'], coconut: ['fruit', '#b98a5a'], baobab: ['fruit', '#a89a5c'] };
=======
const THINGS = { pea: ['pod'], bean: ['pod', '#a8b060'], carrot: ['carrot'], cabbage: ['cabbage'], squash: ['squash'], vseeds: ['seed', '#b89a6a'], berries: ['berry'], bread: ['bread'], wheat: ['wheat'], meat: ['meat'], fish: ['fish'], dmeat: ['meat', '#8c4a36'], dfish: ['fish', '#c88a48'], milk: ['milk'], egg: ['egg'], honey: ['honey'], fat: ['sack', '#e8d8a0'], mead: ['milk', '#e8a83a'], beer: ['milk', '#d8b04a'], oil: ['milk', '#d8c23c'],
  wood: ['log'], stone: ['rock'], iron: ['rock', '#c08a6a'], coal: ['rock', '#4c4c5a'], gold: ['rock', '#f0c040'], coin: ['coin'], obsidian: ['rock', '#6a4c9a'], clay: ['rock', '#8a5a40'], rawpot: ['pot', '#8a6048'], pot: ['pot', '#b86848'], rawbrick: ['brick', '#8a6048'], brick: ['brick', '#a85440'], hide: ['hide'], blubber: ['sack', '#f0d9c4'], bones: ['bone'], uhorn: ['horn'], feather: ['feather'], wool: ['tuft'], cotton: ['tuft'], seeds: ['seed'], sunseed: ['seed'],
  axe: ['axe'], pick: ['pick'], saxe: ['axe', '#8f867a'], spick: ['pick', '#8f867a'], ihoe: ['hoe'], hoe: ['hoe', '#8f867a'], bhoe: ['hoe', '#e6d6ae'], whoe: ['hoe', '#a8743e'], spear: ['spear'], knife: ['knife'], bow: ['bow'], arrow: ['arrow'], net: ['net'], rod: ['rod'], cord: ['cord'], coat: ['coat', '#a8604a'], lamp: ['fire'], basket: ['basket'], chamomile: ['daisy'], mint: ['leaf'], aloe: ['aloe'], walnut: ['walnut'], coconut: ['coconut'], baobab: ['baobab'],
  cherry: ['cherry'], banana: ['banana'], orange: ['orange'], pitaya: ['pitaya'], tuna: ['tuna'], biznaga: ['biznaga'], date: ['date'], olive: ['olive'], shroom: ['shroom'], glow: ['shroom', '#66e0c0'] };
>>>>>>> origin/main
export const thingIcon = k => cardIcon(...(THINGS[k] ?? (GOODS[k] ? ['fruit', GOODS[k].color] : ['sack'])));
// El dibujo de lo que come: la planta, o el retrato del animal (pics: los de los animales grandes, que arma main.js).
const PIC = { pfish: 'fish', 'piraña': 'piranha' };
export const foodIcon = (k, pics = {}) => (FOOD[k] ? cardIcon(FOOD[k]) : THINGS[k] ? thingIcon(k) : null) ?? pics[k] ?? lifeIcon(PIC[k] ?? k) ?? iconHD(PIC[k] ?? k) ?? (GOODS[k] ? thingIcon(k) : cardIcon('meat'));
// (de un coral, la sardina se lleva los huevos que flotan; no lo muerde)
export const foodName = (k, eater) => k === 'mole' ? 'Topo' : k === 'coral' && eater === 'sardina' ? 'Huevos de coral' : ONLY_YOUNG[eater]?.[k] ? preyLabel(eater, k) : SHORT[k] ?? cap((FOODWEB[k]?.name ?? PRODUCERS[k] ?? GOODS[k]?.name ?? k).toLowerCase());
// Su menú: cada comida una sola vez, con su dibujo; la favorita primero y, debajo del nombre, de quién la aprendió.
// eats: lo que come su especie; t: sus gustos (fav, mom, seen, tried: ai/diet.js y ai/social.js); name: cómo se llama cada cosa.
export function foodMenu(eats, t, pics, name = foodName, has = () => true, note = () => '') {
  const top = (o, n) => Object.entries(o ?? {}).filter(([k, v]) => v >= n && has(k)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  const mom = top(t?.mom, 1), seen = top(t?.seen, 3).filter(k => !mom.includes(k)), tried = Object.keys(t?.tried ?? {}).filter(k => has(k) && !eats.includes(k)), fav = t?.fav && has(t.fav) ? t.fav : null;
  const all = [...new Set([fav, ...mom, ...seen, ...tried, ...eats].filter(Boolean))];
  return { fav, list: all.map(k => [foodIcon(k, pics), name(k), [note(k), k === fav ? 'su favorita' : '', mom.includes(k) ? 'se lo enseñó su madre' : seen.includes(k) ? 'lo copió de otros' : '', tried.includes(k) ? 'la probó y le gustó' : ''].filter(Boolean).join(' · '), k === fav, k]) };
}

// Lo que recuerda (ai/mind.js memorySummary y ai/inner.js mapText): qué dibujo le toca a cada recuerdo.
const REMEMBERS = [[/hongo/, 'shroom'], [/^agua peligrosa|peligros|susto|cazan|vio peligro/, 'danger'], [/agua|toma/, 'water'], [/olor/, 'nose'], [/madriguera|cueva|nido|casa/, 'home'], [/pasto/, 'grass'], [/presa|carne|caz/, 'meat'], [/miel/, 'honey'], [/pez|pesca/, 'fish']];
export const recallIcon = t => REMEMBERS.find(([re]) => re.test(t))?.[1] ?? 'berry';
export const recalls = list => list.map(t => row(recallIcon(t), cap(t))).join('');
// Una lista corta para el resumen: los primeros y cuántos más hay.
export const few = (list, n = 3) => list.length > n + 1 ? `${list.slice(0, n).join(', ')} y ${list.length - n} más` : list.join(', ');
