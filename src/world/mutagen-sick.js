// El Mutágeno en los que no pueden mutar (los que no están en MUTATIONS, mutagen.js): los envenena. Quien juega toca a uno y ese se enferma; no se contagia.
// Copiado de una intoxicación de verdad (la estricnina, manual veterinario MSD): el animal se pone duro, cae de costado con el cuello para atrás y patalea; el ataque
// pasa, descansa agotado, y al rato vuelve otro. Lo que lo salva es aguantar hasta que el cuerpo saca el veneno, y el que está fuerte aguanta más.
//   1. Se desploma y se retuerce (tox.fit: hasta cuándo). Después queda débil: come poco, anda lento, se echa, y cada tanto le vuelve otro ataque.
//   2. A un día y medio, más o menos, llega la crisis (tox.end). El fuerte se salva siempre; al débil le puede ganar el veneno.
//   3. El que se salva se repone en un día, y le queda una marca rosada para siempre (stain). El Antídoto lo cura en el momento, antes de que quede marca.
// Qué tan fuerte es (strengthOf): el tamaño, el cuerpo que le tocó, la salud, lo comido que está, la edad y, a la gente, que la atienda un sanador.
// tox y stain viven en el Brain de los grandes y la gente, y en la misma criatura si es chica. Para que lo note todo lo demás (el paso, el hambre, los pretendientes,
// la cama, el sanador) hay una copia en Vital.ill (animales) o en Sick (gente), con k o kind 'mutageno'. grid.tox dice que hay alguno, y se guarda.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { KG } from '../ai/diet.js';
import { aName } from '../ai/mind.js';
import { critterVital, hasBody, senescence } from '../ai/vitality.js';
import { die, hasMind } from './critter-mind.js';
import { at, GO, hidden, isBug, keyOf } from './frenzy.js';
import { mutate } from './mutagen.js?v=931';
import { nameOf } from './family.js';
import { luckOf, noCure } from './luck.js';
import { wetAt } from './anywhere.js';

const STEP = 10, DT = STEP / TPD, HARDY = 0.5, FIRST = 120;                // HARDY: desde qué fuerza se salva seguro. FIRST: lo que dura el primer ataque, en ticks
const MORE = { wolf: 40, bear: 150, jaguar: 70, eagle: 5, vulture: 9, pfish: 0.5, whale: 900 };   // los que no están en KG
const isE = x => typeof x === 'number';
const holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x);
const isP = (w, x) => isE(x) && w.has(x, 'Person');
const idOf = (w, x) => (isE(x) ? w.get(x, 'Species')?.id : x.k);
const xOf = o => o?.e ?? o?.c ?? o?.b;
export const toxOf = b => b?.tox ?? null;
export const fitting = (b, tick) => !!b?.tox && tick < b.tox.fit;

// ---- el toque ---- Lo que hace el Mutágeno a cualquiera: lo hace mutar o, si no puede, lo enferma. Devuelve lo de mutate() o 'enferma', 'enfermo' (ya lo estaba), 'chico'.
export function mutagen(w, grid, o, tick) {
  const r = mutate(w, grid, o, tick); return r === 'nada' ? poison(w, grid, o, tick) : r;
}
export function poison(w, grid, o, tick) {
  const x = xOf(o), b = x != null && holder(w, x);
  if (!b || (isE(x) ? w.has(x, 'Carcass') || !w.has(x, 'Health') : x.gone || !hasMind(x) || x.k === 'stranded')) return 'nada';
  if (b.mad?.z || b.zv) return 'zombie';
  if (isP(w, x) && lifeStage(w, x) === 'young') return 'chico';            // a los chicos de la gente no los toca nada de esto
  if (b.tox) return 'enfermo';
  const k = keyOf(x), quick = !isE(x) && isBug(x) ? 0.4 : 1;               // el insecto vive días: en él va todo más rápido
  b.tox = { at: tick, end: tick + Math.round((1.2 + 0.6 * hash(k, tick, 941)) * TPD * quick), sev: 0.35, quick, won: null, cared: 0, fit: 0, from: 0, next: tick };
  mirror(w, x, b, tick);
  const p = at(w, x); for (let n = 0; n < 4; n++) burst(p.x + (n % 3 - 1) * 0.2, p.y - 0.15 - (p.z ?? 0) - n * 0.1, 'mutagen');
  grid.tox ??= { at: tick, n: 0 }; grid.tox.n++; seize(w, grid, x, b, tick, FIRST);
  return 'enferma';
}
// La copia para el resto del cuerpo. Con otra enfermedad encima, manda ésta; la peste no: sigue su curso aparte.
function mirror(w, x, b, tick) {
  const T = b.tox;
  if (isP(w, x)) {
    let s = w.get(x, 'Sick'); if (s?.kind === 'peste') return null;
    if (s && s.kind !== 'mutageno') { w.remove(x, 'Sick'); s = null; }
    if (!s) w.add(x, 'Sick', { kind: 'mutageno', severity: T.sev, since: T.at, treatedUntil: 0, doctor: null }); else s.severity = T.sev;
    return w.get(x, 'Sick');
  }
  const v = isE(x) ? w.get(x, 'Vital') : hasBody(x) ? critterVital(w, x, tick) : null; if (!v || v.ill?.k === 'peste') return null;
  if (v.ill?.k !== 'mutageno') v.ill = { k: 'mutageno', sev: T.sev, at: T.at }; v.ill.sev = Math.round(T.sev * 1000) / 1000; v.ill.won = T.won; return v.ill;
}
function clean(w, x, b) {                                                 // se le fue (o cambió de enfermedad)
  b.tox = undefined;
  if (isE(x) && w.get(x, 'Sick')?.kind === 'mutageno') w.remove(x, 'Sick');
  const v = isE(x) ? w.get(x, 'Vital') : x.vt; if (v?.ill?.k === 'mutageno') v.ill = null;
}
export const dropTox = clean;

