// Los parentescos de toda la gente que vivió, para el árbol genealógico de Civilizaciones (ui/kin-tree.js). Solo mira y anota: no cambia nada de lo que hacen.
//
// Una persona guarda quiénes son sus padres y su pareja mientras vive, pero al enterrarla o al deshacerse el cuerpo se pierde todo. Acá queda escrito.
// Vive en stats.kin (se guarda con la partida):
//   p      { número de la persona: su renglón }
//     n nombre · f 1 si es mujer · m, d madre y padre · w parejas que tuvo · b, x paso en que nació y murió · c de qué murió · v su último pueblo
//     r el cargo más alto que tuvo (rey, gobernador, líder) · race, tone, l cómo se la ve · st 'young' u 'old' · o 1 si volvió de la muerte
//     u 1 si solo se sabe que existió (partidas de antes de la v627: murió y no quedó ni la tumba)
//   towns  { número del pueblo: [nombre, color] }, porque un pueblo puede desaparecer
import { lifeStage } from '../entities/spawn.js';
import { allVillages, factionOf } from './kingdoms.js';

const EVERY = 10, MANY = 1500, TOP = { leader: 1, gov: 2, king: 3 };        // cada cuántos pasos se mira; a partir de cuántos se olvida a los que no dejaron nada
export const kinOf = stats => (stats.kin ??= { p: {}, towns: {} });
const known = r => !!r && !r.u;

function meet(K, e, r) {                                                  // alguien nuevo, con lo que se sabe de sus padres
  K.p[e] = r;
  for (const [k, f] of [['m', 1], ['d', 0]]) if (r[k] != null) K.p[r[k]] ??= { u: 1, f, x: r.b };
}
const pair = (K, a, b) => { for (const [x, y] of [[a, b], [b, a]]) if (y != null && K.p[x] && !(K.p[x].w ??= []).includes(y)) K.p[x].w.push(y); };
const raise = (r, rank) => { if (rank && (TOP[rank] ?? 1) > (TOP[r.r] ?? 0)) r.r = rank; };
function first(P, G, F, sex, born) {
  return { n: P.name, f: sex === 'F' ? 1 : 0, m: F?.mother ?? null, d: F?.father ?? null, b: born, l: [G?.color, G?.hair, G?.skin], ...(P.race ? { race: P.race, tone: P.tone ?? 0 } : {}) };
}

export function lineageSystem(stats, w, root, tick, force = false) {
  if (tick % EVERY && !force) return;
  const K = kinOf(stats); K.now = tick;
  if (root) for (const v of allVillages(root)) { const f = factionOf(v); if (K.towns[v.id ?? 0]?.[0] !== f.name || K.towns[v.id ?? 0][1] !== f.color) K.towns[v.id ?? 0] = [f.name, f.color]; }
  for (const e of w.query('Person', 'Health')) {
    if (w.has(e, 'Carcass')) continue;
    const P = w.get(e, 'Person'), F = w.get(e, 'Family'); let r = K.p[e];
    if (!known(r)) { const old = r; meet(K, e, r = first(P, w.get(e, 'Genes'), F, w.get(e, 'Sex')?.sex, tick - (w.get(e, 'Age')?.ticks ?? 0))); if (old?.w) r.w = old.w; }
    if (r.x != null) { delete r.x; delete r.c; r.o = 1; }                   // volvió de la muerte, o se curó de ser zombie
    r.n = P.name; if (F?.partner != null) pair(K, e, F.partner); raise(r, w.get(e, 'Leader')?.rank ?? (w.get(e, 'Brain')?.head ? 'leader' : null));   // las otras razas no tienen rey: tienen quien los guía (race-lore.js)
   
    const v = w.get(e, 'Home')?.village, st = lifeStage(w, e); if (v != null) r.v = v; if (st === 'adult') delete r.st; else r.st = st;
  }
  for (const [e, r] of Object.entries(K.p)) if (r.x == null && !(w.has(+e, 'Person') && w.has(+e, 'Health'))) { r.x = tick; r.c = w.get(+e, 'Brain')?.mad?.z ? 'zombie' : w.get(+e, 'Carcass')?.cause ?? null; }
  if (Object.keys(K.p).length > MANY) forget(K);
}
// Al morir (systems/death.js): el momento justo y de qué, antes de que deje de ser una persona.
export function lineageDeath(stats, e, cause, tick) { const r = stats.kin?.p[e]; if (r && r.x == null) { r.x = tick; r.c = cause ?? null; } }

