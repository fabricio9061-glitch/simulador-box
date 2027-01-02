// Recuerdos de su vida: lo que a cada persona le pasó y no se le va, y cómo eso le cambia la forma de ver lo nuevo. Lo pidió el dueño (30 y 31 dic): que desconfíe
// de un líder nuevo porque otro echó a su padre cuando era chico, y que le caigan bien los de una raza porque uno de ellos lo salvó.
// Brain.hum.life: [{ k, who, tie, fem, by, name, town, place, race, cause, at, young, w, told, n }]
//   k: 'exiled' (echaron a alguien suyo, o a él), 'killed' (se lo mataron), 'hit' (le pegó uno de afuera), 'saved' (lo salvaron), 'welcomed' (lo recibieron en otro pueblo)
//      'marvel' (vio algo que no se ve: by dice qué; how, lo que le dejó; world/unicorn-folk.js, dragon-folk.js, fairy-folk.js, bigfoot-sight.js)
//      'flesh' (comió de un muerto para no morirse; no se lo cuenta a los hijos) y 'preyed' (alguien lo quiso matar): world/cannibal.js
//      'raid' (atacaron su pueblo) y 'aid' (les dieron comida): solo si lo tomó así (world/tidings.js)
//   tie: qué era suyo ('yo' si le pasó a él) · by, name: quién lo hizo · town, place, race: de dónde era · young: le pasó de chico · told: se lo contaron
// En la gente de verdad lo que se vive de chico pesa en cuánto confía de grande en los demás, y el que la pasó mal con una autoridad tiende a cuidarse de las
//   siguientes (psychologytoday.com/us/blog/invisible-bruises/202404/fears-of-authority-a-common-result-of-childhood-trauma). Pero cambia: con buen trato se confía de nuevo.
// Nada de esto decide por nadie: suma o resta en la cuenta que cada uno ya hacía. Lo fuerte se apaga muy despacio y lo leve en unos días; al rencoroso le dura más
// (ai/own-way.js), y si después conoce a alguien bueno de ese lugar, le pesa menos.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { spite } from '../ai/own-way.js?v=905';
import { mindOf } from '../ai/mind.js';
import { goThrough } from '../ai/lived.js?v=905';
import { lifeStage } from '../entities/spawn.js';
import { nameOf } from './family.js';
import { opinion } from './social.js';
import { allVillages, factionOf } from './kingdoms.js';
import { RACES } from '../data/races.js?v=905';

const MAX = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), F = (w, e) => w.get(e, 'Sex')?.sex === 'F';
export const lifeOf = (w, e) => w.get(e, 'Brain')?.hum?.life ?? [];
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, raceIn = (w, e) => w.get(e, 'Person')?.race ?? null;
// Qué es o para e, por la familia; si no, amigo cuando lo quiere bien.
export function tieWord(w, e, o) {
  const f = w.get(e, 'Family') ?? {}, g = w.get(o, 'Family') ?? {};
  if (f.partner === o) return 'pareja'; if (f.mother === o || f.father === o) return 'padre'; if (g.mother === e || g.father === e) return 'hijo';
  if ((f.mother != null && f.mother === g.mother) || (f.father != null && f.father === g.father)) return 'hermano';
  return opinion(w, e, o) >= 0.35 ? 'amigo' : null;
}
const TIE = { pareja: ['su pareja', 'su pareja'], padre: ['su padre', 'su madre'], hijo: ['su hijo', 'su hija'], hermano: ['su hermano', 'su hermana'], amigo: ['su amigo', 'su amiga'], amiga: ['su amiga', 'su amiga'] };
const MINE = { pareja: ['mi pareja', 'mi pareja'], padre: ['mi papá', 'mi mamá'], hijo: ['mi hijo', 'mi hija'], hermano: ['mi hermano', 'mi hermana'], amigo: ['mi amigo', 'mi amiga'] };
const HEFT = { pareja: 1, padre: 1, hijo: 1.1, hermano: 0.85, amigo: 0.6 };

