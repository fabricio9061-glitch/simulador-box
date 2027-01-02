// La gente y el unicornio. Lo pidió el dueño (1 ene): que pase algo cuando lo ven, a cada uno a su manera. El unicornio no les hace nada: el cambio sale de lo que
// siente cada uno. Nadie se entera por arte de magia: lo ve con sus ojos o se lo cuentan. Y el mundo no depende de él: solo sale del menú.
// · El asombro de verdad: lo que no entra en lo que uno conoce obliga a rehacer las ideas. Hace sentirse chico, baja los nervios y vuelve más generoso; y a otros, en vez
//   de maravilla, les da miedo (Keltner y otros, greatergood.berkeley.edu, «The Science of Awe»).
// · El cuerno: en la Edad Media se vendía a varias veces su peso en oro, porque decían que protegía del veneno (en.wikipedia.org/wiki/Unicorn_horn). Por eso hay quien lo quiere.
// brain.uni: { st, at, x, y, n, believe, from, left, take, greed, sorry, mocked, seekAt, close, guard }
//   st: 'awe' (se maravilla) · 'fear' (se asusta) · 'near' (se acerca despacio) · 'doubt' (no les cree a sus ojos) · 'told' (se lo contaron; believe: si lo creyó)
//   left: lo que le dejó: 'hope' (esperanza, al que estaba mal), 'brave', 'kind' · take: cómo lo interpreta: 'sign' (una señal de su dios), 'luck' (buena suerte)
//   greed: quiere el cuerno · sorry: iba a matarlo y no pudo · guard: a quién le quiere cortar el paso
// Las tareas: ai/jobs/unicorn-folk-jobs.js. Salir a cazarlo es la misma cacería de siempre (HuntGame).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf, sightOf, fovOf, heading } from '../ai/mind.js';
import { driftE } from '../ai/inner.js';
import { spite } from '../ai/own-way.js?v=911';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { coverECS, inView } from './view.js';
import { feel } from './feelings.js';
import { bond, opinion } from './social.js';
import { nameOf } from './family.js';
import { lived } from './life.js?v=911';
import { creed, nudge, godById } from './faith.js?v=911';
import { hasSpear, sparesFor, quarryOf } from './hunting.js';
import { canShoot } from './bow.js?v=911';
import { allVillages, factionOf } from './kingdoms.js';
import { slew } from './unicorn-curse.js?v=911';

const AGAIN = 0.15 * TPD, TALK = 8 * TPD, LEGEND = 3;
const at = (w, e) => w.get(e, 'Position'), dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), F = (w, e) => w.get(e, 'Sex')?.sex === 'F', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const well = (w, e) => w.has(e, 'Health') && !w.has(e, 'Carcass');
export const isUni = (w, e) => e != null && w.get(e, 'Species')?.id === 'unicorn';
export const sawUni = K => !!K && K.n > 0 && K.st !== 'doubt';
// ¿Anda cazando a ese unicornio, o a cualquiera?
export const afterUni = (w, o, u = null) => { const j = w.get(o, 'Brain')?.job; return j?.type === 'HuntGame' && j.phase !== 'home' && j.phase !== 'butcher' && j.phase !== 'arm' && isUni(w, j.prey) && (u == null || j.prey === u); };
const sees = (w, e, u, d) => {
  const p = at(w, e), q = at(w, u), r = sightOf(w, e); if (d > r) return false; let a = Math.abs(Math.atan2(q.y - p.y, q.x - p.x) - heading(w, e)) % 6.2832; if (a > 3.1416) a = 6.2832 - a;
  return (d < 1.5 || a <= fovOf(SPECIES[w.get(e, 'Species').id], w.get(e, 'Brain').job)) && inView(coverECS(w, e, u, p, q), d, r);
};

