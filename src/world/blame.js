// Después de un crimen: el que lo hizo miente, puede pagar uno que no fue, y los suyos lo entregan, lo esconden o se van con él. Lo pidió el dueño (2 ene).
// Las mentiras se dicen charlando (`mouth`, en tidings.js); el juicio es `judge`, en cannibal.js; las tareas, ai/jobs/blame-jobs.js.
// · En la vida real, de 836 condenados por asesinato que después se supo que eran inocentes, en el 68 % alguien había mentido o acusado en falso, y en el 24 % un testigo se
//   había confundido de persona (deathpenaltyinfo.org, «Causes of Wrongful Convictions», 2017). Por eso acá el inocente casi siempre paga por una mentira, no por azar.
// · A los más queridos se los protege más cuanto más grave es lo que hicieron, aunque haya que mentir, y muchos se lo hacen pagar en privado
//   (news.umich.edu, «Commit a crime? Loved ones got your back», 2019, más de 2.800 personas). Entregarlo es lo menos común, pero pasa.
// Noticia N ('flesh') del pariente: N.way 'hide', 'turn' o 'go' · N.guilt: vio pagar a uno que no fue, y ya lo pensó.
// Brain.blame: { go: a quién sigue · do: { k: 'TurnIn' o 'CoverFor', who, id } }
// Brain.flesh: found: encontraron el cuerpo · low: { until, by } está escondido en su casa · hid: ya se escondió una vez · framed: { name, at, out, clear } pagó por otro · goat: a quién culpa
// v.talk 'flesh': wrong: { who, name } el que pagó sin haber sido · turned: a quién entregó su familia · lost: cuándo lo buscaron y no lo encontraron
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { atHome, homeOf } from '../ai/bedtime.js?v=946';
import { lifeStage } from '../entities/spawn.js';
import { nameOf } from './family.js';
import { allVillages } from './kingdoms.js';
import { bond, opinion } from './social.js';
import { feel } from './feelings.js';
import { kin, tally } from './brawl.js?v=946';
import { rulerOf } from './peoples.js?v=946';
import { newsExile, newsOf } from './tidings.js?v=946';

const F = (w, e) => w.get(e, 'Sex')?.sex === 'F', townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, one = s => (s ?? 'alguien').split(' ')[0];
const alive = (w, e) => e != null && w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass'), flesh = (w, e) => (w.get(e, 'Brain').flesh ??= {});
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); };
const REL = { p: ['su pareja', 'su pareja'], m: ['su padre', 'su madre'], c: ['su hijo', 'su hija'], h: ['su hermano', 'su hermana'] };
// Qué es o para e, en palabras.
export const relOf = (w, e, o) => { const f = w.get(e, 'Family') ?? {}, g = w.get(o, 'Family') ?? {}, k = f.partner === o || g.partner === e ? 'p' : f.mother === o || f.father === o ? 'm' : g.mother === e || g.father === e ? 'c' : 'h'; return REL[k][F(w, o) ? 1 : 0]; };
const believers = (w, v, N) => [...w.query('Person', 'Brain', 'Home')].filter(o => townOf(w, o) === (v.id ?? 0) && o !== N.d.who && lifeStage(w, o) !== 'young' && newsOf(w, o).some(q => q.id === N.id && q.take !== 'doubt' && q.d.who === N.d.who));

