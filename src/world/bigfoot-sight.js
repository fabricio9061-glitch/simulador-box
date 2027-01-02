// La gente y Pie Grande (ai/bigfoot.js). Hacen lo que cuentan los que dicen haberlo visto: uno se queda mirando y otro se mete corriendo en la casa, alguno
// vuelve a la mañana a buscar las huellas, y muchas veces era un oso. Nadie se entera por arte de magia: lo ve, lo oye, encuentra las huellas o se lo cuentan.
// brain.bigfoot: { st, at, x, y, n, proof, from, believe, track }
//   st: 'run' (corre a su casa y cierra la puerta) · 'hide' (se esconde y espera) · 'spy' (lo mira de lejos) · 'bear' (lo vio, y cree que era un oso)
//       'heard' (oyó los golpes o el grito) · 'prints' (vio las huellas) · 'told' (se lo contaron; believe: si lo creyó) · 'mistook' (vio un oso y cree que era él)
//   n: cuántas veces lo vio · proof: vio las huellas con sus ojos · track: hasta cuándo tiene ganas de seguirlas
//   left (v872): 'wary' (le quedó miedo al monte) · 'friend' (cree que no le hace mal a nadie: la próxima no corre) · 'obsess' (quiere probar que existe: cada tanto sale a buscar huellas)
// Nadie lo probó nunca: por eso parte al pueblo entre los que creen y los que se ríen. El que se reía y un día lo ve va y le da la razón al otro.
// Las tareas: ai/jobs/bigfoot-jobs.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { PRINTS } from '../data/bigfoot.js?v=947';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { mindOf, perceives, remember } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { feel } from './feelings.js';
import { opinion, bond } from './social.js';
import { pick, marked, laughedAt, legendOf } from './wonder.js?v=947';
import { nameOf } from './family.js';

const EYES = 5, AGAIN = 0.25 * TPD, LAST = 12 * TPD, KEEN = 0.6 * TPD;    // cada cuántos ticks se miran; cuándo un encuentro ya es otro; cuánto dura el tema; cuánto le duran las ganas de seguir las huellas
const SAW = new Set(['run', 'hide', 'spy', 'mistook']);                   // el que dice que lo vio
export const swears = K => !!K && SAW.has(K.st);
const at = (w, e) => w.get(e, 'Position'), gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const news = (grid, t) => (grid.bigNews ??= []).push(t);
const shaken = (w, e, k) => { const M = w.get(e, 'Mood'); if (M) M.stress = Math.max(0, Math.min(0.95, M.stress + k)); };
const out = (w, e) => { const b = w.get(e, 'Brain'); return !b.asleep && !b.inside && !b.mad?.z && w.has(e, 'Health') && !w.has(e, 'Carcass') && !w.get(e, 'Mover')?.aloft; };