// ---- verlo ---- (cada diez pasos, desde ai/unicorn.js)
export function uniSights(w, grid, tick) {
  const L = []; for (const u of w.query('Species', 'Health', 'Brain', 'Position')) if (isUni(w, u) && !w.has(u, 'Carcass')) L.push(u);
  if (!L.length) return;
  for (const e of w.query('Person', 'Brain', 'Position')) {
    const b = w.get(e, 'Brain'); if (b.asleep || b.mad?.z || b.inside || !well(w, e) || w.get(e, 'Mover')?.aloft) continue;
    const p = at(w, e); for (const u of L) { const d = dist(p, at(w, u)); if (d < 13 && sees(w, e, u, d)) { met(w, grid, e, u, d, tick); break; } }
  }
}
function met(w, grid, e, u, d, tick) {
  const b = w.get(e, 'Brain'), K = b.uni, q = at(w, u), fresh = !K || !K.n;
  if (K?.n && tick - K.at < AGAIN) { K.x = q.x; K.y = q.y; K.u = u; K.seen = tick; if (d < 7) { face(w, grid, e, b, K, tick); protect(w, grid, e, u, K, tick); } return; }
  const m = mindOf(w, e), kid = lifeStage(w, e) === 'young', h = k => 0.3 * hash(e, K?.n ?? 0, 6300 + k), calm = b.lapPal != null ? 0.5 : 0;
  // Compiten cuatro maneras de tomárselo y gana la que más va con él. El que ya se lo creyó no vuelve a dudar
  const S = { awe: 0.12 + 0.4 * m.curious + 0.15 * m.social + (kid ? 0.2 : 0) + calm + h(1), near: 0.18 + 0.4 * m.curious + 0.35 * m.bold - 0.35 * m.nervous + calm + (K?.close ? 0.2 : 0) + h(2), fear: 0.12 + 0.75 * m.nervous - 0.3 * m.bold - calm - 0.12 * (K?.n ?? 0) + h(3), doubt: K?.n || K?.believe ? -1 : 0.25 + 0.5 * (1 - m.curious) + 0.1 * (1 - m.social) - (kid ? 0.5 : 0) + h(4) }; if (K?.n && S[K.st] != null && K.st !== 'doubt') S[K.st] += 0.25;   // y la próxima vez, más o menos igual
  const st = Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a), 'awe'), n = (K?.n ?? 0) + 1, seek = b.job?.type === 'SeekUni' || K?.seek > tick;
  const N = b.uni = { ...K, st, at: tick, seen: tick, x: q.x, y: q.y, u, n, believe: st !== 'doubt' || !!K?.believe, done: n > 3 ? 1 : 0, seek: 0 };
  if (!(w.get(e, 'Pregnancy')) && !afterUni(w, e)) b.nextThink = Math.min(b.nextThink ?? tick, tick + 4);
  if (!N.felt) first(w, grid, e, N, m, tick); else if (st !== 'fear') feel(w, e, 'alegria', 'volvió a ver al unicornio', tick, 300);
  if (seek) tally(grid, 'unicornioLoEncuentra');
  tally(grid, `unicornioVe_${st}`);
  if (fresh && tick >= (grid.uniToldAt ?? 0)) { grid.uniToldAt = tick + TPD / 2; (grid.uniNews ??= []).push(`${nameOf(w, e)} ${{ awe: 'se quedó mirando a un unicornio', near: 'se acercó despacio a un unicornio', fear: 'se asustó de un unicornio', doubt: 'vio un unicornio y cree que se lo imaginó' }[st]}`); }
}
// La primera vez. Lo que le deja y cómo lo interpreta, según cómo es y cómo venía.
function first(w, grid, e, K, m, tick) {
  const M = w.get(e, 'Mood'), G = w.get(e, 'Grief'), low = (M?.stress ?? 0) + (G ? 0.5 : 0), h = k => 0.25 * hash(e, k, 6311), c = creed(w, e);
  if (K.st === 'doubt') { feel(w, e, 'curioso', 'vio algo que no puede ser', tick, 300); return; }
  K.felt = 1;
  if (K.st === 'fear') { feel(w, e, 'miedo', 'vio un animal que no tendría que existir', tick, 400); if (M) M.stress = Math.min(0.95, M.stress + 0.08); }
  else {
    const S = { hope: low > 0.35 ? 0.4 + low : 0, brave: 0.15 + 0.5 * m.bold + h(1), kind: 0.15 + 0.5 * m.social + h(2), none: 0.4 + h(3) }; K.left = Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a), 'none');
    if (M) M.stress = Math.max(0, M.stress - (K.left === 'hope' ? 0.3 : 0.1));
    if (K.left === 'hope') { if (G) { G.until = tick + Math.max(0, G.until - tick) * 0.6; } driftE(w, e, 'nervous', -0.03, 'vio un unicornio', tick); }
    if (K.left === 'brave') driftE(w, e, 'bold', 0.04, 'vio un unicornio', tick); if (K.left === 'kind') driftE(w, e, 'social', 0.04, 'vio un unicornio', tick);
    feel(w, e, 'alegria', K.left === 'hope' ? 'vio un unicornio y le volvió la esperanza' : 'vio un unicornio', tick, TPD / 5);
    tally(grid, `unicornioDeja_${K.left}`);
  }
  // ¿Qué quiso decir? Al que cree en algún dios le parece una señal suya; otro lo toma como suerte; otro no le busca vueltas
  const T = { sign: 0.1 + 0.55 * c.c + 0.3 * m.nervous + h(4), luck: 0.2 + 0.3 * m.curious + 0.15 * m.social + h(5), none: 0.3 + 0.2 * m.active + h(6) }; K.take = Object.keys(T).reduce((a, k) => (T[k] > T[a] ? k : a), 'none');
  if (K.take === 'sign') { nudge(w, e, c.k ?? 'you', 0.14); tally(grid, 'unicornioSenal'); }
  K.greed = lifeStage(w, e) === 'adult' && !K.sorry && !K.shamed && !K.gaveUp && greedOf(w, e, m) > 0.8 ? 1 : 0;
  lived(w, e, { k: 'marvel', who: null, tie: 'yo', by: 'unicorn', how: K.st === 'fear' ? 'fear' : K.left === 'none' ? K.take : K.left, w: 0.7 }, tick);
}
// Cuánto le tienta quedarse con un cuerno que no tiene nadie: el mandón, el que piensa primero en sí mismo, el audaz. A la que se le durmió en la falda, jamás.
export function greedOf(w, e, m = mindOf(w, e)) {
  const P = w.get(e, 'Person'), r = P?.race; if (w.get(e, 'Brain').lapPal != null) return 0;
  return 0.5 * (1 - m.social) + 0.3 * m.bold + 0.25 * spite(w, e) + (P.temper === 'tirano' ? 0.25 : P.temper === 'generoso' ? -0.3 : 0) + (r === 'elf' || r === 'alien' ? -0.25 : 0) + (hash(e, 9, 6320) - 0.5) * 0.35;
}
// El que lo viene a matar lo tiene adelante por primera vez. A alguno se le cae la lanza de la mano.
function face(w, grid, e, b, K, tick) {
  if (!K.greed || K.faced || !afterUni(w, e)) return; K.faced = 1; const m = mindOf(w, e);
  if (0.2 + 0.4 * m.social + 0.25 * m.nervous - 0.35 * m.bold - 0.2 * spite(w, e) < 0.45 * hash(e, 11, 6321)) return;
  quit(w, e, K, tick); K.sorry = 1; feel(w, e, 'tristeza', 'lo tuvo adelante y no pudo hacerle daño', tick, 500); tally(grid, 'unicornioSeArrepiente'); (grid.uniNews ??= []).push(`${nameOf(w, e)} iba a matar al unicornio por el cuerno, pero cuando lo tuvo adelante no pudo`);
}
export function quit(w, e, K, tick) { const b = w.get(e, 'Brain'); K.greed = 0; if (isUni(w, b.quarry?.e)) b.quarry = null; b.nextThink = tick; }
// El que lo quiere ve a otro que lo está cazando: ¿se mete? Lo piensa una vez por cada cazador.
function protect(w, grid, e, u, K, tick) {
  if (K.greed || K.guard && tick < K.guard.until || lifeStage(w, e) !== 'adult' || !(K.st === 'awe' || K.st === 'near' || w.get(e, 'Brain').lapPal != null)) return;
  for (const o of w.query('Person', 'Brain', 'Position')) {
    if (o === e || !afterUni(w, o, u) || dist(at(w, o), at(w, e)) > 11) continue; const m = mindOf(w, e);
    const yes = w.get(e, 'Health').hp > w.get(e, 'Health').max * 0.5 && !w.has(e, 'Pregnancy') && 0.1 + 0.4 * m.bold + 0.3 * m.social - 0.25 * m.nervous + (w.get(e, 'Brain').lapPal != null ? 0.4 : 0) - 0.3 * Math.max(0, opinion(w, e, o)) + 0.25 * hash(e, o, 6322) > 0.48;
    K.guard = { who: o, u, yes, until: tick + TPD / 3 }; if (yes) w.get(e, 'Brain').nextThink = tick; else feel(w, e, 'miedo', `${nameOf(w, o)} quiere matar al unicornio`, tick, 300); return;
  }
}
// Lo mataron. Al que lo había visto y lo quería le duele; el que lo mató se queda con el cuerno, a veces con el peso de haberlo hecho, y marcado de por vida (world/unicorn-curse.js).
export function uniSlain(w, grid, e, tick) {
  const K = (w.get(e, 'Brain').uni ??= { st: 'near', at: tick, n: 1, believe: true }), m = mindOf(w, e), sad = 0.45 * m.social + 0.35 * m.nervous + 0.2 * hash(e, 13, 6323) > 0.5; K.greed = 0; K.slew = sad ? 'sorry' : 'proud'; K.at = tick;
  feel(w, e, sad ? 'tristeza' : 'orgullo', sad ? 'mató al unicornio y no se siente bien' : 'consiguió el cuerno del unicornio', tick, TPD / 3); slew(w, grid, e, tick, K.why); const M = w.get(e, 'Mood'); if (M && sad) M.stress = Math.min(0.9, M.stress + 0.15);
  tally(grid, 'unicornioCuerno'); (grid.uniNews ??= []).push(K.why === 'save' ? `${nameOf(w, e)} mató al unicornio para salvar a ${w.has(K.for, 'Person') ? nameOf(w, K.for) : 'los suyos'}` : K.why ? `${nameOf(w, e)} mató al unicornio por su carne` : `${nameOf(w, e)} mató al unicornio para quedarse con el cuerno`);
}
// Cómo le cae a cada uno la noticia (world/tidings.js): cuánto le duele.
export const mourns = (w, e) => { const b = w.get(e, 'Brain'), K = b?.uni; return b?.lapPal != null ? 0.6 : sawUni(K) && !K.greed ? (K.st === 'fear' ? 0.05 : 0.4) : K?.believe ? 0.15 : 0; };

