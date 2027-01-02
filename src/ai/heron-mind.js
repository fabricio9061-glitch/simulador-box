// La mente de la garza: qué quiere hacer ahora. Hasta la v768 seguía una rutina: dormía a las 19:30 en punto, criaba el mismo día todas juntas, con el macho
// que le tocaba, y cambiaba de laguna a la quinta vez que no pescaba nada. Ahora cada una pesa lo que siente (ai/critter-brain.js), lo que sabe y lo que recuerda:
// · Las lagunas (o.waters: número de laguna, cuánto rinde de 0 a 1 y cuándo lo supo). Lo aprende pescando ahí; lo que no ve hace días se le va borrando.
//   En las de verdad, cuánto se quedan en un lugar depende de cuánto sacan (tesis de Durham, etheses.durham.ac.uk/id/eprint/6274).
// · Las horas (o.when: madrugada y mañana, día, tarde, noche): a cuál le sale mejor la pesca. Muchas prefieren el amanecer y el atardecer, y alguna pesca de noche.
// · Su pedazo de orilla: lo defiende la que tiene hambre y donde se pesca bien; con la panza llena deja pescar a otra al lado.
// · La pareja: el macho elige el árbol y llama estirando el cuello; ella mira a los que llaman y elige; él puede echarla las primeras veces, y tienen que querer
//   los dos (animaldiversity.org/accounts/Ardea_cinerea, baynature.org/articles/the-courtship-of-herons). Él trae las ramitas y los dos se turnan en los huevos.
import { decide } from './critter-brain.js';
import { dangerAt } from './mind.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=913';
import { hash } from '../core/rng.js';

const need = v => (1 - v) ** 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const TWIGS = 7;                                                  // viajes con ramitas hasta que el nido queda listo

// ---- lo que sabe de cada laguna ----
export function worthOf(o, id, tick) {                                    // cuánto cree que rinde; null si no la conoce
  const W = o.waters; if (!W) return null;
  for (let i = 0; i < W.length; i += 3) if (W[i] === id) return 0.5 + (W[i + 1] - 0.5) * Math.exp(-(tick - W[i + 2]) / (3 * DAY));
  return null;
}
export function learnWater(o, id, by, tick) {
  const v = Math.round(clamp((worthOf(o, id, tick) ?? 0.55) + by) * 100) / 100, W = o.waters ??= [];
  for (let i = 0; i < W.length; i += 3) if (W[i] === id) { W[i + 1] = v; W[i + 2] = tick; return; }
  W.push(id, v, tick); if (W.length > 36) W.splice(0, 3);
}
// ---- a qué hora le sale mejor ----
const slot = h => h >= 5 && h < 8.5 ? 0 : h >= 8.5 && h < 16.5 ? 1 : h >= 16.5 && h < 20.5 ? 2 : 3;
const hoursOf = o => o.when ??= [0.6, 0.45, 0.6, 0.22].map((v, i) => Math.round(clamp(v + (hash(o.e ?? 0, i, 517) - 0.5) * 0.3) * 100) / 100);
export function learnHour(o, hour, good) { const H = hoursOf(o), i = slot(hour); H[i] = Math.round(clamp(good ? H[i] + (1 - H[i]) * 0.18 : H[i] * 0.94, 0.08, 0.95) * 100) / 100; }

// ---- los suyos ----
const kin = (a, b) => a.fam && b.fam && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
export const mateOf = o => o.mate && !o.mate.gone && o.mate.mate === o ? o.mate : null;
export const clutchOf = o => o.eggs ? o : mateOf(o)?.eggs && o.mate.home === o.home ? o.mate : null;   // quién de los dos lleva la cuenta de los huevos
export const chicksOf = (grid, o) => o.young || !(o.home >= 0) ? [] : onesOf(grid, 'heron').filter(c => c.k === 'heron' && !c.gone && c.young && c.nest && c.home === o.home);
export const cryOf = (grid, o) => chicksOf(grid, o).reduce((a, c) => Math.max(a, 1 - (c.vf ?? 1)), 0);   // cuánto pían de hambre los suyos
export const season = env => env.phase <= 1;                              // crían una vez por año, al empezar
const ready = (o, env) => !o.young && season(env) && o.bredYear !== env.year && (o.vf ?? 0) > 0.42 && !breedBlockC(o);
// Cuánto le gusta ese macho que llama: cómo está, si ya criaron juntos, qué tan lejos queda, si la echó, y su propio gusto.
export function appeal(o, m, tick) {
  return 0.3 * (m.vh ?? 1) + 0.25 * (m.vf ?? 0.6) + 0.12 * mindOfC(m).bold + (hash(o.e ?? 0, m.e ?? 0, 91) - 0.5) * 0.3 + (o.exE === m.e ? 0.35 : 0)
    - Math.min(0.3, gap(o, m) / 150) - (o.shunE === m.e && tick - (o.shunAt ?? -1e9) < 400 ? 0.6 : 0) - (kin(o, m) ? 0.6 : 0) - Math.min(0.2, dangerAt(o, m.x, m.y, tick) * 0.3);
}
function suitor(grid, o, tick, env) {
  const m0 = mindOfC(o), bar = 0.4 + m0.nervous * 0.2 - Math.max(0, tick / DAY - env.year * 8) * 0.12;   // cuanto más avanza la época, menos exige
  let best = null, bs = bar;
  for (const m of onesOf(grid, 'heron')) if (m.k === 'heron' && !m.gone && m.sex === 'M' && m.wooing && !mateOf(m) && gap(o, m) < 60) { const s = appeal(o, m, tick); if (s > bs) { bs = s; best = m; } }
  return best && [best, bs];
}
// Él la deja quedarse o la echa: al desconfiado le cuesta más, y con cada visita afloja.
export const lets = (m, f, rng) => rng() < 0.25 + mindOfC(m).social * 0.35 - mindOfC(m).nervous * 0.15 + (m.exE === f.e ? 0.5 : 0) + (m.calls ?? 0) * 0.22;

