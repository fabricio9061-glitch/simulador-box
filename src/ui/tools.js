import { BIOMES } from '../world/biomes.js';

// Herramientas de la barra inferior. brush = tipo de pincel del terreno (null = mover cámara).
export const TOOLS = [
  { id: 'move',  label: 'Mover',    color: '#9aa6c7', brush: null },
  { id: 'raise', label: 'Levantar', color: '#7d8c4b', brush: 'raise' },
  { id: 'lower', label: 'Hundir',   color: '#2459a0', brush: 'lower' },
  { id: 'wet',   label: 'Bosque',   color: '#3f8a34', brush: 'wet' },
  { id: 'dry',   label: 'Sequía',   color: '#b9c35b', brush: 'dry' },
  { id: 'farm',  label: 'Granja',   color: '#a0703c', zone: 'farm' },
  { id: 'fence', label: 'Cerca',    color: '#8a5a2b', build: 1 },
  { id: 'wall',  label: 'Muro',     color: '#8f939c', build: 2 },
  { id: 'gate',  label: 'Puerta',   color: '#c58b4a', build: 3 },
  { id: 'erase', label: 'Derribar', color: '#d65a4a', erase: true },
  { id: 'cow',   label: 'Vaca',     color: '#f4f1ea', spawn: 'cow' },
  { id: 'wolf',  label: 'Lobo',     color: '#8d9299', spawn: 'wolf' },
  { id: 'human', label: 'Aldeano',  color: '#c0504d', spawn: 'human' },
];

export function buildToolbar(el, onPick) {
  el.innerHTML = TOOLS.map((t, i) =>
    `<button class="tool" data-t="${t.id}" aria-pressed="${i === 0}"><span class="sw" style="background:${t.color}"></span>${t.label}</button>`).join('');
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    onPick(TOOLS.find(t => t.id === b.dataset.t));
  });
}

export function buildLegend(el) {
  el.innerHTML = BIOMES.map(b => `<span><i style="background:${b.color}"></i>${b.name}</span>`).join('');
}

export function buildSpeed(el, speeds, current, onPick) {
  const label = s => (s === 0 ? 'Pausa' : `x${s}`);
  el.innerHTML = speeds.map(s => `<button data-s="${s}" aria-pressed="${s === current}">${label(s)}</button>`).join('');
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    onPick(+b.dataset.s);
  });
}
