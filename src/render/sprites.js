// Sprites pixel art de 16x12 mirando a la derecha, armados con letras.
// Cada especie tiene un cuerpo (filas 0-7) y patas (filas 8-11) que cambian por cuadro.
// Letras: W cuerpo, L cuerpo claro, w cuerpo oscuro, S mancha, H cuerno, h cuerno claro, T cola,
// E ojo abierto, N nariz, n nariz oscura, M hocico, U ubre, K pezuña, A oreja, D hocico oscuro,
// f pata lejana, . vacío.

const COW_BODY = [
  '...........H..H.',
  '..........AWWWWA',
  '.LLLLLLLLLWWWEW.',
  'TWWSSSWWWWWWWWMN',
  'TWSSSSWWWWSWWMMn',
  '.WWSSWWWWSSWw...',
  '.WWWWWWWWWWW....',
  '.wwwwwwwUUww....',
];
// f = pata del lado lejano (más oscura), w = pata cercana: al caminar se alternan.
const COW_LEGS = {
  stand: ['..fw....UUfw....', '..fw......fw....', '..fw......fw....', '..KK......KK....'],
  stepA: ['..fw....UUfw....', '.f..w....f..w...', '.f..w....f..w...', '.K..K....K..K...'],
  stepB: ['..wf....UUwf....', '.w..f....w..f...', '.w..f....w..f...', '.K..K....K..K...'],
};
const WOLF_BODY = [
  '...........A.A..',
  '...........AWA..',
  'T.........LWWWW.',
  'TT.LLLLLLLWWEWW.',
  '.TTWWWWWWWWWWWDD',
  '..WWWWWWWWWWWw..',
  '..WWWWWWWWWLL...',
  '..wwwwwwwwwLL...',
];
const WOLF_LEGS = {
  stand: ['...fw.....fw....', '...fw.....fw....', '...fw.....fw....', '...KK.....KK....'],
  stepA: ['...fw.....fw....', '..f..w...f..w...', '..f..w...f..w...', '..K..K...K..K...'],
  stepB: ['...wf.....wf....', '..w..f...w..f...', '..w..f...w..f...', '..K..K...K..K...'],
};
const SHAPES = { cow: { body: COW_BODY, legs: COW_LEGS }, wolf: { body: WOLF_BODY, legs: WOLF_LEGS } };

const mix = (hex, to, t) => {
  const a = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), b = [1, 3, 5].map(i => parseInt(to.slice(i, i + 2), 16));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Arma las 12 filas de un cuadro. pose: 'stand' | 'stepA' | 'stepB' | 'lie' | 'dead'.
function rows(species, sex, pose, blink) {
  const { body, legs } = SHAPES[species];
  let b = body.slice();
  if (species === 'cow' && sex === 'M') b = b.map(r => r.replace(/U/g, 'w'));            // el toro no tiene ubre
  if (species === 'cow' && sex === 'F') b = b.map(r => r.replace(/H/g, 'h'));            // la vaca, cuernos claros y cortos
  if (species === 'cow' && sex === 'F') b[0] = '...........h..h.';
  const closed = blink || pose === 'lie';
  if (closed) b = b.map(r => r.replace('E', 'e'));
  if (pose === 'dead') b = b.map(r => r.replace('E', 'x'));
  if (pose === 'lie' || pose === 'dead') {
    const ground = species === 'cow' ? '.wKwwwwwwKww....' : '..wKwwwwwwKw....';   // patas dobladas
    return ['................', '................', '................', ...b, ground];
  }
  let l = legs[pose].slice();
  if (!(species === 'cow' && sex === 'F')) l = l.map(r => r.replace(/U/g, '.'));
  return [...b, ...l];
}

function palette(species, color) {
  const cow = species === 'cow';
  return {
    W: color, L: mix(color, '#ffffff', 0.35), w: mix(color, '#000000', 0.28),
    S: cow ? '#4a4060' : mix(color, '#000000', 0.45), T: mix(color, '#000000', 0.2),
    H: '#7a5230', h: '#d8c8a8', E: cow ? '#1a1418' : '#f2c94c', e: mix(color, '#000000', 0.5), x: '#5a2020',
    N: '#e8907a', n: '#b8605a', M: cow ? '#f2c6b4' : '#cfcfd4', f: mix(color, '#000000', 0.45), U: '#e58a7a', K: '#3a2a20', A: mix(color, '#000000', 0.35), D: '#222226',
  };
}

const cache = new Map();
// Devuelve un canvas de 16x12 con el cuadro pedido (se guarda en caché).
export function spriteFrame(species, sex, color, pose, blink = false) {
  const key = `${species}|${sex}|${color}|${pose}|${blink}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 16; c.height = 12;
  const ctx = c.getContext('2d'), pal = palette(species, color);
  rows(species, sex, pose, blink).forEach((r, y) => {
    for (let x = 0; x < 16; x++) { const ch = r[x]; if (ch && ch !== '.') { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); } }
  });
  cache.set(key, c);
  return c;
}
export const SPRITE_W = 16, SPRITE_H = 12;
