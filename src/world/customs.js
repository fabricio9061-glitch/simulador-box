// Las costumbres de cada pueblo. Lo pidió el dueño (30 y 31 dic): que dos pueblos de la misma raza sean distintos según lo que les pasó. Un pueblo de orcos que
// comercia mucho puede volverse pacífico, y otro al que atacaron muchas veces puede vivir armado.
// · El pueblo no tiene mente: la costumbre es lo que tiene en la cabeza su gente (Brain.hum.use), y lo de quien guía pesa más. Cada uno que vivió un ataque, un trato o
//   un hambre lo toma a su modo: al valiente lo empuja a armarse más que al tranquilo, y al sociable un buen trato le cambia más las cosas.
// · Se contagia: cada día cada uno se acerca un poco a lo que hacen los demás, y los chicos más. Por eso dura aunque se mueran los que lo vivieron, y el que se muda
//   lleva lo suyo y de a poco agarra lo del pueblo nuevo. Los que fundan un pueblo arrancan con lo que traen. Si no pasa nada más, se va perdiendo en años.
//   En la naturaleza: grupos vecinos de chimpancés del bosque de Taï rompen nueces cada uno a su manera, y la hembra que llega de otro lado deja la suya y copia la del
//   grupo (Luncz, Wittig y Boesch, 2015, pmc.ncbi.nlm.nih.gov/articles/PMC4614712).
// · Nadie está obligado: la costumbre suma o resta en la cuenta que cada uno ya hacía. La raza no trae ninguna puesta.
// · Nadie aprende de lo que no se enteró: un ataque, un trato o una ayuda le llegan como noticia (world/tidings.js), y el hambre la aprende el que la pasó.
// v.customs = { trade, arms, host, store } de -1 a 1 · v.past = { raids, deals, aids, hungers, s: hasta dónde ya se contó }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { allVillages } from './kingdoms.js';
import { capitalOf } from './realm.js?v=886';
import { rulerOf } from './peoples.js?v=886';

export const USES = ['trade', 'arms', 'host', 'store'];
const HALF = 30, FELT = 0.22, NAMED = 0.3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), id = v => v.id ?? 0, r3 = v => Math.round(v * 1000) / 1000;
// Cuánto mueve cada cosa a uno, según cómo es.
const EVENTS = {
  raids: { arms: m => 0.17 * (0.35 + 0.7 * m.bold + 0.45 * m.nervous), host: m => -0.09 * (1.25 - m.social), trade: m => -0.03 * m.nervous },
  deals: { trade: m => 0.075 * (0.4 + 0.65 * m.social + 0.5 * m.curious), arms: m => -0.025 * (0.5 + m.social), host: m => 0.02 * m.social },
  aids: { host: m => 0.16 * (0.4 + 0.9 * m.social), trade: m => 0.05 * m.social, arms: m => -0.04 * m.social },
  hungers: { store: m => 0.14 * (0.5 + 0.7 * m.nervous + 0.2 * m.active) },
};
export const useOf = (w, e, k) => w.get(e, 'Brain')?.hum?.use?.[k] ?? 0;
export const custom = (v, k) => v?.customs?.[k] ?? 0;
// k: cómo se lo tomó, por cada costumbre (world/tidings.js).
export function learnUse(w, e, what, times, by = {}) {
  const H = (w.get(e, 'Brain').hum ??= { y: {} }), U = (H.use ??= {}), m = mindOf(w, e), k0 = lifeStage(w, e) === 'young' ? 0.6 : 1;
  for (const [k, f] of Object.entries(EVENTS[what])) { const d = f(m) * times * k0 * (by[k] ?? 1), v = U[k] ?? 0; U[k] = r3(clamp(v + d * (d * v > 0 ? 1 - Math.abs(v) : 1), -1, 1)); }   // lo que ya es costumbre cuesta más subirlo
}

