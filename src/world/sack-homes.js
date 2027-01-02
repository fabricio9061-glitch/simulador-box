// Los que vienen a saquear un pueblo entran también a las casas. Lo pidió el dueño (1 ene): «que los soldados entren también a las casas, no solo al almacén».
// · Entrar o no lo decide cada uno (bent): lo bravo que es, cuánto le importan los demás, si en su pueblo falta comida y si el almacén estaba vacío. Uno va derecho a una casa, otro al almacén, y otro no entra a la casa de nadie.
// · No sabe qué hay adentro: elige por lo que ve (pickHome), la que tiene a mano y la que parece mejor. Dos no van a la misma.
// · Adentro (sackHome) se lleva lo que le entra en la bolsa. El que se apiada, y más si hay chicos, deja la mitad o sale con las manos vacías. El previsor tenía algo escondido, y eso no lo encuentran.
// · Los que están en la casa se despiertan y lo viven cada uno a su manera: el valiente sale a hacerle frente, otro se queda quieto. El que no estaba lo descubre al volver (sackedSystem).
// · A los que viven ahí no se les pega por esto: el que pelea es el que se le planta al saqueador.
// Lo usan Raid (ai/jobs/villager-jobs.js) y March (ai/jobs/war-jobs.js). De la vida real: en las cabalgadas de la guerra de los Cien Años se saqueaban los pueblos sin muralla casa por casa (en.wikipedia.org/wiki/Chevauchée).
// Los números los decidimos nosotros. st (Structure de la casa): sacked = { at, by: de qué pueblo, n: cuánto se llevaron, seen: [quiénes de la casa ya lo saben] }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { countOf, put, take, total } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { goFront } from '../ai/doorway.js?v=923';
import { mindOf } from '../ai/mind.js';
import { live, note } from './economy.js?v=923';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { factionOf } from './kingdoms.js';
import { bundle, refuses } from './market.js';
import { isHome, pantryOf } from './pantry.js?v=923';
import { bond } from './social.js';
import { moodOf } from './stress.js';

export const HOMES = 2;                                                    // a cuántas casas entra uno en una salida: después ya están todos avisados
const AGAIN = TPD / 2, KNOWN = 3 * TPD, id = v => v?.id ?? 0, gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const temper = (w, e) => w.get(e, 'Person')?.temper, young = (w, e) => lifeStage(w, e) === 'young';
const near = (w, o, h, d) => gap(w.get(o, 'Position'), w.get(h, 'Position')) < d;
export const roomIn = (w, e) => { const I = w.get(e, 'Inventory'); return Math.max(0, (I.cap ?? 8) - total(I)); };

// Las ganas de meterse en una casa. empty: en el almacén no encontró nada.
const bent = (w, v, e, empty) => { const m = mindOf(w, e), t = temper(w, e); return 0.35 + 0.4 * m.bold - 0.5 * m.social + (t === 'tirano' ? 0.2 : t === 'generoso' ? -0.25 : 0) + 0.1 * (v?.lowFood ?? 0) + (empty ? 0.2 : 0); };
export const entersHomes = (w, v, e, empty = false) => bent(w, v, e, empty) > 0.22;
// ¿Va primero a una casa y después al almacén? Cada salida puede ser distinta.
export const homeFirst = (w, v, e, when) => bent(w, v, e, false) + 0.3 * (hash(e, when, 906) - 0.5) > 0.3;

// La casa a la que va: { h } con el camino ya puesto, o null. done: en las que ya estuvo.
export function pickHome(ctx, e, u, done = []) {
  const { w, tick } = ctx, p = w.get(e, 'Position'), L = [], taken = new Set(); if (!u?.huts?.length || done.length >= HOMES) return null;
  for (const o of w.query('Person', 'Brain')) if (o !== e) { const b = w.get(o, 'Brain'), h = b.march?.house ?? b.job?.house; if (h != null) taken.add(h); }
  for (const h of u.huts) { if (!isHome(w, h) || done.includes(h) || taken.has(h)) continue; const st = w.get(h, 'Structure'); if (tick - (st.sacked?.at ?? -1e9) < AGAIN) continue; const d = gap(p, w.get(h, 'Position')); if (d < 40) L.push([d - 4 * (st.level ?? 1), h]); }
  for (const [, h] of L.sort((a, b) => a[0] - b[0]).slice(0, 3)) if (goFront(ctx, e, h)) return h;
  return null;
}
export const whoseHome = (w, h) => { const o = w.get(h, 'Structure')?.owners?.find(o => w.has(o, 'Person')); return o != null ? `la casa de ${nameOf(w, o)}` : 'una casa vacía'; };
export const atHomeDoor = (w, e, h) => isHome(w, h) && near(w, e, h, 3.6);

