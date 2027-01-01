// La peste (pestaña Divinidad): quien juega enferma a uno, y de ahí en más se contagia sola, por cercanía. Nunca aparece por su cuenta.
// Copiada de la de verdad (Yersinia pestis; CFSPH de la Universidad de Iowa, manual veterinario MSD):
// · La llevan las pulgas, que saltan de un mamífero de tierra a otro: ratones, conejos y suricatas caen fácil, los gatos y los felinos también,
//   los perros casi no, y a los grandes de pasto les cuesta. Las aves, reptiles y bichos del agua no la agarran de un mamífero: si quien juega
//   enferma a uno, se la pasa solo a los de su especie. A los insectos no les hace nada.
// · Primero no se nota (incuba), después sube la fiebre y salen los bultos, y a los días llega la crisis: ahí el cuerpo gana o pierde. Pesan la
//   especie, comer bien, la edad, los nervios y que lo atienda un sanador. El que se salva no se la agarra nunca más, y alguno ni se contagia.
// · El cuerpo del que murió también contagia un tiempo, si nadie lo enterró.
// La gente la ve y cada uno decide (dread): el miedoso se aleja, el que lo quiere se queda, el que ya la tuvo no le teme, y el enfermo que
// piensa en los suyos se aparta. Las tareas están en ai/jobs/plague-jobs.js.
// Vive en Sick (la gente) y Vital.ill (los animales) con kind o k = 'peste'. grid.plague lleva la cuenta del brote y se guarda.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { ILLS, infect, senescence, hasBody, critterVital } from '../ai/vitality.js';
import { mindOf } from '../ai/mind.js';
import { kindred } from '../data/cerdoli.js';
import { nameOf } from './family.js';
import { opinion } from './social.js';
import { bad, luckOf, noCure, times } from './luck.js';

const STEP = 20, DT = STEP / TPD, HUSH = 0.12, FOREVER = 9999 * TPD;       // HUSH: desde cuándo contagia, en días. Antes de que se le note
const NEAR = 1.7, CATCH = 0.02, FLEAS = 0.35;                              // hasta dónde salta, cuánto por paso, y cuánto menos entre especies distintas
// Mamíferos de tierra: comparten las pulgas.
const FURRY = new Set(['human', 'lion', 'cow', 'wolf', 'sheep', 'rabbit', 'fox', 'bear', 'deer', 'moose', 'unicorn', 'goat', 'boar', 'pig', 'cerdoli', 'elephant', 'meerkat', 'ratel', 'aardvark', 'mouse', 'dog', 'cat', 'jaguar', 'monkey', 'gorilla', 'coloso', 'bigfoot', 'anteater', 'squirrel', 'hedgehog', 'mole', 'polar', 'sloth']);
// Qué tan fácil la agarra (1: como la gente) y con qué chance se salva un adulto sano.
const EASY = { bigfoot: 0.4, coloso: 0.2, mouse: 1.3, rabbit: 1.2, meerkat: 1.2, cat: 1.3, lion: 1, jaguar: 1, monkey: 1, gorilla: 1, human: 1, dog: 0.4, wolf: 0.5, fox: 0.6, bear: 0.4, polar: 0.4, ratel: 0.6 };
const SAVES = { bigfoot: 0.8, coloso: 0.95, mouse: 0.4, rabbit: 0.4, meerkat: 0.4, cat: 0.4, lion: 0.5, jaguar: 0.5, monkey: 0.45, gorilla: 0.5, human: 0.5, dog: 0.9, wolf: 0.8, fox: 0.7, bear: 0.85, polar: 0.85 };
const easy = id => EASY[id] ?? (FURRY.has(id) ? 0.4 : 1), saves = id => SAVES[id] ?? 0.7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- quién la tiene ----
const idOf = (w, e) => w.get(e, 'Critter')?.k ?? w.get(e, 'Species')?.id;
const illOf = (w, e) => { const s = w.get(e, 'Sick'); if (s) return s.kind === 'peste' ? s : null; const v = w.get(e, 'Vital')?.ill; return v?.k === 'peste' ? v : null; };
const sevOf = s => s.severity ?? s.sev;
export const plagued = (w, e) => { const s = illOf(w, e); return s ? sevOf(s) : 0; };
export const pestProof = (w, e, tick) => (w.get(e, 'Immune')?.peste ?? 0) > tick || (w.get(e, 'Vital')?.imm?.peste ?? 0) > tick;
const born = e => hash(e, 3, 611) < 0.1;                                   // uno de cada diez nace con un cuerpo que no la agarra

