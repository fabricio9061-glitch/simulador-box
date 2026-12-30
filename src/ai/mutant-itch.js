// Las ganas de salir a romper un pueblo, que le nacen a cada mutante de lo que le pasa a él y nunca de una hora fija (dueño, 30 dic: «todo sale de la mente, nada debe ser obligado»).
// itch va de 0 a 1,2. Crece según su carácter (el valiente y el inquieto, más rápido), la bronca que junta si lo lastiman y un motivo propio de su especie (URGE). Al llegar a 1 le ganan: raidAt pasa a ser
// ese momento, y mientras sale (raids) busca un pueblo lejos; si no ve ninguno, anda por la isla hasta dar con uno (seekSpot). Se le gastan rompiendo (spend) y también andando. Con hambre o sed de verdad no crecen: primero come.
// Así pasa con los elefantes de verdad: no todos se meten en los campos de la gente, y los más audaces son los que más se animan (pmc.ncbi.nlm.nih.gov/articles/PMC10647569).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { structures } from '../world/fire.js';

export const EVERY = 20, NEVER = 1e12, HOUSE = 0.28, TIRE = 1.4;                      // cada cuántos ticks se miran; lo que le saca de las ganas una casa rota; cuánto se le van por día andando sin encontrar nada
export const raids = (M, tick) => M.raidAt <= tick;
// Le crecen o se le van. m: su carácter · k: qué parte de un día pasó · calm: ni furioso ni hambriento · hour: es la hora en que él anda · sees: ya sabe a qué casa va, y casi no se desanima · why: su motivo, [cuánto por día, dicho en su ficha]
export function crave(M, m, tick, { k = EVERY / TPD, calm = true, hour = true, why = null, sees = false } = {}) {
  M.itch ??= 0;
  if (raids(M, tick)) { if (hour) M.itch -= k * TIRE * (sees ? 0.3 : 1); if (M.itch <= 0) { M.itch = 0; M.raidAt = NEVER; M.why = null; } return; }
  M.raidAt = NEVER; if (!calm) return;
  M.itch = Math.min(1.2, M.itch + k * (0.35 + 0.5 * m.bold + 0.4 * m.active + 0.8 * (M.rage ?? 0) + (why?.[0] ?? 0))); M.why = (M.rage ?? 0) > 0.34 ? 'no se olvida de que lo lastimaron' : why?.[0] > 0.2 ? why[1] : null;
  if (M.itch >= 1 && hour) M.raidAt = tick;
}
export const spend = (M, v = HOUSE) => { if (M.itch != null) M.itch = Math.max(0, M.itch - v); };
// Hacia dónde sale el que tiene ganas y no ve ninguna casa. El humo de un pueblo se ve de lejos (SMOKE): va para ese lado, sin saber el lugar justo. Si no hay humo, a cualquier parte.
const SMOKE = 130;
export function seekSpot(w, grid, p, rng, ok) {
  let S = null, sd = SMOKE; for (const s of structures(w, grid).values()) { if (!lived(s.st)) continue; const d = Math.hypot(s.ax - p.x, s.ay - p.y); if (d < sd) { sd = d; S = s; } }
  let best = null, bv = 1e9; for (let k = 0; k < 40; k++) { const a = rng() * 6.283, r = 14 + rng() * 28, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!ok(x, y)) continue; const v = (S ? Math.hypot(S.ax - x, S.ay - y) : -r * 0.3) + rng() * 8; if (v < bv) { bv = v; best = [x, y]; } }
  return best;
}
export const giveUp = M => { M.itch = Math.min(M.itch ?? 0, 0.45); M.raidAt = NEVER; };   // no hay por dónde ir, o ya se descargó de otra manera: se le van, pero no del todo

const lived = st => st.kind === 'hut' || st.kind === 'house' || !!st.folk || !!st.alien;   // de cualquier raza

// ---- el motivo de cada uno ----
// Cuánto oye un pueblo desde su lugar (o desde donde anda): 1 pegado, 0 a 45 casillas.
const HEAR = 45;
export function townNear(w, grid, x, y) {
  let bd = HEAR; for (const e of w.query('Structure', 'Position')) { if (!lived(w.get(e, 'Structure'))) continue; const p = w.get(e, 'Position'), d = Math.hypot(p.x - x, p.y - y); if (d < bd) bd = d; }
  return 1 - bd / HEAR;
}
const lack = f => Math.max(0, Math.min(1, (0.85 - f) / 0.5));              // de 0 (lleno) a 1 (ya tiene hambre)
const cap = v => Math.max(0, Math.min(1, v));
// C: { w, grid, tick, M, x, y, food (0 a 1) }
export const URGE = {
  coloso: C => [0.7 * townNear(C.w, C.grid, C.x, C.y), 'oye ruido de gente cerca de su lugar'],                         // cuida su silencio
  atomo: C => [0.8 * cap(C.M.charge ?? 0) ** 2, 'el aliento que juntó le quema adentro'],                              // lleno de aliento, necesita largarlo
  sobek: C => [0.8 * cap((C.tick - (C.M.bitAt ?? C.tick)) / TPD) + 0.3 * lack(C.food), 'hace rato que nadie se arrima a su agua'],
  aracne: C => [0.9 * lack(C.food), 'en sus telas no cae nadie'],
  lobizon: C => [0.35 * lack(C.food) + 0.6 * townNear(C.w, C.grid, C.x, C.y), 'el viento le trae olor a gente'],
  kraken: C => [0.8 * cap(boatsNear(C) / 3) + 0.4 * lack(C.food), boatsNear(C) ? 'le pasan barcos por encima' : 'en su mar ya no hay nada que comer'],
  camazotz: C => [0.7 * townNear(C.w, C.grid, C.x, C.y) + 0.3 * lack(C.food), 'oye corazones adentro de las casas'],
};
function boatsNear({ w, x, y }) { let n = 0; for (const b of w.query('Boat', 'Position')) { const p = w.get(b, 'Position'); if (!w.get(b, 'Boat').sink && !w.get(b, 'Boat').ashore && Math.hypot(p.x - x, p.y - y) < 30) n++; } return n; }
// Para la ficha.
export const itchText = (M, tick) => (tick < (M.wild ?? 0) ? '' : raids(M, tick) ? ' Le ganaron las ganas: sale a romper lo que encuentre.' : (M.itch ?? 0) > 0.55 ? ` Se está inquietando${M.why ? `: ${M.why}` : ''}.` : '');
