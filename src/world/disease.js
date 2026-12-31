import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { HEALS, healWill } from './own-call.js?v=848';
import { bad, luckOf, noCure, times } from './luck.js';

// Enfermedades: la gripe se contagia entre vecinos y casi siempre se cura sola si el enfermo descansa y come;
// la infección viene de una mordida (lobo, oso, zorro) y mata en pocos días si no la trata un sanador.
// Sick { kind, severity 0..1, since, treatedUntil, doctor }. El enfermo camina a la mitad de velocidad.
export const DISEASES = {
  gripe: { name: 'gripe', grow: 0.12, rest: 0.45, damage: 0.45, contagious: true },
  infeccion: { name: 'infección', grow: 0.25, rest: 0.32, damage: 0.6, contagious: false },
  peste: { name: 'peste', grow: 0, rest: 0, damage: 0, contagious: true },   // la manda quien juega: cómo se contagia y cómo sigue está en plague.js
  zombie: { name: 'infección zombie', grow: 0, rest: 0, damage: 0, contagious: false },   // también la manda quien juega: zombie.js
  mutageno: { name: 'Mutágeno', grow: 0, rest: 0, damage: 0, contagious: false },   // y el Mutágeno en quien no puede mutar: mutagen-sick.js
  radiacion: { name: 'radiación', grow: -0.06, rest: 0.2, damage: 0.5, contagious: false },   // empeora solo mientras sigue ahí: de la tierra que deja la bomba gigante (radiation.js)
};
const BITES = ['lobo', 'oso', 'zorro'], STEP = 20, DT = STEP / TICKS_PER_DAY;

export const sickOf = (w, e) => w.get(e, 'Sick');
export const sickLabel = s => `${DISEASES[s.kind].name} ${Math.round(s.severity * 100)}%`;

function infect(w, e, kind, tick, village, severity) {
  if (w.has(e, 'Sick')) return;
  w.add(e, 'Sick', { kind, severity, since: tick, treatedUntil: 0, doctor: null });
  if (kind === 'infeccion' && village) (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${w.get(e, 'Person').name} tiene una mordida infectada` });
}

export function diseaseSystem(w, village, rng, tick) {
  if (tick % STEP) return;
  const people = [...w.query('Person', 'Health')];
  for (const e of people) {
    const h = w.get(e, 'Health');
    if (h.seenHp != null && h.hp < h.seenHp - 1 && BITES.includes(h.cause) && rng() < bad(luckOf(w, e), 0.15)) infect(w, e, 'infeccion', tick, village, 0.25);   // mordida
    h.seenHp = h.hp;
    const s = w.get(e, 'Sick');
    if (!s || s.kind === 'peste' || s.kind === 'zombie' || s.kind === 'mutageno') continue;
    const d = DISEASES[s.kind], n = w.get(e, 'Needs'), resting = w.get(e, 'Brain')?.asleep;
    if (tick < s.treatedUntil) s.severity -= 0.7 * times(noCure(luckOf(w, e)), 1.4, 0.7) * DT;                                     // tratado: mejora rápido
    else s.severity += (d.grow * times(noCure(luckOf(w, e)), 0.4, 1.5) + (n.hunger < 0.2 ? 0.2 : 0) - (resting && n.hunger > 0.25 ? d.rest : 0)) * DT;
    if (s.severity <= 0) { w.remove(e, 'Sick'); w.add(e, 'Immune', { ...w.get(e, 'Immune'), until: tick + 8 * TICKS_PER_DAY }); continue; }
    s.severity = Math.min(1, s.severity);
    const harm = Math.max(0, s.severity - 0.35) / 0.65;                                    // leve no daña; grave, sí
    if (harm > 0 && h.hp > 0) { h.hp -= h.max * d.damage * harm * DT; if (h.hp <= 0 || harm > 0.4) h.cause = d.name; }
  }
  if (tick % (TICKS_PER_DAY / 2)) return;                                                                  // cada medio día: contagios y gripes nuevas
  const coughing = people.filter(e => w.get(e, 'Sick')?.kind === 'gripe').map(e => w.get(e, 'Position'));
  let fresh = 0;
  for (const e of people) {
    if (w.has(e, 'Sick') || (w.get(e, 'Immune')?.until ?? 0) > tick) continue;
    const n = w.get(e, 'Needs'), p = w.get(e, 'Position');
    let chance = 0.006 + (n.hunger < 0.3 ? 0.02 : 0) + (n.energy < 0.2 ? 0.01 : 0) + (lifeStage(w, e) === 'old' ? 0.01 : 0)
      + ((n.clean ?? 1) < 0.25 ? 0.012 : 0) + ((n.warm ?? 1) < 0.25 ? 0.015 : 0);   // sucio o con frío se enferma más
    for (const q of coughing) if (Math.abs(q.x - p.x) < 3 && Math.abs(q.y - p.y) < 3) chance += 0.12;
    if (rng() < bad(luckOf(w, e), chance)) { infect(w, e, 'gripe', tick, village, 0.15); fresh++; }
  }
  if (fresh && village && coughing.length + fresh >= 3 && !(village.fluNews > tick)) {
    village.fluNews = tick + 3 * TICKS_PER_DAY;
    (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `Brote de gripe: ${coughing.length + fresh} enfermos` });
  }
}

// Sanadores: uno por casa de sanación (dos si la aldea pasa de 12 personas), y es quien tiene ganas de cuidar a los demás (own-call.js). Si nadie quiere, por ahora no hay.
export function healerSystem(w, village, tick) {
  if (!village || tick % 300) return;
  const houses = (village.healers ?? []).filter(h => w.has(h, 'Structure'));
  let people = 0; for (const e of w.query('Person', 'Health')) people++;
  const want = houses.length ? houses.length * (people > 12 ? 2 : 1) : 0;
  const now = [...w.query('Healer')];
  for (const e of now.slice(want)) w.remove(e, 'Healer');
  for (let k = now.length; k < want; k++) {
    let pick = null, best = HEALS; for (const e of w.query('Person', 'Health')) if (lifeStage(w, e) === 'adult' && !w.has(e, 'Soldier') && !w.has(e, 'Leader') && !w.has(e, 'Healer') && !w.has(e, 'Sick')) { const k = healWill(w, e); if (k > best) { best = k; pick = e; } }
    if (pick == null) break;
    w.add(pick, 'Healer', { since: tick });
    (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${w.get(pick, 'Person').name} quiere cuidar a los enfermos: es ${w.get(pick, 'Sex').sex === 'F' ? 'la sanadora' : 'el sanador'}` });
  }
}
// Paciente más urgente sin tratar que no esté atendiendo otro sanador.
export function patientFor(w, healer, tick) {
  let best = null, bs = 0;
  for (const e of w.query('Sick', 'Health')) {
    const s = w.get(e, 'Sick');
    if (e === healer || s.treatedUntil > tick || (s.doctor != null && s.doctor !== healer && w.has(s.doctor, 'Healer'))) continue;
    const urgency = s.severity + (s.kind === 'infeccion' || s.kind === 'peste' || s.kind === 'mutageno' ? 0.3 : s.kind === 'zombie' ? 0.6 : 0);
    if (urgency > bs) { bs = urgency; best = e; }
  }
  return best;
}
