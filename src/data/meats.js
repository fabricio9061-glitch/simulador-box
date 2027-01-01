// Cada carne con su nombre: de qué animal es, cuánto llena, cuánto vale y de qué color se dibuja. No importa nada del juego.
// Cuánto llena sale de la carne cruda de verdad: la vaca y el cerdo tienen casi tres veces más energía que el ciervo, que es magro; acá la diferencia va achicada
// para que ningún pueblo pase hambre por cazar una cosa u otra (tpwd.texas.gov/huntwild/hunt/wildgame-recipes/nutrition.phtml).
// Una carne nueva: una línea acá y nada más. Si falta, lo que se carnea de ese animal queda como «carne» a secas (`meat`), igual que la guardada en partidas viejas.
// Las cuentas (cuánta hay, sacar, pasar de un lado a otro) están en entities/meat.js; el gusto de cada uno, en ai/diet.js.
//            nombre                     llena  vale  color
const KINDS = {
  cow:      ['carne de vaca',            0.24, 1.7, '#b8383c'],
  pig:      ['carne de cerdo',           0.27, 1.6, '#dc8080'],
  cerdoli:  ['carne de cerdolí',         0.26, 1.7, '#d4747c'],
  boar:     ['carne de jabalí',          0.23, 1.6, '#9a3038'],
  sheep:    ['carne de oveja',           0.24, 1.6, '#c04a4c'],
  goat:     ['carne de cabra',           0.19, 1.4, '#ac4444'],
  deer:     ['carne de ciervo',          0.2,  1.7, '#8e2a34'],
  moose:    ['carne de alce',            0.19, 1.6, '#842430'],
  rabbit:   ['carne de conejo',          0.19, 1.3, '#e0a498'],
  chicken:  ['carne de gallina',         0.19, 1.3, '#ecc0a4'],
  duck:     ['carne de pato',            0.24, 1.6, '#a84450'],
  seal:     ['carne de foca',            0.2,  1.3, '#64202c'],
  whale:    ['carne de ballena',         0.21, 1.4, '#782834'],
  bear:     ['carne de oso',             0.24, 1.5, '#7c2c2c'],
  lion:     ['carne de león',            0.18, 1.3, '#b05a50'],
  wolf:     ['carne de lobo',            0.17, 1.1, '#a05048'],
  unicorn:  ['carne de unicornio',       0.22, 3,   '#e4b4cc'],
};
const DARK = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.62 + [34, 18, 10][(i - 1) / 2]).toString(16).padStart(2, '0')).join('');
// Lo que se suma a GOODS (data/harvest.js). Seca llena igual, no se echa a perder y vale un poco menos que fresca.
export const MEAT_GOODS = {}, DRIED = { meat: 'dmeat' };
const RAW = { dmeat: 'meat' }, OF = {};
for (const [id, [name, food, value, color]] of Object.entries(KINDS)) {
  const k = `${id}Meat`, d = `${id}Dry`; OF[id] = k; DRIED[k] = d; RAW[d] = k;
  MEAT_GOODS[k] = { name, one: name, food, spoil: 0.15, value, color };
  MEAT_GOODS[d] = { name: name.replace('carne', 'carne seca'), one: name.replace('carne', 'tira de carne seca'), food, spoil: 0, value: Math.round(value * 8.7) / 10, color: DARK(color) };
}
export const RAW_MEATS = Object.keys(DRIED), DRY_MEATS = Object.values(DRIED);            // las dos empiezan por la que no tiene nombre
export const NAMED_MEATS = Object.values(OF), MEATS = new Set([...RAW_MEATS, ...DRY_MEATS]);
export const meatOf = id => OF[id] ?? 'meat';                                             // de la especie a su carne
export const isMeat = k => MEATS.has(k), isRaw = k => DRIED[k] != null;
export const rawOf = k => RAW[k] ?? k;                                                    // seca o fresca, es la misma carne: el gusto es uno solo
// Las que puede preferir alguien de entrada: las que se crían o se cazan seguido. Las demás le pueden gustar después, comiéndolas.
export const COMMON_MEATS = ['cow', 'pig', 'sheep', 'goat', 'chicken', 'duck', 'rabbit', 'deer', 'boar', 'moose'].map(meatOf);
// Lo que se da de otra manera que en GOODS: la misma cuenta que usaba la carne sin nombre (0,22 de comida), llevada a otra medida.
export const meatTable = full => Object.fromEntries([...RAW_MEATS].map(k => [k, full * (MEAT_GOODS[k]?.food ?? 0.22) / 0.22]));