// ---- otra pescando al lado ----
const claim = (o, tick) => need(o.vf ?? 1) * 0.6 + (worthOf(o, o.L, tick) ?? 0.5) * 0.45 + mindOfC(o).bold * 0.35 + (mateOf(o) && o.home >= 0 ? 0.12 : 0) + Math.min(0.15, (tick - (o.lakeAt ?? 0)) / DAY * 0.1);
export const stays = (o, by, tick) => claim(o, tick) + (o.vh ?? 1) * 0.4 + (o.shooE === by.e ? -0.2 : 0);   // la que se queda: por lo que le importa el lugar y lo entera que está
function rival(grid, o, tick) {
  if (o.young || tick < (o.chaseAt ?? 0)) return null;
  let best = null, bd = 6;
  for (const c of onesOf(grid, 'heron')) {
    if (c.k !== 'heron' || c === o || c.gone || c.L !== o.L || (c.s !== 'wade' && c.s !== 'walk') || mateOf(o) === c || kin(o, c) && c.young) continue;
    const d = gap(c, o); if (d < bd) { bd = d; best = c; }
  }
  return best;
}

// ---- adónde irse a pescar ----
// lakes: las lagunas donde se puede. at(L): un punto de su orilla. De la que no conoce no sabe nada: la curiosa se imagina que es buena, la nerviosa que no. Con hambre, lejos deja de parecer lejos.
export function betterWater(o, lakes, at, bad, tick) {
  const m = mindOfC(o), here = worthOf(o, o.L, tick) ?? 0.5; let best = null, bs = 0.06;
  for (const L of lakes) {
    if (L.id === o.L) continue;
    const p = at(L); if (!p) continue;
    const w = worthOf(o, L.id, tick) ?? 0.4 + m.curious * 0.25 - m.nervous * 0.1;
    const s = w * (bad(L) ? 0.2 : 1) - here - Math.hypot(p[0] - o.x, p[1] - o.y) / 220 * (0.25 + 0.75 * (o.vf ?? 1)) - Math.min(0.3, dangerAt(o, p[0], p[1], tick) * 0.4);
    if (s > bs) { bs = s; best = L; }
  }
  return best && { L: best, gain: bs };
}

