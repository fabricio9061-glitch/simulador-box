import { frail } from './unicorn-curse.js?v=935';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';

// Aprender un oficio: cada vez que alguien termina un trabajo gana un poco de práctica (cada vez menos, cuanto más sabe).
// Con práctica trabaja más rápido (hasta casi la mitad del tiempo). Los chicos aprenden mirando a sus padres: cada día
// se les pega algo de lo que saben. Al repartir tareas, el líder prefiere a quien mejor sabe hacer cada cosa.
export const SKILLS = {
  farm: { name: 'agricultura', title: ['Granjero', 'Granjera'] },
  wood: { name: 'tala', title: ['Leñador', 'Leñadora'] },
  build: { name: 'construcción', title: ['Constructor', 'Constructora'] },
  fish: { name: 'pesca', title: ['Pescador', 'Pescadora'] },
  gather: { name: 'recolección', title: ['Recolector', 'Recolectora'] },
  herd: { name: 'ganadería', title: ['Pastor', 'Pastora'] },
  mine: { name: 'minería', title: ['Minero', 'Minera'] },
  hunt: { name: 'caza', title: ['Cazador', 'Cazadora'] },
  trade: { name: 'negociación', title: ['Comerciante', 'Comerciante'] },      // el que sabe regatear saca más por lo que lleva (ai/jobs/trade-jobs.js)
};
export const TASK_SKILL = { farmer: 'farm', logger: 'wood', builder: 'build', fisher: 'fish', gatherer: 'gather', herder: 'herd', miner: 'mine', hunter: 'hunt' };

export const skill = (w, e, k) => w.get(e, 'Skills')?.[k] ?? 0;
// Tiempo que lleva un trabajo: 1 sin práctica, 0.55 con mucha.
export const pace = (w, e, k) => (1 - 0.45 * skill(w, e, k)) / frail(w.get(e, 'Brain'));   // (con media vida, tarda más en todo: world/unicorn-curse.js)

export function practice(ctx, e, k, amt = 0.03) {
  const { w } = ctx;
  if (!w.has(e, 'Person')) return;
  let s = w.get(e, 'Skills'); if (!s) { s = {}; w.add(e, 'Skills', s); }
  const before = s[k] ?? 0, young = lifeStage(w, e) === 'young';
  s[k] = Math.min(1, before + (1 - before) * amt * (young ? 1.5 : 1));   // los jóvenes aprenden más rápido
  if (before < 0.6 && s[k] >= 0.6 && ctx.village) {
    const p = w.get(e, 'Person'), f = w.get(e, 'Sex')?.sex === 'F';
    (ctx.village.log ??= []).push({ day: Math.floor(ctx.tick / TICKS_PER_DAY) + 1, text: `${p.name} ya es ${f ? 'experta' : 'experto'} en ${SKILLS[k].name}` });
  }
}

// Una vez por día: los chicos aprenden de su madre y de su padre (la pareja de la madre).
export function teachSystem(w, tick) {
  if (tick % TICKS_PER_DAY) return;
  for (const c of w.query('Person', 'Family')) {
    if (lifeStage(w, c) !== 'young') continue;
    const mom = w.get(c, 'Family').mother, dad = mom != null ? w.get(mom, 'Family')?.partner : null;
    for (const par of [mom, dad]) {
      const ps = par != null && w.get(par, 'Skills');
      if (!ps) continue;
      let cs = w.get(c, 'Skills'); if (!cs) { cs = {}; w.add(c, 'Skills', cs); }
      for (const [k, v] of Object.entries(ps)) if (v > (cs[k] ?? 0)) cs[k] = (cs[k] ?? 0) + (v - (cs[k] ?? 0)) * 0.05;
    }
  }
}

// Texto para el panel: los dos oficios que mejor sabe.
export function skillsText(w, e) {
  const s = w.get(e, 'Skills'); if (!s) return '';
  const f = w.get(e, 'Sex')?.sex === 'F';
  const top = Object.entries(s).filter(([, v]) => v >= 0.12).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return top.map(([k, v]) => `${SKILLS[k].title[f ? 1 : 0]} ${v >= 0.6 ? (f ? 'experta' : 'experto') : v >= 0.3 ? 'hábil' : 'aprendiz'} (${Math.round(v * 100)}%)`).join(' · ');
}