// ---- la familia ----
// Lo que hace cada uno cuando cree que uno de los suyos hizo algo así.
export function wayOf(w, e, x, N) {
  const m = mindOf(w, e), op = opinion(w, e, x), grave = N.d.kill || N.d.tried ? 1 : 0, dear = N.d.near?.[e] ? 1 : 0, h = k => 0.3 * (hash(e, N.at, k) - 0.5), mate = w.get(e, 'Family')?.partner === x;
  const S = { hide: 0.42 + 0.45 * op + 0.12 * grave + 0.1 * m.social - 0.45 * dear + h(6501), turn: 0.34 - 0.55 * op + 0.2 * m.bold + 0.12 * m.social + 0.6 * dear + (grave ? 0.05 : -0.25) + h(6502), go: !grave || w.has(e, 'Leader') || w.has(e, 'Pregnancy') ? -1 : 0.16 + 0.55 * op + 0.2 * m.bold + 0.1 * m.active + (mate ? 0.12 : 0) - 0.5 * dear + h(6503) };
  return Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a), 'hide');
}
function family(w, grid, root, v, e, N, tick) {
  const x = N.d.who, T = v.talk?.find(t => t.id === N.id), b = w.get(e, 'Brain'); if (!T || T.judged?.includes?.(x)) { if (b.blame?.do?.id === N.id) b.blame.do = undefined; }
  if (!T) return; const rel = relOf(w, e, x);
  if (!N.way) {
    N.way = wayOf(w, e, x, N); tally(grid, `familia:${N.way}`);
    feel(w, e, N.way === 'turn' ? 'enojo' : 'tristeza', `sabe lo que hizo ${rel}`, tick, TPD / 3); if (N.way !== 'go') bond(w, e, x, N.way === 'turn' ? -0.25 : -0.08, false);   // lo protege, pero se lo hace pagar en privado
  }
  // Vio pagar a uno que no fue por cuidar al suyo: a algunos eso no los deja dormir.
  if (N.way !== 'turn' && !N.guilt && T.wrong && T.wrong.who !== x) {
    N.guilt = 1; const m = mindOf(w, e), M = w.get(e, 'Mood'); if (M) M.stress = Math.min(0.95, M.stress + 0.1 + 0.15 * m.social); feel(w, e, 'tristeza', `${one(T.wrong.name)} pagó por lo que hizo ${rel}`, tick, TPD / 2);
    if (0.55 * m.social + 0.25 * m.bold + 0.2 * Math.max(0, opinion(w, e, T.wrong.who)) - 0.35 * opinion(w, e, x) + 0.3 * (hash(e, N.at, 6504) - 0.5) > 0.35) { N.way = 'turn'; tally(grid, 'familiaNoAguanta'); }
  }
  if (T.judged?.includes?.(x)) return; if (v.trek?.members?.includes(x) || v.banish?.some(q => q.who === x)) { if (b.blame?.do?.id === N.id) b.blame.do = undefined; return; }   // ya se está yendo
  const hot = believers(w, v, N).filter(o => !kin(w, o, x)).length;
  if (N.way === 'turn') { if (T.turned !== x) (b.blame ??= {}).do = { k: 'TurnIn', who: x, id: N.id }; else if (b.blame?.do?.id === N.id) b.blame.do = undefined; return; }
  if (hot < 2 || v.sentence?.who === x) return;                            // todavía nadie lo señala: callarse alcanza
  if (N.way === 'hide') { const K = flesh(w, x); if (!K.hid && homeOf(w, x) != null) (b.blame ??= {}).do = { k: 'CoverFor', who: x, id: N.id }; else if (b.blame?.do?.id === N.id) b.blame.do = undefined; return; }
  if (N.way === 'go' && !T.fled?.includes(x) && !v.trek && !v.banish?.length && !v.evac && !v.raid && opinion(w, x, e) > -0.1) { (b.blame ??= {}).go = x; runAway(w, grid, root, v, x, [e], T, tick); }
}
// Se va antes de que el pueblo decida. Con quién: los de la familia que no lo quieren dejar (banish, en settlers.js, los suma por `Brain.blame.go`).
function runAway(w, grid, root, v, x, with_, T, tick) {
  (T.fled ??= []).push(x); const L = rulerOf(w, v); (v.banish ??= []).push({ who: x, fled: true, by: L }); tally(grid, with_.length ? 'huyeConFamilia' : 'huyeSolo');
  log(v, tick, `${nameOf(w, x)} se escapó antes de que el pueblo decidiera${with_.length ? `, y ${with_.map(o => nameOf(w, o)).join(' y ')} se fue con ${F(w, x) ? 'ella' : 'él'}` : ''}`);
  newsExile(w, root, v, { who: x, by: L, doer: L, kind: 'exile', at: tick, voted: true, name: nameOf(w, x) }, 'fled', with_, tick);
}
// El que lo hizo, cuando ya varios lo señalan: los hay que se van solos.
function culprit(w, grid, root, v, x, N, tick) {
  const T = v.talk?.find(t => t.id === N.id); if (!T || N.ran || !(N.d.kill || N.d.tried) || T.judged?.includes?.(x) || T.fled?.includes(x) || v.sentence?.who === x || v.trek || v.banish?.length || flesh(w, x).low || believers(w, v, N).length < 2) return;
  N.ran = 1; const m = mindOf(w, x); if (0.35 * m.active + 0.3 * m.nervous + 0.3 * hash(x, N.at, 6505) > 0.62) runAway(w, grid, root, v, x, [], T, tick);
}
// ---- cada paso ---- (main.js)
export function blameSystem(w, grid, root, tick) {
  if (tick % 60 !== 25 || !root || grid.arena) return;
  for (const v of allVillages(root)) {
    if (!v.talk?.some(t => t.k === 'flesh')) continue;
    for (const e of w.query('Person', 'Brain', 'Home', 'Health')) {
      const b = w.get(e, 'Brain'); if (townOf(w, e) !== (v.id ?? 0) || b.mad?.z || lifeStage(w, e) === 'young') continue;
      for (const N of newsOf(w, e)) if (N.k === 'flesh' && N.t === (v.id ?? 0) && N.take !== 'doubt' && tick - N.at < 8 * TPD && alive(w, N.d.who) && townOf(w, N.d.who) === N.t) { if (N.d.who === e) culprit(w, grid, root, v, e, N, tick); else if (N.d.vict !== e && kin(w, e, N.d.who)) family(w, grid, root, v, e, N, tick); }
    }
  }
}
// ---- las ganas ---- (ai/utility.js)
export function blameScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), cur = b.job?.type, n = w.get(e, 'Needs'); if (grid.arena || b.mad?.z || b.captive || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.TakeCover > 0) return;
  const L = b.flesh?.low; if (L) { if (tick > L.until || n.hunger < 0.2 || (n.thirst ?? 1) < 0.2 || homeOf(w, e) == null) b.flesh.low = undefined; else { if (!(cur === 'Rest' || b.asleep || n.sleep < 0.12)) o.HideHome = 2.2; return; } }   // con sueño duerme ahí adentro, y sigue escondido
  const D = b.blame?.do; if (!D || b.asleep || b.inside || lifeStage(w, e) === 'young') return; if (!alive(w, D.who)) { b.blame.do = undefined; return; }
  if (cur === D.k || n.hunger > 0.2 && (n.thirst ?? 1) > 0.2 && tick >= (b.blame.next ?? 0)) o[D.k] = 1.9;
}

