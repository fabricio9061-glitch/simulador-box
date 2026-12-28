// «Qué come», en orden (v505): cada comida con las de su clase, en dos columnas parejas. Primero va el grupo de la favorita, y después los demás
// en el orden en que esa especie los come más (el de su lista en data/foodweb.js). Lo que come solo a veces lleva una nota y va al final de su grupo.
import { FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';
import { chipGrid, head } from './card-bits.js?v=505';
import { trimIcon } from './trim-icon.js?v=505';

const set = t => new Set(t.split(' '));
const KINDS = [
  ['Plantas', set('pasto hojas frutos bayas semillas nectar algas plancton cultivos')],
  ['Además', set('huevos miel carroña sangre sol')],
  ['Aves', set('chicken duck heron parrot toucan owl swallow eagle vulture penguin')],
  ['Del agua', set('krill urchin clam coral crab octopus seal seaotter whale shark orca turtle tadpole alevines huevas')],
  ['Bichos', set('scorpion spider worm isoca torito nymph maggot')],
];
const LAST = 'Además';
// De qué clase es esa comida.
export const kindOf = k => KINDS.find(([, s]) => s.has(k))?.[0] ?? (FOODWEB[k]?.kind === 'pfish' ? 'Del agua' : FOODWEB[k]?.bug ? 'Bichos' : FOODWEB[k] ? 'Animales' : 'Plantas');

// Lo que come solo de cría (world/croc-kids.js) y a quién ataca solo cuando el hambre le aprieta (ai/senses.js: una persona, otro cazador).
const AS_KID = { caiman: set('tadpole cricket hopper caterpillar beetle dragonfly fly') };
const DESPERATE = 'si pasa hambre';
export function foodNote(id, k) {
  if (AS_KID[id]?.has(k)) return 'solo de cría';
  const S = SPECIES[id];
  return S?.diet === 'meat' && (S.hungryPrey?.includes(k) || SPECIES[k] && (FOODWEB[k]?.level ?? 0) >= 3 && S.prey?.includes(k)) ? DESPERATE : '';
}

// list: la de foodMenu ([dibujo, nombre, nota, si es la favorita, qué es]). Con cuatro comidas o menos no hacen falta los títulos.
export function foodGroups(list) {
  list = list.map(([icon, ...f]) => [trimIcon(icon), ...f]);
  if (list.length <= 4) return chipGrid(list);
  const by = new Map();
  for (const f of list) { const k = kindOf(f[4]); if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
  const rare = f => f[2]?.startsWith(DESPERATE) || f[2]?.startsWith('solo de') ? 1 : 0;
  return [...by].sort((a, b) => (a[0] === LAST) - (b[0] === LAST)).map(([k, L]) => `<div class="dgrp">${head(k)}${chipGrid([...L].sort((a, b) => rare(a) - rare(b)))}</div>`).join('');
}
