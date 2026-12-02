import { BIOMES } from '../world/biomes.js';

// Herramientas, agrupadas por categoría. brush = pincel de terreno, zone = granja, build = obra, spawn = criatura.
export const TOOLS = [
  { id: 'move',  label: 'Mover',    color: '#9aa6c7', cat: null },
  { id: 'raise', label: 'Levantar', color: '#7d8c4b', cat: 'terrain', brush: 'raise' },
  { id: 'lower', label: 'Hundir',   color: '#2459a0', cat: 'terrain', brush: 'lower' },
  { id: 'wet',   label: 'Bosque',   color: '#3f8a34', cat: 'terrain', brush: 'wet' },
  { id: 'dry',   label: 'Sequía',   color: '#b9c35b', cat: 'terrain', brush: 'dry' },
  { id: 'farm',  label: 'Granja',   color: '#a0703c', cat: 'build', zone: 'farm' },
  { id: 'fence', label: 'Cerca',    color: '#8a5a2b', cat: 'build', build: 1 },
  { id: 'wall',  label: 'Muro',     color: '#8f939c', cat: 'build', build: 2 },
  { id: 'gate',  label: 'Puerta',   color: '#c58b4a', cat: 'build', build: 3 },
  { id: 'hut',   label: 'Choza',    color: '#d9a441', cat: 'build', build: 4 },
  { id: 'barracks', label: 'Cuartel', color: '#8f939c', cat: 'build', build: 5 },
  { id: 'mill',  label: 'Molino',   color: '#ece6d6', cat: 'build', build: 6 },
  { id: 'smithy', label: 'Herrería', color: '#4a4e57', cat: 'build', build: 7 },
  { id: 'dock', label: 'Muelle', color: '#7a5230', cat: 'build', build: 8 },
  { id: 'pile', label: 'Acopio', color: '#a0703c', cat: 'build', zone: 'pile' },
  { id: 'erase', label: 'Derribar', color: '#ff6b6b', cat: 'build', erase: true },
  { id: 'cow',   label: 'Vaca',     color: '#f4f1ea', cat: 'life', spawn: 'cow' },
  { id: 'wolf',  label: 'Lobo',     color: '#8d9299', cat: 'life', spawn: 'wolf' },
  { id: 'sheep',  label: 'Oveja',   color: '#eeeae0', cat: 'life', spawn: 'sheep' },
  { id: 'chicken', label: 'Gallina', color: '#c8783a', cat: 'life', spawn: 'chicken' },
  { id: 'rabbit', label: 'Conejo',  color: '#b59a7a', cat: 'life', spawn: 'rabbit' },
  { id: 'fox',   label: 'Zorro',    color: '#d9772b', cat: 'life', spawn: 'fox' },
  { id: 'bear',  label: 'Oso',      color: '#6b4a2e', cat: 'life', spawn: 'bear' },
  { id: 'human', label: 'Aldeano',  color: '#c0504d', cat: 'life', spawn: 'human' },
];
export const CATS = [
  { id: 'terrain', label: 'Terreno', brush: true },
  { id: 'build', label: 'Construir', brush: true },
  { id: 'life', label: 'Vida' },
  { id: 'view', label: 'Ver' },
];
// Las 6 del menú radial (clic derecho).
export const RADIAL = ['move', 'raise', 'lower', 'fence', 'cow', 'human'];

import { iconURL } from './icons.js';

const art = (t, icons) => icons?.[t.spawn] ?? iconURL(t.id);
const tile = (t, icons, lock) => `<button class="tile${lock ? ' locked' : ''}" data-t="${t.id}" aria-pressed="false" title="${lock ? `${t.label}: se desbloquea con ${lock}` : t.label}"><img src="${art(t, icons)}" alt=""><span>${t.label}</span></button>`;
const TAB_ICON = { terrain: 'raise', build: 'fence', life: null, view: 'view' };
const TAB_TITLE = { terrain: 'Terreno: moldear el mundo', build: 'Construir: granjas, chozas, cercas, muros y más', life: 'Vida: animales salvajes, ganado y aldeanos', view: 'Ver: mapa y leyenda' };

