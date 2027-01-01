// Cómo acusa un golpe cada cuerpo chico (el gesto general está en gestures.js: takeBlow). Cada uno se defiende como el de verdad, con las posturas que su cuerpo ya
// sabe hacer: la tortuga terrestre se mete en el caparazón, el erizo se hace una bola, el escorpión levanta la cola, el cangrejo las pinzas, el camaleón se infla y abre
// la boca, el pingüino grita y aletea, y las aves que están paradas abren las alas. Se le presta el estado solo mientras se dibuja: no cambia lo que piensa ni lo que hace.
// Los de patas con articulaciones (JOINTED) lo hacen con el cuerpo entero, en body.js.
export const JOINTED = new Set(['monkey', 'duck', 'frog', 'turtle', 'tortoise']);
export const ROOTED = new Set(['coral', 'clam', 'urchin', 'stranded', 'dragon', 'kraken']);   // los que no se mueven del lugar
// Está metido en su hueco o en su nido: ahí el dibujo no se corre.
export const inside = c => !!c.sit || c.s === 'nest' || c.s === 'den' || c.s === 'pup' || c.s === 'hib' || c.k === 'mole' && (c.s === 'up' || c.s === 'eat' || c.s === 'dig') || c.k === 'tortoise' && c.s === 'shell';

const calm = c => !c.aloft && !c.dead && !inside(c);
const WAY = {
  tortoise: (c, h) => (h.k > 0.35 && c.s !== 'flip' && c.s !== 'carried' ? { s: 'shell', t: 999 } : null),
  hedgehog: (c, h) => (h.k > 0.3 && c.s !== 'curl' ? { s: 'curl', t: 999, huff: c._now } : null),
  chameleon: c => (c.s === 'up' || c.s === 'down' ? null : { s: 'display' }),
  lizard: c => (c.s === 'up' || c.s === 'down' ? null : { s: 'duel' }),
  scorpion: c => (c.s === 'under' ? null : { s: 'rear' }),
  crab: () => ({ s: 'chase' }),
  penguin: (c, h, tick) => ({ squawk: tick + 9, slide: 0, ...(c.s === 'sleep' || c.s === 'feed' ? { s: 'walk' } : null) }),
  axolotl: c => (c.s === 'flee' ? null : { s: 'swim' }),                    // da un coletazo
  octopus: (c, h) => (c.s === 'leap' || c.s === 'flee' ? null : { s: h.u < 4 ? 'still' : 'leap' }),   // junta los brazos de golpe y después los abre
  duck: c => (c.flock || c.s === 'fly' || c.s === 'under' ? null : { spo: c.spo ?? { st: 'hurt' }, ...(c.s === 'sleep' || c.s === 'rest' || c.s === 'dabble' ? { s: 'walk' } : null) }),
  heron: (c, h) => (h.k > 0.6 && c.s !== 'roost' ? { s: 'fly' } : null),
  owl: (c, h) => (h.k > 0.4 && (c.s === 'perch' || c.s === 'eat' || c.s === 'roost') ? { s: 'swoop' } : null),   // las garras para adelante
  eagle: (c, h) => (c.s === 'eat' ? { spo: { hit: 1 } } : null), vulture: c => (c.s === 'eat' || c.s === 'wait' || c.s === 'down' ? { spo: { hit: 1 } } : null),
  parrot: (c, h) => (h.k > 0.4 ? { s: 'flee' } : null), fairy: (c, h) => (h.k > 0.4 ? { s: 'fly' } : null), toucan: (c, h) => (h.k > 0.4 ? { s: 'flee' } : null),
};
// Le presta la postura y devuelve cómo sacársela. null: nada que prestar.
export function flinch(c, hurt, tick) {
  const p = hurt && hurt.u < 8 && hurt.k > 0.1 && calm(c) ? WAY[c.k]?.(c, hurt, tick) : null; if (!p) return null;
  const was = Object.keys(p).map(k => [k, k in c, c[k]]); Object.assign(c, p);
  return () => { for (const [k, had, v] of was) if (had) c[k] = v; else delete c[k]; };
}
