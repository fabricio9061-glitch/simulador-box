// Lo que piensa cada uno, en palabras, para la ficha: las tres ganas más fuertes que tiene ahora y cuánto pesa cada una.
// Los animales grandes y los aldeanos lo sacan de su cerebro (ai/utility.js deja brain.why cada vez que piensa); las
// criaturas que deciden con ai/critter-brain.js, de c.why. Las que todavía siguen su rutina por estados (los bichos, la
// garza, el tiburón...) muestran lo que les pide el cuerpo y el carácter en este momento: hambre, sed, cansancio, sueño,
// miedo por lo que recuerdan, ganas de explorar o de estar con los suyos.
import { JOBS as ANIMAL_JOBS } from './jobs/animal-jobs.js';
import { VILLAGER_JOBS } from './jobs/villager-jobs.js';
import { HUMAN_JOBS } from './jobs/human-jobs.js';
import { VITAL_JOBS } from './jobs/vital-jobs.js';
import { ETHOLOGY_JOBS } from './jobs/ethology-jobs.js';
import { MIND_JOBS } from './jobs/mind-jobs.js';
import { SETTLE_JOBS } from './jobs/settle-jobs.js';
import { FILL_JOBS } from './jobs/fill-jobs.js';
import { FAREWELL_JOBS } from './jobs/farewell-jobs.js';
import { COAL_JOBS } from './jobs/coal-jobs.js';
import { WHALE_JOBS } from './jobs/whale-jobs.js?v=387';
import { TOGETHER_JOBS } from './jobs/together-jobs.js?v=387';
import { RUIN_JOBS } from './jobs/ruin-jobs.js?v=387';
import { ORDER_JOBS } from './jobs/order-jobs.js?v=387';
import { TEMPER_JOBS } from './temper.js';
import { STAND_JOBS } from './stand.js';
import { WANTS } from './critter-brain.js';
import { WANT_OF } from './need-words.js';
import { mindOfC, sensesOf } from '../world/critter-mind.js';
import { dangerAt } from './mind.js';

const JOBS = { ...ANIMAL_JOBS, ...VILLAGER_JOBS, ...HUMAN_JOBS, ...VITAL_JOBS, ...ETHOLOGY_JOBS, ...MIND_JOBS, ...SETTLE_JOBS, ...FILL_JOBS, ...COAL_JOBS, ...WHALE_JOBS, ...FAREWELL_JOBS, ...TOGETHER_JOBS, ...RUIN_JOBS, ...ORDER_JOBS, ...TEMPER_JOBS, ...STAND_JOBS };
const pct = list => { const tot = list.reduce((t, [, s]) => t + Math.max(0, s), 0) || 1; return list.map(([k, s]) => [k, Math.round(Math.max(0, s) / tot * 100)]); };
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
// Animal grande o aldeano.
export function brainWants(brain) {
  if (!brain?.why?.length) return '';
  return pct(brain.why).map(([k, p]) => `${lower(JOBS[k]?.label ?? k).replace(/^¡(.*)!$/, '$1')} ${p}%`).join(' · ');
}
const need = v => (1 - v) ** 2;
const SOCIAL = new Set(['penguin', 'parrot', 'toucan', 'bee', 'ant', 'duck', 'monkey', 'bat', 'swallow', 'vulture', 'pfish', 'tadpole', 'fly']);
const AQUA = new Set(['seal', 'penguin', 'pfish', 'tadpole', 'shark', 'whale', 'orca', 'krill', 'turtle', 'crab', 'frog', 'duck', 'caiman', 'heron']);
// Criatura que no lleva la cuenta de sus ganas: se las calcula con su cuerpo y su carácter (sin tocar nada de ella).
export function feelings(c, tick, night) {
  const m = mindOfC(c), S = sensesOf(c), hunger = c.vf ?? 1, energy = c.ve ?? 1, thirst = c.vw ?? 1;
  const sleepy = S.noct ? !night : night, fear = c.mem ? Math.min(1.5, dangerAt(c, c.x, c.y, tick)) : 0;
  const out = {
    [S.hunter ? 'Hunt' : 'Eat']: hunger < 0.97 ? need(hunger) * 1.6 + 0.1 : 0,
    Drink: !AQUA.has(c.k) && thirst < 0.6 ? need(thirst) * 1.8 + 0.2 : 0,
    Rest: need(energy) * 0.9 + (1 - m.active) * 0.08,
    Sleep: sleepy ? 0.55 + need(energy) * 0.8 - m.nervous * 0.12 : 0,
    Hide: fear > 0.2 ? fear * (0.5 + m.nervous * 0.9 - m.bold * 0.4) : 0,
    Explore: 0.1 + m.curious * 0.22 + m.active * 0.12,
    Social: SOCIAL.has(c.k) ? 0.1 + m.social * 0.4 : 0,
    Play: c.young ? 0.12 + m.active * 0.25 : 0,
  };
  return Object.entries(out).filter(([, s]) => s > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 3);
}
export function critterWants(c, tick, night) {
  if (c.wrath && c.wrath.st !== 'back') return c.wrath.st === 'charge' ? 'correr al que se le arrimó 100%' : 'hacerle frente al que se le arrimó 100%';
  const list = Array.isArray(c.why) && c.why.length ? c.why : feelings(c, tick, night);
  return pct(list).map(([k, p]) => `${WANT_OF[k]?.[c.k] ?? WANTS[k] ?? k} ${p}%`).join(' · ');
}
