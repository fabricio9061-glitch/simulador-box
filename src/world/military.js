import { custom, guardK } from './customs.js?v=809';
import { dread, lost } from './renown.js?v=809';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan } from './build.js';
import { hutSite } from './housing.js';
import { nameOf } from './family.js';
import { enemiesOf } from './diplomacy.js';
import { invaders, inTown } from './invaders.js?v=809';
import { spotted } from './watch.js?v=809';
import { mindOf } from '../ai/mind.js';
import { floatText } from '../core/fx.js';
import { RACE_ARMS } from '../data/race-arms.js?v=809';

// Ejército de la aldea: el líder alista soldados cuando hay lobos cerca o la aldea crece,
// manda levantar un cuartel, y los soldados entrenan, se arman, patrullan y defienden.
export const WEAPONS = {
  lanza: { name: 'lanza', attack: 8, cost: { wood: 2 } },
  espada: { name: 'espada', attack: 14, cost: { iron: 2, wood: 1 }, xp: 40 },
  ...RACE_ARMS,                                                            // las de los guerreros de cada raza (race-army.js)
};
export const RANKS = [[0, 'Recluta'], [30, 'Soldado'], [80, 'Veterano']];
export const rankOf = s => RANKS.filter(([x]) => s.xp >= x).pop()[1];
export const attackOf = s => 10 + (s.weapon ? WEAPONS[s.weapon].attack : 0) + Math.min(10, Math.floor(s.xp / 10));
export const defenseOf = s => Math.min(0.5, 0.1 + s.xp / 300);        // parte del daño que se evita
export const HOSTILE = ['wolf', 'lion', 'bear'];             // los zorros no atacan personas
export const GUARD_RADIUS = 14;

// Rendirse. Contra gente casi nadie pelea hasta morir: el soldado malherido baja las armas, cada uno a su altura (el valiente aguanta
// más y alguno muy valiente no se rinde nunca), y el otro lo deja irse, salvo que sea duro y sin compasión. Queda en brain.yielded
// y dura hasta que se cura o pasan dos días: mientras tanto nadie lo toma por enemigo y él no vuelve a la guerra.
export const yielded = (w, e, tick) => { const B = w.get(e, 'Brain'), y = B?.yielded; if (B?.captive || B?.freed > tick) return true; if (!y) return false;   // (preso, o recién soltado: world/captive.js)
  const h = w.get(e, 'Health'); return tick - y.at < 2 * TICKS_PER_DAY && h.hp < h.max * 0.8; };
const ruthless = (w, e) => { const m = mindOf(w, e); return m.social < 0.3 && m.bold > 0.6; };
export function giveUp(w, e, foe, tick) {
  const h = w.get(e, 'Health'), b = w.get(e, 'Brain'), bold = mindOf(w, e).bold; let D = 0;                    // D: cuánto le teme, si sabe quién es (renown.js)
  if (!b || h.hp <= 0 || yielded(w, e, tick) || (D = foe != null ? dread(w, foe === e ? null : e, foe) : 0, bold > 0.88 + 0.1 * D) || h.hp > h.max * (0.5 - 0.2 * bold + 0.18 * D) || (foe != null && ruthless(w, foe))) return false;
  b.yielded = { at: tick, to: foe ?? null }; if (foe != null && w.has(foe, 'Person')) lost(w, e, foe);
  const p = w.get(e, 'Position'); floatText(p.x, p.y - 1, '¡Me rindo!', '#f4e6c8', 'people');
  return true;
}

// Enemigos despiertos cerca de la aldea. Se calcula una vez cada 10 ticks.
export function hostilesNear(w, village, tick = 0, grid = null) {
  if (!village?.center) return [];
  const c = village._hostiles;
  if (c && c.w === w && tick - c.tick < 10 && tick >= c.tick) return c.list.filter(e => w.has(e, 'Health'));
  const [cx, cy] = village.center, list = [];
  for (const e of w.query('Species', 'Health', 'Position')) {
    const b = w.get(e, 'Brain');
    if (!(HOSTILE.includes(w.get(e, 'Species').id) || b?.eth?.rage > 0.3 || b?.mad?.z) || b?.asleep || (b?.retreat && tick < b.retreat.until)) continue;   // el que ya se va no hace falta correrlo
    if (village.race === 'elf' && !(b?.eth?.rage > 0.3 || b?.mad?.z) && b?.job?.type !== 'Hunt') continue;   // los elfos conviven con las fieras: solo salen contra la que está atacando
    const p = w.get(e, 'Position');
    if (Math.hypot(p.x - cx, p.y - cy) < GUARD_RADIUS || (spotted(village, e, tick) && inTown(grid, village, p, 4))) list.push(e);   // o el que vio un guardia en la frontera y no se quiso ir (watch.js)
  }
  list.push(...invaders(w, grid, village, tick));                 // y la gente de otro reino que vino a atacar (invaders.js)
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
  const threat = hostilesNear(w, village, tick, grid).length;
  if (threat) village.threatUntil = tick + 2 * TICKS_PER_DAY;          // recuerda que hubo lobos
  const adults = [...w.query('Person', 'Health', 'Home')].filter(e => lifeStage(w, e) !== 'young');
  const soldiers = adults.filter(e => w.has(e, 'Soldier'));
  const foes = enemiesOf(village), bled = foes.some(k => (village.relations[k].lost ?? 0) > 0.15);   // con tantos muertos, nadie más quiere ir
  const war = foes.length > 0 && !bled, alert = (village.threatUntil ?? 0) > tick || foes.length > 0;
  const want = adults.length < (war ? 4 : custom(village, 'arms') > 0.35 ? 6 : 8) ? 0 : Math.max(alert ? 1 : 0, Math.floor(adults.length / (war ? 3 : 6) + adults.length * guardK(village)));   // una aldea chica no puede mantener soldados; en guerra se alistan más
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
  if (soldiers.length && village.rooted && !hasBarracks && !planned && village.auto !== false) {                    // el líder ordena levantar un cuartel
    const site = hutSite(grid, village, 'barracks');
    if (site && placePlan(grid, site[0], site[1], BUILD.BARRACKS, village.id ?? 0)) { (village.whys ??= {})[site[1] * grid.w + site[0]] = site.why; log(village, tick, `El líder ordenó construir un cuartel, ${site.why}`); }
  }
}