// ---- contarlo ---- En una charla: el otro le cree o se ríe.
export function tellUni(w, grid, e, o, tick) {
  const K = w.get(e, 'Brain').uni, ob = w.get(o, 'Brain'), Q = ob.uni; if (!K?.believe || K.slew || !(K.n > 0) && hash(e, o, 6330) < 0.4) return null;
  if (tick - K.at > TALK && hash(e, Math.floor(tick / TPD), 6331) > 0.12 || Q?.believe || Q?.from === e && tick - Q.at < 3 * TPD) return null;   // con los días habla menos, pero no se lo olvida
  const m = mindOf(w, o), yes = 0.25 + 0.45 * opinion(w, o, e) + 0.35 * m.curious + 0.1 * m.social - 0.1 * m.bold + (Q?.n ? 0.6 : Q ? 0.25 : 0) + (lifeStage(w, o) === 'young' ? 0.3 : 0) + (hash(e, o, 6332) - 0.5) * 0.3 > 0.42;   // el que dudó de sus ojos ahora sabe que no estaba loco
  ob.uni = { ...Q, st: Q?.n ? Q.st : 'told', at: tick, x: Q?.n ? Q.x : K.x, y: Q?.n ? Q.y : K.y, n: Q?.n ?? 0, from: e, believe: yes };
  const N = ob.uni; if (yes) {
    feel(w, o, 'curioso', Q?.n ? `${nameOf(w, e)} también vio al unicornio` : `${nameOf(w, e)} le contó que vio un unicornio`, tick, 300); if (Q?.n && Q.st === 'doubt') N.st = 'awe';
    if (lifeStage(w, o) === 'adult') { N.greed = greedOf(w, o, m) > 0.84 ? 1 : 0; if (0.5 * m.curious + 0.3 * m.bold + 0.2 * m.active + 0.25 * hash(o, 15, 6333) > 0.62) N.seekAt = tick + TPD * (0.05 + 0.3 * hash(o, 16, 6334)); }
  } else { K.mocked = (K.mocked ?? 0) + 1; bond(w, e, o, -0.05, false); feel(w, e, mindOf(w, e).bold > 0.5 ? 'enojo' : 'tristeza', `${nameOf(w, o)} se rio de lo que vio`, tick, 300); }
  tally(grid, yes ? 'unicornioCreen' : 'unicornioSeRien'); return { t: 'uni', k: yes };
}
// Cada tanto: si en un pueblo lo vieron varios y la mayoría lo cree, ya es una leyenda de ahí. Sale de contar cabezas: nadie la decreta.
export function uniLegend(w, grid, root, tick) {
  if (tick % 300 !== 150 || !root) return;
  const T = {}; for (const e of w.query('Person', 'Brain', 'Home')) { if (!well(w, e) || w.get(e, 'Person').baby) continue; const t = w.get(e, 'Home').village ?? 0, K = w.get(e, 'Brain').uni, q = (T[t] ??= { all: 0, saw: 0, yes: 0 }); q.all++; if (sawUni(K)) q.saw++; if (K?.believe) q.yes++; }
  for (const v of allVillages(root)) {
    const q = T[v.id ?? 0]; if (!q || v.uniLegend || q.saw < LEGEND || q.yes < q.all * 0.5) continue; v.uniLegend = tick; const name = factionOf(v).name;
    (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `Lo vieron ${q.saw}: la historia del unicornio ya es una leyenda del pueblo`, w: 1 }); tally(grid, 'unicornioLeyenda'); (grid.uniNews ??= []).push(`En ${name} el unicornio ya es una leyenda`);
  }
}

