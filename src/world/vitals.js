// Salud, hambre y energía de las criaturas chicas (patos, ranas, búhos, murciélagos y bichos), para que su ficha
// muestre barras como la de los animales grandes. Se llevan con lo que cada una está haciendo: come cuando picotea,
// toma néctar o caza; descansa cuando duerme o está quieta. Si pasa mucha hambre, se le nota en la salud.
const STEP = 20;
// [come, descansa] según el estado de cada criatura.
const MODES = {
  duck: o => [o.s === 'dabble' || o.s === 'forage', o.s === 'sleep' || o.s === 'rest' || o.s === 'idle'],
  frog: o => [false, o.s === 'sit' || o.s === 'under'],
  owl: o => [o.s === 'eat', o.s === 'roost' || o.s === 'perch'],
  bat: o => [o.s === 'out', false],
  bee: o => [o.s === 'sip' || o.s === 'in', o.s === 'in'],
  butterfly: o => [o.s === 'sit', o.s === 'sit'],
  hopper: o => [o.s === 'sit', o.s === 'sit'],
  cricket: o => [o.s === 'sit', o.s === 'sit'],
  caterpillar: () => [true, true],
  ant: o => [!!o.carry, false],
  fly: o => [!!o.carcass, false],
  eagle: o => [o.s === 'eat', o.s === 'nest'],
  swallow: () => [false, false],
  shark: o => [false, o.s === 'swim'],
};
// Cuánto aguanta sin comer (en pasos de 20 ticks) y cuánto le rinde comer.
const BURN = { owl: 0.002, bat: 0.004, duck: 0.0022, frog: 0.0016, eagle: 0.0011, shark: 0.0015, swallow: 0.003 };
// Las que se mueren si pasan demasiada hambre (los bichos chicos viven poco igual).
const STARVE = new Set(['duck', 'frog', 'owl', 'bat', 'eagle', 'swallow', 'shark', 'butterfly', 'hopper', 'cricket']);

function step(o, tick, grid) {
  const mode = MODES[o.k];
  if (!mode) return;
  if (o.vf == null) { o.vf = 0.65 + ((o.ph ?? 0.5) % 1) * 0.3; o.ve = 0.8; o.vh = 1; o.vb = tick; }
  const [eat, rest] = mode(o), burn = BURN[o.k] ?? 0.005;
  o.vf = Math.max(0, Math.min(1, o.vf + (eat ? (o.k === 'bat' ? 0.012 : 0.03) : -burn)));
  o.ve = Math.max(0, Math.min(1, o.ve + (rest ? 0.012 : -0.004)));
  o.vh = Math.max(0, Math.min(1, o.vh + (o.vf < 0.1 ? -0.006 : 0.004)));
  if (o.vh <= 0 && grid && STARVE.has(o.k) && !o.gone) {               // se murió de hambre
    o.gone = true; o.starved = true;
    grid.starved = grid.starved ?? {}; grid.starved[o.k] = (grid.starved[o.k] ?? 0) + 1;
  } else if (o.vh <= 0) o.vh = 0.02;
}
export function vitalsSystem(grid, tick) {
  if (tick % STEP) return;
  for (const o of grid.critters ?? []) step(o, tick, grid);
  for (const o of grid.bugs ?? []) step(o, tick, grid);
}
// Con hambre sale a cazar (lo usan la rana y otras para decidir).
export const hungry = o => (o.vf ?? 1) < 0.4;
// La rana come cuando atrapa un bicho con la lengua.
export const fed = (o, n = 0.25) => { o.vf = Math.min(1, (o.vf ?? 0.6) + n); };
// Barras para la ficha: [nombre, valor, color]. Vida: cuánto le queda (si tiene fecha de muerte).
export function vitalsOf(o, tick) {
  if (!MODES[o.k]) return null;
  if (o.vf == null) step(o, tick);                                      // recién salida: arranca con lo suyo
  const out = [['Salud', o.vh, '#e05d5d'], ['Hambre', o.vf, '#f2c94c'], ['Energía', o.ve, '#5db3e0']];
  if (o.dies) out.push(['Vida', Math.max(0, Math.min(1, (o.dies - tick) / Math.max(1, o.dies - o.vb))), '#8fd45f']);
  return out;
}