function give(w, grid, e, tick, sure, from = 0.08) {
  if (pestProof(w, e, tick) || (!sure && born(e))) return false;
  const end = tick + Math.round((1.1 + hash(e, tick, 612) * 0.8) * TPD);
  if (w.has(e, 'Person')) {
    const s = w.get(e, 'Sick'); if (s?.kind === 'peste') return false;
    if (s) w.remove(e, 'Sick');                                             // con gripe encima, manda lo peor
    w.add(e, 'Sick', { kind: 'peste', severity: 0.08, since: tick, treatedUntil: 0, doctor: null, end });
  } else {
    const v = w.get(e, 'Vital'); if (v?.ill?.k === 'peste') return false;
    if (v?.ill) v.ill = null;
    if (!infect(w, e, 'peste', tick, from)) return false;
    w.get(e, 'Vital').ill.end = end;
  }
  const P = grid.plague ??= { at: tick, got: 0, dead: 0, cured: 0, people: 0, top: 0, kinds: {} }, id = idOf(w, e);
  P.got++; P.kinds[id] = (P.kinds[id] ?? 0) + 1; if (id === 'human') P.people++;
  return true;
}
// Quien juega enferma a uno. o: { e }, { c } o { b }, como en la mano. Devuelve 'ok', 'ya', 'inmune' o 'nada' (no le hace efecto).
export function sicken(w, grid, o, tick) {
  if (!o || o.b || (o.c && !hasBody(o.c))) return 'nada';
  const e = o.e ?? o.c.e; if (o.c) critterVital(w, o.c, tick);
  if (illOf(w, e)) return 'ya';
  if (!give(w, grid, e, tick, true, 0.3)) return 'inmune';                 // al animal que enferma quien juega se le nota enseguida
  const p = o.c ?? w.get(e, 'Position'); burst(p.x, p.y - 0.4, 'miasma'); burst(p.x, p.y - 0.2, 'miasma');
  return 'ok';
}

// El Antídoto (Divinidad) también saca la peste y la gripe, la de la gente y la de las aves. Queda inmune como si se hubiera curado solo.
// Devuelve cuál tenía, o null.
export function cureIll(w, grid, o, tick) {
  const e = o?.e ?? o?.c?.e; if (e == null) return null;
  const s = w.get(e, 'Sick'), v = o.c?.vt ?? w.get(e, 'Vital'), k = s?.kind ?? v?.ill?.k; if (k !== 'peste' && k !== 'gripe') return null;
  if (s) { w.remove(e, 'Sick'); w.add(e, 'Immune', { until: 0, ...w.get(e, 'Immune'), ...(k === 'peste' ? { peste: tick + FOREVER } : { until: tick + 8 * TPD }) }); const b = w.get(e, 'Brain'); if (b) b.nextThink = tick; }
  else { v.ill = null; (v.imm ??= {})[k] = tick + ILLS[k].imm * TPD; }
  if (k === 'peste' && grid.plague) grid.plague.cured++;
  return k;
}

