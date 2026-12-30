// Las armas con que cada raza forma a sus guerreros en el mundo: las mismas del simulador de peleas (world/arena.js y world/arena-kin.js).
// kind: el dibujo en la mano (render/race-arms.js); sin kind es la lanza de siempre o, los aliens, la luz de sus manos · arm: cómo se cuenta el golpe (world/melee.js)
// act: el gesto · every: cada cuánto pega · smash: el escudo casi no lo frena · wide: a cuántos más alcanza · far: pelea de lejos · bolts: con cuántos virotes sale
// cost: lo que toma del almacén; alt: si no hay de eso, con qué se arregla · leaf: brotes del telar vivo · make: qué se lo ve hacer · bold: si es más de los valientes (1) o de los prudentes (0)
export const RACE_ARMS = {
  garrote: { race: 'orc', name: 'garrote de guerra', kind: 'club', arm: 'club', act: 'club', every: 22, attack: 14, might: 1.7, bold: 1, cost: { wood: 2, bones: 1 }, alt: { wood: 3 }, make: 'knife', doing: 'Dándole forma a un garrote de guerra' },
  lanzaorca: { race: 'orc', name: 'lanza orca', arm: 'thrust', act: 'thrust', every: 17, attack: 10, might: 1.5, bold: 0, cost: { spear: 1 }, alt: { wood: 2 }, make: 'knife', doing: 'Afilando su lanza' },
  martillo: { race: 'dwarf', name: 'martillo de guerra', kind: 'maul', arm: 'chop', act: 'maul', every: 23, attack: 17, might: 1.9, smash: true, bold: 1, cost: { iron: 2, wood: 1 }, alt: { stone: 4, wood: 1 }, make: 'hammer', doing: 'Forjando un martillo de guerra', spark: true },
  ballesta: { race: 'dwarf', name: 'ballesta', kind: 'crossbow', arm: 'fists', act: 'guard', every: 18, attack: 6, might: 1.7, bold: 0, cost: { iron: 1, wood: 2 }, make: 'hammer', doing: 'Armando una ballesta', spark: true, far: 6.5, near: 1.5, load: 34, bolts: 12, more: { wood: 1 }, again: 'Haciendo virotes' },
  hojas: { race: 'elf', name: 'dos hojas curvas', kind: 'blades', arm: 'chop', act: 'blades', every: 11, attack: 5, might: 1.7, bold: 1, leaf: 2, make: 'twine', doing: 'Dándoles forma a dos hojas de madera viva' },
  guja: { race: 'elf', name: 'guja', kind: 'glaive', arm: 'sweep', act: 'glaive', every: 20, attack: 11, might: 1.8, wide: 2, bold: 0, leaf: 2, make: 'twine', doing: 'Dándole forma a una guja de madera viva' },
  rayo: { race: 'alien', name: 'rayo de luz', arm: 'fists', act: 'beam', every: 18, attack: 4, might: 1.6, far: 5.4, near: 0, bold: 1, cost: { glow: 2 }, make: 'beam', doing: 'Juntando la luz en un rayo', beam: true },
};
export const armsOf = race => Object.keys(RACE_ARMS).filter(k => RACE_ARMS[k].race === race);