// ---- qué tan fuerte es ---- { v, parts: [[a favor, por qué]] }. De HARDY para arriba, se salva seguro.
export function strengthOf(w, x) {
  const id = idOf(w, x), k = keyOf(x), b = holder(w, x), person = isP(w, x), n = isE(x) ? w.get(x, 'Needs') : null, H = isE(x) ? w.get(x, 'Health') : null;
  const size = clamp(0.2 + 0.1 * Math.log10(Math.max(0.01, KG[id] ?? MORE[id] ?? 1) * 10), 0.1, 0.7), own = (hash(k, 7, 942) - 0.5) * 0.3;
  const young = isE(x) ? w.has(x, 'Age') && lifeStage(w, x) === 'young' : !!x.young, old = w.has(k, 'Age') ? senescence(w, k) : 0;
  const fed = n?.hunger ?? x.vf ?? 0.7, hp = b.tox?.hp0 ?? (H ? H.hp / (H.max || 1) : x.vh ?? 1), parts = [];
  const add = (v, up, down) => { if (v > 0.03) parts.push([1, up]); else if (v < -0.03) parts.push([0, down]); return v; };
  let v = 0.02;
  v += size; if (size >= 0.45) parts.push([1, 'es de cuerpo grande']); else if (size <= 0.3) parts.push([0, 'es de cuerpo chico']);
  v += add(own, 'nació fuerte', 'nació débil') + add(young ? -0.2 : 0, '', 'todavía es una cría') + add(-0.25 * old, '', 'los años');
  v += add((fed - 0.55) * 0.3, 'viene comiendo bien', 'tiene hambre') + add(-0.3 * Math.max(0, 0.85 - hp), '', 'ya venía lastimado');
  v += add(person && b.tox?.cared ? 0.25 : 0, w.get(x, 'Person')?.race === 'neander' ? 'lo cuidaron los suyos' : 'lo atendió un sanador', '') + add(0.2 * noCure(isE(x) ? luckOf(w, x) : x.luck ?? 0), '', 'está maldito');   // la bendición no cura enfermedades
  return { v, parts };
}
export const lethalNow = (w, x) => lethal(strengthOf(w, x).v);
const lethal = v => (v >= HARDY ? 0 : clamp((HARDY - v) * 1.9 + 0.1, 0, 0.8));