// ---- en el juicio ---- (cannibal.js)
// Está escondido y hay uno de los suyos que lo cubre: devuelve quién, o null.
export const covered = (w, x, id) => { const b = w.get(x, 'Brain'); if (!b?.flesh?.low || !b.inside && !atHome(w, x)) return null; for (const o of w.query('Person', 'Brain')) if (o !== x && kin(w, o, x) && newsOf(w, o).some(N => N.id === id && N.way === 'hide')) return o; return null; };
export const alibis = (w, x, L, id) => L.filter(o => kin(w, o, x) && newsOf(w, o).some(N => N.id === id && N.d.who === x && N.way && N.way !== 'turn'));
// Pagó uno que no fue.
export function framed(w, grid, v, T, x, out, tick) {
  const K = flesh(w, x), n = nameOf(w, x); T.wrong = { who: x, name: n }; K.framed = { name: T.d.victN, at: tick, out }; tally(grid, 'pagaInocente');
  const M = w.get(x, 'Mood'); if (M) M.stress = Math.min(0.95, M.stress + 0.3); feel(w, x, 'enojo', `${F(w, x) ? 'la' : 'lo'} culpan por algo que no hizo`, tick, TPD);
  (grid.uniNews ??= []).push(`${n} no había hecho nada: fue ${T.d.name}`);
}
// Se supo quién había sido de verdad.
export function truth(w, grid, v, T, L, tick) {
  const W = T.wrong; if (!W || W.known) return; W.known = tick; tally(grid, 'seSabeLaVerdad'); const here = alive(w, W.who), f = here && F(w, W.who);
  log(v, tick, `Se supo la verdad: no había sido ${W.name}, sino ${T.d.name}${here ? '' : '. Ya es tarde para pedirle perdón'}`); if (here) { const K = flesh(w, W.who); if (K.framed) K.framed.clear = tick; feel(w, W.who, 'alegria', 'se supo que no había sido', tick, TPD / 2); }
  for (const o of L) { const M = w.get(o, 'Mood'); if (M) M.stress = Math.min(0.95, M.stress + 0.08); feel(w, o, 'tristeza', `${one(W.name)} no había hecho nada, y ${f ? 'la' : 'lo'} castigaron igual`, tick, TPD / 3); if (here) { const op = opinion(w, o, W.who); if (op < 0.1) bond(w, o, W.who, Math.min(0.5, 0.1 - op), false); } }
}

