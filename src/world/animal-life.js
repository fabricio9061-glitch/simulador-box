// Vida de los animales más allá de comer y dormir: compañía de la manada, reservas de grasa para los días malos,
// refugio de la lluvia, la nieve y el calor, crías que maman y juegan, peleas de machos en celo,
// aullidos de los lobos y madres que defienden a sus crías.
import { blazing } from './desert.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { B, isWood } from './biomes.js';
import { HARDY, coldAt } from './frost.js';
import { feltOf } from './body-heat.js?v=881';
import { NORTHERN } from './habitat.js';
import { MOLTS, molt } from './winter-coat.js';
import { hotNow } from './climate.js';
import { kindred } from '../data/cerdoli.js';
import { foreign } from '../ai/pride.js';
import { liking } from '../ai/kith.js';
import { tickNow } from '../ai/mind.js';
import { TEMPER, provoke, soloWish } from '../ai/temper.js';
import { rollOf } from '../core/roll.js';

// Especies que viven en grupo: les hace falta la compañía de los suyos. Los lobos, de su manada.
export const social = sp => !!(sp.herd || sp.pack);
const SOCIAL_R = sp => sp.pack ? 9 : 5;                       // a qué distancia sienten que están con los suyos
const isWild = (w, e) => !w.has(e, 'Person');

// Cada 20 ticks: compañía, grasa, defensa de las crías y aullidos.
export function animalLifeSystem(w, grid, rng, tick, isNight) {
  if (tick % 20) return;
  const groups = new Map();
  for (const e of w.query('Needs', 'Species', 'Position')) {
    if (!isWild(w, e) || !w.has(e, 'Health')) continue;
    const id = w.get(e, 'Species').id;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(e);
  }
  for (const [id, list] of groups) {
    const sp = SPECIES[id], R = SOCIAL_R(sp);
    for (const e of list) {
      const n = w.get(e, 'Needs'), p = w.get(e, 'Position'), penned = w.get(e, 'Livestock')?.penned;
      if (NORTHERN.has(id) && !penned) { const b = w.get(e, 'Brain'); if (b && b.likes == null && w.get(e, 'Age')?.ticks < 3000 && coldAt(grid, p.x, p.y)) b.likes = B.frost; }   // nació en la nieve: es de ahí
      if (MOLTS.has(id)) molt(w, grid, e, 20);                  // en la nieve se va poniendo blanco (world/winter-coat.js)
      if (social(sp)) {                                         // compañía: se llena junto a los suyos y baja de a poco estando solo
        let near = 0;
        if (penned) near = 2;                                   // en el corral siempre hay alguien
        else for (const o of list) {
          if (o === e) continue;
          const q = w.get(o, 'Position');
          if (Math.abs(q.x - p.x) <= R && Math.abs(q.y - p.y) <= R && Math.hypot(q.x - p.x, q.y - p.y) <= R && ++near >= 3) break;
        }
        n.social = near ? Math.min(1, (n.social ?? 1) + 0.02 * near) : clamp01((n.social ?? 1) - 20 / (TICKS_PER_DAY * 0.9) * (1 - 1.4 * soloWish(w, e)));   // (al jabalí solitario, andar solo no le pesa: hasta le hace bien)
      }
      // Grasa: bien comido la va guardando; con hambre la gasta.
      let fat = n.fat ?? 0.3;
      if (n.hunger >= 0.9 && fat < 1) {
        const add = Math.min(1 - fat, 0.002);
        fat += add; n.hunger -= add * 0.5;
      } else if (n.hunger < 0.45 && fat > 0.01) {
        const use = Math.min(fat, 0.008);
        fat -= use; n.hunger = Math.min(1, n.hunger + use * 0.8);
      }
      const chill = penned ? 0 : !HARDY.has(id) && coldAt(grid, p.x, p.y) ? 1 : Math.max(0, -feltOf(w.get(e, 'Brain')) - 0.1, ((w.get(e, 'Brain')?.eth?.salt ?? 0) - 0.3) * 0.4);   // con sal en el pelo (la nutria, ai/otters.js) abriga menos
      if (chill) {                                                // en la tierra nevada, al que no es de ahí el frío le quema la grasa (y al que tiene frío en otro lado, un poco); sin grasa, el hambre aprieta
        const cold = 0.00125 * chill;
        if (fat > cold) fat -= cold; else { fat = 0; n.hunger = Math.max(0, n.hunger - 0.0008 * chill); }
      }
      n.fat = fat;
    }
  }
  guardYoung(w, tick);
  if (isNight) howls(w, groups.get('wolf') ?? [], rng, tick);
}