// ---- anotar ----
export function lived(w, e, m, tick) {
  const b = w.get(e, 'Brain'); if (!b || !w.has(e, 'Person')) return null;
  const H = (b.hum ??= { y: {} }), L = (H.life ??= []), young = lifeStage(w, e) === 'young', old = L.find(q => q.k === m.k && q.who === m.who && q.by === m.by && q.town === m.town);
  if (young && !m.told) m.w *= 1.2;
  if (old) { old.at = tick; old.n = (old.n ?? 1) + 1; old.w = clamp(old.w + m.w * 0.3, 0, 1); if (old.told && !m.told) { old.told = undefined; old.w = Math.max(old.w, m.w); } return old; }
  if (!m.told && (m.k === 'exiled' || m.k === 'saved')) goThrough(w, e, m.k === 'saved' ? 'saved' : 'cast', tick, m.w);
  const q = { ...m, w: Math.round(clamp(m.w, 0.05, 1) * 100) / 100, at: tick, ...(young && { young: 1 }) }; L.push(q);
  if (L.length > MAX) L.splice(L.reduce((k, x, i) => (heavy(w, e, x, tick) < heavy(w, e, L[k], tick) ? i : k), 0), 1);
  return q;
}
// Cuánto le pesa hoy. Lo muy fuerte deja casi la mitad para siempre.
export function heavy(w, e, m, tick) {
  const d = Math.max(0, tick - m.at) / TPD, own = 0.7 + 0.6 * spite(w, e);
  return m.w * (m.w >= 0.6 ? 0.45 + 0.55 * Math.exp(-d / (14 * own)) : Math.exp(-d / (6 * own))) * (m.k === 'saved' || m.k === 'welcomed' || m.k === 'aid' || m.k === 'marvel' ? 1 : own);
}
const from = (w, x, root) => { const t = townOf(w, x), v = root && allVillages(root).find(q => (q.id ?? 0) === t); return { by: x, name: nameOf(w, x), town: t, ...(v && { place: factionOf(v).name }), race: raceIn(w, x) }; };

// Echaron o mataron a uno por orden de quien manda (world/orders.js). Le queda a él y a los que lo querían, también a los chicos.
// Le llega a cada uno cuando se entera (world/tidings.js). d: lo que sabe; told: quién se lo contó.
export function exiledOne(w, o, d, tick, told) {
  if (o === d.by) return; const tie = o === d.who ? 'yo' : w.has(d.who, 'Person') ? tieWord(w, o, d.who) : null; if (!tie) return;
  const k = (tie === 'yo' ? 0.9 : 0.75 * HEFT[tie] + (d.how === 'dead' ? 0.2 : 0)) * (d.voted ? 0.5 : 1);
  lived(w, o, { k: 'exiled', who: d.name, tie, fem: d.F, by: d.by, name: d.byN, town: d.town, place: d.tp, race: d.race, lead: 1, dead: d.how === 'dead' || undefined, w: k, ...(told && { told }) }, tick);
  if (told) goThrough(w, o, 'cast', tick, k);
}
// Le pegó alguien de otro pueblo (world/invaders.js). Entre vecinos eso ya lo lleva la opinión.
export function hitBy(w, e, x, tick) {
  if (!w.has(x, 'Person') || !w.has(e, 'Person') || townOf(w, x) === townOf(w, e)) return;
  const b = w.get(e, 'Brain'); if (tick - (b?.hum?.hitAt ?? -1e9) < 200) return; (b.hum ??= { y: {} }).hitAt = tick;
  lived(w, e, { k: 'hit', who: null, tie: 'yo', ...from(w, x, null), w: 0.35 }, tick);
}
// Se enteró de una muerte (world/farewell.js). K: quién lo mató, si fue alguien ({ by, name, town, race }).
export function bereaved(w, e, L, tick) {
  if (!HEFT[L.rel]) return;
  goThrough(w, e, { hijo: 'kid', pareja: 'mate', padre: 'parent', hermano: 'kin', amigo: 'pal' }[L.rel], tick);   // y le cambia el carácter, a cada uno a su modo (ai/lived.js)
  if (!L.killer && !L.beast) return;                                      // de viejo o de enfermo no es culpa de nadie
  lived(w, e, { k: 'killed', who: L.of, tie: L.rel, fem: L.fem, ...(L.killer ?? { by: null, beast: L.beast }), w: 0.8 * HEFT[L.rel] }, tick);
}
export function savedBy(w, e, x, tick, root) { if (w.has(x, 'Person')) lived(w, e, { k: 'saved', who: null, tie: 'yo', ...from(w, x, root), w: 0.7 }, tick); }
export function welcomed(w, e, u, tick) { lived(w, e, { k: 'welcomed', who: null, tie: 'yo', by: u.leader ?? u.head ?? null, name: null, town: u.id ?? 0, place: factionOf(u).name, race: u.race ?? null, w: 0.55 }, tick); }

