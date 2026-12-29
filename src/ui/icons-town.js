// Íconos de lo que se construye: el mismo dibujo que se ve en el mapa, a la mitad, para la ficha de cada edificio y para la pestaña
// Construir. Si un edificio se redibuja, su ícono cambia solo.
<<<<<<< Updated upstream
import { buildingFrame, hallFrame, houseFrame } from '../render/houses.js?v=592';
import { tombFrame } from '../render/tombs.js?v=592';
import { campFrame, pierFrame, pileFrame, plazaFrame, firePitFrame, wellFrame } from '../render/yard.js?v=592';
import { iglooArt, cacheArt } from '../render/ice-camp.js?v=592';
import { wallArt } from '../render/walls.js?v=592';
import { framed } from '../render/build-kit.js?v=592';
import { half } from '../render/plants.js?v=592';
import { fitIcon } from './icons-hd.js?v=592';
=======
import { buildingFrame, hallFrame, houseFrame } from '../render/houses.js?v=591';
import { tombFrame } from '../render/tombs.js?v=591';
import { campFrame, pierFrame, pileFrame, plazaFrame, firePitFrame, wellFrame } from '../render/yard.js?v=591';
import { iglooArt, cacheArt } from '../render/ice-camp.js?v=591';
import { bridgeFrame } from '../render/bridge.js?v=591';
import { wallArt } from '../render/walls.js?v=591';
import { framed } from '../render/build-kit.js?v=591';
import { half } from '../render/plants.js?v=591';
import { fitIcon } from './icons-hd.js?v=591';
>>>>>>> Stashed changes

function stack(w, h, ...parts) {                                            // varios dibujos en un mismo lienzo
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); for (const [img, X, Y] of parts) x.drawImage(img, X, Y);
  return c;
}
// Tres casillas seguidas de cerca, empalizada o muro (la puerta va en el medio de su cerca).
function row(kind, side = kind) {
  const grid = { w: 5, built: new Uint8Array(15), plan: new Uint8Array(15), inside: (x, y) => x >= 0 && y >= 0 && x < 5 && y < 3 };
  grid.built.set([side, kind, side], 6);
  return stack(54, 46, ...[side, kind, side].map((k, i) => [wallArt(grid, 6 + i, k), i * 16, 0]));
}
const small = c => half(framed(c));
const ART = {
  hut: () => small(houseFrame(1)), hut2: () => small(houseFrame(2)), hut3: () => small(houseFrame(3)), hut3b: () => small(houseFrame('3b')),
  hall: color => small(hallFrame(color)), camp: () => small(campFrame(0)), well: () => small(wellFrame()), memorial: () => framed(tombFrame({ rite: 'bury', seed: 1 })),
  igloo: () => iglooArt(1, false), iglooHalf: () => iglooArt(0.5, false), cache: () => framed(cacheArt(() => 8)), pile: () => framed(pileFrame(2, 2, 1)), stash: () => ART.pile(),
  plaza: () => half(stack(80, 80, [plazaFrame(), 0, 0], [firePitFrame(true, 0), 24, 18])),
  dock: () => { const p = pierFrame('E', 1); return stack(p.c.width, p.c.height, [p.u, 0, 0], [p.c, 0, 0]); },
  bridge: () => { const p = bridgeFrame(true, 2); return stack(p.c.width, p.c.height, [p.u, 0, 0], [p.c, 0, 0]); },
  fence: () => row(1), palisade: () => row(11), wall: () => row(2), gate: () => row(3, 1),
};
for (const k of ['storage', 'granary', 'barracks', 'mill', 'smithy', 'healer', 'apiary', 'tavern', 'press', 'lookout']) ART[k] = color => small(buildingFrame(k, color));

export const townCanvas = (id, color) => ART[id](color);
const urls = new Map();
// color: el de la aldea, para la bandera del castillo y del cuartel.
export function townIcon(id, color) {
  if (!ART[id]) return null;
  const key = id + (color ?? '');
  if (!urls.has(key)) urls.set(key, fitIcon(ART[id](color)));
  return urls.get(key);
}
