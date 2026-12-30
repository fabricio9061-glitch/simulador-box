// Efectos que no cambian la simulación: lo que se oye y las partículas (astillas, polvo).
// Viven en tiempo real (performance.now) y el dibujo los borra cuando terminan.
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// Lo que se acaba de oír: lo que dijeron y las partículas, con su lugar, para el sonido (audio/life.js los retira en cada cuadro).
export const heard = [];
const hearIt = o => { if (heard.length < 80) heard.push(o); };

export const floaters = [];                                              // ya no se usa: queda para el navegador que todavía guarda un entity-render.js viejo
// Lo que alguien dice o le pasa ("¡Muu!", "¡Zas!"). No se escribe en el mapa (lo pidió el dueño): se oye. audio/life.js lo convierte en su voz.
export function floatText(x, y, text) { hearIt({ x, y, text }); }

// Partículas en coordenadas del mundo (casillas). kind elige color y movimiento.
const KINDS = {
  wood: { colors: ['#9a6a3a', '#c79a5e', '#5e3d22'], n: 4, up: 2.2, life: 520 },
  leaf: { colors: ['#4f9a3c', '#8fd45f'], n: 3, up: 1.4, life: 900, drift: true },
  stone: { colors: ['#9ea3ad', '#6e737c', '#c4c8cf'], n: 4, up: 2.4, life: 480 },
  dust: { colors: ['#d8c49a', '#bfa77a'], n: 5, up: 0.8, life: 700, drift: true },
  soil: { colors: ['#7a5230', '#5e3d22'], n: 3, up: 1.6, life: 450 },
  grass: { colors: ['#8fcf4a', '#5e9e34', '#c8d86a'], n: 5, up: 1.4, life: 550 },
  splash: { colors: ['#e8f4ff', '#9fd7ff'], n: 5, up: 2, life: 500 },
  ice: { colors: ['#f6f9fd', '#dcf2fa', '#93cbe6', '#6fb0d6'], n: 9, up: 3, life: 900, size: 1.7, spread: 1.9 },   // astillas de hielo
  ember: { colors: ['#f2c94c', '#f2a65a', '#ff6b3a'], n: 2, up: 0.9, life: 900, g: -0.4 },
  smoke: { colors: ['rgba(200,200,210,0.6)', 'rgba(160,160,175,0.5)'], n: 1, up: 0.5, life: 1800, g: -0.25, size: 2.2 },
  soot: { colors: ['rgba(52,46,50,0.8)', 'rgba(74,66,68,0.7)', 'rgba(38,32,38,0.8)'], n: 1, up: 0.9, life: 1700, g: -0.4, size: 3.4 },   // el humo negro de un cuerpo que se quema
  sootlet: { colors: ['rgba(52,46,50,0.75)', 'rgba(74,66,68,0.65)'], n: 1, up: 0.7, life: 1200, g: -0.35, size: 2 },
  heal: { colors: ['#8fd45f', '#c8f5a8', '#ffffff'], n: 3, up: 0.8, life: 900, g: -0.3, size: 1.5 },
  miasma: { colors: ['rgba(120,132,58,0.75)', 'rgba(86,96,52,0.7)', 'rgba(150,120,150,0.55)'], n: 3, up: 0.6, life: 1700, g: -0.25, size: 2, drift: true },   // el aire malo de la peste
  rot: { colors: ['rgba(110,150,60,0.8)', 'rgba(74,104,48,0.75)', 'rgba(120,40,52,0.7)'], n: 4, up: 0.7, life: 1300, g: -0.12, size: 1.6, drift: true },   // la infección zombie: verde podrido y sangre vieja
  blood: { colors: ['#8c1f22', '#a62a2a', '#6e181c'], n: 4, up: 1.3, life: 520, size: 1 },   // la mordida de un zombie
  grace: { colors: ['#fff6d6', '#f8d766', '#ffe9a0'], n: 3, up: 0.5, life: 1300, g: -0.3, size: 1.2 },   // la bendición: chispas de oro que suben
  gloom: { colors: ['rgba(92,74,122,0.8)', 'rgba(58,48,86,0.8)', 'rgba(134,108,150,0.7)'], n: 3, up: 0.35, life: 1500, g: 0.05, size: 1.7, drift: true },   // la maldición: hilachas oscuras
  mutagen: { colors: ['rgba(226,92,178,0.8)', 'rgba(158,62,150,0.75)', 'rgba(250,176,220,0.7)'], n: 5, up: 0.7, life: 1500, g: -0.22, size: 2.6, drift: true },   // el Mutágeno: vapor rosado que se levanta
  atom: { colors: ['#fff4fd', '#f070e0', '#a03cc0'], n: 5, up: 1.6, life: 520, g: 0.4, size: 1.5, hot: true },   // donde pega el aliento atómico
  mind: { colors: ['rgba(168,240,232,0.9)', 'rgba(127,214,226,0.8)', 'rgba(196,160,240,0.8)'], n: 2, up: 0.4, life: 900, g: -0.2, size: 1.3, drift: true },   // la mente del Amasijo: chispas que suben alrededor de lo que levanta
  heart: { colors: ['#e86a8a', '#f4a8bc'], n: 3, up: 0.9, life: 1100, g: -0.3, size: 1.6 },
  spark: { colors: ['#f2c94c', '#f2a65a', '#ffffff'], n: 4, up: 2.6, life: 380 },
  steam: { colors: ['rgba(245,248,252,0.8)', 'rgba(220,228,236,0.7)'], n: 3, up: 0.7, life: 1600, g: -0.35, size: 2.4 },
  lavabomb: { colors: ['#ffd447'], n: 2, up: 4.6, life: 1300, size: 2, hot: true },
  lavajet: { colors: ['#ffd447'], n: 5, up: 3.1, life: 900, size: 2, hot: true, spread: 0.45 },
  bigsmoke: { colors: ['rgba(90,84,86,0.6)', 'rgba(120,114,116,0.55)', 'rgba(70,64,66,0.65)'], n: 2, up: 1.1, life: 5200, g: -0.35, size: 5.5 },
  ashfall: { colors: ['rgba(150,146,142,0.85)', 'rgba(120,116,112,0.8)'], n: 1, up: -0.3, life: 2600, drift: true, size: 0.8 },
  foam: { colors: ['#f6e7b8', '#f2c94c', '#fff8e0'], n: 3, up: 0.6, life: 800, g: -0.3, size: 1.3 },
  feather: { colors: ['#f4f1ea', '#c4c0b6', '#8a6440'], n: 4, up: 1.2, life: 1100, drift: true },   // plumas: el águila agarró un pato
  antidote: { colors: ['rgba(72,196,216,0.85)', 'rgba(150,232,226,0.75)', 'rgba(236,255,250,0.8)'], n: 5, up: 0.7, life: 1400, g: -0.24, size: 2.2, drift: true },   // el Antídoto: vapor celeste que se levanta
  divine: { colors: ['#fff6d6', '#f5c451', '#7fe3ff', '#ffffff'], n: 14, up: 2.2, life: 1400, g: -0.5, size: 1.4 },
};
export const particles = [];
export function burst(x, y, kind = 'dust', rnd = Math.random) {
  const k = KINDS[kind];
  if (!k) return;
  hearIt({ x, y, kind });
  if (particles.length > 400) particles.splice(0, k.n);
  for (let i = 0; i < k.n; i++) particles.push({
    x, y, vx: (rnd() - 0.5) * 1.6 * (k.spread ?? 1), vy: -(0.4 + rnd()) * k.up, color: k.colors[(rnd() * k.colors.length) | 0],
    life: k.life * (0.7 + rnd() * 0.6), drift: !!k.drift, g: k.g, size: k.size ?? 1, hot: k.hot, born: now(),
  });
}

// Rayos de luz (modo Dios): una columna que baja del cielo donde aparece un aldeano invocado.
export const beams = [];
export function beam(x, y, big = false) { beams.push({ x, y, big, born: now() }); if (beams.length > 12) beams.shift(); }
