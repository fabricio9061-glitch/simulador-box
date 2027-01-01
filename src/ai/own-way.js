// Cuánto pesa la raza y cuánto pesa cada uno. Lo pidió el dueño (31 dic): que la raza influya pero no decida todo. Un orco puede ser muy cobarde y huir aunque
// tenga a los suyos al lado, un elfo puede ser agresivo y un enano puede perdonar.
// Antes cada raza tenía reglas para todos por igual (con dos orcos al lado, ninguno corría; ningún elfo se plantaba; un agravio valía igual para todos los enanos).
// Acá la raza es solo un empujón: suma o resta en la misma cuenta donde entran el carácter de cada uno (ai/mind.js), a quién tiene al lado y el miedo de ese momento.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { raceOf as R } from '../data/races.js?v=864';
import { mindOf } from './mind.js';
import { byKey, fearFor } from './temper.js';
import { threatNear } from './senses.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Cuánto de lo de su raza trae cada uno: casi nada, lo normal o más que ninguno (de media, 0,6). Sale de quién es, no de un sorteo nuevo.
export const share = e => -0.5 + 2.2 * (((Math.imul(e + 7, 2654435761) >>> 0) % 1000) / 1000);

// ---- quedarse o correr ----
// Con los suyos al lado un orco se agranda; cuánto, depende de él. Al cobarde no le alcanza y corre igual.
export function holds(w, e, tick, mates, extra = 0) {
  const m = mindOf(w, e), t = w.get(e, 'Brain').aware?.e ?? threatNear(w, e), x = t?.e ?? t, X = typeof x === 'string' ? byKey(w, x) : x;
  if (X == null) return m.bold > 0.4;
  return 0.1 + 0.75 * m.bold - 0.4 * (m.nervous - 0.5) + 0.08 * Math.min(4, mates) + extra > fearFor(w, e, X, tick, 0);
}

// ---- pelear o apartarse ----
// A elfos y aliens lo suyo les tira a apartarse. stand: las ganas de plantarse que ya sacó ai/stand.js (de 1,8 a 2,3). Le ganan si es de carácter fuerte,
// o si lo que está en juego es un hijo.
const AWAY = { elf: 0.8, alien: 0.9 };
export function stands(w, e, stand) {
  if (!(stand > 0)) return false;
  const m = mindOf(w, e), pull = AWAY[R(w, e)] ?? 0;
  return (stand - 1.8) * 2 > pull - (m.bold - 0.5) * 1.6 + (m.nervous - 0.5) * 0.5;
}

// El de carácter fuerte no se esconde apenas ve algo: si no le gana el miedo, sigue en lo suyo, atento.
export const unmoved = (w, e, tick) => { const m = mindOf(w, e); return (AWAY[R(w, e)] ?? 0) - (m.bold - 0.5) * 1.6 + (m.nervous - 0.5) * 0.5 < 0.42 && holds(w, e, tick, 0); };

// ---- la bronca ----
// Discutir y pelearse es de todos (world/brawl.js). La raza corre un poco el punto donde a uno se le acaba la paciencia.
const HEAT = { orc: 0.1, dwarf: 0.03, neander: -0.06, elf: -0.2, alien: -0.28 };
export const heat = (w, e) => HEAT[R(w, e)] ?? 0;

// Lo rencoroso que es, de 0 a 1. Los enanos tiran a no olvidar; el sociable, el tranquilo y el generoso, a dejarlo pasar.
const SPITE = { dwarf: 0.2, orc: -0.05, alien: -0.1 };
export function spite(w, e) {
  const m = mindOf(w, e);
  return clamp(0.5 + (SPITE[R(w, e)] ?? 0) + 0.5 * (0.5 - m.social) + 0.3 * (m.nervous - 0.5) + 0.25 * (m.bold - 0.5) - (w.get(e, 'Person')?.temper === 'generoso' ? 0.18 : 0), 0, 1);
}
// Cuántas veces lo de siempre le dura la bronca con un vecino: del que se le pasa en un día y medio al que la carga casi una semana.
export const keepK = (w, e) => 0.5 + 1.1 * spite(w, e);

