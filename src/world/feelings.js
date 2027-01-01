// Lo que siente cada uno, por algo que le está pasando de verdad: contento, amor, orgullo, pena, duelo, miedo, enojo, asco,
// curiosidad o aburrimiento. Nadie lo sortea ni lo reparte la aldea: sale de lo que vive (con quién está, qué perdió, de qué
// huye), y el carácter dice cuánto le llega: el miedoso se asusta con menos y el sociable se alegra más de tener compañía.
// · emotionOf mira a uno y devuelve lo más fuerte que siente: { k, s, why }.
// · feelingsSystem lo deja en brain.emo = { k, why, at } y avisa los momentos que duran: nació un hijo, cumplió un sueño, formó pareja.
// Se ve en la ficha de cada uno (feltText), nunca sobre la cabeza. Los dibujos: render/status-icons.js. Un momento nuevo desde otro sistema: feel(w, e, k, why, tick, cuánto dura).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { mindOfC } from './critter-mind.js';
import { opinion } from './social.js';
import { temperFelt } from '../ai/temper.js';
import { calmOf, madOf } from './mad.js';
import { dulled } from './unicorn-curse.js?v=901';
import { toxFelt } from './mutagen-sick.js?v=901';

const EVERY = 10, FIRST = 90;
// Cómo se dice en la ficha: [él, ella, color de la etiqueta].
export const FEELS = {
  alegria: ['Contento', 'Contenta', 'gold'], amor: ['Con cariño', 'Con cariño', 'pink'], orgullo: ['Orgulloso', 'Orgullosa', 'gold'], curioso: ['Curioso', 'Curiosa', 'gold'],
  tristeza: ['Triste', 'Triste', 'blue'], duelo: ['De duelo', 'De duelo', 'blue'], miedo: ['Asustado', 'Asustada', ''], enojo: ['Enojado', 'Enojada', 'red'], asco: ['Con asco', 'Con asco', 'green'], aburrido: ['Aburrido', 'Aburrida', ''],
};
const SAW = { pena: ['tristeza', n => `vio muerto a ${n}`], miedo: ['miedo', n => `vio cómo terminó ${n}`], asco: ['asco', () => 'no soporta el olor de ese cuerpo'], 'señal': ['miedo', () => 'cree que el rayo fue una señal'] };
const near = (w, a, b, r) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return !!p && !!q && Math.hypot(p.x - q.x, p.y - q.y) < r; };
const awake = (w, e) => w.has(e, 'Health') && !w.get(e, 'Brain')?.asleep;
const BEAST = { camazotz: 'Camazotz', socavon: 'el socavón', encono: 'el encono', raigon: 'el raigón', amasijo: 'el amasijo', engendro: 'el engendro', lobizon: 'el lobizón', aracne: 'Aracne, la araña mutada', sobek: 'Sobek, el cocodrilo mutado', atomo: 'un atomosaurio', bigfoot: 'Pie Grande', unicorn: 'un unicornio', coloso: 'un coloso', dragon: 'un dragón', gorilla: 'un gorila', lion: 'un león', dog: 'un perro', cat: 'un gato', polar: 'un oso polar', wolf: 'un lobo', bear: 'un oso', fox: 'un zorro', jaguar: 'un jaguar', caiman: 'un cocodrilo', snake: 'una culebra', viper: 'una víbora', cobra: 'una cobra', boa: 'una boa', scorpion: 'un escorpión', chameleon: 'un camaleón', lizard: 'una lagartija', fairy: 'un hada', squirrel: 'una ardilla', hedgehog: 'un erizo', mole: 'un topo', human: 'la gente', eagle: 'un águila', fire: 'el fuego' };
const FEVER = 'tiene fiebre y le duele todo', HEALS = 'se siente un poco mejor';
const SCARED = new Set(['Flee', 'FleeFire', 'Hide', 'Retreat', 'DenHide']);
const LOVING = { Mate: 'está con su pareja', Court: 'corteja', Rub: 'se frota con uno de los suyos', Lick: 'lame a uno de los suyos', Nurse: 'está con su cría', BearNurse: 'está con sus crías', FeedPups: 'les da de comer a sus cachorros' };
const CROSS = { BearDuel: 'pelea con otro oso', Contest: 'no deja que le saquen la comida', Protect: 'defiende a su cría', Rut: 'compite con otro macho' };
const HAPPY = { Play: 'está jugando', Binky: 'salta de contento', DustBath: 'se da un baño de tierra', Wallow: 'se revuelca en el barro' };

// Un momento: se le queda un rato aunque ya haya pasado.
export function feel(w, e, k, why, tick, lasts = 300) { const b = w.get(e, 'Brain'); if (b) { if (dulled(b, k)) lasts = Math.min(40, lasts * 0.1); b.moment = { k, why, until: tick + lasts }; b.emo = { k, why, at: tick }; } }

