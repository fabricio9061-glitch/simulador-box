// «Qué come» (v524): todas las comidas juntas, apretadas y sin huecos (ui/chip-rows.js), con la favorita primero. Abajo, aparte, lo que come solo a
// veces, y en un renglón lo que aprendió de otros.
import { FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';
import { head, row } from './card-bits.js?v=950';
import { chipRows } from './chip-rows.js?v=950';
import { trimIcon } from './trim-icon.js?v=950';

// Lo que come solo de cría (world/croc-kids.js) y a quién ataca solo cuando el hambre le aprieta (ai/senses.js: una persona, otro cazador).
const AS_KID = { caiman: new Set('tadpole cricket hopper caterpillar beetle dragonfly fly'.split(' ')) };
const LAST = { seaotter: new Set(['lenguado']), octopus: new Set(['octopus']) };   // las criaturas chicas que comen eso solo si falta lo demás
const HUNGRY = 'si pasa hambre', KID = 'solo de cría', FAV = 'su favorita';
const RARE = [[HUNGRY, 'Si pasa hambre:'], [KID, 'Solo de cría:']];
export function foodNote(id, k) {
  if (AS_KID[id]?.has(k)) return KID;
  if (LAST[id]?.has(k)) return HUNGRY;
  const S = SPECIES[id];
  return S?.diet === 'meat' && (S.hungryPrey?.includes(k) || SPECIES[k] && (FOODWEB[k]?.level ?? 0) >= 3 && S.prey?.includes(k)) ? HUNGRY : '';
}

// list: la de foodMenu ([dibujo, nombre, notas, si es la favorita, qué es]).
export function foodGroups(list) {
  const F = list.map(([icon, name, notes, fav]) => ({ icon: trimIcon(icon), name, fav, notes: notes ? notes.split(' · ') : [] }));
  const when = f => f.fav ? null : RARE.find(([n]) => f.notes.includes(n))?.[0] ?? null, tags = (L, lead) => chipRows(L.map(f => [f.icon, f.name, '', f.fav]), lead);
  const learnt = F.flatMap(f => f.notes.filter(n => n !== FAV && n !== HUNGRY && n !== KID).map(n => row(f.icon, n, f.name)));
  return tags(F.filter(f => !when(f)))
    + RARE.map(([n, title]) => { const L = F.filter(f => when(f) === n); return L.length ? tags(L, title) : ''; }).join('')
    + (learnt.length ? head('Aprendió') + learnt.join('') : '');
}