// Una partida de antes: a los muertos se los reconoce por su cuerpo o por su tumba, si guardan quiénes eran (world/soul.js).
export function openLineage(stats, w, root, tick) {
  const K = kinOf(stats);
  for (const [name, get] of [['Carcass', c => c], ['Structure', s => (s.kind === 'memorial' ? s : null)]]) for (const e of w.query(name)) {
    const c = get(w.get(e, name)), S = c?.soul, W = c?.who, P = S?.has?.Person; if (!P || known(K.p[S.e])) continue;
    const H = S.has, at = S.at ?? W?.at ?? tick, look = k => H[k] ?? w.get(S.e, k), r = first(P, look('Genes'), look('Family'), look('Sex')?.sex ?? (W?.fem ? 'F' : 'M'), at - (H.Age?.ticks ?? 0));
    r.x = at; r.c = c.cause ?? S.cause ?? null; if (W?.town != null) r.v = W.town; if (W?.young) r.st = 'young'; raise(r, W?.rank);
    if (K.p[S.e]?.w) r.w = K.p[S.e].w;
    meet(K, S.e, r);
    for (const [o, [rel]] of Object.entries(W?.ties ?? {})) if (rel === 'pareja') pair(K, S.e, +o);
  }
  lineageSystem(stats, w, root, tick, true);
}
// Con siglos de historia: se van los más viejos que murieron sin hijos, sin haber mandado y sin una pareja viva.
function forget(K) {
  const kids = kidsOf(K), out = Object.entries(K.p).filter(([e, r]) => r.x != null && !r.r && !kids.has(+e) && !r.w?.some(o => K.p[o] && K.p[o].x == null)).sort((a, b) => a[1].x - b[1].x).slice(0, MANY / 10);
  for (const [e] of out) delete K.p[e];
  for (const r of Object.values(K.p)) if (r.w) r.w = r.w.filter(o => K.p[o]);
}

// ---- para mostrarlo ----
export function kidsOf(K) {
  const out = new Map();
  for (const [e, r] of Object.entries(K.p)) for (const p of new Set([r.m, r.d])) if (p != null) { if (!out.has(p)) out.set(p, []); out.get(p).push(+e); }
  for (const l of out.values()) l.sort((a, b) => (K.p[a].b ?? 0) - (K.p[b].b ?? 0) || a - b);
  return out;
}
// Con quiénes tuvo hijos o fue pareja, en orden: primero con quien tuvo el primer hijo.
export function matesOf(K, kids, e) {
  const out = new Set(); for (const c of kids.get(e) ?? []) { const r = K.p[c], o = r.m === e ? r.d : r.m; if (o != null && K.p[o]) out.add(o); }
  for (const o of K.p[e].w ?? []) if (K.p[o]) out.add(o);
  return [...out];
}
// Las familias: cada una empieza en alguien que no nació en la isla (o de quien no se sabe de quién nació) y baja por sus hijos. La pareja que llegó
// con él no arma otra aparte, y tampoco el que llegó y se casó con alguien de otra familia: sus hijos ya están ahí. Un nieto de dos familias está en las dos, como en la vida.
export function familiesOf(K) {
  const kids = kidsOf(K), out = [];
  const line = root => { const all = new Set([root]); let gen = [root], n = 0; while (gen.length) { n++; const next = []; for (const e of gen) for (const c of kids.get(e) ?? []) if (!all.has(c)) { all.add(c); next.push(c); } gen = next; } return { all, gens: n }; };
  const roots = Object.entries(K.p).filter(([, r]) => r.m == null && r.d == null).map(([e]) => ({ root: +e, ...line(+e) })).filter(f => known(K.p[f.root]) || f.all.size > 1)
    .sort((a, b) => b.all.size - a.all.size || !!K.p[a.root].u - !!K.p[b.root].u || (K.p[a.root].b ?? 0) - (K.p[b.root].b ?? 0) || a.root - b.root);
  const taken = new Set();
  for (const f of roots) {
    if (taken.has(f.root)) continue;
    f.mates = matesOf(K, kids, f.root);
    for (const g of roots) if (g !== f && !taken.has(g.root) && f.mates.includes(g.root) && [...g.all].every(e => e === g.root || f.all.has(e))) { taken.add(g.root); f.all.add(g.root); }
    taken.add(f.root);
    for (const g of roots) if (!taken.has(g.root) && (g.all.size > 1 || matesOf(K, kids, g.root).some(o => f.all.has(o))) && [...g.all].every(e => e === g.root || f.all.has(e))) taken.add(g.root);
    const L = [...f.all].map(e => K.p[e]);
    f.alive = L.filter(r => r.x == null).length; f.rank = L.reduce((a, r) => ((TOP[r.r] ?? 0) > (TOP[a] ?? 0) ? r.r : a), null); f.towns = new Set(L.map(r => r.v).filter(v => v != null));
    out.push(f);
  }
  return out;
}
// Se la trae de vuelta: ¿era de una familia de tres o más en la que ya no quedaba nadie vivo? Se pregunta antes de revivirla (para el logro).
export const lastOfLine = (stats, e) => { const K = kinOf(stats); return !!K.p[e] && familiesOf(K).some(f => f.all.has(e) && f.all.size >= 3 && f.gens > 1 && !f.alive); };