function fearIn(b, tick) {
  const a = b.alarm, j = b.job?.type;
  const who = BEAST[a?.k] ?? BEAST[b.aware?.k];
  if (SCARED.has(j)) return { s: 1, why: j === 'FleeFire' ? (/tierra adentro/.test(b.job?.label ?? '') ? 'escapa de la gran ola' : /luz del cielo/.test(b.job?.label ?? '') ? 'escapa de la nave nodriza' : 'escapa del fuego') : who ? `escapa de ${who}` : 'escapa de un peligro' };
  return a && tick - a.at < 60 && a.panic ? { s: 0.75, why: who ? `se asustó por ${who}` : 'se asustó' } : null;
}
export function emotionOf(w, e, tick) {
  const b = w.get(e, 'Brain'), m = mindOf(w, e), j = b.job?.type, person = w.has(e, 'Person'), out = [];
  if (b.asleep) return null;
  const add = (k, s, why) => { if (dulled(b, k)) s *= 0.4; if (s > 0.2) out.push({ k, s, why }); };
  if (b.mad?.z) return null;                                              // un zombie no siente nada
  if (b.tox) { const f = toxFelt(b, tick); return { k: f[0], s: 2, why: f[1] }; }   // envenenado por el Mutágeno
  if (madOf(b, tick)) return { k: 'enojo', s: 2, why: 'está fuera de sí' };   // lo que le dijo una voz (world/whisper.js)
  if (calmOf(b, tick)) add('alegria', 0.7, 'está en paz con todos');
  if (b.mad?.over != null && tick - b.mad.over < TPD / 4) add('tristeza', 0.65, person && b.mad.n ? 'le pesa lo que hizo' : 'no entiende qué le pasó');
  if (b.moment && tick < b.moment.until) add(b.moment.k, 0.85, b.moment.why);
  const f = fearIn(b, tick); if (f) add('miedo', f.s * (1.25 - 0.5 * m.bold), f.why);
  if (!person) {
    const t = temperFelt(w, e); if (t) add(t.k, t.s, t.why);               // alguien se le arrimó a él o a su cría (ai/temper.js)
    if (CROSS[j]) add('enojo', 0.8, CROSS[j]);
    if (LOVING[j]) add('amor', 0.6, LOVING[j]);
    if (HAPPY[j]) add('alegria', 0.6, HAPPY[j]);
    if (j === 'Investigate') add('curioso', 0.25 + 0.4 * m.curious, 'quiere saber qué es eso');
    const soc = w.get(e, 'Needs')?.social;
    if (soc != null && soc < 0.2) add('tristeza', 0.35 + 0.3 * m.social, 'no encuentra a los suyos');
    const inj = w.get(e, 'Vital')?.injury; if (inj) add('tristeza', 0.45, 'le duele la herida');
    const ill = w.get(e, 'Vital')?.ill, bad = ill?.k === 'peste' && ill.sev > 0.2;
    if (bad) add(ill.won === 1 ? 'alegria' : 'tristeza', 0.65, ill.won === 1 ? HEALS : FEVER);   // con fiebre no se pone contento por tener la panza llena
    else calm(add, w.get(e, 'Needs'), m, soc != null && soc > 0.7);
    return top(out);
  }
  const S = b.saw, of = S && tick - S.at < 900 && SAW[S.k];                // el cuerpo que se encontró (world/farewell.js)
  if (of) add(of[0], (of[0] === 'asco' ? 0.75 : 0.7) * (1 - (tick - S.at) / 1300), of[1](S.name));
  const mood = w.get(e, 'Mood'), n = w.get(e, 'Needs'), g = w.get(e, 'Grief'), partner = w.get(e, 'Family')?.partner, young = lifeStage(w, e) === 'young';
  if (b.yielded && tick - b.yielded.at < 400) add('miedo', 0.6 * (1.3 - 0.5 * m.bold), 'lo hirieron en la guerra y se rindió');
  const X = b.hum?.wrong, F = b.hum?.fight;                               // peleas entre vecinos (world/brawl.js)
  if (j === 'Brawl') add(b.job.phase === 'off' ? 'tristeza' : 'enojo', 0.9, b.job.phase === 'off' ? 'le quedó mal sabor de la pelea' : `se está peleando con ${nameOf(w, b.job.foe)}`);
  else if (X && w.has(X.who, 'Person') && tick - X.at < TPD) add('enojo', 0.35 + 0.35 * X.k, { robo: `${nameOf(w, X.who)} le robó comida`, celos: `tiene celos de ${nameOf(w, X.who)}`, golpe: `${nameOf(w, X.who)} le pegó`, fama: `todos hablan de ${nameOf(w, X.who)}`, fe: `${nameOf(w, X.who)} volteó su altar`, cuerno: `${nameOf(w, X.who)} quiso matar al unicornio` }[X.why] ?? 'tiene bronca');
  if (F?.end === 'lost' && tick - F.at < TPD / 2) add('tristeza', 0.5, 'perdió una pelea');
  if (j === 'PartFight') add('miedo', 0.4, 'teme que se lastimen');
  if (j === 'Expel') add('enojo', 0.8, 'alguien vino a sacar lo que es de su pueblo');
  if ((j === 'Defend' || j === 'Repel' || j === 'Raid' || (j === 'March' && b.job.act === 'fight') || (j === 'Succor' && b.job.act)) && b.job.next > tick - 60) add('enojo', 0.8, 'está peleando');
  if (j === 'Stand') add('enojo', 0.9, b.job.who === e ? 'un animal lo atacó' : 'un animal atacó a uno de los suyos');
  if (j === 'FillDen') add('enojo', 0.35 + 0.2 * m.bold, 'esos animales le traen problemas al pueblo');
  if (mood?.break?.kind === 'furia') add('enojo', 0.9, 'no aguanta más');
  if (g) add('duelo', ['Mourn', 'Farewell', 'Bury'].includes(j) ? 0.95 : 0.55, `perdió a ${g.of}`);
  if (mood?.lostFriend != null) add('tristeza', 0.45, mood.lostName ? `extraña a ${mood.lostName}` : 'se le murió un amigo');
  if (mood?.why?.includes('se siente solo')) add('tristeza', 0.25 + 0.3 * m.social, 'se siente solo');
  if (mood?.why?.includes('pasa hambre')) add('tristeza', 0.4, 'pasa hambre');
  if (partner != null && awake(w, partner) && !b.inside && near(w, e, partner, 1.8) && (j === 'Leisure' || j === 'Mate' || !b.job)) add('amor', 0.3 + 0.3 * m.social + 0.2 * Math.max(0, opinion(w, e, partner)), `está con ${nameOf(w, partner)}`);
  if (b.place?.fear > 0.5 && b.place.why) add('miedo', Math.min(0.8, b.place.fear * 0.6), `hay ${b.place.why} cerca de donde vive`);   // (safe-place.js)
  if (j === 'Comfort') add('amor', 0.45, 'acompaña a alguien que está mal');
  if (j === 'Leisure' && (b.job.phase == null || b.job.t > 20)) add('alegria', (n.fun ?? 0) * (0.4 + 0.3 * m.social) - (mood?.stress ?? 0) * 0.4, young ? 'está jugando' : 'pasa un buen rato');
  if (j === 'LendHand') add('alegria', 0.35 + 0.3 * m.social, 'trabaja codo a codo con otro');
  if (j === 'Leisure' && b.job.hears) add('curioso', 0.45 + 0.35 * m.curious, 'quiere saber cómo sigue la historia');
  if (j === 'MakeUp') add('tristeza', 0.55, `le pesa haberse peleado con ${nameOf(w, b.job.to)}`);
  if (j === 'Watch') add('curioso', 0.3 + 0.4 * m.curious, 'quiere aprender el oficio');
  calm(add, n, m, (n.fun ?? 0) > 0.6, mood?.stress ?? 0);
  if ((n.fun ?? 1) < 0.2 && j !== 'Leisure') add('aburrido', 0.3 + 0.2 * m.active, 'hace mucho que no se divierte');
  return top(out);
}
// Lo que queda cuando no pasa nada especial: cómo viene su día. Con hambre, sed o sueño se apena; con todo cubierto, está contento.
// Al nervioso le cuesta más: mira siempre lo que falta.
function calm(add, n, m, well, stress = 0) {
  if (!n) return;
  const food = n.hunger ?? 1, water = n.thirst ?? 1, rest = Math.min(n.energy ?? 1, n.sleep ?? 1), low = Math.min(food, water, rest);
  if (low < 0.25) add('tristeza', 0.3 + (0.25 - low) * 1.2, low === food ? 'pasa hambre' : low === water ? 'tiene mucha sed' : (n.sleep ?? 1) < (n.energy ?? 1) ? 'se muere de sueño' : 'no da más del cansancio');
  else if (low > 0.5 && stress < 0.3) add('alegria', (food + water + rest) / 3 * 0.42 + (well ? 0.1 : 0) - m.nervous * 0.22 - stress * 0.3, well ? 'comió bien y está con los suyos' : food > 0.75 ? 'tiene la panza llena' : 'no le falta nada');
}
const top = L => L.sort((a, b) => b.s - a.s)[0] ?? null;