// Ya adentro. Devuelve lo que se llevó, { cosa: cuántas }. half: como mucho la mitad (las razas vienen a cobrarse, no a matarlos de hambre).
export function sackHome(ctx, e, v, u, h, half = false) {
  const { w, tick, grid } = ctx, st = w.get(h, 'Structure'), P = pantryOf(w, h), bag = w.get(e, 'Inventory'), m = mindOf(w, e), t = temper(w, e), got = {};
  const O = (st.owners ?? []).filter(o => live(w, o)), here = O.filter(o => near(w, o, h, 6)), kids = here.some(o => young(w, o)), E = (grid.eth ??= {}), T = { race: v?.race };
  const pity = 0.6 * m.social - 0.1 * m.bold + (t === 'generoso' ? 0.25 : t === 'tirano' ? -0.3 : 0) + (kids ? 0.35 : here.length ? 0.1 : 0) - 0.1 * (v?.lowFood ?? 0), wary = Math.max(0, ...O.filter(o => !young(w, o)).map(o => mindOf(w, o).nervous));
  const all = P ? Object.keys(P.items).reduce((n, k) => n + (refuses(T, k) ? 0 : countOf(P, k)), 0) : 0, found = Math.ceil(all * (1 - Math.max(0, Math.min(0.3, wary - 0.5))) * (half ? 0.5 : 1)), mercy = pity > 0.8 ? 0 : pity > 0.5 ? 0.5 : 1;
  let n = 0; const most = Math.min(roomIn(w, e), Math.ceil(found * mercy));
  while (n < most) { const k = Object.keys(P.items).filter(k => !refuses(T, k) && countOf(P, k) > 0).sort((a, b) => countOf(P, b) - countOf(P, a))[0]; if (!k || !put(bag, k, 1)) break; take(P, k, 1); got[k] = (got[k] ?? 0) + 1; n++; }
  const p = w.get(e, 'Position'), what = bundle(got), from = factionOf(v).name, sore = n ? `le vaciaron la casa los de ${from}` : `los de ${from} se le metieron en la casa`;
  floatText(p.x, p.y - 1, n ? `¡Saqueo! +${n}` : found && !mercy ? 'Esto no me lo llevo' : 'Acá no hay nada', n ? '#f2c94c' : '#d8d0c0', 'people'); E.saqueaCasa = (E.saqueaCasa ?? 0) + 1; if (found && mercy < 1) E.seApiada = (E.seApiada ?? 0) + 1;
  if (found && !mercy) feel(w, e, 'tristeza', kids ? 'vio a los chicos de esa casa' : 'le dio pena esa gente', tick, 300);
  for (const o of here) {                                                  // los que estaban
    const b = w.get(o, 'Brain'), bold = mindOf(w, o).bold; bond(w, o, e, n ? -0.35 : -0.15, false); moodOf(w, o).stress = Math.min(1, moodOf(w, o).stress + (n ? 0.12 : 0.06)); if (n) note(w, o, tick, 'robbed', e, what);
    feel(w, o, bold > 0.6 && !young(w, o) ? 'enojo' : 'miedo', sore, tick, TPD / 4); b.alertUntil = Math.max(b.alertUntil ?? 0, tick + 200); b.alertAt = [Math.floor(p.x), Math.floor(p.y)]; b.nextThink = tick;
    if (!young(w, o) && bold > 0.55) b.struck = { by: e, at: tick };      // se le metieron en la casa: le duele como un golpe, y piensa si sale a enfrentarlo (invaders.js)
  }
  st.sacked = { at: tick, by: id(v), n, seen: here }; if (n) tell(v, u, tick, got);
  return got;
}
// En la crónica de los dos pueblos va un solo renglón por ataque, que se va completando.
function tell(v, u, tick, got) {
  for (const t of [v, u]) {
    const L = (t.log ??= []); let q = L.findLast(q => q.homes && q.homes.v === id(v) && q.homes.u === id(u) && tick - q.homes.at < AGAIN);
    if (!q) { q = { day: Math.floor(tick / TPD) + 1, text: '', homes: { v: id(v), u: id(u), at: tick, n: 0, got: {} } }; L.push(q); if (L.length > 30) L.shift(); }
    const H = q.homes; H.n++; for (const k in got) H.got[k] = (H.got[k] ?? 0) + got[k];
    q.text = `Gente de ${factionOf(v).name} entró en ${H.n === 1 ? 'una casa' : `${H.n} casas`} de ${factionOf(u).name} y se llevó ${bundle(H.got)}`;
  }
}

// El que no estaba se entera al llegar. Y a los tres días ya no se cuenta en la ficha.
export function sackedSystem(w, v, tick) {
  if (tick % 15 || !v?.huts) return;
  for (const h of v.huts) {
    const st = w.has(h, 'Structure') ? w.get(h, 'Structure') : null, S = st?.sacked; if (!S) continue; if (tick - S.at > KNOWN) { st.sacked = undefined; continue; }
    for (const o of st.owners ?? []) {
      if (S.seen.includes(o) || !live(w, o) || !near(w, o, h, 3.5)) continue; S.seen.push(o); if (!S.n) continue;
      feel(w, o, young(w, o) || mindOf(w, o).nervous > 0.6 ? 'miedo' : 'enojo', 'encontró su casa saqueada', tick, TPD / 4); moodOf(w, o).stress = Math.min(1, moodOf(w, o).stress + 0.08); const p = w.get(o, 'Position'); floatText(p.x, p.y - 1.2, '¡Nos robaron!', '#ff8a7a', 'people');
    }
  }
}
export const sackedText = (w, h, tick) => { const S = w.get(h, 'Structure')?.sacked; if (!S?.n) return ''; const d = Math.floor((tick - S.at) / TPD); return `La saquearon ${d < 1 ? 'hace poco' : d === 1 ? 'ayer' : `hace ${d} días`}.`; };
