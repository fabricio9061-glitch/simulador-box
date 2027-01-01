// Las ofrendas. Lo pidió el dueño (1 ene): pedirles comida, flores, algo valioso o un animal. Quien juega solo lo pide: quién lo lleva y qué lleva lo eligen ellos, según lo devotos que son.
// · Lo siente el que cree en vos, y el que te tiene miedo aunque no crea. Los demás se enteran cuando alguien se lo cuenta. Donde nadie cree en vos, no se entera nadie.
// · Cada uno lo piensa: uno lo hace por cariño, otro por miedo, y otro dice que no porque en su casa falta, porque ya pediste mucho, porque está enojado o porque no cree. El que lleva por cariño elige lo mejor.
// · Nada sale de la nada: la comida es del almacén o de lo que lleva encima, las flores se cortan del campo, y el animal es del corral, o carne de lo que cazaron. Si no hay altar, primero lo hacen.
// · Pedir seguido cansa, y pedirle comida al que tiene hambre le duele: eso cambia cómo te ven (prayers.js, la fama).
// De la vida real: en casi todas las religiones antiguas se da para que te den, un trato entre la gente y su dios (acoup.blog, «Practical Polytheism»). En el blót de los vikingos la carne del animal
//   no se tiraba: la comían juntos (Wikipedia, «Blót»); y lo valioso se enterraba o se dejaba en el agua. Los números son nuestros.
// village.want = { k, at, until }     village.wanted = la última: { k, at, end, love, fear, no, heard }     village.wants = [cuándo pediste]
// fe.give = { at: de qué pedido, k, how: 'love' | 'fear' | 'no', why, done, what, tries, seen }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { lifeStage, displayName } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { RAW_MEATS } from '../data/meats.js';
import { mindOf } from '../ai/mind.js';
import { ITEM_NAMES } from './build.js';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { opinion, bond } from './social.js';
import { adultsOf } from './orders.js?v=894';
import { tally } from './brawl.js?v=894';
import { blind, creed, fe, feOf, nudge } from './faith.js?v=894';
import { altarFor, edible, storeFood } from './worship.js?v=894';

const F = (w, e) => w.get(e, 'Sex')?.sex === 'F', luck = (e, t, k) => (hash(e, t, k) - 0.5) * 0.3, first = (w, e) => nameOf(w, e).split(' ')[0], cap = s => s[0].toUpperCase() + s.slice(1);
const see = (w, e, x) => { const q = fe(w, e); if (x < 0 && blind(w, e, 'you')) return; q.view = Math.round(clamp((q.view ?? 0) + x, -1, 1) * 1000) / 1000; };
const storeOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null);

// Lo que se puede pedir. say: el botón · of: «pediste...» · what: qué hacen ellos
export const WANTS = {
  food: { icon: 'bread', say: 'Comida', of: 'comida', what: 'Cada uno elige qué lleva, del almacén o de lo que tiene encima. Si nadie la come, a los tres días se echa a perder.' },
  flowers: { icon: 'flower', say: 'Flores', of: 'flores', what: 'Salen a cortarlas al campo. Es lo que menos les cuesta.' },
  worth: { icon: 'gold', say: 'Algo valioso', of: 'algo valioso', what: 'Oro, obsidiana, cuero, una vasija: lo que para ellos valga. Después lo entierran al pie del altar, y no lo usan más.' },
  animal: { icon: 'life:sheep', say: 'Un animal', of: 'un animal', what: 'Eligen uno del corral y lo llevan al altar. La carne la comen entre todos. Si no crían animales, llevan carne de lo que cazaron.' },
};
const WORTH = ['uhorn', 'gold', 'obsidian', 'pot', 'iron', 'hide', 'wool', 'feather'];   // de más a menos valioso
const BEST = ['honey', 'bread', 'mead', 'milk', 'fish', ...RAW_MEATS, 'egg'];
const NO = { need: 'necesitan la comida', poor: 'no tiene nada para dar', tired: 'dice que ya pediste mucho', anger: 'está con bronca con vos', belief: 'no cree en vos', own: 'no quiere dar lo suyo' };
const lately = (v, tick) => (v.wants ?? []).filter(t => tick - t < 6 * TPD).length;
const wantsNow = (w, e, v) => { const g = feOf(w, e)?.give; return v?.want && g?.at === v.want.at ? g : null; };