export function feelingsSystem(w, tick) {
  if (tick % EVERY) return;
  for (const e of w.query('Brain', 'Health')) {
    const b = w.get(e, 'Brain');
    if (w.has(e, 'Person')) turns(w, e, b, tick);
    const now = emotionOf(w, e, tick), was = b.emo;
    if (!now) { if (was && (b.asleep || tick - was.at > FIRST)) b.emo = null; continue; }   // lo que sintió no se le va en el acto
    if (was?.k === now.k) { was.why = now.why; continue; }
    if (was && tick - was.at < 50 && now.s < 0.7) continue;
    b.emo = { k: now.k, why: now.why, at: tick };
  }
}
// Lo que cambia una vida: se compara con lo que había la última vez.
function turns(w, e, b, tick) {
  const F = w.get(e, 'Family'), P = w.get(e, 'Person'), L = w.get(e, 'Leader')?.rank ?? null, was = b.life, now = { kids: F?.children ?? 0, dreams: P.dreamsDone ?? 0, mate: F?.partner ?? null, rank: L };
  b.life = now;
  if (!was) return;
  if (now.kids > was.kids) feel(w, e, 'alegria', 'nació su hijo', tick, TPD / 2);
  else if (now.dreams > was.dreams) feel(w, e, 'orgullo', 'cumplió un sueño', tick, TPD / 2);
  else if (now.rank && now.rank !== was.rank) feel(w, e, 'orgullo', 'ahora lo siguen los demás', tick, TPD / 2);
  else if (now.mate != null && now.mate !== was.mate) feel(w, e, 'amor', `formó pareja con ${nameOf(w, now.mate)}`, tick, TPD / 2);
}
export const feltText = (b, fem) => { const m = b?.emo, F = m && FEELS[m.k]; return F ? { word: F[fem ? 1 : 0], why: m.why, color: F[2], k: m.k } : null; };