// ---- cada 20 pasos ----
// Devuelve { news } si hay algo que contar.
export function plagueSystem(w, grid, tick) {
  const P = grid.plague;
  if (!P || tick % STEP) return null;
  const src = new Map(), news = [], well = []; let now = 0;
  const shed = (x, y, id, k, e) => { const key = Math.floor(x / 2) * 4096 + Math.floor(y / 2); (src.get(key) ?? src.set(key, []).get(key)).push({ x, y, id, k, e }); };
  const visit = (e, p, id, H, hidden) => {
    const s = illOf(w, e);
    if (!s) { well.push([e, p, id]); return; }
    now++; course(w, grid, e, id, s, H, tick);
    const age = (tick - (s.since ?? s.at)) / TPD;
    if (age > HUSH && !hidden) { shed(p.x, p.y, id, Math.max(0.35, Math.min(1, sevOf(s) * 1.4)), e); if (sevOf(s) > (s.severity != null ? 0.5 : 0.35) && hash(e, tick, 613) < 0.12) burst(p.x, p.y - 0.4, 'miasma'); }
  };
  for (const e of w.query('Brain', 'Health', 'Species', 'Position')) if (!w.has(e, 'Critter')) { const H = w.get(e, 'Health'); if (H.hp > 0) visit(e, w.get(e, 'Position'), w.get(e, 'Species').id, H); }
  for (const c of grid.critters ?? []) if (hasBody(c) && c.vt && !c.away && c._H.hp > 0) visit(c.e, c, c.k, c._H);
  for (const e of w.query('Carcass', 'Position')) {                         // los muertos de peste, mientras están frescos y a la vista
    const c = w.get(e, 'Carcass'); if (c.cause !== 'peste') continue;
    c.pest ??= tick;
    if (tick - c.pest < TPD && !c.wrap && !((c.hid ?? 0) > 0.5)) { const p = w.get(e, 'Position'); shed(p.x, p.y, c.human ? 'human' : c.crit ? c.crit.k ?? c.id : c.id, 0.5, e); }
  }
  if (src.size) for (const [e, p, id] of well) {
    const X = Math.floor(p.x / 2), Y = Math.floor(p.y / 2), furry = FURRY.has(id);
    let safe = 1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of src.get((X + a) * 4096 + Y + b) ?? []) {
      const same = kindred(q.id, id); if (!same && !(furry && FURRY.has(q.id))) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > NEAR) continue;
      safe *= 1 - CATCH * q.k * (same ? 1 : FLEAS) * (d < 0.8 ? 1.5 : 1) * (id === 'human' && same ? 1.6 : 1);   // entre personas, además, va en la tos
    }
    if (safe < 1 && hash(e, tick, 614) < bad(luckOf(w, e), (1 - safe) * easy(id)) && give(w, grid, e, tick)) now++;
  }
  P.top = Math.max(P.top, now);
  for (const n of [5, 20, 60, 150]) if (now >= n && (P.said ?? 0) < n) { P.said = n; news.push(`La peste se contagia: ya hay ${n} enfermos`); }
  if (!now && !src.size) {
    if (P.got > 1 || P.dead) news.push(`La peste pasó: ${P.dead ? P.dead === 1 ? 'murió uno' : `murieron ${P.dead}` : 'no murió nadie'} y ${P.cured === 1 ? 'se curó uno' : `se curaron ${P.cured}`}`);
    grid.plague = null;
  }
  return news.length ? { news } : null;
}
// Cómo sigue la enfermedad en su cuerpo.
function course(w, grid, e, id, s, H, tick) {
  const person = s.severity != null, key = person ? 'severity' : 'sev', n = w.get(e, 'Needs'), v = w.get(e, 'Vital'), c = w.get(e, 'Critter');
  const fed = n?.hunger ?? c?.vf ?? 1, care = person && s.treatedUntil > tick;
  if (s.won == null && tick >= s.end) {                                     // la crisis
    const old = person ? (lifeStage(w, e) !== 'adult' ? 1 : 0) : senescence(w, e), worn = v?.chronic ?? w.get(e, 'Mood')?.stress ?? 0.3;
    s.won = hash(e, s.end, 615) < clamp(saves(id) + (fed - 0.55) * 0.35 - old * 0.15 - worn * 0.2 + (s.cared ? 0.25 : 0) + noCure(luckOf(w, e)) * 0.35, 0.05, 0.95) ? 1 : 0;
  }
  if (care) s.cared = 1;
  const up = s.won == null ? 0.52 * (care ? 0.6 : 1) : s.won ? -0.65 : 0.4;
  s[key] = Math.min(1, s[key] + up * DT);
  if (s[key] <= 0) {
    if (person) { w.remove(e, 'Sick'); w.add(e, 'Immune', { until: 0, ...w.get(e, 'Immune'), peste: tick + FOREVER }); } else { v.ill = null; (v.imm ??= {}).peste = tick + FOREVER; }
    grid.plague.cured++; return;
  }
  if (!person) {                                                            // el animal: la fiebre lo gasta (y mientras tanto no se cura: healMul), pero lo que mata es perder la crisis
    if (s.won === 1) return;
    const max = H.max ?? 1, cost = max * (s.won === 0 ? 1.1 * Math.max(0, s[key] - 0.3) / 0.7 : s[key] > 0.2 ? 0.35 + 0.15 * s[key] : 0) * DT;
    if (s.won === 0) H.hp -= cost; else if (H.hp > max * 0.3) H.hp = Math.max(max * 0.3, H.hp - cost);
    if (H.hp <= 0) { H.hp = 0; H.cause = 'peste'; grid.plague.dead++; }
    return;
  }
  const bad = Math.max(0, s[key] - 0.4) / 0.6;
  if (!bad) return;
  H.hp -= (H.max ?? 1) * (s.won === 0 ? 1.1 : 0.3) * bad * DT;               // el que va a salvarse la pasa mal, pero lo que mata es perder la crisis
  if (H.hp <= 0) { H.hp = 0; H.cause = 'peste'; grid.plague.dead++; }
}