// Barra inferior con pestañas: control (mover, pausa, velocidad) a la izquierda y fichas de la pestaña abierta.
// ui = { onPick(tool), icons, brushValue(), onBrush(v), speeds, speed, onSpeed(s), viewButtons }
export function buildPanel(el, ui) {
  let tab = 'terrain', tool = TOOLS[0], speed = ui.speed, lastSpeed = speed || 1;
  el.innerHTML = `<div class="tabs" role="tablist">${CATS.map(c => `<button class="tab" role="tab" data-c="${c.id}" title="${c.label}"><img src="${
    TAB_ICON[c.id] ? iconURL(TAB_ICON[c.id]) : ui.icons.cow}" alt="">${c.label}</button>`).join('')}</div>
    <div class="banner" id="banner"></div>
    <div class="body">
      <div class="blk ctl">
        <button class="tile big" data-t="move" aria-pressed="true" title="Mover y seleccionar"><img src="${iconURL('move')}" alt=""><span>Mover</span></button>
        <div class="stack">
          <button class="tile" id="pauseBtn" title="Pausa (espacio)"><img alt=""><span></span></button>
          <button class="tile" id="speedBtn" title="Velocidad (1, 2, 3)"><img src="${iconURL('speed')}" alt=""><span></span></button>
        </div>
      </div>
      <div class="blk tiles" id="tiles"></div>
      <div class="blk extra" id="extra"></div>
    </div>`;
  const $ = s => el.querySelector(s);
  const syncSpeed = () => {
    $('#pauseBtn img').src = iconURL(speed ? 'pause' : 'play');
    $('#pauseBtn span').textContent = speed ? 'Pausa' : 'Seguir';
    $('#pauseBtn').setAttribute('aria-pressed', speed === 0);
    $('#speedBtn span').textContent = `x${speed || lastSpeed}`;
    $('#speedBtn').dataset.fast = (speed || lastSpeed) > 1;
  };
  const setSpeed = s => { speed = s; if (s) lastSpeed = s; ui.onSpeed(s); syncSpeed(); };
  $('#pauseBtn').onclick = () => setSpeed(speed ? 0 : lastSpeed);
  $('#speedBtn').onclick = () => { const i = ui.speeds.indexOf(speed || lastSpeed), next = ui.speeds.filter(v => v)[i % (ui.speeds.length - 1)]; setSpeed(next); };
  const sync = () => {
    el.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool.id));
    el.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-selected', b.dataset.c === tab));
  };
  const openTab = id => {
    tab = id;
    const cat = CATS.find(c => c.id === id);
    if (id === 'view') {
      $('#tiles').innerHTML = ui.viewButtons.map(v => `<button class="tile" data-v="${v.id}" title="${v.label}"><img src="${iconURL(v.icon)}" alt=""><span>${v.label}</span></button>`).join('');
      $('#extra').innerHTML = `<div class="legend">${BIOMES.map(b => `<span><i style="background:${b.color}"></i>${b.name}</span>`).join('')}</div>`;
    } else {
      $('#tiles').innerHTML = TOOLS.filter(t => t.cat === id).map(t => tile(t, ui.icons, ui.lockOf?.(t.id))).join('');
      $('#extra').innerHTML = cat.brush ? `<label class="slider"><span>Pincel <b id="brushv">${ui.brushValue()}</b></span><input type="range" id="brush" min="1" max="10" value="${ui.brushValue()}"></label>` : '';
      $('#brush')?.addEventListener('input', e => { ui.onBrush(+e.target.value); $('#brushv').textContent = e.target.value; });
    }
    const b = $('#banner');                                  // título de la pestaña, se desvanece
    b.textContent = TAB_TITLE[id]; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    sync();
  };
  const pick = id => {
    const lock = ui.lockOf?.(id);
    if (lock) { ui.onLocked?.(TOOLS.find(t => t.id === id), lock); return; }
    tool = TOOLS.find(t => t.id === id); ui.onPick(tool); if (tool.cat && tool.cat !== tab) openTab(tool.cat); sync(); };
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.t) pick(b.dataset.t);
    else if (b.dataset.c) openTab(b.dataset.c);
    else if (b.dataset.v) ui.viewButtons.find(v => v.id === b.dataset.v).onClick();
  });
  openTab(tab); syncSpeed();
  return { pick, setSpeed, get speed() { return speed; }, refresh() { if (tab !== 'view') openTab(tab); } };
}

// Menú radial alrededor del cursor. Devuelve { open(x, y, target), close(), isOpen }.
export function buildRadial(el, ui) {
  let target = null;
  const close = () => { el.hidden = true; el.innerHTML = ''; };
  const open = (x, y, entityLabel) => {
    target = entityLabel;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const R = 78;
    el.innerHTML = `<div class="hub glass">${entityLabel ? `<button class="btn" data-v="inspect" style="padding:2px;font-size:11px;min-height:0">Ver ficha</button>` : 'Esc<br>cierra'}</div>`
      + RADIAL.map((id, k) => {
        const t = TOOLS.find(q => q.id === id), a = -Math.PI / 2 + k * 2 * Math.PI / RADIAL.length;
        return `<button class="btn opt" data-t="${id}" style="left:${Math.cos(a) * R}px;top:${Math.sin(a) * R}px;animation-delay:${k * 18}ms"><img src="${art(t, ui.icons)}" alt="">${t.label}<kbd>${k + 1}</kbd></button>`;
      }).join('');
    el.hidden = false;
  };
  el.addEventListener('pointerdown', e => e.stopPropagation());
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.t) ui.onPick(b.dataset.t);
    else if (b.dataset.v === 'inspect') ui.onInspect(target);
    close();
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  return { open, close, get isOpen() { return !el.hidden; }, key(n) { const id = RADIAL[n - 1]; if (id) { ui.onPick(id); close(); } } };
}