const clamp01 = v => Math.max(0, Math.min(1, v));
// Un depredador va a por una cría y la madre está cerca: se le sube la sangre a la cabeza. Si lo embiste, le hace frente o
// se va depende de cuánto le importa la cría a los de su especie, de su carácter y del miedo que le tenga.
function guardYoung(w, tick) {
  for (const e of w.query('Brain', 'Species', 'Position')) {
    const job = w.get(e, 'Brain').job;
    if (job?.type !== 'Hunt' || job.target == null || !w.has(job.target, 'Health') || w.has(job.target, 'Carcass')) continue;
    const t = job.target, mom = w.get(t, 'Family')?.mother;
    if (mom == null || !w.has(mom, 'Health') || lifeStage(w, t) !== 'young' || !TEMPER[w.get(mom, 'Species').id]) continue;
    const mb = w.get(mom, 'Brain'), mp = w.get(mom, 'Position'), q = w.get(t, 'Position'), mh = w.get(mom, 'Health');
    if (!mb || mh.hp < mh.max * 0.35 || Math.hypot(mp.x - q.x, mp.y - q.y) > 14) continue;   // dormida también despierta
    const T = TEMPER[w.get(mom, 'Species').id];                           // lo que haga sale del enojo y el miedo que sienta (ai/temper.js)
    if (!(mb.ire?.foe === e && mb.ire.why === 'caza' && mb.ire.v > 0.7)) provoke(w, mom, e, 0.95 * T.care, tick, 'caza', t);
  }
}

// Los lobos aúllan de noche: llaman a la manada y los demás contestan y se juntan.
function howls(w, wolves, rng, tick) {
  for (const e of wolves) {
    const b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
    if (b.asleep || lifeStage(w, e) === 'young' || tick < (b.howlAt ?? 0) || rng() > ((n.social ?? 1) < 0.6 ? 0.03 : 0.008)) continue;
    const p = w.get(e, 'Position');
    floatText(p.x, p.y - 1.4, '¡Auuu!', '#cfd8ff');
    b.howlAt = tick + 700 + Math.floor(rng() * 500); b.howled = tick;
    let answered = 0;
    for (const o of wolves) {
      if (o === e) continue;
      const ob = w.get(o, 'Brain'), q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (ob.asleep || d > 40) continue;
      if (d > SOCIAL_R(SPECIES.wolf)) ob.call = { x: Math.floor(p.x), y: Math.floor(p.y), until: tick + 500 };   // se acercan al que llama
      if (answered < 2 && rng() < 0.6) { answered++; floatText(q.x, q.y - 1.4, '¡Auuu!', '#cfd8ff'); ob.howlAt = tick + 600; }
    }
  }
}

// ---- consultas para la IA ----

// Centro de los suyos que tiene alrededor (radio r), sin contarse: [x, y, cuántos] o null.
export function herdCenter(w, e, r) {
  const id = w.get(e, 'Species').id, p = w.get(e, 'Position');
  let sx = 0, sy = 0, k = 0;
  for (const o of w.query('Species', 'Position', 'Health')) {
    if (o === e || !kindred(w.get(o, 'Species').id, id) || w.get(o, 'Livestock')?.penned) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) > r || Math.abs(q.y - p.y) > r) continue;
    sx += q.x; sy += q.y; k++;
  }
  return k ? [sx / k, sy / k, k] : null;
}

// El grupo de su especie más cercano que llega a oír: el que se quedó solo llama (cacarea, bala, muge) y va hacia los que
// le contestan. Más lejos que eso no sabe dónde andan (el lobo, con el aullido, se oye de lejos). Entre los que oye, el que
// tiene más compañeros alrededor, pesando la distancia.
export const CONTACT = { socavon: 70, encono: 70, raigon: 70, amasijo: 70, engendro: 70, lobizon: 50, aracne: 60, sobek: 70, atomo: 60, bigfoot: 80, coloso: 70, lion: 60, gorilla: 40, unicorn: 60, meerkat: 20, elephant: 70, wolf: 45, deer: 20, cow: 22, goat: 18, sheep: 18, pig: 16, cerdoli: 16, boar: 16, chicken: 16 };
export function nearestGroup(w, e) {
  const id = w.get(e, 'Species').id, p = w.get(e, 'Position'), mates = [], R = CONTACT[id] ?? 18;
  for (const o of w.query('Species', 'Position', 'Health')) {
    if (o === e || !kindred(w.get(o, 'Species').id, id) || w.get(o, 'Livestock')?.penned || foreign(w, e, o)) continue;
    const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < R) mates.push([q.x, q.y, d, liking(w.get(e, 'Brain'), o, tickNow())]);
  }
  let best = null, bs = -Infinity;
  for (const [x, y, d, fond] of mates) {
    let k = 0;
    for (const [x2, y2] of mates) if (Math.abs(x2 - x) <= 5 && Math.abs(y2 - y) <= 5) k++;
    const s = k * 6 - d + 14 * fond;                                      // mejor donde está su amigo (ai/kith.js)
    if (s > bs) { bs = s; best = [Math.floor(x), Math.floor(y)]; }
  }
  return best;
}