// ---- los ataques ----
// ¿Puede caer ahora? No el que está en el aire en manos de otro, en un bote, nadando a la orilla, adentro de algo, naciendo o fijo al fondo.
function free(w, grid, x, b, tick) {
  if (isE(x)) { const m = w.get(x, 'Mover'); return !(b.canoe != null || b.over || b.nb || b.inside || b.inDen || b.inTavern || b.burrow != null || b.buried || b.job?.aboard || b.job?.type === 'Birth' || b.perched != null || !m || m.aloft || m.washed || m.swim || m.out); }
  if (!GO[x.k] || x.aloft || x.washed || x.stroke || x.swim && !GO[x.k].wet || x.out || x.away || x.mom && x.s === 'ride' || hidden(x) && !(x.k === 'tortoise' && x.s === 'in') || x.s === 'hole' || x.s === 'hib') return false;
  return !(GO[x.k].air && !GO[x.k].wet && wet(grid, x));                    // volando sobre el agua se aguanta hasta la orilla
}
const wet = (grid, c) => { const X = Math.floor(c.x), Y = Math.floor(c.y); return !grid.inside(X, Y) || wetAt(grid, Y * grid.w + X); };
function seize(w, grid, x, b, tick, len) {
  const T = b.tox; if (!free(w, grid, x, b, tick)) { T.next = tick + 30; return false; }
  T.from = tick; T.fit = tick + len; T.next = tick + len + Math.round((160 + 260 * hash(keyOf(x), tick, 943)) * (T.quick < 1 ? 0.6 : 1) * (1.6 - T.sev));
  if (isE(x)) { b.nextThink = tick; const m = w.get(x, 'Mover'); if (m) { m.path.length = 0; m.run = m.sneak = false; } } else if ((x.z ?? 0) > 0.05 && !(x.k === 'pfish')) T.z0 ??= x.z;
  return true;
}
// Los chicos y los insectos: true, este tick se lo llevó el ataque. El que volaba o estaba en una rama cae, y cuando se le pasa vuelve arriba.
export function writheStep(c, tick) {
  const T = c.tox; if (!T) return false;
  if (tick < T.fit) { if (T.z0 != null) c.z = Math.max(0, (c.z ?? 0) - 0.09); return true; }
  if (T.z0 != null) { c.z = Math.min(T.z0, (c.z ?? 0) + 0.05); if (c.z >= T.z0) T.z0 = undefined; return true; }
  return false;
}
// La tarea de los grandes y la gente (la pone think(), en ai/utility.js).
export const WRITHE_JOBS = {
  Writhe: {
    label: 'Se retuerce por el Mutágeno',
    start(ctx, e) { const m = ctx.w.get(e, 'Mover'); m.path.length = 0; m.run = false; },
    step(ctx, e) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'); if (!fitting(b, tick)) return 'DONE';
      w.get(e, 'Mover').path.length = 0; b.asleep = b.resting = false;
      if ((tick + e) % 23 === 0) burst(p.x, p.y - 0.15, 'dust');
      return 'RUNNING';
    },
    end(ctx, e) { const n = ctx.w.get(e, 'Needs'); if (n?.energy != null) n.energy = Math.max(0.15, n.energy - 0.02); },   // queda agotado
  },
};

// ---- cada 10 pasos ---- Devuelve { news } si hay algo que contar.
export function toxSystem(w, grid, tick) {
  if (!grid.tox || tick % STEP) return null;
  const news = []; let n = 0;
  const visit = x => { const b = holder(w, x); if (!b?.tox) return; const s = course(w, grid, x, b, tick); if (b.tox) n++; if (s) news.push(s); };
  for (const e of [...w.query('Brain', 'Health', 'Position')]) if (!w.has(e, 'Critter') && !w.has(e, 'Carcass')) visit(e);
  for (const c of grid.critters ?? []) if (!c.gone && c.tox) visit(c);
  for (const b of grid.bugs ?? []) if (!b.gone && b.tox) visit(b);
  if (n) grid.tox.n = n; else grid.tox = null;
  return news.length ? { news } : null;
}
function course(w, grid, x, b, tick) {
  const T = b.tox, H = isE(x) ? w.get(x, 'Health') : null, max = H ? H.max || 1 : 1, hp = H ? H.hp : x.vh ?? 1; if (hp <= 0) return null;
  const d = DT / T.quick, S = isP(w, x) ? w.get(x, 'Sick') : null, care = S?.kind === 'mutageno' && S.treatedUntil > tick; T.hp0 ??= hp / max; if (care) T.cared = 1;
  const lose = (v, floor = 0) => { const to = Math.max(Math.min(hp, floor), hp - v); if (H) { H.hp = to; const V = w.get(x, 'Vital'); if (V) V.hpSeen = to; } else { x.vh = to; if (x.vt) x.vt.hpSeen = to; } return to; };
  if (T.won == null) {
    const u = clamp((tick - T.at) / Math.max(1, T.end - T.at), 0, 1); T.sev = 0.35 + (care ? 0.35 : 0.55) * u;
    lose(max * 0.55 * d, max * (strengthOf(w, x).v >= HARDY ? 0.45 : 0.25));
    if (tick >= T.end) T.won = hash(keyOf(x), T.end, 944) >= lethal(strengthOf(w, x).v) ? 1 : 0;   // la crisis
  } else if (T.won) {
    T.sev -= 0.9 * d;
    if (T.sev <= 0.05) { clean(w, x, b); b.stain = 1; return !isE(x) && isBug(x) ? null : `${isP(w, x) ? nameOf(w, x) : big(aName(idOf(w, x)))} se salvó del Mutágeno. Le quedó una marca para siempre`; }
  } else {
    T.sev = Math.min(1, T.sev + 0.6 * d);
    if (lose(max * 1.4 * d) <= 0) { if (H) H.cause = 'mutágeno'; else die(x, 'mutágeno'); return null; }
  }
  mirror(w, x, b, tick);
  if (tick >= T.next && tick >= T.fit && T.sev > (T.won ? 0.4 : 0.2)) seize(w, grid, x, b, tick, Math.round(50 + 50 * T.sev));
  return null;
}
const big = s => s[0].toUpperCase() + s.slice(1);

