// Lo que piensa cada uno, en palabras, para la ficha: las tres ganas más fuertes que tiene ahora y cuánto pesa cada una.
// Los animales grandes y los aldeanos lo sacan de su cerebro (ai/utility.js deja brain.why cada vez que piensa); las
// criaturas que deciden con ai/critter-brain.js, de c.why. Las que todavía siguen su rutina por estados (los bichos,
// el tiburón...) muestran lo que les pide el cuerpo y el carácter en este momento: hambre, sed, cansancio, sueño,
// miedo por lo que recuerdan, ganas de explorar o de estar con los suyos.
import { bedC } from './sleep.js';
import { dareOfC } from './dare.js';
import { JOBS } from '../systems/ai.js';                           // todas las tareas que hay, con su nombre
import { WANTS } from './critter-brain.js';
import { WANT_OF } from './need-words.js';
import { madOf } from '../world/mad.js';
import { mindOfC, sensesOf } from '../world/critter-mind.js';
import { dangerAt } from './mind.js';

const pct = list => { const tot = list.reduce((t, [, s]) => t + Math.max(0, s), 0) || 1; return list.map(([k, s]) => [k, Math.round(Math.max(0, s) / tot * 100)]); };
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
// Animal grande o aldeano.
export function brainWants(brain) {
  if (!brain?.why?.length) return '';
  return pct(brain.why).map(([k, p]) => `${lower(JOBS[k]?.label ?? k).replace(/^¡(.*)!$/, '$1')} ${p}%`).join(' · ');
}
const need = v => (1 - v) ** 2;
const SOCIAL = new Set(['fairy', 'penguin', 'parrot', 'toucan', 'bee', 'ant', 'termite', 'duck', 'monkey', 'bat', 'swallow', 'vulture', 'pfish', 'tadpole', 'fly', 'mosquito']);
const AQUA = new Set(['kraken', 'seal', 'leopard', 'seaotter', 'axolotl', 'octopus', 'urchin', 'clam', 'coral', 'penguin', 'pfish', 'tadpole', 'shark', 'whale', 'orca', 'krill', 'turtle', 'crab', 'frog', 'duck', 'caiman', 'heron']);
// Criatura que no lleva la cuenta de sus ganas: se las calcula con su cuerpo y su carácter (sin tocar nada de ella).
export function feelings(c, tick, night) {
  const m = mindOfC(c), S = sensesOf(c), hunger = c.vf ?? 1, energy = c.ve ?? 1, thirst = c.vw ?? 1;
  const sleepy = S.noct ? !night : night, fear = c.mem ? Math.min(1.5, dangerAt(c, c.x, c.y, tick)) : 0;
  const out = {
    [S.hunter ? 'Hunt' : 'Eat']: hunger < 0.97 ? need(hunger) * 1.6 + 0.1 : 0,
    Drink: !AQUA.has(c.k) && thirst < 0.6 ? need(thirst) * 1.8 + 0.2 : 0,
    Rest: need(energy) * 0.9 + (1 - m.active) * 0.08,
    Sleep: bedC(c, sleepy) ? 0.55 + need(c.vs ?? 1) * 0.8 - m.nervous * 0.12 : 0,
    Hide: fear > 0.2 ? fear * (1 - 0.8 * dareOfC(c)) * (0.5 + m.nervous * 0.9 - m.bold * 0.4) : 0,
    Explore: 0.1 + m.curious * 0.22 + m.active * 0.12,
    Social: SOCIAL.has(c.k) ? 0.1 + m.social * 0.4 : 0,
    Play: c.young ? 0.12 + m.active * 0.25 : 0,
  };
  return Object.entries(out).filter(([, s]) => s > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 3);
}
export function critterWants(c, tick, night) {
  if (c.mad?.z) return 'morder al que tenga cerca 100%';
  if (madOf(c, tick)) return 'tirarse encima de todo lo que ve 100%';
  if (c.wrath && c.wrath.st !== 'back') return c.wrath.st === 'charge' ? 'correr al que se le arrimó 100%' : 'hacerle frente al que se le arrimó 100%';
  const list = Array.isArray(c.why) && c.why.length ? c.why : feelings(c, tick, night);
  return pct(list).map(([k, p]) => `${WANT_OF[k]?.[c.k] ?? WANTS[k] ?? k} ${p}%`).join(' · ');
}
