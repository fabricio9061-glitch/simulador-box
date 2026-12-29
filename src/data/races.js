// Las razas de gente que no nacen solas en ninguna isla: solo llegan desde el menú Vida. Son gente como cualquiera (Person, species 'human'), con Person.race.
// Cada pueblo es de una sola raza (v.race): los hijos heredan la de su madre y nadie se muda a un pueblo de otra.
export const RACES = {
  alien: {
    name: 'Alien', kid: 'Cría de alien', plural: 'aliens',
    skins: ['#8fcf9c', '#74c6c0', '#a797da', '#9fd3b4', '#7fb4d8'],          // verde, turquesa y violeta: queda en Person.tone y se hereda
    towns: ['Ulari', 'Zeloom', 'Oriath', 'Nuvela', 'Ilumei', 'Yonuru', 'Aelis', 'Sumiri', 'Kaolun', 'Eloria', 'Viumar', 'Thalu'],
    a: ['Zi', 'Lu', 'Oo', 'Ae', 'Vi', 'Yu', 'No', 'Ke', 'Mi', 'Xa', 'Ru', 'Ili', 'Sua', 'Tae', 'Ulo'], b: ['lu', 'mei', 'ra', 'thi', 'von', 'nu', 'ri', 'lae', 'xo', 'mu', 'sil', 'wen'], c: ['', '', '', 'a', 'o', 'im', 'un', 'el'],
  },
};
export const raceOf = (w, e) => w.get(e, 'Person')?.race ?? null;
export const isAlien = (w, e) => w.get(e, 'Person')?.race === 'alien';
// Un nombre de sílabas que nadie use todavía.
export function raceName(race, rng, used) {
  const R = RACES[race], one = l => l[Math.floor(rng() * l.length)];
  for (let k = 0; k < 60; k++) { const n = one(R.a) + one(R.b) + one(R.c); if (!used.has(n)) return n; }
  for (let k = 2; ; k++) { const n = `${one(R.a)}${one(R.b)} ${k}`; if (!used.has(n)) return n; }
}
