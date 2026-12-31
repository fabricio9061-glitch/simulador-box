// Las razas de gente que no nacen solas en ninguna isla: solo llegan desde el menú Vida. Son gente como cualquiera (Person, species 'human'), con Person.race.
// Cada pueblo es de una sola raza (v.race): los hijos heredan la de su madre y nadie se muda a un pueblo de otra.
// life: la vida de un adulto común (una persona: 100). La usan la isla (world/mettle.js) y el simulador de peleas (world/arena-kin.js).
export const RACES = {
  alien: {
    life: 80, name: 'Alien', kid: 'Cría de alien', plural: 'aliens',
    skins: ['#8fcf9c', '#74c6c0', '#a797da', '#9fd3b4', '#7fb4d8'],          // verde, turquesa y violeta: queda en Person.tone y se hereda
    towns: ['Ulari', 'Zeloom', 'Oriath', 'Nuvela', 'Ilumei', 'Yonuru', 'Aelis', 'Sumiri', 'Kaolun', 'Eloria', 'Viumar', 'Thalu'],
    man: 'Alien varón', woman: 'Alien mujer',
    a: ['Zi', 'Lu', 'Oo', 'Ae', 'Vi', 'Yu', 'No', 'Ke', 'Mi', 'Xa', 'Ru', 'Ili', 'Sua', 'Tae', 'Ulo'], b: ['lu', 'mei', 'ra', 'thi', 'von', 'nu', 'ri', 'lae', 'xo', 'mu', 'sil', 'wen'], c: ['', '', '', 'a', 'o', 'im', 'un', 'el'],
  },
  dwarf: {
    life: 115, name: 'Enano', kid: 'Cría de enano', plural: 'enanos', man: 'Enano', woman: 'Enana', bold: 0.2,   // bold: más valientes que la gente, de media; a cada uno le toca más o menos (ai/own-way.js)
    skins: ['#d99a78', '#c98a68', '#e0a88c', '#b47a5c', '#cf8f74'],
    towns: ['Yunquehondo', 'Piedramadre', 'Vetarroja', 'Hondafragua', 'Rocaviva', 'Picohondo', 'Martillar', 'Peñabrava', 'Cuevamansa', 'Hierrofirme', 'Granitera', 'Bajopiedra'],
    a: ['Bor', 'Kar', 'Hul', 'Gar', 'Tok', 'Bruk', 'Mag', 'Hod', 'Grum', 'Rag', 'Vok', 'Dol', 'Yor', 'Tur', 'Gun'], b: ['dak', 'run', 'mir', 'gan', 'bek', 'rok', 'hild', 'nar', 'vig', 'mund', 'tor', 'grim'], c: ['', '', '', '', 'a', 'o'],
    works: [['Ar', 'Bra', 'Dur', 'Fel', 'Ket', 'Lum', 'Mor', 'Ost', 'Sar', 'Ul'], ['dahl', 'gond', 'kaz', 'lun', 'mak', 'nesh', 'thar', 'vorn', 'zad']],   // las obras se llaman distinto que la gente
  },
  orc: {
    life: 135, name: 'Orco', kid: 'Cría de orco', plural: 'orcos', man: 'Orco', woman: 'Orco mujer', bold: 0.28,
    skins: ['#8a9a5e', '#7c8f66', '#9a9468', '#6f8472', '#a08a68'],         // oliva, ceniza y cuero: queda en Person.tone y se hereda
    towns: ['Colmillo Rojo', 'Tambor Hondo', 'Lanza Rota', 'Hueso Viejo', 'Pie de Trueno', 'Garra Negra', 'Cuero Duro', 'Humo Alto', 'Cráneo de Oso', 'Viento Bravo', 'Tierra Pisada', 'Puño Cerrado'],
    a: ['Ur', 'Gra', 'Mok', 'Shu', 'Kro', 'Bul', 'Dra', 'Zor', 'Nag', 'Ugh', 'Tar', 'Rok', 'Gha', 'Yaz', 'Vur'], b: ['gash', 'mak', 'dug', 'bak', 'ruk', 'zul', 'nok', 'ghal', 'tush', 'gor', 'shak', 'rag'], c: ['', '', '', '', 'a', 'u'],
  },
  elf: {
    life: 85, name: 'Elfo', kid: 'Cría de elfo', plural: 'elfos', man: 'Elfo', woman: 'Elfa',
    skins: ['#f0d3b8', '#dcb291', '#c08d66', '#96664a', '#efdccb'],         // de claro a oscuro: queda en Person.tone y se hereda
    towns: ['Rama Alta', 'Hoja de Plata', 'Raíz Honda', 'Claro de Luna', 'Musgo Viejo', 'Flor de Sombra', 'Brote Nuevo', 'Tronco Hueco', 'Lluvia Mansa', 'Rocío', 'Savia Clara', 'Nido del Viento'],
    a: ['Eli', 'Nae', 'Sil', 'Lae', 'Ari', 'Fae', 'Ivi', 'Thae', 'Mir', 'Olo', 'Sae', 'Fin', 'Ela', 'Bre', 'Cael'], b: ['riel', 'las', 'wen', 'dir', 'lin', 'nor', 'thil', 'ven', 'mae', 'ros', 'rien', 'sul'], c: ['', '', '', '', 'e', 'a'],
  },
  // Los que hace el Reloj (world/rewind.js). No salen del menú Vida: vienen de una persona o de un mono. Bajos, anchos y muy fuertes.
  neander: {
    life: 120, name: 'Neandertal', kid: 'Cría de neandertal', plural: 'neandertales', man: 'Hombre neandertal', woman: 'Mujer neandertal', bold: 0.15,
    skins: ['#dda583', '#cf9270', '#b87a5a', '#9a6247'],                    // de clara a oscura: queda en Person.tone y se hereda
    towns: ['Piedra Tibia', 'Abrigo del Viento', 'Fuego Viejo', 'Roca Mansa', 'Dos Hogueras', 'Hueso Largo', 'Valle del Ciervo', 'Ceniza Blanca', 'Peña del Humo', 'Pino Quemado', 'Cueva Chica', 'Pedernal'],
    a: ['Um', 'Gu', 'Ta', 'Ho', 'Ma', 'Ru', 'Be', 'Do', 'Na', 'Ok', 'Shi', 'Le'], b: ['ma', 'na', 'ru', 'ka', 'do', 'lo', 'ba', 'she', 'mo', 'ti'], c: ['', '', '', 'n', 'm', 'k'],
  },
};
export const raceOf = (w, e) => w.get(e, 'Person')?.race ?? null;
export const isOrc = (w, e) => w.get(e, 'Person')?.race === 'orc';
export const isElf = (w, e) => w.get(e, 'Person')?.race === 'elf';
export const isDwarf = (w, e) => w.get(e, 'Person')?.race === 'dwarf';
export const isNeander = (w, e) => w.get(e, 'Person')?.race === 'neander';
export const isAlien = (w, e) => w.get(e, 'Person')?.race === 'alien';
// Un nombre de sílabas que nadie use todavía.
export function raceName(race, rng, used) {
  const R = RACES[race], one = l => l[Math.floor(rng() * l.length)];
  for (let k = 0; k < 60; k++) { const n = one(R.a) + one(R.b) + one(R.c); if (!used.has(n)) return n; }
  for (let k = 2; ; k++) { const n = `${one(R.a)}${one(R.b)} ${k}`; if (!used.has(n)) return n; }
}