// Lo que quiere ahora. see: { prey: hay algo a tiro (0 a 1), move: lo de betterWater, up: está en el árbol }. Devuelve [ganas, con quién o adónde].
export function heronWant(grid, rng, o, tick, env, see) {
  const m = mindOfC(o), vf = o.vf ?? 1, luck = hoursOf(o)[slot(env.hour)], here = worthOf(o, o.L, tick) ?? 0.55;
  const kids = chicksOf(grid, o), cry = cryOf(grid, o), pal = mateOf(o), nest = clutchOf(o);
  const care = 0.5 + m.social * 0.3 + (o.sex === 'F' ? 0.1 : 0), with_ = {};
  const fish = vf < 0.97 || kids.length ? (need(vf) * 1.6 + (vf < 0.85 ? 0.12 : 0) + (kids.length ? 0.2 + cry * care : 0) + see.prey * (vf < 0.9 ? 0.2 : 0)) * (0.55 + 0.9 * luck) * (0.25 + 0.95 * here) : 0;
  const S = { Hunt: fish };
  if (see.move && (vf < 0.85 || o.roam)) S.Move = see.move.gain * (0.35 + need(vf) * 1.8 + m.curious * 0.35 + (o.roam ? 0.7 : 0) + cry * care) * (nest ? 0.6 : 1);   // con nido también sale a pescar lejos, y vuelve
  if (S.Move && o.want === 'Hunt') S.Move += 0.35 * Math.min(1, (o.miss ?? 0) / 5);   // cada espera en vano le va gastando la paciencia de seguir acá
  // El nido: los huevos, o los pichones de pocas horas, que todavía no se tapan solos.
  const tiny = kids.some(c => tick - (c.born ?? 0) < DAY * 0.6), sitting = o.sit, other = pal?.sit ? pal : null;
  if (nest || tiny) {
    const turn = other ? clamp((tick - (other.sitAt ?? tick)) / (DAY * 0.35)) * 0.75 * clamp(vf * 1.4) : 0;   // el otro lleva rato echado: le toca
    S.Brood = tick < (o.off ?? 0) ? 0 : (other ? turn : 0.62 + care * 0.35 + (nest?.eggs?.cold ?? 0) / DAY) * (nest ? 1 : 0.8);
  }
  // Un nido en marcha
  const mine = o.home >= 0 && pal?.home === o.home && !nest && !kids.length && ready(o, env);
  if (mine && o.sex === 'M' && (o.twigs ?? 0) < TWIGS && !env.night) S.Den = 0.4 + m.active * 0.25 + care * 0.15;
  if (mine && o.sex === 'F' && (pal.twigs ?? 0) >= TWIGS) S.Lay = 0.95;
  // Buscar pareja
  if (!pal && ready(o, env) && !env.night) {
    if (o.sex === 'M') S.Court = 0.3 + m.bold * 0.15 + m.social * 0.15 + vf * 0.1;
    else { const q = suitor(grid, o, tick, env); if (q) { with_.Court = q[0]; S.Court = 0.35 + (q[1] - 0.3) * 0.7; } }
  }
  // Otra le está pescando al lado
  const R = !see.up && vf < 0.9 ? rival(grid, o, tick) : null;
  if (R) { const c = claim(o, tick) - m.social * 0.25; if (c > 0.3) { S.Spar = c; with_.Spar = R; } }
  const want = decide(o, tick, rng, {
    can: ['Hunt', 'Move', 'Brood', 'Den', 'Lay', 'Court', 'Spar', 'Hide', 'Explore', 'Rest', 'Groom', ...(sitting ? [] : ['Sleep'])],   // la que empolla duerme ahí mismo
    prey: see.prey, night: env.night, extra: S, scale: { Explore: 0.45 }, add: { Rest: 0.03 + vf * 0.05, Groom: 0.07 },
  });
  return [want, want === 'Move' ? see.move.L : with_[want]];
}

// ---- lo que piensa, y qué hizo en su vida (la ficha) ----
export function heronThought(c, tick) {
  if (c.s === 'stir') return 'Revuelvo el barro con la pata: lo que esté escondido va a salir.';
  if (c.s === 'bait') return 'Dejo una pluma en el agua y espero: los peces vienen a ver qué es.';
  if (tick - (c.lostAt ?? -1e9) < 300) return 'Me echaron: este pedazo de orilla ya tenía dueña. Busco otro.';
  if (tick - (c.shunAt ?? -1e9) < 300) return 'Me echó de su árbol. Capaz que después se le pasa.';
  if (c.young && c.nest) return '';
  const w = worthOf(c, c.L, tick), H = c.when;
  switch (c.want) {
    case 'Court': return c.sex === 'M' ? 'Este árbol es bueno para un nido. Estiro el cuello y llamo: alguna me va a oír.' : 'Ese que llama me gusta. Voy a ver qué tal es.';
    case 'Den': return 'Una ramita más y va tomando forma.';
    case 'Lay': return 'El nido ya está firme: es hora de poner.';
    case 'Brood': return c.sit ? c.eggs || c.mate?.eggs ? 'Me quedo echada sobre los huevos hasta que me venga a relevar.'.replace('echada', c.sex === 'M' ? 'echado' : 'echada') : 'Son muy chiquitos: les doy calor.' : 'Me toca cuidar el nido.';
    case 'Move': return w != null && w < 0.4 ? 'Acá hace rato que no saco nada. Me acuerdo de otra laguna mejor.' : 'Voy a probar en otra laguna.';
    case 'Hunt': return w != null && w > 0.7 ? 'En esta laguna siempre sale algo.' : w != null && w < 0.3 ? 'Acá casi no pica nada. Un rato más y me voy.' : H && Math.max(...H) === H[slot(hourOf(tick))] ? 'Esta es mi mejor hora para pescar.' : '';
    case 'Rest': return (c.vf ?? 0) > 0.75 ? 'Ya comí. Me quedo quieta un rato.'.replace('quieta', c.sex === 'M' ? 'quieto' : 'quieta') : '';
    default: return '';
  }
}
const HOURS = ['al amanecer', 'a pleno día', 'al atardecer', 'de noche'];
export function heronLife(c, times) {
  const out = [];
  if (c.when && !c.young) out.push(`Le va mejor pescando ${HOURS[c.when.indexOf(Math.max(...c.when))]}`);
  if (c.bait) out.push(`Sabe pescar con carnada: pone una pluma en el agua (${c.baitBy === 'sola' ? 'se le ocurrió' : 'lo aprendió mirando a otra'})`);
  if (c.chased) out.push(`Echó ${times(c.chased, 'una vez', 'veces')} a otra garza de su orilla`);
  if (mateOf(c)) out.push(c.sex === 'F' ? 'Eligió a su pareja' : 'Tiene pareja: lo eligió ella');
  return out;
}
