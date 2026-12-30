// Las guerras cuando hay otras razas de por medio (entre los pueblos de la gente siguen las reglas de diplomacy.js y military.js).
// · La guerra la decide quien guía (warCouncil, una vez por día): qué les tiene en cuenta, cuánta hambre pasan, cuánto se anima y cuánta fuerza ve enfrente.
//   Los elfos y los aliens no empiezan ninguna. Los enanos, por lo que les sacaron; los orcos, además, cuando ven débil al otro y falta comida.
// · Ir a pelear lo decide cada uno (goes): lo valiente que es, lo que piensa de quien los guía y cómo está. Siempre queda gente en casa.
// · Los que van se juntan en el tótem o en la boca del túnel, agarran armas y salen juntos (March, ai/jobs/war-jobs.js). No le pegan al que no pelea.
// · El que está lastimado o ve caer a los suyos se vuelve por su cuenta.
// · Al atacado le hacen señas los suyos con humo, y cada vecino de un pueblo aliado piensa si va a ayudar (helps).
// · Cuando quien guía se cansa de la guerra manda a alguien a pedir la paz (recado «truce», envoy.js), y el otro puede decir que no.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { mindOf } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalsOf, isCapital, tieRealms } from './realm.js?v=660';
import { relation, setState } from './diplomacy.js';
import { invaders } from './invaders.js?v=660';
import { yielded } from './military.js';
import { nameOf } from './family.js';
import { opinion } from './social.js';
import { fireOf } from './human-needs.js';
import { temperOf } from './society.js?v=660';
import { foodOf } from './market.js';
import { folk, settled, viewOf, waysTo } from './trade.js?v=660';
import { adultsOf, mightOf, mixed, regard, rulerOf, rulerText } from './peoples.js?v=660';

const id = v => v.id ?? 0, name = v => factionOf(v).name, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const MORNING = TPD * 0.42, FAR = 150, SEEN = 95;                          // a qué hora lo piensa (poco después de las 10); hasta cuántas casillas marchan; desde dónde se ve el humo
const PEACEFUL = new Set(['elf', 'alien']);                                // no empiezan una guerra ni van a atacar
const log = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); if (v.log.length > 40) v.log.shift(); };
const at = (w, e) => w.get(e, 'Position'), townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
export const attacks = v => !PEACEFUL.has(v?.race);
export const warring = v => Object.values(v?.relations ?? {}).some(r => r.state === 'war');
const taken = r => Object.values(r.taken ?? {}).reduce((a, b) => a + b, 0);
// ¿Puede salir de su casa a pelear?
export const fit = (w, e, tick, k = 0.7) => { const h = w.get(e, 'Health'), n = w.get(e, 'Needs'), b = w.get(e, 'Brain'); return !!b && h.hp > h.max * k && n.hunger > 0.3 && (n.thirst ?? 1) > 0.25 && n.energy > 0.3 && !w.has(e, 'Pregnancy') && (w.get(e, 'Sick')?.severity ?? 0) < 0.2 && !b.trade && !b.envoy && !b.guest && !b.host && b.canoe == null && !yielded(w, e, tick) && !w.get(e, 'Mood')?.break && !w.has(e, 'Carcass') && lifeStage(w, e) === 'adult'; };

// Cuánto se cansó v de pelear contra u (arriba de 0.5, quien guía quiere la paz).
export function weary(w, v, u, tick) {
  const r = relation(v, id(u)), R = rulerOf(w, v), m = R != null ? mindOf(w, R) : { bold: 0.5, social: 0.5 }, L = adultsOf(w, v), hurt = L.filter(e => { const h = w.get(e, 'Health'); return h.hp < h.max * 0.6 || yielded(w, e, tick); }).length / Math.max(1, L.length);
  return (tick - r.since) / TPD * 0.12 + hurt * 0.7 + Math.max(0, 1 - L.length / Math.max(1, r.began ?? L.length)) * 0.9 + (r.sated ? 0.4 : 0) + (attacks(v) ? 0 : 0.3) + (m.social - 0.5) * 0.4 - (m.bold - 0.5) * 0.4;
}
// Las ganas de empezarla, y por qué. null: ni lo piensa.
function anger(w, grid, v, u, tick, foodPer) {
  const r = relation(v, id(u)), G = regard(w, grid, v, u, tick), R = rulerOf(w, v), m = mindOf(w, R), q = mightOf(w, u) / Math.max(1, mightOf(w, v)), n = taken(r), U = name(u);
  let s = -r.opinion * 0.5 - G.k * 0.6 + (m.bold - 0.5) * 0.6 - (m.social - 0.5) * 0.4, why = `ya no se soportan con ${U}`;
  if (n >= 2) { s += Math.min(0.3, n * 0.03); why = `no perdonan que gente de ${U} saque cosas en su tierra`; }
  if (v.race === 'orc' && q < 0.75) { s += 0.12; if (foodPer < 1.5) { s += 0.25; why = `pasan hambre, y a los de ${U} los ven débiles`; } }
  if (!v.race && temperOf(w, R) === 'tirano') s += 0.15;
  s -= Math.max(0, q - 0.9) * 0.7;                                         // contra uno más fuerte lo piensa dos veces
  return { s, why };
}
export const WAR = 0.62;