// ---- mirar lo nuevo con lo vivido ----
// Cuánto desconfía de este que manda: { k: 0 a 1, m: el recuerdo que más pesa }. Al que lo hizo, casi todo; a su familia, la mitad; a otro cualquiera que mande, algo;
// más si también es tirano, menos si lo trata bien.
export function wary(w, e, L, tick) {
  let k = 0, m = null, best = 0;
  for (const q of lifeOf(w, e)) {
    if (q.k === 'welcomed' && q.by === L) { k -= heavy(w, e, q, tick) * 0.5; continue; }
    if (q.k !== 'exiled') continue;
    const f = L === q.by ? 0.9 : q.by != null && w.has(q.by, 'Family') && near(w, q.by, L) ? 0.5 : w.get(L, 'Person')?.temper === 'tirano' ? 0.45 : 0.25, s = heavy(w, e, q, tick) * f; k += s; if (s > best) { best = s; m = q; }
  }
  return { k: clamp(k - Math.max(0, opinion(w, e, L)) * 0.35, 0, 1), m };
}
const near = (w, a, b) => { const f = w.get(a, 'Family') ?? {}, g = w.get(b, 'Family') ?? {}; return f.partner === b || f.mother === b || f.father === b || g.mother === a || g.father === a || (f.mother != null && f.mother === g.mother); };
// Cómo ve a la gente de un pueblo o de una raza: { k: -1 a 1, m }. El que conoce a alguno y se lleva bien, los ve mejor.
export function viewOf(w, e, race, town, tick) {
  let k = 0, m = null, best = 0; const mine = raceIn(w, e);
  for (const q of lifeOf(w, e)) {
    const sign = q.k === 'raid' ? -1 : q.k === 'killed' || q.k === 'hit' ? (q.by == null ? 0 : -1) : q.k === 'saved' || q.k === 'welcomed' || q.k === 'aid' ? 1 : 0; if (!sign) continue;
    const f = q.town === town ? 0.8 : (q.race ?? null) === (race ?? null) && q.race !== mine ? 0.4 : 0; if (!f || q.town === townOf(w, e)) continue;
    const s = heavy(w, e, q, tick) * f; k += sign * s; if (s > best) { best = s; m = q; }
  }
  if (k < 0) for (const [o, v] of Object.entries(w.get(e, 'Bonds')?.of ?? {})) if (v > 0.25 && w.has(+o, 'Person') && raceIn(w, +o) === (race ?? null) && race !== mine) k += v * 0.25;
  return { k: clamp(k, -1, 1), m };
}