// Cada 5 ticks. bigs: los que hay. Devuelve quién lo está mirando a cada uno: Map(e → { who, x, y, d }).
export function sights(w, grid, tick, bigs, night) {
  if (tick % EYES) return null;
  const seen = new Map();
  for (const o of w.query('Person', 'Brain', 'Position')) {
    if (!out(w, o)) continue;
    const q = at(w, o);
    for (const e of bigs) {
      const p = at(w, e), d = gap(p, q); if (d > 13 || w.get(e, 'Mover').aloft) continue;
      const j = w.get(e, 'Brain').job, still = !w.get(e, 'Mover').path.length;
      if (still && d > (j?.type === 'BfHide' ? 2.2 : j?.type === 'Sleep' || j?.type === 'BfRest' ? 2.8 : j?.type === 'BfWatch' ? 4.5 : 99)) continue;   // quieto atrás de un tronco no se lo ve
      if (perceives(w, o, e, d, p) !== 1) continue;
      const S = seen.get(e); if (!S || d < S.d) seen.set(e, { who: o, x: q.x, y: q.y, d });
      saw(w, grid, o, e, d, tick);
    }
    if (tick % 50 === 0 && !night) stumble(w, grid, o, q, tick);
    if (tick % 50 === 0 && night) mistake(w, grid, o, q, tick);
  }
  return seen;
}
function saw(w, grid, o, e, d, tick) {
  const b = w.get(o, 'Brain'), K = b.bigfoot, p = at(w, e), m = mindOf(w, o), kid = lifeStage(w, o) === 'young';
  if (K && (swears(K) || K.st === 'bear') && tick - K.at < AGAIN && !(K.st === 'bear' && d < 5)) { K.x = p.x; K.y = p.y; return; }   // el mismo encuentro (al que de lejos le pareció un oso, de cerca ya no)
  const n = (K?.n ?? 0) + 1, r = (hash(o, n, 6101) - 0.5) * 0.3, doubt = K?.st === 'told' && !K.believe;
  if (n === 1 && !kid && d > 5 && hash(o, 1, 6102) < (K?.believe || K?.proof ? 0.12 : 0.4) - 0.2 * (m.curious - 0.5)) {
    b.bigfoot = { ...K, st: 'bear', at: tick, x: p.x, y: p.y, n: 0 }; feel(w, o, 'miedo', 'vio de lejos algo enorme en dos patas: le pareció un oso', tick, 250); tally(grid, 'pieGrandeOso'); return;
  }
  const S = { run: (K?.left === 'friend' ? -0.6 : 0) + (kid ? 0.9 : 0.15) + 0.75 * m.nervous - 0.35 * m.bold + r, hide: 0.3 + 0.35 * m.nervous - 0.1 * m.curious - r, spy: (kid ? -0.4 : 0.05) + 0.6 * m.curious + 0.3 * m.bold + (n > 1 ? 0.1 : 0) };
  const st = Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a));
  b.bigfoot = { ...K, st, at: tick, x: p.x, y: p.y, n, who: e, was: K?.from != null && doubt ? K.from : null, ...(st !== 'run' && !kid && m.curious + m.bold > 0.95 ? { track: tick + KEEN } : { track: 0 }) };
  if (!K?.felt) leaves(w, grid, o, b.bigfoot, m, tick);
  if (b.bigfoot.was != null && !K.sorry && w.has(K.from, 'Person')) { b.bigfoot.sorry = 1; bond(w, o, K.from, 0.12, false); bond(w, K.from, o, 0.06, false); const Z = w.get(K.from, 'Brain')?.bigfoot; if (Z) Z.right = o; feel(w, K.from, 'orgullo', `${nameOf(w, o)} también vio a Pie Grande y le dio la razón`, tick, 500); tally(grid, 'pieGrandeTeniaRazon'); }
  b.nextThink = Math.min(b.nextThink ?? tick, tick + 3 + (o % 6));       // primero se queda helado un instante
  feel(w, o, st === 'spy' ? 'curioso' : 'miedo', 'vio a Pie Grande', tick, st === 'spy' ? 500 : 700);
  shaken(w, o, { run: 0.22, hide: 0.14, spy: 0.04 }[st]); remember(b, 'danger', p.x, p.y, tick, st === 'spy' ? 0.2 : 0.55, 'bigfoot');
  if (st === 'run') { const q = at(w, o); floatText(q.x, q.y - 1.2, '¡Ay!', '#f4e6c8', 'people'); }
  tally(grid, `pieGrandeVe_${st}`);
  if (tick >= (grid.bigToldAt ?? 0)) { grid.bigToldAt = tick + TPD; news(grid, `${nameOf(w, o)} dice que vio a Pie Grande`); }
}
// La primera vez que lo ve de verdad: lo que le deja.
function leaves(w, grid, o, K, m, tick) {
  const h = k => 0.3 * hash(o, k, 6110), kid = lifeStage(w, o) === 'young'; K.felt = 1;
  K.left = pick({ wary: 0.1 + 0.5 * m.nervous + (K.st === 'spy' ? -0.2 : 0.2) + h(1), friend: 0.1 + 0.45 * m.social + (K.st === 'spy' ? 0.2 : -0.1) + h(2), obsess: (kid ? -1 : 0.05) + 0.4 * m.curious + 0.2 * m.bold + (K.jeers ? 0.15 : 0) + h(3) });
  marked(w, o, 'bigfoot', K.left, tick, { wary: { nervous: 0.03 }, friend: { social: 0.02 }, obsess: { curious: 0.03 } }[K.left], 'vio a Pie Grande', 0.6); tally(grid, `pieGrandeDeja_${K.left}`);
}
export const bigfootLegend = (w, grid, root, tick) => { if (tick % 300 === 30) legendOf(w, grid, root, tick, { key: 'bigfoot', mark: 'bigLegend', saw: K => swears(K) || !!K?.felt || !!K?.proof, yes: K => swears(K) || !!K?.felt || !!K?.proof || !!K?.believe, min: 3, share: 0.5, tally: 'pieGrandeLeyenda', list: 'bigNews', text: n => `Entre los que lo vieron y los que encontraron huellas ya son ${n}: Pie Grande es la leyenda del pueblo`, news: p => `En ${p} Pie Grande ya es una leyenda, aunque nadie lo pudo probar` }); };
// Encuentra las huellas de casualidad.
export const freshSteps = (grid, tick) => (grid.bigSteps ?? []).filter(s => tick - s.at < PRINTS);
function stumble(w, grid, o, q, tick) {
  const b = w.get(o, 'Brain'), K = b.bigfoot; if (K?.proof || !grid.bigSteps?.length) return;
  const s = grid.bigSteps.find(z => Math.abs(z.x - q.x) < 2 && Math.abs(z.y - q.y) < 2 && tick - z.at < PRINTS); if (!s) return;
  const m = mindOf(w, o), keen = lifeStage(w, o) !== 'young' && m.curious + 0.4 * m.bold > 0.68;
  b.bigfoot = { ...K, st: swears(K) || K?.st === 'heard' ? K.st : 'prints', at: K && swears(K) ? K.at : tick, x: s.x, y: s.y, n: K?.n ?? 0, proof: 1, believe: true, ...(keen ? { track: tick + KEEN } : {}) };
  feel(w, o, keen ? 'curioso' : 'miedo', 'encontró unas huellas enormes', tick, 300); tally(grid, 'pieGrandeHuella');
}
// De noche, con el cuento en la cabeza, un oso parado parece otra cosa.
function mistake(w, grid, o, q, tick) {
  const b = w.get(o, 'Brain'), K = b.bigfoot; if (!K || !(K.believe || K.st === 'heard') || K.n || swears(K) || hash(o, Math.floor(tick / 50), 6103) > 0.3) return;
  for (const e of w.query('Species', 'Position', 'Brain')) {
    if (w.get(e, 'Species').id !== 'bear' || w.has(e, 'Carcass')) continue;
    const p = at(w, e), d = gap(p, q); if (d < 4 || d > 9 || perceives(w, o, e, d, p) !== 1) continue;
    b.bigfoot = { ...K, st: 'mistook', at: tick, x: p.x, y: p.y, n: 0 }; feel(w, o, 'miedo', 'cree que vio a Pie Grande', tick, 500); shaken(w, o, 0.12); tally(grid, 'pieGrandeEraOso');
    return;
  }
}
// Un golpe en un tronco, un grito o una piedra en el techo. r: a cuántas casillas se oye. Al que duerme bajo techo lo despierta solo si es cerca.
export function heardIt(w, grid, x, y, r, kind, tick) {
  for (const o of w.query('Person', 'Brain', 'Position')) {
    const q = at(w, o), d = Math.hypot(q.x - x, q.y - y), b = w.get(o, 'Brain'); if (d > r || b.mad?.z || !w.has(o, 'Health')) continue;
    const m = mindOf(w, o), K = b.bigfoot;
    if (b.asleep || b.inside) { if (d > r * 0.45 && hash(o, tick, 6104) > 0.25 + 0.5 * m.nervous) continue; if (b.asleep && kind !== 'golpes') { b.asleep = false; b.nextThink = tick; } }
    if (K && (swears(K) || K.st === 'heard') && tick - K.at < AGAIN) continue;
    const why = { golpes: 'oyó golpes en los troncos', grito: 'oyó un grito que no es de ningún animal que conozca', piedra: 'le tiraron una piedra a la casa' }[kind];
    b.bigfoot = { ...K, st: swears(K) ? K.st : 'heard', heard: kind, at: swears(K) ? K.at : tick, x, y, n: K?.n ?? 0, ...(m.curious + 0.4 * m.bold > 0.7 && lifeStage(w, o) !== 'young' ? { track: tick + KEEN } : {}) };
    feel(w, o, m.curious > m.nervous + 0.15 ? 'curioso' : 'miedo', why, tick, 300); shaken(w, o, kind === 'piedra' ? 0.12 : 0.05); tally(grid, 'pieGrandeOyen');
  }
}
// En una charla. El que escucha le cree o no según cuánto confía en el que lo cuenta, cómo es, y si ya vio huellas u oyó los golpes.
export function tellBigfoot(w, grid, e, o, tick) {
  const K = w.get(e, 'Brain').bigfoot, ob = w.get(o, 'Brain'), Q = ob.bigfoot; if (!K || K.st === 'bear' || tick - K.at > LAST) return null;
  if (K.st === 'told' && !K.believe || Q && (Q.n || Q.st !== 'heard' && Q.st !== 'bear')) return null;   // el que no lo cree no anda contándolo
  const m = mindOf(w, o), s = 0.24 + 0.4 * opinion(w, o, e) + 0.3 * m.curious + 0.2 * m.nervous - 0.25 * m.bold + (Q ? 0.35 : 0) + (K.proof ? 0.1 : 0) + (hash(e, o, 6105) - 0.5) * 0.3 + (lifeStage(w, o) === 'young' ? 0.25 : 0), believe = s > 0.4;
  ob.bigfoot = { ...Q, st: 'told', at: tick, x: K.x, y: K.y, n: 0, from: e, believe };
  if (believe) feel(w, o, m.nervous > m.curious ? 'miedo' : 'curioso', `${nameOf(w, e)} le contó de Pie Grande`, tick, 250); else { K.mocked = o; K.mockedAt = tick; laughedAt(w, e, o, K, tick); }
  tally(grid, believe ? 'pieGrandeCreen' : 'pieGrandeNoCreen');
  return { t: 'big', saw: swears(K), k: believe };
}
// ---- las ganas ---- (ai/utility.js)
export function bigfootPeopleScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), K = b.bigfoot, cur = b.job?.type; if (!K) return;
  if (tick - K.at > LAST * 2 && !K.felt) { b.bigfoot = null; return; }
  if (K.left === 'obsess' && tick >= (K.againAt ?? 0)) { if (K.againAt) { K.track = tick + KEEN; K.lookAt = 0; } K.againAt = tick + TPD * (1.2 + hash(e, Math.floor(tick / TPD), 6111)); }   // no lo deja en paz la idea
  if (b.asleep || b.inside || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.TakeCover > 0 || o.Rescue > 0) return;
  if (cur === 'RunBigfoot') { o.RunBigfoot = 2.4; return; } if (cur === 'SpyBigfoot') { o.SpyBigfoot = 1.6; return; }
  if (!K.done && K.n && tick - K.at < 200) { if (K.st === 'run') { o.RunBigfoot = 2.3; return; } if (K.st === 'hide' || K.st === 'spy') { o.SpyBigfoot = 1.5; return; } }
  const n = w.get(e, 'Needs'); if (!(tick < (K.track ?? 0)) || n.hunger < 0.35 || (n.thirst ?? 1) < 0.3 || n.energy < 0.3 || clock.isNight && mindOf(w, e).bold < 0.7) return;
  if (cur === 'TrackBigfoot') o.TrackBigfoot = 0.95; else if (tick >= (K.lookAt ?? 0)) { K.lookAt = tick + 60; const p = at(w, e); if (freshSteps(grid, tick).some(s => gap(s, p) < 26)) o.TrackBigfoot = 0.85; }
}
// Lo vio hace un momento y corre: se mete en su casa y cierra la puerta (world/shelter.js).
export const bigfootScare = (b, tick) => { const K = b.bigfoot; return K?.st === 'run' && K.n && tick - K.at < 160 ? K : null; };