export function declare(w, root, v, u, tick, why) {
  for (const [a, b] of [[v, u], [u, v]]) Object.assign(relation(a, id(b)), { began: adultsOf(w, a).length, sated: null, marchAt: 0, opinion: Math.min(relation(a, id(b)).opinion, -0.6) });
  setState(root, v, u, 'war', tick, `: en ${name(v)} ${why}`);
  root.headline = { title: `Guerra entre ${name(v)} y ${name(u)}`, text: `${cap(rulerText(w, v)) || 'El pueblo'} lo decidió: ${why}.` };
}
export function makePeace(w, root, v, u, tick) {
  setState(root, v, u, 'neutral', tick);
  for (const [a, b] of [[v, u], [u, v]]) { const r = relation(a, id(b)); r.peaceAt = tick; r.opinion = Math.max(r.opinion, -0.15); r.sated = null; r.taken = {}; if (a.band?.to === id(b)) a.band = null; }
}

// Lo que piensa quien guía, una vez por día.
function warCouncil(w, grid, root, v, tick, rng) {
  const R = rulerOf(w, v); if (R == null || !isCapital(v) || !v.center) return;
  const L = adultsOf(w, v), able = L.filter(e => fit(w, e, tick)), foes = capitalsOf(root).filter(u => u !== v && relation(v, id(u)).state === 'war');
  for (const u of foes) if (mixed(v, u) && !adultsOf(w, u).length) makePeace(w, root, v, u, tick);
  if (!attacks(v)) return;
  if (!foes.length) {
    if (L.length < 5 || !settled(w, v)) return; const S = viewOf(w, v), per = foodOf(S) / Math.max(1, S.p); let best = null;
    for (const u of capitalsOf(root)) {
      if (u === v || !mixed(v, u) || !u.center) continue; const r = relation(v, id(u));
      if (r.state !== 'neutral' || !r.met || tick - r.met < TPD || tick - (r.peaceAt ?? -1e9) < 6 * TPD || adultsOf(w, u).length < 4) continue;   // con cuatro gatos locos enfrente no hay guerra que valga
      const W = waysTo(w, grid, v, u, tick, { n: 1 }); if (!W || W.land == null || W.land > FAR) continue;
      const A = anger(w, grid, v, u, tick, per); r.fury = +A.s.toFixed(2); if (A.s + rng() * 0.08 > WAR && (!best || A.s > best.s)) best = { u, ...A };
    }
    if (best) { declare(w, root, v, best.u, tick, best.why); tieRealms(root); } return;
  }
  if (!v.race || v.band || able.length < 3) return;                        // a la gente la llevan sus soldados (military.js)
  for (const u of foes) {
    const r = relation(v, id(u)); if (!mixed(v, u) || !u.center || tick < (r.marchAt ?? 0) || weary(w, v, u, tick) > 0.5) continue;
    if (Math.hypot(u.center[0] - v.center[0], u.center[1] - v.center[1]) > FAR) continue;
    v.band = { to: id(u), at: tick, until: tick + TPD * 1.2, by: R }; r.marchAt = tick + TPD * 1.5; for (const e of L) w.get(e, 'Brain').nextThink = Math.min(w.get(e, 'Brain').nextThink ?? tick, tick + 10);
    log(v, tick, `${cap(rulerText(w, v, R))} llamó a los suyos: van a marchar contra ${name(u)}`, true); return;
  }
}

