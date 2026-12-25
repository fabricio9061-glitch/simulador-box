import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan } from './build.js';
import { hutSite } from './housing.js';
import { nameOf } from './family.js';
import { atWar, enemiesOf } from './diplomacy.js';

// Ejército de la aldea: el líder alista soldados cuando hay lobos cerca o la aldea crece,
// manda levantar un cuartel, y los soldados entrenan, se arman, patrullan y defienden.
export const WEAPONS = {
  lanza: { name: 'lanza', attack: 8, cost: { wood: 2 } },
  espada: { name: 'espada', attack: 14, cost: { iron: 2, wood: 1 }, xp: 40 },
};
export const RANKS = [[0, 'Recluta'], [30, 'Soldado'], [80, 'Veterano']];
export const rankOf = s => RANKS.filter(([x]) => s.xp >= x).pop()[1];
export const attackOf = s => 10 + (s.weapon ? WEAPONS[s.weapon].attack : 0) + Math.min(10, Math.floor(s.xp / 10));
export const defenseOf = s => Math.min(0.5, 0.1 + s.xp / 300);        // parte del daño que se evita
export const HOSTILE = ['wolf', 'bear'];             // los zorros no atacan personas
export const GUARD_RADIUS = 14;

// Enemigos despiertos cerca de la aldea. Se calcula una vez cada 10 ticks.
export function hostilesNear(w, village, tick = 0) {
  if (!village?.center) return [];
  const c = village._hostiles;
  if (c && c.w === w && tick - c.tick < 10 && tick >= c.tick) return c.list.filter(e => w.has(e, 'Health'));
  const [cx, cy] = village.center, list = [];
  for (const e of w.query('Species', 'Health', 'Position')) {
    if (!HOSTILE.includes(w.get(e, 'Species').id) || w.get(e, 'Brain')?.asleep) continue;
    const p = w.get(e, 'Position');
    if (Math.hypot(p.x - cx, p.y - cy) < GUARD_RADIUS) list.push(e);
  }
  if (village.relations) {                                       // en guerra: los enemigos que se meten en la aldea
    const real = w.real ?? w;
    for (const e of real.query('Person', 'Health', 'Position', 'Home')) {
      if (!atWar(village, real.get(e, 'Home').village ?? 0)) continue;
      const h = real.get(e, 'Health');
      if (!real.has(e, 'Soldier') && h.hp < h.max * 0.35) continue;      // un civil malherido ya no es amenaza
      const p = real.get(e, 'Position');
      if (Math.hypot(p.x - cx, p.y - cy) < GUARD_RADIUS + 4) list.push(e);
    }
  }
  Object.defineProperty(village, '_hostiles', { value: { w, tick, list }, writable: true, enumerable: false, configurable: true });   // no se guarda
  return list;
}

export function makeBarracks(w, grid, village, x, y) {
  const b = w.create();
  w.add(b, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(b, 'Structure', { kind: 'barracks', name: 'Cuartel', owners: [], beds: 0, village: village?.id ?? 0 });
  grid.blocked[y * grid.w + x] = 1;
  village.barracks = b;
  return b;
}

function log(village, tick, text) {
  (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text });
  if (village.log.length > 30) village.log.shift();
}

export function militarySystem(w, grid, village, tick) {
  if (!village || tick % 300) return;
  const threat = hostilesNear(w, village, tick).length;
  if (threat) village.threatUntil = tick + 2 * TICKS_PER_DAY;          // recuerda que hubo lobos
  const adults = [...w.query('Person', 'Health', 'Home')].filter(e => lifeStage(w, e) !== 'young');
  const soldiers = adults.filter(e => w.has(e, 'Soldier'));
  const war = enemiesOf(village).length > 0, alert = (village.threatUntil ?? 0) > tick || war;
  const want = adults.length < (war ? 4 : 8) ? 0 : Math.max(alert ? 1 : 0, Math.floor(adults.length / (war ? 3 : 6)));   // una aldea chica no puede mantener soldados; en guerra se alistan más
  if (soldiers.length < want) {                                          // alistar al más sano, que no sea el líder ni esté embarazada
    const pick = adults.filter(e => !w.has(e, 'Soldier') && !w.has(e, 'Leader') && !w.has(e, 'Pregnancy'))
      .sort((a, b) => w.get(b, 'Health').hp - w.get(a, 'Health').hp || w.get(a, 'Age').ticks - w.get(b, 'Age').ticks)[0];
    if (pick != null) {
      w.add(pick, 'Soldier', { xp: 0, weapon: null, kills: 0 });
      log(village, tick, `${nameOf(w, pick)} se alistó como ${w.get(pick, 'Sex').sex === 'F' ? 'soldada' : 'soldado'}`);
    }
  } else if (soldiers.length > want && (!alert || adults.length < 6)) {     // sobra uno (o la aldea es muy chica): vuelve a su trabajo
    const s = soldiers[soldiers.length - 1];
    w.remove(s, 'Soldier');
    log(village, tick, `${nameOf(w, s)} dejó el ejército`);
  }
  const hasBarracks = village.barracks != null && w.has(village.barracks, 'Structure');
  if (!hasBarracks) village.barracks = null;
  const planned = grid.planList.some(i => grid.plan[i] === BUILD.BARRACKS && grid.planOwner[i] === (village.id ?? 0));
  if (soldiers.length && !hasBarracks && !planned && village.auto !== false) {                    // el líder ordena levantar un cuartel
    const site = hutSite(grid, village, 'barracks');
    if (site && placePlan(grid, site[0], site[1], BUILD.BARRACKS, village.id ?? 0)) { (village.whys ??= {})[site[1] * grid.w + site[0]] = site.why; log(village, tick, `El líder ordenó construir un cuartel, ${site.why}`); }
  }
}