// ---- lo que hace la gente ----
// Se le nota al enfermo cuando ya tiene los bultos.
export const looksIll = (w, e) => plagued(w, e) > 0.35;
const kin = (w, a, b) => { const f = w.get(a, 'Family'), g = w.get(b, 'Family'); return !!f && !!g && (f.partner === b || g.mother === a || f.mother === b || g.father === a || f.father === b || (f.mother != null && f.mother === g.mother)); };
// Cuánto miedo le da a uno acercarse a otro que tiene la peste: 0 a 1.
export function dread(w, e, o, tick) {
  if (pestProof(w, e, tick) || plagued(w, e)) return 0;
  const m = mindOf(w, e);
  return clamp(0.62 + 0.4 * (m.nervous - 0.5) - 0.5 * (m.bold - 0.5) - (w.has(o, 'Person') ? (kin(w, e, o) ? 0.45 : 0) + 0.35 * Math.max(0, opinion(w, e, o)) : 0) - (w.has(e, 'Healer') ? 0.4 : 0), 0, 1);
}
export const SHY = 0.4;
// Los que se le ven enfermos cerca (gente y animales): [{ e, x, y, d }]. La lista de todos se arma una vez por paso.
let seen = { w: null, tick: -1, list: [] };
export function sickAround(ctx, e, r) {
  const { w, grid, tick } = ctx; if (!grid.plague) return [];
  if (seen.tick !== tick || seen.w !== grid) {
    seen = { w: grid, tick, list: [] };
    for (const o of w.query('Sick', 'Brain', 'Position')) if (looksIll(w, o) && !w.get(o, 'Brain')?.inside) seen.list.push(o);
    for (const [o, v] of w.stores.get('Vital') ?? []) if (v.ill?.k === 'peste' && v.ill.sev > 0.35 && w.has(o, 'Position') && FURRY.has(idOf(w, o))) seen.list.push(o);
  }
  const p = w.get(e, 'Position'), out = [];
  for (const o of seen.list) if (o !== e && w.has(o, 'Position')) { const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < r) out.push({ e: o, x: q.x, y: q.y, d }); }
  return out;
}
// Las ganas de alejarse (ai/utility.js). Lo que ve le queda en la cabeza un par de días.
export function shunScore(ctx, e, o) {
  const { w, tick, grid } = ctx, b = w.get(e, 'Brain');
  if (!grid.plague || b.asleep || b.inside || lifeStage(w, e) === 'young' || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0) return 0;
  if (b.job?.type === 'ShunSick') return 0.98;
  if (tick < (b.shunAt ?? 0)) return 0;
  let top = 0, who = null;
  for (const q of sickAround(ctx, e, 4)) { const k = dread(w, e, q.e, tick); if (k > top) { top = k; who = q.e; } }
  if (who != null) b.pest = { at: tick, who, name: w.has(who, 'Person') ? nameOf(w, who) : null, k: Math.round(top * 100) / 100 };
  return top > SHY ? 0.75 + 0.2 * top : 0;
}
// ¿El enfermo se va de su casa para no contagiar? Solo si vive con alguien sano, y si es de pensar en los demás.
export function goesApart(w, e, tick) {
  const f = w.get(e, 'Family'), m = mindOf(w, e); if (lifeStage(w, e) === 'young') return false;
  const hut = w.get(e, 'Home')?.hut, mates = hut != null && w.has(hut, 'Structure') ? (w.get(hut, 'Structure').owners ?? []).filter(o => o !== e && w.has(o, 'Health') && !plagued(w, o) && !pestProof(w, o, tick)) : [];
  return (mates.length > 0 || f?.partner != null) && m.social * 0.6 + m.bold * 0.4 > 0.52;
}
// Lo que dice (human-mind.js).
export function plagueThought(w, e, tick) {
  const b = w.get(e, 'Brain'), s = illOf(w, e), sev = s ? sevOf(s) : 0;
  if (s && b.job?.apart) return 'Mejor me quedo lejos: no quiero que los míos se la agarren.';
  if (s && s.won === 1) return 'La fiebre me está bajando. Creo que de esta salgo.';
  if (sev > 0.6) return 'Me salieron bultos y ardo de fiebre. Tengo miedo de no despertarme.';
  if (sev > 0.3) return 'Me duele todo y tengo chuchos de frío. ¿Será la peste?';
  if (b.job?.type === 'ShunSick') return b.pest?.name ? `${b.pest.name.split(' ')[0]} tiene la peste. Me da pena, pero no me acerco.` : 'Ese animal está apestado: mejor me alejo.';
  if (b.pest && tick - b.pest.at < TPD && b.pest.k <= SHY && b.pest.name) return pestProof(w, e, tick) ? `Yo ya tuve la peste y me salvé: puedo acercarme a ${b.pest.name.split(' ')[0]} sin miedo.` : `${b.pest.name.split(' ')[0]} tiene la peste, pero no pienso darle la espalda.`;
  return '';
}