// ---- pedir ----
export function askOffering(w, grid, v, k, tick) {
  if (!WANTS[k] || !v?.center) return { ok: false, text: '' }; if (v.rite) return { ok: false, text: 'Todavía están con la vida que pediste' }; if (v.want) return { ok: false, text: 'Todavía están con lo último que pediste' };
  const L = adultsOf(w, v), know = L.filter(e => hears(w, e)).length; if (!know) return { ok: false, text: 'Acá nadie cree en vos ni te tiene miedo: no se enteran de que pedís algo' };
  v.want = { k, at: tick, until: tick + 2.5 * TPD }; v.wants = (v.wants ?? []).filter(t => tick - t < 8 * TPD); v.wants.push(tick); tally(grid, 'pedis:' + k);
  return { ok: true, text: know > 1 ? `${know} sienten que les pedís ${WANTS[k].of}` : `Una sola persona siente que le pedís ${WANTS[k].of}` };
}
const hears = (w, e) => { const q = feOf(w, e); return !!q && ((q.d.you ?? 0) >= 0.3 || ((q.view ?? 0) < -0.3 && (q.d.you ?? 0) > 0.08)); };

// ---- qué hace cada uno ----
export const penned = (w, v) => [...w.query('Livestock', 'Health', 'Position')].filter(c => { const l = w.get(c, 'Livestock'), p = w.get(c, 'Position'); return l.penned && !l.led && w.get(c, 'Health').hp > 0 && lifeStage(w, c) !== 'young' && !w.has(c, 'Pregnancy') && Math.hypot(p.x - v.center[0], p.y - v.center[1]) < 45; });
export function decideGive(w, grid, v, e, tick) {
  const W = v.want, q = fe(w, e), m = mindOf(w, e), c = q.d.you ?? 0, view = q.view ?? 0, n = w.get(e, 'Needs'), S = storeOf(w, v), ask = lately(v, tick) - 1, mouths = adultsOf(w, v).length;
  const poor = { food: storeFood(S) < mouths ? 0.45 : storeFood(S) < mouths * 2.5 ? 0.15 : 0, flowers: -0.12, worth: 0.16, animal: penned(w, v).length < 3 ? 0.2 : 0.1 }[W.k] + (W.k !== 'flowers' && n.hunger < 0.35 ? 0.25 : 0);
  const love = 0.75 * c + 0.45 * Math.max(0, view) + 0.1 * m.social, fear = 0.3 * c + 0.8 * Math.max(0, -view) + 0.3 * m.nervous - 0.25 * m.bold;
  const no = 0.33 + 0.18 * m.bold + 0.12 * m.curious + poor + 0.1 * ask + 0.25 * Math.max(0, -view) * m.bold, yes = Math.max(love, fear) + luck(e, W.at, 961);
  const g = q.give = { at: W.at, k: W.k, how: blind(w, e, 'you') ? 'love' : yes > no ? (fear > love ? 'fear' : 'love') : 'no' }; tally(grid, 'ofrenda:' + g.how);
  if (g.how === 'no') {
    const X = { need: poor > 0.3 ? poor + 0.1 : 0, tired: ask * 0.14, anger: view < -0.15 ? 0.1 - view * 0.5 : 0, belief: c < 0.3 ? 0.3 : 0, own: 0.12 + (W.k === 'worth' ? 0.1 : 0) }; g.why = Object.keys(X).reduce((a, b) => (X[b] > X[a] ? b : a));
    if (g.why === 'need') { see(w, e, -0.1); feel(w, e, 'enojo', 'le piden comida cuando no alcanza', tick, 500); } else if (g.why === 'tired') see(w, e, -0.06);
  } else if (g.how === 'fear') { const M = w.get(e, 'Mood'); if (M) M.stress = Math.min(1, M.stress + 0.1); }
  return g;
}
// De charla en charla: «pidió flores». El que no lo sintió se entera así, y lo piensa.
export function tellWant(w, grid, e, o, tick) {
  const h = w.get(e, 'Home')?.village ?? 0, v = (grid.wantTowns ?? []).find(x => (x.id ?? 0) === h); if (!v?.want || (w.get(o, 'Home')?.village ?? 0) !== h || lifeStage(w, o) === 'young') return null;
  if (!wantsNow(w, e, v) || wantsNow(w, o, v) || wantsNow(w, e, v).why === 'belief') return null; decideGive(w, grid, v, o, tick); return { t: 'want', k: v.want.k };
}
// Lo que elige para llevar: { from: 'mine' | 'store' | 'field' | 'pen', k, e }. El que lo hace por cariño, lo mejor; el que lo hace por miedo o sin ganas, lo que menos falta hace.
export function pickGift(w, grid, v, e, g) {
  const mine = w.get(e, 'Inventory'), S = storeOf(w, v), p = w.get(e, 'Position'), good = g.how === 'love', from = L => { for (const k of L) { if (countOf(mine, k) > 0) return { from: 'mine', k }; if (countOf(S, k) > (g.k === 'food' ? 1 : 0)) return { from: 'store', k }; } return null; };
  if (g.k === 'food') return from(good ? [...new Set([...BEST, ...edible()])] : [...new Set([...edible()].reverse())].filter(k => k !== 'bread' && k !== 'honey').concat('bread'));
  if (g.k === 'worth') return from(good ? WORTH : [...WORTH].reverse());
  if (g.k === 'flowers') {
    if (g.held) return { from: 'mine', k: 'flowers' }; const used = new Set(); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'Offer' && j.ph === 'get' && j.g?.i != null) used.add(j.g.i); }
    let best = null, bd = 28; const W = grid.w, X = Math.floor(p.x), Y = Math.floor(p.y); if (!grid.flower) return null;
    for (let dy = -28; dy <= 28; dy++) for (let dx = -28; dx <= 28; dx++) { const d = Math.hypot(dx, dy), x = X + dx, y = Y + dy, i = y * W + x; if (d >= bd || !grid.inside(x, y) || !grid.flower[i] || !grid.passable(x, y) || g.no?.includes(i) || used.has(i)) continue; bd = d; best = i; }
    return best == null ? null : { from: 'field', k: 'flowers', i: best };
  }
  const H = penned(w, v).filter(c => !grid.cowReserved?.has(c)), same = c => H.filter(o => w.get(o, 'Species').id === w.get(c, 'Species').id && w.get(o, 'Sex')?.sex === w.get(c, 'Sex')?.sex).length;   // nunca la última hembra ni el último macho
  const val = c => (w.get(c, 'Genes')?.size ?? 1) + w.get(c, 'Needs').hunger * 0.5 - (lifeStage(w, c) === 'old' ? 0.8 : 0), L = H.filter(c => same(c) > 1).sort((a, b) => (good ? val(b) - val(a) : val(a) - val(b)) || a - b); if (L.length) return { from: 'pen', e: L[0] };
  return from([...RAW_MEATS, 'fish']);
}
// El animal es uno solo para todo el pueblo: lo lleva el que más convencido está, y los demás lo acompañan o no.
const leads = (w, v, e) => { const L = adultsOf(w, v).filter(o => { const g = wantsNow(w, o, v); return g && g.how !== 'no' && !g.cant; }).sort((a, b) => (feOf(w, b).d.you ?? 0) + mindOf(w, b).bold * 0.4 - (feOf(w, a).d.you ?? 0) - mindOf(w, a).bold * 0.4 || a - b); return L[0] === e; };
// ¿Le toca ir ahora? 'go': a dejar la ofrenda · 'altar': primero hay que tener dónde.
export function offerNow(w, v, e, tick) {
  const g = wantsNow(w, e, v); if (!g || g.how === 'no' || g.done || g.cant || tick < (g.next ?? 0) || tick > v.want.until) return null; if (g.k === 'animal' && (v.want.brought || !leads(w, v, e))) return null;
  const a = altarFor(w, v, 'you'); return a != null && w.get(a, 'Structure').lv > 0 ? 'go' : creed(w, e).k === 'you' ? 'altar' : null;
}
// fail: no pudo de verdad (no llega, no encontró). Si lo dejó por otra cosa, sigue después.
export function couldNot(w, e, v, tick, fail) { const g = wantsNow(w, e, v); if (!g) return; if (!fail) { g.next = tick + 40; return; } g.tries = (g.tries ?? 0) + 1; g.next = tick + 250; if (g.tries > 3) { g.cant = true; g.why = 'poor'; } }
// La dejó en el altar. mates: los que estaban ahí.
export function gave(w, grid, v, e, st, item, tick, what = null) {
  const g = wantsNow(w, e, v) ?? fe(w, e).give; if (!g || g.done) return; g.done = tick; g.what = what ?? item; (st.gifts ??= []).push({ k: item, at: tick, by: e }); if (g.k === 'animal' && v.want) v.want.brought = true;
  nudge(w, e, 'you', g.how === 'love' ? 0.07 : 0.03); const M = w.get(e, 'Mood'); if (M) M.stress = Math.max(0, M.stress - (g.how === 'fear' ? 0.15 : 0.08));
  if (g.how === 'love') feel(w, e, 'orgullo', 'te dejó una ofrenda porque quiso', tick, 500); else { see(w, e, -0.03); feel(w, e, 'miedo', 'dejó una ofrenda para que no te enojes', tick, 400); }
  for (const o of adultsOf(w, v)) { const h = o !== e && wantsNow(w, o, v); if (h && h.how === g.how) bond(w, e, o, 0.02, false); } tally(grid, 'ofrendaDejada');
}