// ---- en palabras ----
const mine = (w, e) => newsOf(w, e).filter(N => N.k === 'flesh' && N.way && w.has(N.d.who, 'Person') && N.d.who !== e).at(-1);
export function blameThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, K = b.flesh, slot = (d, k) => hash(e, Math.floor(tick / 400), k) < d;
  if (j?.type === 'HideHome') return !b.inside ? 'Que nadie me vea entrar.' : K?.kills || K?.tried || K?.n ? 'Acá adentro no me busca nadie. Todavía.' : 'Yo no hice nada. ¿Por qué me tengo que esconder?';
  if (j?.type === 'TurnIn') return `No me lo puedo callar. Aunque sea ${relOf(w, e, j.about).replace('su', 'mi')}.`; if (j?.type === 'CoverFor') return `Es ${relOf(w, e, j.about).replace('su', 'mi')}. ¿Qué voy a hacer, entregar${F(w, j.about) ? 'la' : 'lo'}?`;
  if (K?.framed && tick - K.framed.at < 10 * TPD && slot(0.35, 6511)) return K.framed.clear ? 'Ahora me piden perdón.' : 'Yo no fui. Lo dije mil veces, y nadie me creyó.';
  const N = mine(w, e); if (N && tick - N.got < 6 * TPD && slot(0.2, 6512)) { const r = relOf(w, e, N.d.who).replace('su', 'mi'); return N.way === 'turn' ? `Lo conté. Era lo que tenía que hacer. ¿No?` : N.guilt ? 'Pagó otro, y yo sabía la verdad.' : `Yo sé lo que hizo ${r}. Y no se lo voy a decir a nadie.`; }
  return '';
}
export function blameText(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b?.flesh, f = F(w, e), L = []; if (!b) return '';
  if (K?.framed) L.push(`${f ? 'La' : 'Lo'} culparon por lo que le pasó a ${K.framed.name}, y no había hecho nada.${K.framed.clear ? ' Después se supo la verdad.' : ''}`);
  if (K?.goatN) L.push(`Le echó la culpa a ${K.goatN}.`); if (K?.low) L.push(`${K.low.by} ${f ? 'la' : 'lo'} escondió en su casa.`);
  for (const N of newsOf(w, e)) if (N.k === 'flesh' && N.way && N.d.who !== e && w.has(N.d.who, 'Person')) { const r = relOf(w, e, N.d.who), g = F(w, N.d.who) ? 'la' : 'lo'; L.push(`Sabe lo que hizo ${r}, ${N.d.name}, y ${N.way === 'turn' ? `no se lo calla: ${g} quiere entregar` : N.way === 'go' ? `no ${g} va a dejar: si se tiene que ir, se va también` : `${g} protege`}.`); break; }
  return L.join(' ');
}
