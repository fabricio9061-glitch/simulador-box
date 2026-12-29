// Las razas de gente que no nacen solas en ninguna isla: solo llegan desde el menú Vida. Son gente como cualquiera (Person, species 'human'), con Person.race.
// Cada pueblo es de una sola raza (v.race): los hijos heredan la de su madre y nadie se muda a un pueblo de otra.
export const RACES = {
  alien: {
    name: 'Alien', kid: 'Cría de alien', plural: 'aliens',
    skins: ['#8fcf9c', '#74c6c0', '#a797da', '#9fd3b4', '#7fb4d8'],          // verde, turquesa y violeta: queda en Person.tone y se hereda
    towns: ['Ulari', 'Zeloom', 'Oriath', 'Nuvela', 'Ilumei', 'Yonuru', 'Aelis', 'Sumiri', 'Kaolun', 'Eloria', 'Viumar', 'Thalu'],
    man: 'Alien varón', woman: 'Alien mujer',
    a: ['Zi', 'Lu', 'Oo', 'Ae', 'Vi', 'Yu', 'No', 'Ke', 'Mi', 'Xa', 'Ru', 'Ili', 'Sua', 'Tae', 'Ulo'], b: ['lu', 'mei', 'ra', 'thi', 'von', 'nu', 'ri', 'lae', 'xo', 'mu', 'sil', 'wen'], c: ['', '', '', 'a', 'o', 'im', 'un', 'el'],
  },
  dwarf: {
    name: 'Enano', kid: 'Cría de enano', plural: 'enanos', man: 'Enano', woman: 'Enana', bold: 0.2,   // bold: más valientes que la gente
    skins: ['#d99a78', '#c98a68', '#e0a88c', '#b47a5c', '#cf8f74'],
    towns: ['Yunquehondo', 'Piedramadre', 'Vetarroja', 'Hondafragua', 'Rocaviva', 'Picohondo', 'Martillar', 'Peñabrava', 'Cuevamansa', 'Hierrofirme', 'Granitera', 'Bajopiedra'],
    a: ['Bor', 'Kar', 'Hul', 'Gar', 'Tok', 'Bruk', 'Mag', 'Hod', 'Grum', 'Rag', 'Vok', 'Dol', 'Yor', 'Tur', 'Gun'], b: ['dak', 'run', 'mir', 'gan', 'bek', 'rok', 'hild', 'nar', 'vig', 'mund', 'tor', 'grim'], c: ['', '', '', '', 'a', 'o'],
    works: [['Ar', 'Bra', 'Dur', 'Fel', 'Ket', 'Lum', 'Mor', 'Ost', 'Sar', 'Ul'], ['dahl', 'gond', 'kaz', 'lun', 'mak', 'nesh', 'thar', 'vorn', 'zad']],   // las obras se llaman distinto que la gente
  },
};
export const raceOf = (w, e) => w.get(e, 'Person')?.race ?? null;
export const isDwarf = (w, e) => w.get(e, 'Person')?.race === 'dwarf';
export const isAlien = (w, e) => w.get(e, 'Person')?.race === 'alien';
// Un nombre de sílabas que nadie use todavía.
export function raceName(race, rng, used) {
  const R = RACES[race], one = l => l[Math.floor(rng() * l.length)];
  for (let k = 0; k < 60; k++) { const n = one(R.a) + one(R.b) + one(R.c); if (!used.has(n)) return n; }
  for (let k = 2; ; k++) { const n = `${one(R.a)}${one(R.b)} ${k}`; if (!used.has(n)) return n; }
}