// Las criaturas chicas (pato, mono, jaguar...): lo mismo, según en qué anda cada una.
const SCARE = ['miedo', 'escapa de un peligro'], CARE = ['amor', 'está con su cría'], COURT = ['amor', 'busca pareja'], PLAY = ['alegria', 'está jugando'], DRY = ['miedo', 'quedó fuera del agua'];
const DOING = { flee: SCARE, hunted: SCARE, decoy: ['miedo', 'aleja al peligro de su nido'], hide: ['miedo', 'se escondió'], shell: ['miedo', 'se metió en su caparazón'], beached: DRY, flop: DRY,
  angry: ['enojo', 'defiende lo suyo'], ram: ['enojo', 'pelea con otro'], court: COURT, mate: COURT, nurse: CARE, suckle: ['amor', 'está con su madre'], play: PLAY, breach: ['alegria', 'salta fuera del agua'], lost: ['tristeza', 'perdió a su madre'] };
const WANTING = { Hide: SCARE, Court: COURT, Nurse: CARE, Play: PLAY }, POSED = { freeze: ['miedo', 'se quedó quieto, por si acaso'], sniff: ['curioso', 'olfatea a ver qué hay'], air: ['curioso', 'le llegó un olor'] };
const day = c => { const f = c.vf ?? 1, t = c.vw ?? 1, r = c.ve ?? 1, low = Math.min(f, t, r), ner = mindOfC(c)?.nervous ?? 0.5; return low < 0.2 ? ['tristeza', low === f ? 'pasa hambre' : low === t ? 'tiene mucha sed' : 'está sin fuerzas'] : low > 0.5 && f + r - ner * 0.7 > 1.25 ? ['alegria', f > 0.75 ? 'comió bien' : 'no le falta nada'] : null; };
export function critterFelt(c, fem, tick) {
  const say = (k, why) => ({ word: FEELS[k][fem ? 1 : 0], why, color: FEELS[k][2], k });
  if (c.mad?.z) return null;
  if (c.tox) return say(...toxFelt(c, tick));
  if (madOf(c, tick)) return say('enojo', 'está fuera de sí');
  if (c.s === 'sleep' || c.s === 'hib' || c.k === 'coral') return null;
  if (c.mad?.zed) return say('alegria', 'volvió a ser quien era');
  if (c.mad?.over != null && tick - c.mad.over < TPD / 4) return say('tristeza', 'no entiende qué le pasó');
  if (calmOf(c, tick)) return say('alegria', 'está en paz con todos');
  const t = temperFelt(null, c); if (t) return { word: FEELS[t.k][fem ? 1 : 0], why: t.why, color: FEELS[t.k][2], k: t.k };
  const f = DOING[c.s] ?? (c.pose && tick < c.pose.until ? POSED[c.pose.k] : null) ?? WANTING[c.want] ?? (c.vt?.ill?.k === 'peste' && c.vt.ill.sev > 0.2 ? c.vt.ill.won === 1 ? ['alegria', HEALS] : ['tristeza', FEVER] : null) ?? day(c), F = f && FEELS[f[0]];
  return F ? { word: F[fem ? 1 : 0], why: f[1], color: F[2], k: f[0] } : null;
}
