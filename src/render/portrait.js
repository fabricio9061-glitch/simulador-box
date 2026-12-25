// El retrato de las criaturas chicas para el menú, la ficha y los contadores: es su mismo cuerpo del mapa, quieto.
// Así un ícono nunca queda distinto del animal que se ve en la isla. (Los animales grandes: beastFrame de beasts.js.)
import { critterRig } from './critter-rig.js?v=245';

// cómo posa cada una (los datos que su dibujo lee de la criatura)
const POSE = {
  jaguar: { s: 'idle' }, anteater: { s: 'idle' }, monkey: { s: 'idle' }, caiman: { s: 'idle' }, tortoise: { s: 'idle' },
};
const kept = new Map();
export function portrait(id) {
  const p = POSE[id];
  if (!p) return null;
  if (!kept.has(id)) {
    const c = { k: id, x: 5, y: 5, z: 0, ph: 0.3, face: 1, sex: 'M', vf: 1, sz: 1, t: 0, p: 0.5, ...p };
    let r;
    for (let i = 0; i < 40; i++) r = critterRig(c, 5, 5, c.z, 1000 + i * 33, { fps: 60, tick: 0, night: false });   // un segundo, para que el cuerpo se acomode
    kept.set(id, r.img);
  }
  return kept.get(id);
}