// ---- curar ---- (el Antídoto) true: estaba enfermo. No le queda marca, salvo que ya la tuviera.
export function cureTox(w, grid, o) {
  const x = xOf(o), b = x != null && holder(w, x); if (!b?.tox) return false;
  const z = b.tox.z0; clean(w, x, b); if (z != null && !isE(x)) x.z = z;
  if (isE(x)) b.nextThink = 0;
  return true;
}
export const stained = (w, o) => !!holder(w, xOf(o))?.stain;

// ---- para la ficha ----
export function toxRows(w, x, tick, fem) {
  const b = holder(w, x), T = b?.tox, g = s => (fem ? s.replace('lastimado', 'lastimada').replace('lo atendió', 'la atendió').replace('lo cuidaron', 'la cuidaron').replace('maldito', 'maldita') : s); if (!T) return null;
  const S = strengthOf(w, x), odds = lethal(S.v), rows = [];
  const [sum, now] = T.won === 1 ? ['Se está recuperando', 'pasó lo peor: el veneno le está saliendo del cuerpo'] : T.won === 0 ? ['Se está muriendo', 'su cuerpo no pudo con el veneno: solo lo salva el Antídoto']
    : fitting(b, tick) ? ['Se retuerce', 'le dio un ataque: cae, se retuerce y patalea'] : ['Débil', 'quedó sin fuerzas, y cada tanto le vuelve otro ataque'];
  rows.push(['tense', now, 'Cómo va:'], ['heart', T.won === 1 ? 'recupera la salud y las ganas de a poco' : 'pierde salud, casi no come y anda lento', 'Qué le hace:']);
  if (T.won == null) {
    rows.push(['info', odds === 0 ? 'es fuerte: se va a salvar' : odds < 0.35 ? 'lo más probable es que se salve' : odds < 0.6 ? 'puede salvarse o morir' : 'es débil: lo más probable es que muera', 'Sus chances:']);
    for (const [up, t] of S.parts) rows.push([up ? 'up' : 'down', g(t), up ? 'Le juega a favor:' : 'Le juega en contra:']);
  }
  rows.push(['star', fem ? 'la cura en el momento, y no le queda marca' : 'lo cura en el momento, y no le queda marca', 'El Antídoto:']);
  return { sum, bar: T.sev, rows };
}
// Lo que piensa (human-mind.js, inner.js y la ficha de las criaturas chicas).
export function toxThought(b, tick, person) {
  const T = b?.tox; if (!T) return '';
  if (fitting(b, tick)) return person ? '¡Me quema por dentro! ¡No puedo parar de temblar!' : 'Me quema por dentro. El cuerpo se me mueve solo.';
  if (T.won === 1) return person ? 'Ya puedo respirar hondo. Me quedó una marca rosada, pero estoy de pie.' : 'Ya no me quema tanto. Vuelvo a tener hambre.';
  if (T.won === 0) return person ? 'No siento las manos… Díganles a los míos que los quiero.' : 'Tengo mucho frío. Ya no me puedo parar.';
  return T.sev > 0.6 ? (person ? 'No doy más. Que no me agarre otro ataque…' : 'Estoy sin fuerzas. Me quedo echado, a ver si se me pasa.') : person ? '¿Qué me cayó encima? Tengo la piel rosada y me tiemblan las piernas.' : 'Algo me cayó encima y desde entonces me siento muy mal.';
}
// Lo que siente (feelings.js).
export const toxFelt = (b, tick) => (fitting(b, tick) ? ['miedo', 'no puede parar de retorcerse'] : b.tox.won === 1 ? ['alegria', 'el veneno se le está yendo'] : ['tristeza', 'el Mutágeno le sacó las fuerzas']);