// ---- las ganas ---- (ai/utility.js)
export function uniPeopleScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), K = b.uni, cur = b.job?.type; if (!K) return;
  if (cur === 'HuntGame' && isUni(w, b.job.prey) && !K.greed && b.job.phase !== 'butcher' && b.job.phase !== 'home') o.HuntGame = 0;   // se arrepintió, o lo frenaron
  if (b.asleep || b.inside || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.TakeCover > 0 || o.Rescue > 0 || cur === 'SitLap' || b.brawl) return;
  if (cur === 'GuardUni') { o.GuardUni = 1.65; return; } if (K.guard?.yes && !K.guard.done && tick < K.guard.until && afterUni(w, K.guard.who)) { o.GuardUni = 1.65; return; }
  if (cur === 'WatchUni') { o.WatchUni = 1.4; return; } if (cur === 'HuntGame' && isUni(w, b.job.prey)) return;
  if (K.n > 0 && !K.done && tick - K.at < 200) { o.WatchUni = 1.35; return; }
  const n = w.get(e, 'Needs'); if (n.hunger < 0.4 || (n.thirst ?? 1) < 0.35 || n.energy < 0.4 || clock.isNight || lifeStage(w, e) !== 'adult' || w.has(e, 'Pregnancy')) { if (cur === 'SeekUni') o.SeekUni = 0; return; }
  if (cur === 'SeekUni') { o.SeekUni = 1; return; }
  if (K.greed && o.HuntGame > 0 && isUni(w, b.quarry?.e)) o.HuntGame = Math.max(o.HuntGame, 0.95);   // hoy va por el cuerno
  if (K.greed && K.believe && tick >= (K.hornAt ?? 0)) { K.hornAt = tick + 120; plot(ctx, e, K); }
  if (K.believe && !K.n && K.seekAt && tick >= K.seekAt) o.SeekUni = 0.9;
}
// El codicioso sale a buscarlo cuando tiene con qué. Va adonde lo vio o donde le dijeron; si no lo encuentra o se le escapa, lo intenta otro día, y a la tercera se cansa.
function plot(ctx, e, K) {
  const { w, grid, tick } = ctx; if (quarryOf(w, e, tick) != null) return;
  const S = w.get(w.get(e, 'Home')?.storage, 'Inventory') ?? null; K.armed = hasSpear(w, e) || sparesFor(w, e, S) > 0 || canShoot(w, e, S) ? 1 : 0; if (!K.armed) return;
  if ((K.tries ?? 0) >= 3) { K.greed = 0; K.gaveUp = 1; return; }
  let u = isUni(w, K.u) && well(w, K.u) ? K.u : null; const p = at(w, e); if (u == null) { let bd = 25; for (const c of w.query('Species', 'Health', 'Position')) if (isUni(w, c) && !w.has(c, 'Carcass')) { const d = dist(at(w, c), K); if (d < bd) { bd = d; u = c; } } }
  if (u == null || lifeStage(w, u) === 'young' || dist(at(w, u), p) > 55) return;
  const U = w.get(u, 'Brain'); if (!((U.seenBy ?? -1) >= K.at)) { U.seenBy = tick; U.seenX = K.x; U.seenY = K.y; } U.notHere = undefined;
  K.tries = (K.tries ?? 0) + 1; K.hornAt = tick + 0.6 * TPD; K.faced = K.faced && 1; w.get(e, 'Brain').quarry = { e: u, at: tick }; tally(grid, 'unicornioLoCazan');
}