export const marchers = (w, v) => [...w.query('Person', 'Brain', 'Health', 'Home')].filter(e => townOf(w, e) === id(v) && w.get(e, 'Brain').march && !w.has(e, 'Carcass'));
// ¿Va este? Lo piensa una vez por marcha. Quien la llamó va siempre que pueda, y en casa queda al menos un tercio.
export function goes(w, v, e, tick) {
  const B = v.band, b = w.get(e, 'Brain'); if (!B || B.left || b.asleep) return false; if (b.called?.at === B.at) return b.called.go && fit(w, e, tick);
  const m = mindOf(w, e), L = adultsOf(w, v), n = marchers(w, v).length, chief = B.by === e, love = B.by != null && !chief ? opinion(w, e, B.by) : 0.4;
  const want = 0.15 + 0.55 * m.bold + 0.3 * love + (v.race === 'orc' ? 0.2 : 0) + n * 0.03, go = fit(w, e, tick) && (chief || (want > 0.42 && n < Math.ceil(L.length * 0.66)));
  b.called = { at: B.at, go }; return go;
}
// ¿Va a ayudar a un pueblo aliado que hace señas? Lo piensa una vez por ataque.
export function helps(ctx, e) {
  const { w, grid, tick, village: me, byId } = ctx, b = w.get(e, 'Brain'); if (!byId || !me || b.asleep || b.march) return null;
  let t = null, far = SEEN; const p = at(w, e); for (const v of byId) if (v && v !== me && v.smoke > tick && v.center && mixed(v, me) && me.relations?.[id(v)]?.state === 'ally') { const d = Math.hypot(v.center[0] - p.x, v.center[1] - p.y); if (d < far) { far = d; t = v; } }
  if (!t) return null; if (b.plight?.town === id(t) && tick < b.plight.until) return b.plight.go ? t : null;
  const m = mindOf(w, e), out = marchers(w, me).length, all = adultsOf(w, me).length, r = me.relations[id(t)], back = r.foughtAt != null || r.aidAt != null;
  const go = fit(w, e, tick) && !invaders(w, grid, me, tick).length && out < Math.ceil(all * 0.5) && 0.25 + 0.5 * m.bold + 0.25 * m.social + (back ? 0.2 : 0) + (me.race === 'orc' ? 0.1 : 0) - far / SEEN * 0.35 > 0.45;
  b.plight = { town: id(t), until: tick + 500, go }; return go ? t : null;
}

// Cada paso (desde main.js): el consejo, el humo de los atacados y las marchas que ya terminaron.
export function raceWarSystem(w, grid, root, rng, tick) {
  if (!root) return; const towns = allVillages(root); if (!towns.some(v => v.race)) return;
  const t = tick % TPD - MORNING, v = t >= 0 && t % 20 === 0 ? towns[t / 20] : null; if (v) warCouncil(w, grid, root, v, tick, rng);
  if (tick % 10) return;
  for (const v of towns) {
    if (v.band) {
      const L = marchers(w, v), foe = towns.find(u => id(u) === v.band.to);
      if (!foe || relation(v, v.band.to).state !== 'war' || tick > v.band.until || (v.band.left && !L.length)) v.band = null;
      else if (!v.band.left && tick - v.band.at > 700 && L.length < 2) { log(v, tick, `Casi nadie quiso marchar contra ${name(foe)}: quedó en nada`); v.band = null; for (const e of L) w.get(e, 'Brain').march = null; }
    }
    if (!v.center || !Object.entries(v.relations ?? {}).some(([k, r]) => r.state === 'ally' && towns.some(u => id(u) === +k && mixed(u, v)))) continue;
    if (tick - (v.raidedAt ?? -1e9) < 600 && invaders(w, grid, v, tick).length) {
      if (!(v.smoke > tick)) { v.helpedBy = []; log(v, tick, 'Hicieron señas de humo para pedirles ayuda a sus aliados'); } v.smoke = tick + 200;
    }
    if (v.race && v.smoke > tick) { const [x, y] = fireOf(w, v) ?? v.center; for (let k = 0; k < 2; k++) burst(x, y - 0.4 - k, 'bigsmoke'); }
  }
}
// Llegó a pelear al lado de otro pueblo: no se olvida.
export function stoodBy(w, root, v, u, e, tick) {
  const L = u.helpedBy ??= []; if (L.includes(e)) return; L.push(e); if (L.length > 1) return;
  const a = relation(u, id(v)), b = relation(v, id(u)); a.foughtAt = b.foughtAt = tick; a.opinion = b.opinion = clamp(a.opinion + 0.15, -1, 1);
  for (const t of [u, v]) log(t, tick, `Llegó ayuda de ${name(v)} a ${name(u)}: ${nameOf(w, e)} fue de los primeros`, true);
}
export { at as spotOf, log as warLog, name as townName };
