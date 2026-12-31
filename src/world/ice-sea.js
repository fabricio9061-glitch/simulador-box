// El agua helada: la que rodea a la isla de hielo (ice-isle.js), y el mar helado de las partidas viejas. Es agua de mar, no tierra: map.bio sigue
// diciendo si es hondo o bajito (peces, barcos y ballenas no notan la diferencia).
// · El mar helado, con placas chatas que flotan sueltas y agua gris con pedacitos (water.js), era un bioma con su pincel (v393) y venía en cada isla
//   nueva. El dueño quiso solo la isla de hielo: desde la v847 no tiene pincel ni viene en las islas nuevas. En una partida guardada que ya lo
//   tenía sigue igual, marcado en map.painted con B.icesea.
// · Alrededor de la isla de hielo el mar se ve como cualquier otro, sin placas, pero es igual de frío y de rico: el hielo que se derrite lo abona, y
//   ahí se juntan las algas, el krill y los peces. De eso viven las focas, los pingüinos y los osos polares, que descansan arriba de la isla.
import { B, FIRST_LAND } from './biomes.js';

const AROUND = 9;                                                                     // hasta cuántas casillas de la isla de hielo llega el agua fría (en el mapa mediano)
let last = null;
// Se rehace cuando cambia el terreno. frozen: ¿este mundo trae mar helado? near: el agua fría de alrededor de la isla, si no lo trae.
function look(map) {
  const v = map.version ?? 0; if (last?.map === map && last.v === v && last.p === map.painted) return last;
  const { W, H, bio, painted: p } = map, N = W * H, frozen = !!p?.includes(B.icesea); let near = null;
  if (p && !frozen && p.includes(B.iceisle)) {
    near = new Uint8Array(N); let ring = []; for (let i = 0; i < N; i++) if (p[i] === B.iceisle) ring.push(i);
    for (let k = Math.round(AROUND * Math.sqrt(W / 160)) - 1; k > 0 && ring.length; k--) {
      const q = []; for (const i of ring) for (const j of [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !near[j] && p[j] !== B.iceisle && bio[j] < FIRST_LAND) { near[j] = 1; q.push(j); }
      ring = q;
    }
  }
  return (last = { map, v, p, frozen, near });
}
export const seaFrozen = map => look(map).frozen;
// ¿Es mar helado, con placas? Solo en partidas viejas.
export const frozenTile = (map, i) => (map.painted?.[i] === B.icesea || map.painted?.[i] === B.iceisle) && map.bio[i] < FIRST_LAND && look(map).frozen;
// ¿Es agua helada? El mar helado, o el mar que rodea a la isla de hielo.
export const icyTile = (map, i) => map.bio[i] < FIRST_LAND && (map.painted?.[i] === B.icesea || map.painted?.[i] === B.iceisle || !!look(map).near?.[i]);
export const icyAt = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X; return grid.inside(X, Y) && icyTile(grid.map, i) && !!grid.lakes?.[grid.lakeId?.[i]]?.sea; };
