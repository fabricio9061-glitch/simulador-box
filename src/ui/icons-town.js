// Íconos de lo que se construye: el mismo dibujo que se ve en el mapa, a la mitad, para la ficha de cada edificio y para la pestaña
// Construir. Si un edificio se redibuja, su ícono cambia solo.
import { buildingFrame, hallFrame, houseFrame } from '../render/houses.js?v=953';
import { altarFrame, shrineView, templeFrame } from '../render/shrine.js?v=953';
import { godById } from '../world/faith.js?v=953';
import { tombFrame } from '../render/tombs.js?v=953';
import { campFrame, pierFrame, pileFrame, plazaFrame, firePitFrame, wellFrame } from '../render/yard.js?v=953';
import { packIcon, riseIcon } from '../render/race-start.js?v=953';
import { townPic } from '../render/race-town.js?v=953';
import { alienIcon } from '../render/alien-camp.js?v=953';
import { elfIcon } from '../render/elf-grove.js?v=953';
import { neanderIcon } from '../render/neander-camp.js?v=953';
import { orcIcon } from '../render/orc-camp.js?v=953';
import { dwarfIcon } from '../render/dwarf-camp.js?v=953';
import { iglooArt, cacheArt, lampArt, umiakPic } from '../render/ice-camp.js?v=953';
import { bridgeFrame } from '../render/bridge.js?v=953';
import { wallArt } from '../render/walls.js?v=953';
import { STEPS, troughArt } from '../render/troughs.js';
import { framed } from '../render/build-kit.js?v=953';
import { half } from '../render/plants.js?v=953';
import { fitIcon } from './icons-hd.js?v=953';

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
// Un pedazo de agua entre dos orillas de pasto: sin esto, el puente de costado parece una cerca.
function brook(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), px = (col, X, Y, W, H = 1) => { x.fillStyle = col; x.fillRect(X, Y, W, H); };
  for (let y = 1; y < h - 1; y++) {
    const e = 6 + Math.round(Math.sin(y * 0.55) * 1.5), a = Math.max(0, 3 - y, y - h + 4);
    px('#6f9f45', a, y, w - a * 2); px('#dcc48a', e - 1, y, w - e * 2 + 2); px('#3d86b8', e, y, w - e * 2);
  }
  for (const [X, Y, L] of [[11, 3, 6], [24, 6, 5], [15, h - 4, 7], [27, h - 6, 4]]) px('#8cc7e4', X, Y, L);
  return c;
}
// El bebedero o el comedero, recortado de su casilla.
export const troughPic = (kind, n, grain = false) => stack(22, 20, [troughArt(kind, n, grain, 0, 22, 46, 3, 30), 0, -27]);
const small = c => half(framed(c));
const bridgePic = race => { const p = bridgeFrame(true, 2, race), W = p.c.width, H = p.c.height + 4; return stack(W, H, [brook(W, H), 0, 0], [p.u, 0, 0], [p.c, 0, 0]); };
const ART = {
  hut: () => small(houseFrame(1)), hut2: () => small(houseFrame(2)), hut3: () => small(houseFrame(3)), hut3b: () => small(houseFrame('3b')),
  hall: color => small(hallFrame(color)), castle: color => small(hallFrame(color)), camp: () => small(campFrame(0)), well: () => small(wellFrame()), shrine: () => half(altarFrame({ lv: 2, parts: 0, god: 'harvest', race: 'human', gifts: ['bread'] })), temple: () => small(templeFrame({ lv: 3, god: 'harvest', race: 'human', gifts: [] })), memorial: () => framed(tombFrame({ rite: 'bury', seed: 1 })), neaTomb: gifts => framed(tombFrame({ rite: 'bury', seed: 1, nea: 1, gifts })),
  dwarfTower: () => townPic('dwarf', 'lookout'), dwarfGuard: () => townPic('dwarf', 'guard'), dwarfMarket: () => townPic('dwarf', 'market'), dwarfBridge: () => bridgePic('dwarf'),
  orcTower: () => townPic('orc', 'lookout'), orcGuard: () => townPic('orc', 'guard'), orcShop: () => townPic('orc', 'shop'), orcMarket: () => townPic('orc', 'market'), orcBridge: () => bridgePic('orc'),
  elfTower: () => townPic('elf', 'lookout'), elfGuard: () => townPic('elf', 'guard'), elfShop: () => townPic('elf', 'shop'), elfMarket: () => townPic('elf', 'market'), elfBridge: () => bridgePic('elf'),
  alienTower: () => townPic('alien', 'lookout'), alienGuard: () => townPic('alien', 'guard'), alienShop: () => townPic('alien', 'shop'), alienMarket: () => townPic('alien', 'market'), alienBridge: () => bridgePic('alien'),
  elfHome: () => elfIcon('home'), elfHalf: () => elfIcon('half'), elfHeart: () => elfIcon('heart'), elfHerbs: () => elfIcon('herbs'), elfGlade: () => elfIcon('glade'), elfHigh: () => elfIcon('bighome'), elfSpring: () => elfIcon('spring'), elfCanopy: () => elfIcon('grove1'), elfSacred: () => elfIcon('sacred'),
  pack_neander: () => packIcon('neander'), start_neander: () => riseIcon('neander'), neaHearth: () => neanderIcon('hearth'), neaShelter: () => neanderIcon('shelter'), neaHalf: () => neanderIcon('half'),
  pack_human: () => packIcon('human'), pack_orc: () => packIcon('orc'), pack_dwarf: () => packIcon('dwarf'), pack_elf: () => packIcon('elf'), pack_alien: () => packIcon('alien'),
  start_orc: () => riseIcon('orc'), start_dwarf: () => riseIcon('dwarf'), start_elf: () => riseIcon('elf'), start_alien: () => riseIcon('alien'),
  orcBig: () => orcIcon('bigtent'), orcSmoker: () => orcIcon('smoker'), orcHall: () => orcIcon('horde1'), orcWheels: () => orcIcon('horde2'), orcCity: () => orcIcon('horde'),
  orcTent: () => orcIcon('tent'), orcHalf: () => orcIcon('half'), orcTotem: () => orcIcon('totem'), orcPit: () => orcIcon('pit'), orcRing: () => orcIcon('ring'), orcLoad: () => orcIcon('load'),
  dwarfHome: () => dwarfIcon('home'), dwarfDeep: () => dwarfIcon('yard'), dwarfCity: () => dwarfIcon('city'), dwarfCarved: () => dwarfIcon('bighome'), dwarfForge2: () => dwarfIcon('bigforge'), dwarfHalf: () => dwarfIcon('half'), dwarfGate: () => dwarfIcon('gate'), cellar: () => dwarfIcon('cellar'), forge: () => dwarfIcon('forge'), stele: () => dwarfIcon('stele'),
  pod: () => alienIcon('pod'), podHalf: () => alienIcon('half'), dome: () => alienIcon('dome'), antenna: () => alienIcon('antenna'), cradle: () => alienIcon('cradle'), podBig: () => alienIcon('bigpod'), scope: () => alienIcon('scope'), alienSpire: () => alienIcon('spire1'), alienCity: () => alienIcon('skycity'), capsule: () => alienIcon('capsule'),
  skinBoat: () => half(framed(umiakPic(7))), fatLamp: () => lampArt(),
  igloo: () => iglooArt(1, false), iglooHalf: () => iglooArt(0.5, false), cache: () => framed(cacheArt(() => 8)), pile: () => framed(pileFrame(2, 2, 1)), stash: () => ART.pile(),
  plaza: () => half(stack(80, 80, [plazaFrame(), 0, 0], [firePitFrame(true, 0), 24, 18])),
  dock: () => { const p = pierFrame('E', 1); return stack(p.c.width, p.c.height, [p.u, 0, 0], [p.c, 0, 0]); },
  bridge: () => bridgePic('human'),
  fence: () => row(1), trough: () => troughPic(22, STEPS), manger: () => troughPic(23, STEPS), palisade: () => row(11), wall: () => row(2), gate: () => row(3, 1),
};
for (const k of ['storage', 'granary', 'barracks', 'mill', 'smithy', 'healer', 'apiary', 'tavern', 'press', 'lookout', 'market']) ART[k] = color => small(buildingFrame(k, color));
ART.rack = () => small(buildingFrame('rack', undefined, 1));

export const townCanvas = (id, color) => ART[id](color);
const urls = new Map();
// color: el de la aldea, para la bandera del castillo y del cuartel.
export function townIcon(id, color) {
  if (!ART[id]) return null;
  const key = id + (color ?? '');
  if (!urls.has(key)) urls.set(key, fitIcon(ART[id](color)));
  return urls.get(key);
}
// El altar tal como está: su etapa, su dios, su raza y lo que le dejaron.
export function altarPic(st) {
  const o = shrineView(st, st.god === 'you' ? 'you' : godById(st.god)?.dom ?? 'sky'), key = `altar|${o.lv}|${Math.round(o.parts * 9)}|${o.god}|${o.race}|${o.gifts.slice(0, 5)}|${o.broke}`;
  if (!urls.has(key)) urls.set(key, fitIcon(o.lv > 2 ? small(templeFrame(o)) : half(altarFrame(o))));
  return urls.get(key);
}