// ---- qué les pasó ---- Mira lo que el pueblo ya anota de sí mismo, y cuenta lo nuevo.
function news(w, root, v, folk, tick) {
  const first = !v.past, P = (v.past ??= { raids: 0, deals: 0, aids: 0, hungers: 0, s: {} }), s = P.s, out = {}, R = Object.values(capitalOf(root, v).relations ?? {});
  if (v.raidedAt != null && v.raidedAt - (s.raid ?? -1e9) > TPD / 2) { s.raid = v.raidedAt; out.raids = 1; }
  const deals = R.reduce((n, r) => n + (r.trades ?? 0), 0); if (deals > (s.deals ?? 0)) out.deals = deals - (s.deals ?? 0); s.deals = deals;   // si se firma de cero o cambia de reino, vuelve a contar desde ahí
  const aid = Math.max(-1, ...R.map(r => r.aidAt ?? -1)); if (aid > (s.aid ?? -1)) { s.aid = aid; out.aids = 1; }
  const hungry = folk.filter(e => (w.get(e, 'Needs')?.hunger ?? 1) < 0.25).length; if (folk.length > 2 && hungry > folk.length * 0.35 && tick - (s.hunger ?? -1e9) > TPD) { s.hunger = tick; out.hungers = 1; }
  if (first) return {};                                                    // una partida de antes: lo que ya pasó no se cuenta todo junto
  for (const k in out) P[k] += out[k]; return out;
}
const LOG = { trade: 'ya es costumbre tratar con los de afuera', arms: 'ya es costumbre andar en guardia', host: 'ya es costumbre recibir bien al que llega', store: 'ya es costumbre guardar comida de más' };
export function customSystem(w, root, tick) {
  if (!root || tick % 300 !== 250) return;
  const by = {}; for (const e of w.query('Person', 'Health', 'Home', 'Brain', 'Needs')) if (!w.has(e, 'Carcass')) (by[w.get(e, 'Home').village ?? 0] ??= []).push(e);
  const daily = Math.floor(tick / 300) % (TPD / 300) === 3;
  for (const v of allVillages(root)) {
    const L = by[id(v)]; if (!L?.length || !v.center) continue;
    if (news(w, root, v, L, tick).hungers) for (const e of L) if (!w.get(e, 'Brain').mad && w.get(e, 'Needs').hunger < 0.4) learnUse(w, e, 'hungers', 1);   // lo demás le llega a cada uno cuando se entera (tidings.js)
    if (daily && v.customs) for (const e of L) {                           // lo de los demás se pega, y lo viejo se va perdiendo
      const m = mindOf(w, e), pull = lifeStage(w, e) === 'young' ? 0.2 : 0.03 + 0.09 * m.social, U = ((w.get(e, 'Brain').hum ??= { y: {} }).use ??= {});
      for (const k of USES) { const q = U[k] ?? 0, n = r3((q + (custom(v, k) - q) * pull) * Math.pow(0.5, 1 / HALF)); if (n || k in U) U[k] = n; }
    }
    const R = rulerOf(w, v), C = {}; let sum = 0; for (const k of USES) C[k] = 0;
    for (const e of L) { const x = e === R ? 3 : lifeStage(w, e) === 'young' ? 0.4 : 1; sum += x; for (const k of USES) C[k] += useOf(w, e, k) * x; }
    for (const k of USES) { C[k] = r3(C[k] / sum); if (C[k] > NAMED && !v.past.s['is' + k]) { v.past.s['is' + k] = 1; (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `En el pueblo ${LOG[k]}` }); if (v.log.length > 30) v.log.shift(); } else if (C[k] < 0.15) v.past.s['is' + k] = 0; }
    v.customs = C;
  }
}

// ---- lo que cambia ----
// Cuántos guerreros de más o de menos, por adulto. Al que vive del trato le alcanza con menos.
export const guardK = v => 0.3 * Math.max(0, custom(v, 'arms')) - 0.1 * Math.max(0, custom(v, 'trade'));
// Las ganas de pelear: el que trata con todos tiene mucho que perder.
export const angerK = v => 0.12 * Math.max(0, custom(v, 'arms')) - 0.45 * Math.max(0, custom(v, 'trade')) - 0.1 * custom(v, 'host');
// Cada uno, en lo de todos los días (ai/utility.js): al que aprendió a guardar le tira juntar comida de más; al que aprendió a cuidarse, entrenar.
export function useScores(ctx, e, S) {
  const U = ctx.w.get(e, 'Brain')?.hum?.use; if (!U) return;
  const up = (k, d) => { if (S[k] > 0.04 && S[k] < 0.6) S[k] = Math.min(0.6, S[k] * (1 + d)); };
  if (U.store > 0.1) for (const k of ['Forage', 'Farm', 'Dry', 'FishShore', 'PickFruit', 'SmokeMeat']) up(k, 0.25 * U.store);
  if (U.arms > 0.1) for (const k of ['Train', 'Patrol', 'Lookout']) up(k, 0.3 * U.arms);
}

// ---- en palabras ----
const times = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const TXT = {
  trade: { icon: 'chest', name: 'Tratar con los de afuera', how: 'Salen más seguido a comerciar y piensan dos veces antes de pelear', why: P => P.deals && `Llevan ${times(P.deals, 'un trato', 'tratos')} con otros pueblos` },
  arms: { icon: 'sword', name: 'Vivir en guardia', how: 'Se arman más y desconfían del que no conocen', why: P => P.raids && `Los atacaron ${times(P.raids, 'una vez', 'veces')}` },
  host: { icon: 'heart', name: 'Recibir bien al que llega', how: 'Ayudan antes y ven mejor a los demás', why: P => P.aids && 'Les dieron una mano cuando pasaban hambre' },
  store: { icon: 'berry', name: 'Guardar comida por las dudas', how: 'Juntan aunque no haga falta', why: P => P.hungers && `Pasaron hambre ${times(P.hungers, 'una vez', 'veces')}` },
};
export function customRows(v) {
  const L = USES.map(k => [custom(v, k), k]).filter(q => q[0] > FELT).sort((a, b) => b[0] - a[0]), out = L.map(([, k]) => { const T = TXT[k]; return [T.icon, `${T.how}. ${T.why(v.past ?? {}) || 'Lo traían de donde vivían antes'}`, `${T.name}:`]; });
  if (custom(v, 'host') < -FELT) out.push(['tense', 'Después de los ataques, al que llega lo miran mal', 'Cerrarse a los de afuera:']);
  return out.length ? { sum: out[0][2].slice(0, -1), rows: out } : null;
}