// ¿Hay algo que lo cubra en esta casilla? Copa de un árbol encima, una mata, o el bosque (según la especie).
// El reparo de un lugar para un animal chico: bajo una mata o un árbol (1), al lado de una, a un salto (0,6), o entre el
// pasto alto (0,5). El ratón de campo de verdad come cerca de las matas, y más cuanto más peligro siente: ahí, entre las
// ramas, a un búho o a un águila les cuesta agarrarlo.
export function shelterAt(grid, x, y) {
  if (!grid.inside(x, y)) return 0;
  const i = y * grid.w + x;
  if (grid.bush[i] || grid.tree[i]) return 1;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const j = (y + dy) * grid.w + x + dx;
    if (grid.bush[j] || grid.tree[j]) return 0.6;
  }
  return (grid.grass[i] ?? 0) >= 0.7 ? 0.5 : 0;
}
// Cuánto le cuesta a un ave de presa agarrar algo en ese lugar (las ramas la frenan; el pasto alto, un poco).
export const brushMul = (grid, x, y) => { const s = shelterAt(grid, Math.floor(x), Math.floor(y)); return s >= 1 ? 0.45 : s >= 0.6 ? 0.8 : s >= 0.5 ? 0.85 : 1; };
export function coverAt(grid, sp, x, y) {
  if (!grid.inside(x, y)) return false;
  const i = y * grid.w + x, up = y > 0 ? i - grid.w : i;
  if (grid.tree[i] || grid.tree[up]) return true;
  if (sp.shelter === 'bush') return !!(grid.bush[i] || grid.bush[up]);
  if (sp.shelter === 'forest') return isWood(grid.map.bio[i]);
  return false;
}

// Motivo para buscar refugio ahora: 'nieve', 'lluvia', 'calor' (el mediodía de un día de calor, o casi cualquiera en el desierto) o null.
export function shelterReason(grid, hour, p = null) {
  if (grid.weather === 'rain') return p && coldAt(grid, p.x, p.y) ? 'nieve' : 'lluvia';
  if (hotNow(grid, hour) || (p && blazing(grid, p.x, p.y, hour))) return 'calor';
  return null;
}

// Rival para el celo: otro macho adulto de su especie, sano y suelto, a menos de 10 casillas.
export function rivalNear(w, e, tick) {
  const id = w.get(e, 'Species').id, p = w.get(e, 'Position');
  let best = null, bd = 10;
  for (const o of w.query('Species', 'Position', 'Health', 'Sex')) {
    if (o === e || !kindred(w.get(o, 'Species').id, id) || w.get(o, 'Sex').sex !== 'M' || w.has(o, 'Livestock')) continue;
    const ob = w.get(o, 'Brain'), h = w.get(o, 'Health');
    if (!ob || ob.asleep || lifeStage(w, o) !== 'adult' || h.hp < h.max * 0.6 || tick < (ob.rutUntil ?? 0) || ob.job?.type === 'Rut') continue;
    const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// Otra cría de su especie para jugar, a menos de 7 casillas.
export function playmateNear(w, e) {
  const id = w.get(e, 'Species').id, p = w.get(e, 'Position');
  let best = null, bd = 7;
  const all = rollOf(w, `kin ${id}`, k => kindred(k, id));
  for (let i = 0; i < all.length; i += 2) {
    const o = all[i], q = all[i + 1];
    if (o === e || !w.has(o, 'Health') || !w.has(o, 'Age') || lifeStage(w, o) !== 'young' || w.get(o, 'Brain')?.asleep) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// ¿Todavía mama? Las crías de mamíferos maman la primera mitad de su infancia (los carnívoros un poco más).
export function suckling(w, e) {
  const sp = SPECIES[w.get(e, 'Species').id], a = w.get(e, 'Age');
  if (sp.eggs || !a || w.has(e, 'Person')) return false;
  const mom = w.get(e, 'Family')?.mother;
  return mom != null && w.has(mom, 'Health') && a.ticks < sp.adultDays * TICKS_PER_DAY * (sp.wean ?? (sp.diet === 'meat' ? 0.6 : 0.45));
}

// Texto de las necesidades nuevas para la ficha del animal.
export function lifeText(w, e, tick) {
  const sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs'), b = w.get(e, 'Brain'), tips = [];
  if (social(sp) && (n.social ?? 1) < 0.45) tips.push(sp.pack ? 'Se siente solo: busca a su manada' : 'Se siente solo: busca a los suyos');
  if ((n.fat ?? 0) > 0.8) tips.push('Bien gordo: tiene reservas para muchos días');
  else if ((n.fat ?? 0) < 0.05 && n.hunger < 0.45) tips.push('Sin reservas de grasa');
  if (suckling(w, e)) tips.push('Todavía mama de su madre');
  if ((b.beatenUntil ?? 0) > tick) tips.push('Perdió una pelea de celo: no se aparea por un tiempo');
  if ((b.rutWonAt ?? -1e9) > tick - TICKS_PER_DAY) tips.push('Ganó una pelea de celo');
  return tips.join(' · ');
}