export function offeringSystem(w, grid, root, tick) {
  const news = []; if (!root || tick % 50 !== 40) return news; const turn = (tick / 50 | 0) % 8, T = grid.wantTowns = allVillages(root).filter(v => v.center && v.want);
  for (const v of T) {
    const W = v.want, L = adultsOf(w, v); for (const e of L) if (e % 8 === turn && !wantsNow(w, e, v) && hears(w, e) && !w.get(e, 'Brain').asleep && !w.get(e, 'Brain').mad?.z) decideGive(w, grid, v, e, tick);
    const G = L.map(e => [e, wantsNow(w, e, v)]).filter(x => x[1]), did = G.filter(x => x[1].done), left = G.filter(x => x[1].how !== 'no' && !x[1].done && !x[1].cant), all = G.length && !L.some(e => hears(w, e) && !wantsNow(w, e, v));
    if (did.length && !W.told) { W.told = true; news.push({ v, e: did[0][0], first: true, text: `${nameOf(w, did[0][0])} dejó ${giftText(did[0][1])} en tu altar` }); }
    const slow = left.length > 0 && !((w.get(altarFor(w, v, 'you') ?? -1, 'Structure')?.lv ?? 0) > 0); if (slow) W.until = Math.max(W.until, Math.min(W.at + 5 * TPD, tick + TPD));   // todavía no terminaron tu altar: les lleva más
    if (tick < W.until && !(all && tick - W.at > 0.5 * TPD && (!left.length || W.brought))) continue;
    const Z = v.wanted = { k: W.k, at: W.at, end: tick, heard: G.length, love: did.filter(x => x[1].how === 'love').length, fear: did.filter(x => x[1].how === 'fear').length, no: G.filter(x => x[1].how === 'no').length }; v.want = null;
    for (const [e, g] of G) if (g.how === 'no' && (feOf(w, e).view ?? 0) < -0.15) { feOf(w, e).view = Math.round(feOf(w, e).view * 850) / 1000; nudge(w, e, 'you', -0.05); }   // te dijo que no, y no pasó nada: te tiene menos miedo
    news.push({ v, end: Z, text: did.length ? `Ya está: ${did.length} ${did.length > 1 ? 'te dejaron' : 'te dejó'} ${W.k === 'animal' ? 'la ofrenda' : WANTS[W.k].of}${Z.no ? `, y ${Z.no} no ${Z.no > 1 ? 'quisieron' : 'quiso'}` : ''}` : `Nadie te dejó ${WANTS[W.k].of}` });
  }
  return news;
}

