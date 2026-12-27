// El mar helado: el bioma de los osos polares, las focas y los pingüinos. Es agua de mar, no tierra: map.bio sigue diciendo si es hondo o bajito
// (peces, barcos y ballenas no notan la diferencia) y la región va marcada en map.painted, como el desierto o la nieve. Una isla nueva trae uno
// pegado a la costa nevada, y con el pincel Mar helado se pone en cualquier parte del mar. Cómo es uno de verdad (la banquisa), y qué se tomó:
// · El mar se congela en placas chatas de nieve y hielo que flotan sueltas, con canales de agua negra en el medio. Las empuja el viento y se
//   vuelven a congelar: acá, cada placa crece de a poco hasta su tamaño. Entre las placas flotan pedacitos (los pinta water.js).
// · Es más chato y más blando que un iceberg, que es hielo de la tierra y está casi todo hundido. Los dos son piso (icebergs.js).
// · Es la casa de las focas y los osos polares: las focas descansan y crían arriba, y el oso camina de placa en placa. Van y vienen cuando
//   quieren: nadie está atado a este mar. Los pingüinos anidan en tierra, así que lo usan para descansar y salvarse de las orcas.
// · Donde se junta el hielo hay más comida: ahí hay más peces (coldFish, en pond-life.js).
import { B, FIRST_LAND } from './biomes.js';
import { fbm, valueNoise } from './noise.js';

export const icyTile = (map, i) => (map.painted?.[i] === B.icesea || map.painted?.[i] === B.iceisle) && map.bio[i] < FIRST_LAND;
export const icyAt = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X; return grid.inside(X, Y) && icyTile(grid.map, i) && !!grid.lakes?.[grid.lakeId?.[i]]?.sea; };

const REACH = 17, AROUND = 9, EDGE = 5;                                               // hasta dónde se mete en el mar desde la costa nevada, y a cuánto del borde del mapa se corta
// Dónde va el de una isla nueva: el mar que toca la costa nevada. Si la nieve no llega al mar, el que le quede más cerca.
export function placeIceSea(map) {
  const { W, H, bio, seed, painted: p } = map, N = W * H; if (!p) return;
  const sea = new Uint8Array(N), next = i => [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W].filter(j => j >= 0 && j < N);
  let ring = []; for (let i = 0; i < N; i++) if (bio[i] < FIRST_LAND && (i < W || i >= N - W || i % W === 0 || i % W === W - 1)) { sea[i] = 1; ring.push(i); }
  while (ring.length) { const q = []; for (const i of ring) for (const j of next(i)) if (!sea[j] && bio[j] < FIRST_LAND) { sea[j] = 1; q.push(j); } ring = q; }   // el mar es el agua que llega al borde del mapa
  const snow = []; for (let i = 0; i < N; i++) if (p[i] === B.frost && bio[i] >= FIRST_LAND) snow.push(i);
  if (!snow.length && !p.includes(B.iceisle)) return;
  const inner = i => Math.min(i % W, (i / W) | 0, W - 1 - i % W, H - 1 - ((i / W) | 0)) >= EDGE + 2;
  const isle = []; for (let i = 0; i < N; i++) if (p[i] === B.iceisle) for (const j of next(i)) if (sea[j] && p[j] !== B.iceisle) isle.push(j);
  let from = isle; if (!isle.length) for (const i of snow) for (const j of next(i)) if (sea[j] && inner(j)) from.push(j);
  if (from.length < 6) {
    const cx = snow.reduce((s, i) => s + i % W, 0) / snow.length, cy = snow.reduce((s, i) => s + ((i / W) | 0), 0) / snow.length; let best = -1, bd = 1e9;
    for (let i = 0; i < N; i++) if (sea[i] && inner(i)) { const d = Math.hypot(i % W - cx, ((i / W) | 0) - cy); if (d < bd) { bd = d; best = i; } }
    if (best < 0) return; from = [best];
  }
  const d = new Uint8Array(N).fill(255), far = Math.round((isle.length ? AROUND : REACH) * Math.sqrt(W / 160));   // con isla de hielo, el mar helado la rodea a ella
  ring = [...new Set(from)]; for (const i of ring) d[i] = 0;
  for (let k = 1; k <= far + 5; k++) { const q = []; for (const i of ring) for (const j of next(i)) if (sea[j] && d[j] === 255) { d[j] = k; q.push(j); } ring = q; }
  for (let i = 0; i < N; i++) if (d[i] < 255 && !p[i]) {
    const x = i % W, y = (i / W) | 0, n = (fbm(x * 0.09, y * 0.09, seed + 996, 3) - 0.5) * 16 + (valueNoise(x / 2.3, y / 2.3, seed + 997) - 0.5) * 4, rim = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (d[i] < far + n - 2 && rim > EDGE + n * 0.2) p[i] = B.icesea;
  }
}