// ---- contarlo ---- (cada 300 pasos) Los padres les cuentan a los hijos lo que no se les va. Al que se lo cuentan le pesa menos que al que lo vivió.
export function lifeSystem(w, tick) {
  if (tick % 300 !== 200) return;
  for (const c of w.query('Person', 'Family', 'Position', 'Brain')) {
    if (lifeStage(w, c) !== 'young' || w.get(c, 'Brain').asleep) continue; const f = w.get(c, 'Family'), p = w.get(c, 'Position');
    for (const q of [f.mother, f.father]) {
      if (q == null || !w.has(q, 'Brain') || !w.has(q, 'Position') || w.get(q, 'Brain').asleep || !lifeOf(w, q).length) continue;
      const r = w.get(q, 'Position'); if (Math.hypot(r.x - p.x, r.y - p.y) > 5 || (Math.imul(c + tick, 2654435761) >>> 0) % 100 > 12 + 25 * mindOf(w, q).social) continue;
      const m = lifeOf(w, q).filter(x => !x.told && x.k !== 'flesh' && heavy(w, q, x, tick) > 0.4 && !lifeOf(w, c).some(y => y.k === x.k && y.who === x.who && y.by === x.by)).sort((a, b) => b.w - a.w)[0]; if (!m) continue;
      const tie = m.tie === 'yo' ? 'padre' : m.tie === 'pareja' ? 'padre' : m.tie === 'hijo' ? 'hermano' : 'suyo'; lived(w, c, { ...m, tie, who: m.who ?? nameOf(w, q), fem: m.tie === 'yo' ? F(w, q) : m.fem, w: m.w * 0.5, told: nameOf(w, q).split(' ')[0], n: undefined, young: undefined, teller: F(w, q) ? 1 : 0 }, tick);
      break;
    }
  }
}