// ---- en palabras ----
const ONE = { honey: 'miel', bread: 'un pan', milk: 'leche', fish: 'un pescado', meat: 'carne', egg: 'un huevo', berries: 'bayas', wheat: 'trigo', flowers: 'flores', gold: 'oro', pot: 'una vasija', hide: 'un cuero', uhorn: 'un cuerno de unicornio', feather: 'plumas' };
export const giftName = k => ONE[k] ?? ITEM_NAMES[k] ?? k;
export const giftText = g => (g.what && !ITEM_NAMES[g.what] && !ONE[g.what] ? g.what : giftName(g.what));
export const beastText = (w, c) => `${F(w, c) ? 'una' : 'un'} ${displayName(w, c).toLowerCase()}`;
const ago = (tick, at) => { const d = (tick - at) / TPD; return d < 0.15 ? 'recién' : d < 0.8 ? 'hace un rato' : d < 1.6 ? 'hace un día' : `hace ${Math.round(d)} días`; };
// Para la ficha «Rezos» (ui/topic-card.js): { list: lo que podés pedir, now: cómo va, busy }.
export function offeringView(w, v, tick) {
  const W = v.want, L = adultsOf(w, v), now = []; if (W) {
    const G = L.map(e => [e, wantsNow(w, e, v)]).filter(x => x[1]), by = f => G.filter(x => f(x[1])).map(x => x[0]), line = (ic, E, d) => E.length && now.push([ic, `${E.slice(0, 3).map(e => first(w, e)).join(', ')}${E.length > 3 ? ` y ${E.length - 3} más` : ''}`, d]);
    now.push([WANTS[W.k].icon, ago(tick, W.at), `Pediste ${WANTS[W.k].of}:`]); for (const e of by(g => g.done).slice(0, 4)) { const g = wantsNow(w, e, v); now.push([g.how === 'love' ? 'heart' : 'tense', `${giftText(g)}, ${g.how === 'love' ? 'por cariño' : 'por miedo'}`, `${first(w, e)} ya dejó:`]); }
    line('heart', by(g => g.how === 'love' && !g.done && !g.cant), 'Quieren dejarte algo:'); line('tense', by(g => g.how === 'fear' && !g.done && !g.cant), 'Lo van a hacer por miedo:'); line('sack', by(g => g.cant && !g.done), 'Quieren, pero no tienen qué:');
    for (const [k, t] of Object.entries(NO)) { const E = by(g => g.how === 'no' && g.why === k); if (E.length) now.push(['self', `${E.slice(0, 3).map(e => first(w, e)).join(', ')}${E.length > 3 ? ` y ${E.length - 3} más` : ''}: ${E.length > 1 ? t.replace('no tiene', 'no tienen').replace('dice', 'dicen').replace('está', 'están').replace('no cree', 'no creen').replace('no quiere', 'no quieren').replace('lo suyo', 'lo suyo') : t}`, 'No quiere' + (E.length > 1 ? 'n' : '') + ':']); }
    if (!G.length) now.push(['think', 'Recién lo sienten: todavía lo están pensando', '']); else if (G.some(x => x[1].how !== 'no') && !(altarFor(w, v, 'you') != null && w.get(altarFor(w, v, 'you'), 'Structure').lv > 0)) now.push(['rock', 'Todavía no tienen tu altar: primero lo tienen que hacer', '']);
  }
  const Z = v.wanted, was = Z && tick - Z.end < 6 * TPD ? [WANTS[Z.k].icon, [Z.love && `${Z.love} por cariño`, Z.fear && `${Z.fear} por miedo`, Z.no && `${Z.no} no ${Z.no > 1 ? 'quisieron' : 'quiso'}`].filter(Boolean).join(', ') || 'nadie te llevó nada', `La última vez pediste ${WANTS[Z.k].of}:`] : null, n = lately(v, tick);
  return { busy: !!W, now, was, know: L.filter(e => hears(w, e)).length, much: n > 2, list: Object.entries(WANTS).map(([k, o]) => ({ k, ...o })) };
}
export function giveRow(w, e, tick) {
  const g = feOf(w, e)?.give; if (!g || tick - g.at > 4 * TPD) return null; const of = `Le pediste ${WANTS[g.k].of}:`; return g.how === 'no' ? ['self', `dijo que no: ${g.why === 'need' ? 'hace falta la comida' : NO[g.why]}`, of] : [g.how === 'love' ? 'heart' : 'tense', g.done ? `dejó ${giftText(g)}, ${g.how === 'love' ? 'por cariño' : 'por miedo'}` : g.cant ? 'quiso, pero no encontró qué llevar' : g.how === 'love' ? 'quiere dejarte algo' : 'lo va a hacer, por miedo', of];
}
export function giveThought(w, e, tick) {
  const g = feOf(w, e)?.give, j = w.get(e, 'Brain').job; if (!g) return null; if (j?.type === 'Offer') return g.how === 'fear' ? 'Que con esto alcance. Que no se enoje.' : g.k === 'flowers' ? 'Las más lindas que encontré.' : 'Esto es para el que nos cuida.'; if (g.done && tick - g.done < 400) return g.how === 'fear' ? 'Ya está. Ojalá nos deje en paz.' : 'Espero que le guste.';
  return g.how === 'no' && tick - g.at < 0.8 * TPD && tick % 900 < 300 ? { need: '¿Comida? Si no alcanza ni para nosotros.', tired: 'Siempre pide, siempre pide.', anger: 'No le pienso dar nada.', belief: 'Dicen que alguien pide cosas. Yo no escuché nada.', own: 'Esto me costó mucho. No lo doy.', poor: 'No tengo nada para dar.' }[g.why] : null;
}