// ---- en palabras ----
const first = (w, o) => (o != null && w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'alguien'), some = (e, tick, k) => hash(e, Math.floor(tick / 500), 6106) < k;
export function bigfootMindThought(w, e, tick, fem) {
  const b = w.get(e, 'Brain'), K = b?.bigfoot, j = b?.job, a = fem ? 'a' : 'o'; if (!K || !w.has(e, 'Person')) return '';
  if (j?.type === 'RunBigfoot') return '¡Es enorme! ¡Y camina como una persona!';
  if (j?.type === 'SpyBigfoot') return K.st === 'spy' ? (j.low ? 'Es él. Es Pie Grande. Que no me vea...' : 'Despacio, sin hacer ruido. Quiero verlo mejor.') : 'No respires. No te muevas. Ya se va a ir.';
  if (j?.type === 'TrackBigfoot') return j.end ? 'Hasta acá llegan. Se metió en el monte.' : 'Mi pie entra dos veces en esta huella.';
  const t = tick - K.at; if (b.asleep) return ''; if (K.felt && t > 120 && some(e + 7, tick, t < 3 * TPD ? 0.2 : 0.05)) return K.right != null && w.has(K.right, 'Person') ? `${first(w, K.right)} también lo vio. Ahora no se ríe nadie.` : { wary: 'El monte ya no me parece el mismo.', friend: 'Está solo. Debe ser triste estar tan solo.', obsess: 'La próxima le encuentro el rastro. Y me van a tener que creer.' }[K.left] ?? '';
  if (t > 3 * TPD) return '';
  if (swears(K) && t < 120) return K.was != null && K.n ? `${first(w, K.was)} tenía razón. ¡Existe!` : 'No es un oso. Eso no es un oso.';
  if (!some(e, tick, t < TPD / 2 ? 0.5 : 0.25)) return '';
  if (K.mocked != null && tick - K.mockedAt < TPD) return `Se lo conté a ${first(w, K.mocked)} y no me cree. Yo sé lo que vi.`;
  switch (K.st) {
    case 'run': return 'No vuelvo a pasar por ese monte. Y menos de noche.';
    case 'hide': return `Todavía tengo ese olor en la nariz. ¿Me habrá visto?`;
    case 'spy': return 'Nos miramos. No quería hacerme nada: solo que me fuera.';
    case 'bear': return 'Era un oso. Parado en dos patas, pero un oso.';
    case 'mistook': return 'Era él, estoy segur' + a + '. Grande, peludo, entre los árboles.';
    case 'heard': return { golpes: '¿Quién golpea los troncos a esta hora?', grito: '¿Qué animal grita así?', piedra: '¿Quién nos tira piedras?' }[K.heard] ?? '';
    case 'prints': return '¿Qué deja una huella de ese tamaño?';
    case 'told': return K.believe ? `Si ${first(w, K.from)} dice que hay algo en el monte, yo le creo.` : `¿Pie Grande? ${first(w, K.from)} vio un oso y se asustó.`;
  }
  return '';
}
export function bigfootMindText(w, e, tick) {
  const K = w.get(e, 'Brain')?.bigfoot; if (!K || !w.has(e, 'Person') || tick - K.at > LAST && !K.felt) return '';
  const who = K.from != null && w.has(K.from, 'Person') ? nameOf(w, K.from) : 'Alguien', p = (K.proof ? ' Vio las huellas con sus propios ojos.' : '') + ({ wary: ' Le quedó miedo al monte.', friend: ' Cree que no le hace mal a nadie.', obsess: ' Quiere probar que existe.' }[K.left] ?? '') + (K.right != null ? ' Se le reían, hasta que otro también lo vio.' : K.jeers ? ' Lo contó y se le rieron.' : '');
  return ((swears(K) ? K.st === 'mistook' ? 'Dice que vio a Pie Grande, pero era un oso.' : `Vio a Pie Grande ${K.n > 1 ? `${K.n} veces` : 'una vez'}: ${{ run: 'corrió a esconderse', hide: 'se quedó escondido hasta que se fue', spy: 'se quedó mirándolo' }[K.st]}.`.replace('escondido', w.get(e, 'Sex')?.sex === 'F' ? 'escondida' : 'escondido')
    : K.st === 'bear' ? 'Vio de lejos a Pie Grande y creyó que era un oso.' : K.st === 'told' ? `${who} le contó de Pie Grande y ${K.believe ? 'le cree' : 'no le cree'}.` : K.st === 'heard' ? 'Oyó algo raro en el monte.' : '') + p).trim();
}