// ---- en palabras ----
const kinOf = (r, n = 0) => (r ? (n ? RACES[r].plural : RACES[r].man.toLowerCase()) : n ? 'gente' : 'alguien');
const those = m => (m.race ? `los ${kinOf(m.race, 1)}` : m.place ? `la gente de ${m.place}` : 'los de afuera');
const WONDER = { unicorn: 'un unicornio', dragon: 'un dragón', fairy: 'un hada', bigfoot: 'a Pie Grande' };
const DREAD = new Set(['fear', 'scar', 'omen', 'wrath', 'wary']);          // lo que le dejó no es lindo                                 // lo que se ve una vez en la vida
export function sayLife(m, first = false) {
  const T = first ? MINE : TIE, fem = m.fem ? 1 : 0, x = m.tie === 'yo' ? '' : m.tie === 'suyo' ? m.who : (T[m.tie]?.[fem] ?? m.who), one = first ? 'me' : fem ? 'la' : 'lo', who = m.name ?? kinOf(m.race);
  const his = m.fem ? 'la' : 'lo', at1 = m.young && !m.told ? (first ? ' cuando yo era chico' : '') : '';
  switch (m.k) {
    case 'exiled': return m.tie === 'yo' ? `${who} ${first ? 'me echó' : 'lo echó'} del pueblo${at1}` : `${who} ${m.dead ? 'mandó matar' : 'echó del pueblo'} a ${x}${at1}`;
    case 'killed': return m.by != null ? `${m.race ? `un ${kinOf(m.race)}` : m.place ? `gente de ${m.place}` : `${who}`} mató a ${x}${at1}` : `${m.beast} mató a ${x}${at1}`;
    case 'hit': return `${m.race ? `un ${kinOf(m.race)}` : who} ${m.tie === 'yo' ? `${first ? 'me' : 'le'} pegó` : `le pegó a ${x}`}${at1}`;
    case 'raid': return `gente de ${m.place} atacó el pueblo${at1}`;
    case 'aid': return `en ${m.place} les dieron comida cuando pasaban hambre${at1}`;
    case 'saved': return `${who}${m.race ? `, un ${kinOf(m.race)},` : ''} ${m.tie === 'yo' ? `${first ? 'me' : 'lo'} salvó` : `salvó a ${x}`}${at1}`;
    case 'marvel': return `${m.tie === 'yo' ? (first ? 'vi' : 'vio') : `${x} vio`} ${WONDER[m.by]}${at1}`;
    case 'flesh': return `${first ? 'comí' : 'comió'} del cuerpo de ${m.who} para no morir${first ? 'me' : 'se'}${at1}`;
    case 'preyed': return m.tie === 'yo' ? `${who} ${first ? 'me' : 'lo'} quiso matar${at1}` : `${who} quiso matar a ${x}${at1}`;
    case 'welcomed': return m.tie === 'yo' ? `en ${m.place} ${first ? 'me' : 'lo'} recibieron cuando no tenía adónde ir` : `en ${m.place} recibieron a ${x} cuando no tenía adónde ir`;
  }
  return '';
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const after = m => ({ flesh: 'No se lo perdona', preyed: 'Desde entonces mira para atrás cuando camina', marvel: m.told ? 'Le gustaría verlo' : { hope: 'Le devolvió la esperanza', brave: 'Desde ese día se anima a más', kind: 'Desde ese día trata mejor a los demás', sign: 'Cree que fue una señal', luck: 'Cree que le trajo suerte', fear: 'Todavía le da miedo', scar: 'Desde entonces mira al cielo', small: 'Desde ese día cuida más a los suyos', glory: 'Quiere volver a tenerlo adelante', awe: 'No se lo olvida más', omen: 'Cree que fue un mal presagio', wrath: 'Cree que fue un castigo', long: 'Las extraña, y a veces vuelve a buscarlas', secret: 'No se lo cuenta a nadie', play: 'Desde ese día mira todo con otros ojos', wary: 'Desde entonces va con cuidado por el monte', friend: 'Cree que no le hace mal a nadie', obsess: 'Quiere volver a encontrarlo' }[m.how] ?? 'No se lo olvida', exiled: 'Le cuesta confiar en quien manda', killed: m.by == null ? '' : `Desconfía de ${those(m)}`, hit: `Mira de reojo a ${those(m)}`, saved: m.race ? `Le caen bien ${those(m)}` : 'No se lo olvida', welcomed: `Les tiene cariño a los de ${m.place}`, raid: `Desconfía de la gente de ${m.place}`, aid: `Les tiene cariño a los de ${m.place}` })[m.k];
// [[cuándo, qué]] para la ficha, de lo que más pesa a lo que menos.
export function lifeRowsOf(w, e, tick) {
  const fem = F(w, e);
  return lifeOf(w, e).map(m => [heavy(w, e, m, tick), m]).filter(q => q[0] > 0.12).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([s, m]) => {
    let t = sayLife(m); if (fem) t = t.replace(' lo echó', ' la echó').replace(' lo quiso', ' la quiso').replace(' lo salvó', ' la salvó').replace(' lo recibieron', ' la recibieron');
    return [m.told ? `Se lo contó ${m.told}` : `Día ${Math.floor(m.at / TPD) + 1}${m.young ? (fem ? ', de chica' : ', de chico') : ''}`, `${cap(t)}${m.n > 1 ? ` (${m.n} veces)` : ''}. ${s > 0.25 ? after(m) : 'Ya casi no piensa en eso'}`.replace(/\. $/, ''), m.k === 'saved' || m.k === 'welcomed' || m.k === 'aid' || m.k === 'marvel' && !DREAD.has(m.how)];
  });
}
export function lifeThought(w, e, tick) {
  const L = lifeOf(w, e); if (!L.length || (Math.floor(tick / 350) + e) % 5) return '';
  const m = L.map(q => [heavy(w, e, q, tick), q]).sort((a, b) => b[0] - a[0])[0]; if (m[0] < 0.3) return '';
  const q = m[1], t = cap(sayLife(q, true)).replace('yo era chico', F(w, e) ? 'yo era chica' : 'yo era chico');
  return `${t}. ${{ marvel: m[1].told ? 'Ojalá lo viera yo.' : DREAD.has(m[1].how) ? 'Ojalá no hubiera mirado.' : 'Eso no me lo saca nadie.', flesh: 'Que nadie se entere nunca.', preyed: 'Ya no camino sin mirar para atrás.', exiled: 'Desde entonces, al que manda lo miro dos veces.', killed: 'No se me va de la cabeza.', hit: 'Ya no los miro igual.', saved: 'Eso no se paga nunca.', welcomed: 'Eso no me lo olvido.', raid: 'Que no se les ocurra volver.', aid: 'Eso no me lo olvido.' }[q.k]}`;
}