// ---- en palabras ----
const first1 = (w, o) => (o != null && w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'alguien');
export function uniMindThought(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b?.uni, j = b?.job?.type, a = F(w, e) ? 'a' : 'o'; if (!K || !w.has(e, 'Person') || b.asleep) return '';
  if (j === 'WatchUni') return { awe: 'Que nadie haga ruido. Existe. Existe de verdad.', near: 'Despacito. Un paso más. No te vayas.', fear: 'Eso no tendría que existir.', doubt: 'No. No puede ser. Estoy cansad' + a + ', nada más.' }[K.st] ?? '';
  if (j === 'GuardUni') return `¡A él no! Va a tener que pasar por encima mío.`; if (j === 'SeekUni') return `${first1(w, K.from)} dijo que fue por acá. Si está, lo voy a ver.`;
  if (j === 'HuntGame' && isUni(w, b.job.prey)) return b.job.phase === 'butcher' ? K.why ? 'Con esto alcanza. Tiene que alcanzar.' : 'El cuerno es mío.' : K.why === 'save' ? `Perdoname, pero ${first1(w, K.for)} se me muere.` : K.why ? 'Una vez más. No me queda otra.' : 'Un cuerno así no lo tiene nadie. Vale más que todo lo que hay en el pueblo.';
  const t = tick - K.at; if (t > 3 * TPD && !K.n || hash(e, Math.floor(tick / 500), 6340) > (t < TPD / 2 ? 0.5 : t < 6 * TPD ? 0.18 : 0.05)) return '';
  if (K.slew) return K.slew === 'sorry' ? 'Tengo el cuerno. Y no puedo dejar de ver cómo me miraba.' : 'Que hablen. El cuerno lo tengo yo.'; if (K.sorry) return 'Lo tuve ahí nomás y se me aflojaron las manos. Mejor así.';
  if (K.greed && K.why) return K.why === 'save' ? `Dicen que la carne del unicornio salva. ${first1(w, K.for)} no puede esperar.` : 'Dicen que con su carne uno no se muere.';
  if (K.greed) return K.armed === 0 ? 'Ese cuerno vale una fortuna. Si tuviera con qué cazarlo...' : 'No puedo dejar de pensar en ese cuerno.';
  if (!K.n) return K.believe ? `${first1(w, K.from)} vio un unicornio. ¡Un unicornio!` : `¿Un unicornio? A ${first1(w, K.from)} le dio mucho el sol.`;
  if (K.st === 'doubt') return 'Me pareció ver... No, mejor no digo nada.'; if (K.mocked && hash(e, Math.floor(tick / 500), 6341) < 0.4) return 'Que se rían. Yo sé lo que vi.'; if (K.st === 'fear') return 'Ojalá no lo vuelva a cruzar.';
  return { hope: 'Si eso existe, capaz que lo mío también se arregla.', brave: 'Después de ver algo así, ¿a qué le voy a tener miedo?', kind: 'Desde que lo vi tengo ganas de tratar mejor a todos.' }[K.left] ?? (K.take === 'sign' ? 'No fue casualidad. Alguien quiso que lo viera.' : K.take === 'luck' ? 'Ver un unicornio trae suerte. Tiene que traer.' : 'Era blanco, y el cuerno le brillaba.');
}
export function uniMindText(w, e, tick) {
  const K = w.get(e, 'Brain')?.uni; if (!K || !w.has(e, 'Person')) return ''; const g = F(w, e);
  const c = creed(w, e), god = c.k != null && c.k !== 'you' ? godById(c.k)?.name : null, L = [];
  if (K.n) L.push(`Vio al unicornio ${K.n > 1 ? `${K.n} veces` : 'una vez'}${K.st === 'doubt' ? ', pero cree que se lo imaginó' : K.take === 'sign' ? `, y cree que fue una señal${god ? ` de ${god}` : ' del cielo'}` : K.take === 'luck' ? ', y cree que le trae suerte' : ''}.`);
  else if (tick - K.at < TALK || K.believe) L.push(`${first1(w, K.from)} le contó del unicornio y ${K.believe ? 'le cree' : 'se rio'}.`);
  if (K.close) L.push('Llegó a estar a unos pasos de él.'); if (K.mocked) L.push(`Lo contó y se le rieron ${K.mocked > 1 ? `${K.mocked} veces` : 'una vez'}.`); if (K.vain && !K.n) L.push('Salió a buscarlo y no lo encontró.'); if (K.saved) L.push('Se puso adelante para que no lo mataran.');
  if (K.slew) L.push(`Lo mató ${K.why === 'save' ? 'para salvar a alguien que quería' : K.why ? 'por su carne' : 'para quedarse con el cuerno'}${K.slew === 'sorry' ? ', y le pesa' : ''}.`); else if (K.sorry) L.push('Iba a matarlo por el cuerno, pero no pudo.'); else if (K.shamed) L.push('Iba a matarlo por el cuerno y lo frenaron.'); else if (K.greed && K.why) L.push(K.why === 'save' ? `Quiere la carne del unicornio para salvar a ${first1(w, K.for)}.` : 'Quiere la carne del unicornio para no morirse.'); else if (K.greed) L.push(`Quiere el cuerno: es ${g ? 'ambiciosa' : 'ambicioso'} y sabe lo que vale.`);
  return L.join(' ');
}