// ---- los agravios de los enanos ----
// La piedra es del pueblo, pero cada uno decide si todavía lo quiere cobrar. Pesa lo que hizo la fiera, si le tocó a él o a los suyos, y el tiempo.
export function sore(w, e, g, tick) {
  const f = w.get(e, 'Family'), h = w.has(g.e, 'Family') ? w.get(g.e, 'Family') : null, near = g.e === e || f?.partner === g.e || f?.mother === g.e || f?.father === g.e || h?.mother === e || h?.father === e || g.kin?.includes(e), s = spite(w, e);
  return s + (g.dead ? 0.35 : 0) + (near ? 0.3 : 0) - (tick - g.at) / TPD / 16 * (1.3 - s) > 0.45;
}
export const owedBy = (w, e, g) => { const L = w.get(e, 'Brain')?.hum?.let; return !(L && L[g.foe] >= g.at); };   // el que ya lo perdonó no sale a buscarlo, salvo que la fiera vuelva a hacerlo
// Cada tanto cada uno lo piensa. Devuelve true si lo acaba de perdonar.
export function letGoOf(w, e, g, tick) {
  if (!owedBy(w, e, g) || tick - g.at < TPD / 2 || sore(w, e, g, tick)) return false;
  const H = (w.get(e, 'Brain').hum ??= { y: {} }); (H.let ??= {})[g.foe] = tick; H.letAt = tick; H.letWho = g.beast;
  const K = Object.keys(H.let); if (K.length > 8) delete H.let[K.sort((a, b) => H.let[a] - H.let[b])[0]];
  return true;
}

// ---- en palabras ---- (para la ficha y lo que piensa)
const F = (w, e, m, f) => (w.get(e, 'Sex')?.sex === 'F' ? f : m);
export function ownWayText(w, e) {
  const r = R(w, e); if (!r) return '';
  const m = mindOf(w, e), H = w.get(e, 'Brain')?.hum;
  if (r === 'orc') return m.bold < 0.38 ? 'No es como los demás orcos: si viene algo grande, corre aunque tenga a los suyos al lado' : m.social > 0.7 && m.bold < 0.6 ? 'Para ser orco, prefiere charlar a pelear' : '';
  if (r === 'elf') return m.bold - (m.nervous - 0.5) * 0.3 > 0.7 ? `Para ser elf${F(w, e, 'o', 'a')}, tiene mal genio: no se sube al árbol, se planta` : '';
  if (r === 'alien') return m.bold - (m.nervous - 0.5) * 0.3 > 0.72 ? 'No es como los demás aliens: si lo atacan, pelea' : '';
  if (r === 'dwarf') return H?.letWho && Object.keys(H.let ?? {}).length ? `Perdonó a ${H.letWho}: aunque esté tallado en la piedra, no sale a cobrarlo` : spite(w, e) < 0.45 ? `Para ser enan${F(w, e, 'o', 'a')}, perdona fácil` : '';
  if (r === 'neander') return m.bold < 0.35 ? 'Es de los que prefieren quedarse cerca del fuego antes que ir a lo grande' : '';
  return '';
}
export function ownWayThought(w, e, tick) {
  const b = w.get(e, 'Brain'), H = b.hum, r = R(w, e); if (!r) return '';
  if (r === 'orc' && b.job?.type === 'Flee' && mindOf(w, e).bold < 0.45) return 'Que digan lo que quieran: yo no me quedo a que me coma.';
  if (r === 'elf' && b.job?.type === 'Stand' && mindOf(w, e).bold > 0.62) return 'Que se suban al árbol los demás. Yo de acá no me muevo.';
  if (H?.letWho && tick - (H.letAt ?? -1e9) < TPD / 2) return `Ya está. No gano nada con seguir buscando a ${H.letWho}.`;
  return '';
}
