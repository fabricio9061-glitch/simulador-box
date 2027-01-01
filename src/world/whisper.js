// El susurro: quien juega le mete una idea en la cabeza a alguien (una persona, un animal, un insecto). Es la voz de un dios: siempre le hacen caso
// (28 dic 2026: «Como no me va hacer caso si soy god»; hasta la v590 cada uno decidía). Lo escucha un momento y lo hace con su propio cuerpo y su propia
// mente: camina o nada, descansa, se cuida, desconfía de quien manda. Lo que siente sigue siendo suyo: puede ir con hambre, con miedo o sin creer en la
// voz (faith), y la ficha lo cuenta («te hizo caso, aunque...»). Solo queda sin hacer lo que no se puede (hacer las paces con alguien que ya murió).
// La idea que está dando vueltas vive en el Brain de los animales grandes y la gente, y en la misma criatura si es chica:
//   whisp: { k, at, think, until, yes (null: lo está pensando; false: no puede), why (lo que le pesa), home (vuelve a la orilla), short (no se puede llegar justo ahí), pause (come algo antes de seguir), done, end, x, y, to, hp }   faith: 0 a 1   doubt: { who, w, at }
//   sway: [valiente, nervioso, hasta] (en Genes o en la criatura): el carácter prestado por un día. Lo suman mindOf y mindOfC; lo heredado no se toca.
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { mindOf, remember, tickNow } from '../ai/mind.js';
import { voyage, canSwim } from './voyage.js?v=890';
import { boundTo, canGo, rests } from './heed-small.js?v=890';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { mindOfC, scared } from './critter-mind.js';
import { nameOf } from './family.js';
import { bond, foesOf, opinion } from './social.js';
import { villageById, vidOf } from './kingdoms.js';
import { capitalOf, kinWord, rankLabel } from './realm.js?v=890';
import { asAnyone, asWalker } from './height.js';
import { arrivals } from './carried.js';
import { calmOf, FED, madAbout, madOf } from './mad.js';
import { at, canRage, comeRound, goMad, stuck } from './frenzy.js';
import { befriend } from '../ai/temper.js';
import { FOODWEB } from '../data/foodweb.js';

const TPD = TICKS_PER_DAY, SWAY = TPD, KEEP = 0.5 * TPD, DOUBT = 8 * TPD, PULL = 4 * TPD;
// Las ideas, con las palabras que oye. small: también la entienden las criaturas chicas. adult: solo gente grande.
export const IDEAS = {
  go: { say: 'Andá a un lugar' }, danger: { say: 'Acá hay peligro', small: true }, rest: { say: 'Descansá', small: true },
  brave: { say: 'Animate', small: true }, careful: { say: 'Tené cuidado', small: true },
  doubt: { say: 'Desconfiá de quien manda', adult: true }, leave: { say: 'Fundá otro pueblo', adult: true },
  peace: { say: 'Hacé las paces', adult: true }, help: { say: 'Juntá comida para todos', adult: true },
  ease: { say: 'Quedate en paz', small: true }, mad: { say: 'Enloquecé', small: true },   // world/mad.js y world/frenzy.js
};
const ROOTED = new Set(['coral', 'clam', 'urchin']);                    // viven pegados al fondo: no pueden ir ni echarse
const own = (id, k) => hash(id, k.length * 7 + k.charCodeAt(0), 911) - 0.5;
const holder = (w, o) => (o.e != null ? w.get(o.e, 'Brain') : o.c);
const alive = (w, o) => (o.e != null ? w.has(o.e, 'Brain') && w.has(o.e, 'Health') && !w.has(o.e, 'Carcass') : !o.c.gone && !!o.c.mi);
const femOf = (w, o) => (o.e != null ? w.get(o.e, 'Sex')?.sex === 'F' : o.c.sex === 'F');
const mindFor = (w, o) => (o.e != null ? mindOf(w, o.e) : mindOfC(o.c));
const idOf = o => o.e ?? o.c.e ?? 0;

// ---- a quién y qué ----
export const canHear = (w, o) => !!o && alive(w, o);
// A quién mira el pueblo: al rey del reino o, si no hay, a quien manda ahí.
export function rulerOf(w, root, e) {
  const v = root && w.has(e, 'Home') ? villageById(root, vidOf(w, e)) : null, ok = o => o != null && o !== e && w.has(o, 'Health');
  if (!v) return null;
  const k = capitalOf(root, v)?.leader; return ok(k) ? k : k !== e && ok(v.leader) ? v.leader : null;
}
const foeOf = (w, e) => {
  const H = w.get(e, 'Brain').hum, near = o => o != null && o !== e && w.has(o, 'Health') && w.has(o, 'Person') && lifeStage(w, o) !== 'young' && vidOf(w, o) === vidOf(w, e);
  const f = H?.fight && !H.fight.made && near(H.fight.who) ? H.fight.who : near(H?.wrong?.who) ? H.wrong.who : null;
  return f ?? foesOf(w, e).filter(near).sort((a, b) => opinion(w, e, a) - opinion(w, e, b))[0] ?? null;
};
// Las ideas que puede entender: [clave, palabras].
export function ideasFor(w, root, o) {
  if (!canHear(w, o)) return [];
  const person = o.e != null && w.has(o.e, 'Person'), grown = person && lifeStage(w, o.e) !== 'young', L = grown ? rulerOf(w, root, o.e) : null;
  const b = holder(w, o), tick = tickNow(), crazy = !!madOf(b, tick); if (b.mad?.z) return [];   // un zombie no oye ninguna voz
  return Object.entries(IDEAS).filter(([k, I]) => {
    if (crazy && k !== 'ease') return false;                              // fuera de sí solo puede oír la voz que lo calma
    if (k === 'mad') return canRage(w, o);
    if (k === 'ease') return !calmOf(b, tick) && !(o.c && (ROOTED.has(o.c.k) || o.c.k === 'krill'));
    if (o.e == null && k === 'go') return canGo(o.c);
    if (o.e == null) return I.small && !(k === 'rest' && (!o.c.k || ROOTED.has(o.c.k) || o.bug));
    if (I.adult && !grown) return false;
    if (k === 'doubt') return L != null;
    if (k === 'leave') return L !== null || w.get(o.e, 'Home')?.village != null && !w.has(o.e, 'Leader');
    if (k === 'peace') return foeOf(w, o.e) != null;
    if (k === 'help') return w.get(o.e, 'Home')?.village != null;
    return true;
  }).map(([k, I]) => [k, k === 'doubt' ? `Desconfiá de ${nameOf(w, L)}` : k === 'peace' ? `Hacé las paces con ${nameOf(w, foeOf(w, o.e))}` : I.say]);
}

// ---- decírselo ----
const lists = new WeakMap();                                            // a quiénes hay que mirar en cada mundo: los que oyeron algo hace poco
function hearing(w, grid) {
  let L = lists.get(grid);
  if (!L) {                                                              // partida recién abierta: los que ya tenían algo dando vueltas
    L = [];
    for (const e of w.query('Brain')) { const b = w.get(e, 'Brain'); if (b.whisp || b.doubt || b.mad || b.ease || w.get(e, 'Genes')?.sway) L.push({ e }); }
    for (const c of [...grid.critters ?? [], ...grid.bugs ?? []]) if (c.sway || c.whisp || c.mad || c.ease) L.push({ c });
    lists.set(grid, L);
  }
  return L;
}
export const faithOf = (w, o) => {
  const b = holder(w, o); if (b.faith != null) return b.faith;
  const m = mindFor(w, o);
  return clamp(0.42 + (m.curious - 0.5) * 0.4 + (m.social - 0.5) * 0.2 - (m.bold - 0.5) * 0.1 + own(idOf(o), 'fe') * 0.2 + (b.hum?.fe ? 0.25 * (b.hum.fe.d.you ?? 0) + 0.15 * (b.hum.fe.view ?? 0) : 0), 0.05, 0.9);
};
const trust = (w, o, d) => { holder(w, o).faith = Math.round(clamp(faithOf(w, o) + d, 0.03, 0.95) * 100) / 100; };
// Le susurra. at: el lugar, para «Andá a un lugar». Lo escucha un momento.
export function whisper(w, grid, root, o, k, tick, at = null) {
  if (!canHear(w, o) || !IDEAS[k]) return false;
  const b = holder(w, o), n = b.whispN && tick - b.whispN[0] < TPD / 4 ? b.whispN[1] + 1 : 0, L = hearing(w, grid);
  b.whispN = [tick, n];                                                    // cuántas veces le hablaron en este medio día: cansa
  b.whisp = { k, at: tick, think: tick + 20 + Math.floor(hash(idOf(o), tick, 912) * 25), until: tick + TPD, yes: null, x: at?.[0], y: at?.[1], to: k === 'doubt' ? rulerOf(w, root, o.e) : k === 'peace' ? foeOf(w, o.e) : null };
  if (o.e == null) o.c.look = { x: o.c.x, y: o.c.y - 2, until: tick + 60 };   // mira para arriba: ¿quién habló?
  if (!L.some(q => (o.e != null ? q.e === o.e : q.c === o.c))) L.push(o.e != null ? { e: o.e } : { c: o.c });
  return true;
}

// ---- lo piensa ----
const walkFor = (w, grid, e, x, y) => {
  const p = w.get(e, 'Position'), id = w.get(e, 'Species').id, sp = SPECIES[id];
  return voyage(grid, Math.floor(p.x), Math.floor(p.y), x, y, { id, walk: sp.walk, gates: w.get(e, 'Mover')?.gates ?? !!sp.opensGates });
};
// Le hace caso siempre: { yes, why }. Cada cosa que pesa suma o resta; si iba a decir que no, va igual y why cuenta lo que más le pesa. yes: false, solo si no se puede.
function heeds(ctx, o, v) {
  const { w, grid, tick, clock } = ctx, b = holder(w, o), m = mindFor(w, o), F = femOf(w, o), ga = (a, c) => (F ? c : a), no = [], person = o.e != null && w.has(o.e, 'Person');
  const n = o.e != null ? w.get(o.e, 'Needs') ?? {} : { hunger: o.c.vf ?? 1, energy: o.c.ve ?? 1, thirst: o.c.vw ?? 1 };
  let s = faithOf(w, o) + own(idOf(o), v.k) * 0.16 + (hash(idOf(o), Math.floor(tick / TPD), 913) - 0.5) * 0.24;   // y el humor de ese día
  const less = (d, why) => { if (d > 0) { s -= d; no.push([d, why]); } }, hard = why => less(1, why); let cant = null; const never = why => { cant = why; };
  less(Math.max(0, (b.whispN?.[1] ?? 0) - 1) * 0.1, 'esa voz ya le habló demasiado hoy');
  const crazy = madOf(b, tick);
  if (crazy && v.k !== 'ease') never('está fuera de sí y no escucha otra cosa');
  if (!['rest', 'danger', 'careful', 'mad', 'ease'].includes(v.k)) {
    if (n.hunger < 0.25) less(0.4, 'tiene hambre');
    if ((n.thirst ?? 1) < 0.25) less(0.4, 'tiene sed');
  }
  if (v.k === 'go') {
    s += 0.14 + (m.active - 0.5) * 0.25 + (m.curious - 0.5) * 0.25;
    if (n.energy < 0.25) less(0.4, `está muy ${ga('cansado', 'cansada')} para ir tan lejos`);
    if (person && clock?.isNight) less(0.15, 'es de noche');
    if (!(v.x >= 0) || !grid.inside(v.x, v.y)) never('no entiende adónde');
    const mem = (b.mem?.danger ?? []).some(d => Math.hypot(d.x - v.x, d.y - v.y) < 6); if (mem) less(0.3 + (m.nervous - m.bold) * 0.3, 'recuerda que ese lugar es peligroso');
    less(Math.hypot(at(w, o.e ?? o.c).x - v.x, at(w, o.e ?? o.c).y - v.y) / 500, 'le queda lejos');
  } else if (v.k === 'danger') s += 0.2 + (m.nervous - 0.5) * 0.5 - (m.bold - 0.5) * 0.4, less((m.bold - 0.62) * 0.3, 'es valiente y no ve ningún peligro');
  else if (v.k === 'rest') { if (Math.min(n.energy, n.sleep ?? 1) > 0.9) hard(`no está ${ga('cansado', 'cansada')}`); else if (n.hunger < 0.15) hard('tiene hambre'); else s += (1 - Math.min(n.energy, n.sleep ?? 1)) * 0.7 - (m.active - 0.5) * 0.4, less((m.active - 0.6) * 0.3, 'no le gusta quedarse sin hacer nada'); }
  else if (v.k === 'brave') s += 0.12 + (m.bold - 0.5) * 0.4, less((m.nervous - 0.5) * 0.5, 'le da miedo');
  else if (v.k === 'careful') s += 0.12 + (m.nervous - 0.5) * 0.4, less((m.bold - 0.5) * 0.4, 'cree que se las arregla bien');
  else if (v.k === 'doubt') {
    if (v.to == null || !w.has(v.to, 'Health')) never('ya no manda nadie'); else doubtful(ctx, o.e, v.to, 0.07 + (m.bold - 0.5) * 0.2, (d, why) => (d > 0 ? s += d : less(-d, why)), hard);
  }
  else if (v.k === 'leave') {
    s += (m.curious + m.bold - 1) * 0.5 + (b.leave?.w ?? 0.2) * 0.7 - 0.12;
    if (w.has(o.e, 'Leader')) hard('tiene un pueblo a su cargo');
    if (lifeStage(w, o.e) === 'old') less(0.3, `ya está ${ga('viejo', 'vieja')} para empezar de nuevo`);
    less((0.5 - m.curious) * 0.4, 'le gusta su casa'); if (w.get(o.e, 'Family')?.partner != null) less(0.05, 'piensa en su pareja');
  } else if (v.k === 'peace') {
    if (v.to == null || !w.has(v.to, 'Health')) never('ya no hay con quién');
    else { s += 0.1 + (m.social - 0.5) * 0.5; less(Math.max(0, -opinion(w, o.e, v.to)) * 0.3, 'todavía le dura el enojo'); }
  } else if (v.k === 'help') s += 0.12 + (m.social - 0.5) * 0.4 + (m.active - 0.5) * 0.3, less((0.45 - m.active) * 0.5, `hoy está ${ga('perezoso', 'perezosa')}`);
  else if (v.k === 'mad') {                                                // el hambre, los nervios y la bronca lo dejan al borde; el que quiere a los suyos se resiste
    const stress = (o.e != null ? Math.max(w.get(o.e, 'Mood')?.stress ?? 0, w.get(o.e, 'Vital')?.stress ?? 0) : o.c.vt?.stress) ?? 0;
    s += 0.16 + (m.bold - 0.5) * 0.3 + (m.nervous - 0.5) * 0.5 + stress * 0.5 + (n.hunger < 0.3 ? 0.12 : 0) + (b.ire || b.brawl ? 0.12 : 0);
    less((m.social - 0.5) * 0.4, 'no quiere lastimar a los suyos'); less((0.45 - m.nervous) * 0.4, `es muy ${ga('tranquilo', 'tranquila')} y no se deja llevar`);
    if (calmOf(b, tick)) less(0.25, 'está en paz y no quiere pelear con nadie');
  } else if (v.k === 'ease') {                                             // al que está fuera de sí le cuesta más oírla, pero puede
    s += 0.2 + (m.social - 0.5) * 0.4 - (m.bold - 0.5) * 0.2;
    if (n.hunger < 0.25 && FOODWEB[o.e != null ? w.get(o.e, 'Species')?.id : o.c.k]?.level >= 3 && !person) less(0.3, 'tiene que cazar para comer');
    if (b.ire || b.brawl) less((m.bold - 0.3) * 0.4, 'está con bronca y no quiere aflojar');
  }
  if (cant) return { yes: false, why: cant };
  if (s > 0.5) return { yes: true, why: '' };
  no.sort((a, c) => c[0] - a[0]);
  return { yes: true, why: no[0]?.[0] > 0.06 ? no[0][1] : faithOf(w, o) < 0.42 ? 'desconfía de las voces que no sabe de dónde vienen' : 'prefería seguir con lo suyo' };
}
// Lo que lo lleva a desconfiar de quien manda o a defenderlo: cómo lo quiere, cómo es, cómo se vive y si es de su familia.
function doubtful(ctx, e, who, base, add, never) {
  const { w } = ctx, root = ctx.root ?? ctx.village;
  if (who == null || !w.has(who, 'Health')) return never('ya no manda nadie');
  const kin = kinWord(w, who, e); if (kin) return never('es de su familia');
  const v = villageById(root, vidOf(w, e)), like = opinion(w, e, who), t = w.get(who, 'Person')?.temper;
  add(base, '');
  if (like > 0.1) add(-like * 0.6, `quiere a ${nameOf(w, who)}`); else add(-like * 0.4, '');
  if (t === 'tirano') add(0.2, ''); else if (t === 'generoso') add(-0.12, `cree que ${nameOf(w, who)} es buena persona`);
  const life = 0.6 - (v?.approval ?? 0.6); add(life * (life < 0 ? 0.45 : 0.8), life < 0 ? 'en su pueblo se vive bien' : '');
  if ((w.get(e, 'Needs')?.hunger ?? 1) < 0.35) add(0.1, '');
}

// ---- lo hace ----
function accept(ctx, o, v) {
  const { w, grid, tick, rng } = ctx, b = holder(w, o), m = mindFor(w, o);
  v.hp = o.e != null ? w.get(o.e, 'Health').hp / w.get(o.e, 'Health').max : o.c.vh ?? 1;
  const sway = (bold, nervous) => { (o.e != null ? w.get(o.e, 'Genes') : o.c).sway = [bold, nervous, tick + SWAY]; v.until = tick + SWAY; };
  if (v.k === 'go') v.until = tick + 1000 * TPD;                        // hasta que llegue
  else if (v.k === 'danger') {
    if (o.e == null) { scared(o.c, o.c.x, o.c.y, tick, undefined, 1); v.done = true; v.end = 'se cuida de ese lugar'; return; }
    const p = w.get(o.e, 'Position'); remember(b, 'danger', p.x, p.y, tick, 1.3);
    let best = null;                                                     // se aleja: el lugar más lejos de lo que le da miedo, entre los que puede pisar
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2, r = 9 + rng() * 7, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r);
      if (!grid.inside(x, y) || !grid.passable(x, y)) continue;
      const s = r - (b.mem?.danger ?? []).filter(d => Math.hypot(d.x - x, d.y - y) < 7).length * 6 - (grid.fire?.[y * grid.w + x] ? 20 : 0);
      if (!best || s > best[0]) { const R = walkFor(w, grid, o.e, x, y); if (!R.short && R.path.length < 40) best = [s, x, y]; }
    }
    if (best) [, v.x, v.y] = best; else { v.done = true; v.end = 'se queda alerta: no tiene adónde ir'; }
  } else if (v.k === 'rest') v.until = tick + TPD / 3;
  else if (v.k === 'brave') sway(0.3, -0.2);
  else if (v.k === 'careful') sway(-0.2, 0.3);
  else if (v.k === 'doubt') { bond(w, o.e, v.to, -0.25, false); b.doubt = { who: v.to, w: Math.round((0.75 + (m.bold - 0.5) * 0.4) * 100) / 100, at: tick }; v.done = true; v.end = 'empezó a desconfiar, y lo va a hablar con los demás'; }
  else if (v.k === 'leave') { const L = (b.leave ??= { w: 0.1, why: [], bad: 0 }); L.w = 1; b.urge = tick; v.done = true; v.end = 'le dieron ganas de irse, y ahora busca compañía'; }
  else if (v.k === 'help') { const H = (b.hum ??= { y: {} }); H.vow = { what: 'comida', until: tick + TPD, task: 'gatherer', or: 'farmer', by: 'una voz' }; b.task = 'gatherer'; b.nextThink = tick; }
  else if (v.k === 'mad') { v.until = goMad(w, o, tick).until; madAbout(tick); }
  else if (v.k === 'ease') { settle(w, o, tick); v.until = b.ease.until; }
  if (o.e != null) b.nextThink = tick;
}
// Se queda en paz por un día: suelta la bronca, la pelea y la presa que venía siguiendo. Si estaba fuera de sí, se le pasa ahí mismo.
function settle(w, o, tick) {
  const b = holder(w, o); if (b.whisp) b.whisp.cured = !!madOf(b, tick);
  comeRound(w, o, tick, true);
  b.ire = null; b.brawl = null; b.stand = null; b.ease = { at: tick, until: tick + TPD };
  if (o.e == null) { if (o.c.vt) o.c.vt.stress = Math.min(o.c.vt.stress ?? 0, 0.1); if (o.c.s === 'stalk' || o.c.s === 'hunt') o.c.prey = null; return; }
  const M = w.get(o.e, 'Mood'), V = w.get(o.e, 'Vital'); if (M) { M.break = null; M.stress = Math.min(M.stress, 0.15); } if (V) V.stress = Math.min(V.stress ?? 0, 0.1);
}
// El que está en paz le cae bien a los que tiene cerca: la gente se encariña y los animales se acostumbran a él.
function kindly(ctx, o, tick) {
  const { w, grid } = ctx, x = o.e ?? o.c, p = at(w, x), person = o.e != null && w.has(o.e, 'Person'); if (!p) return;
  for (const e of w.query('Brain', 'Position', 'Health')) {
    const q = w.get(e, 'Position'), dx = q.x - p.x, dy = q.y - p.y; if (e === o.e || dx * dx + dy * dy > 12 || w.has(e, 'Carcass')) continue;
    if (w.has(e, 'Person')) { if (person) { bond(w, e, o.e, 0.05); const S = w.get(e, 'Mood'); if (S) S.stress = Math.max(0, S.stress - 0.02); } else befriend(w, x, e, tick); }
    else { befriend(w, x, e, tick); const V = w.get(e, 'Vital'); if (V?.stress) V.stress = Math.max(0, V.stress - 0.03); }
  }
  for (const c of grid.critters ?? []) if (c !== o.c && !c.gone && c.mi && Math.abs(c.x - p.x) < 3.5 && Math.abs(c.y - p.y) < 3.5) befriend(w, x, c, tick);
}
const finish = (w, o, v, tick, end, d = 0) => { v.done = true; v.end = end; v.until = tick + KEEP; if (d) trust(w, o, d); };
// En qué anda lo que aceptó: si ya está, si no pudo o si salió lastimado por hacerle caso.
function follow(ctx, o, v) {
  const { w, tick } = ctx, b = holder(w, o), hp = o.e != null ? w.get(o.e, 'Health').hp / w.get(o.e, 'Health').max : o.c.vh ?? 1, F = femOf(w, o);
  if (v.k === 'mad') {
    if (!madOf(b, tick)) { const n = b.mad?.n ?? 0; finish(w, o, v, tick, n ? (F ? `se le pasó: quedó agotada y confundida después de atacar a ${n}` : `se le pasó: quedó agotado y confundido después de atacar a ${n}`) : F ? 'se le pasó: quedó agotada y confundida' : 'se le pasó: quedó agotado y confundido', -0.1); }
    return;
  }
  if (hp < v.hp - 0.15 && !['go', 'danger', 'rest', 'help'].includes(v.k)) { finish(w, o, v, tick, `salió ${F ? 'lastimada' : 'lastimado'} y ya no confía tanto en la voz`, -0.2); return; }
  if (v.k === 'rest') {
    const energy = o.e != null ? w.get(o.e, 'Needs').sleep : o.c.ve ?? 1, down = o.e != null ? b.asleep : b.want === 'Rest' || b.want === 'Sleep';
    if (down) v.slept = (v.slept ?? 0) + 5;
    if (energy > 0.95 && v.slept >= 150 || v.slept > 500) finish(w, o, v, tick, 'descansó y se siente mejor', 0.08);
    else if (tick >= v.until) finish(w, o, v, tick, v.slept ? 'descansó un rato' : 'quiso descansar y no pudo');
  } else if (v.k === 'peace') {
    const H = b.hum;
    if (H?.fight?.made && H.fight.at >= v.at) finish(w, o, v, tick, 'hicieron las paces', 0.08);
    else if (v.to == null || !w.has(v.to, 'Health') || tick >= v.until) finish(w, o, v, tick, 'no encontró el momento');
    else if (v.asked) finish(w, o, v, tick, 'pidió perdón y no alcanzó', -0.08);
  } else if (tick >= v.until) finish(w, o, v, tick, { brave: 'ya se le pasó', careful: 'ya se le pasó', help: 'juntó comida para todos', ease: 'pasó un día en paz' }[v.k] ?? 'no llegó', v.k === 'go' ? -0.05 : 0.05);
}
const BUSY = new Set(['FishBoat', 'WhaleHunt', 'Umiak', 'Labor']);              // embarcado o pariendo: apenas pueda
// Cada 5 pasos. Devuelve lo que contestaron: [{ o, k, yes, why, cured: lo sacó de la locura }], para el aviso.
export function whisperSystem(ctx) {
  const { w, grid, tick } = ctx, L = hearing(w, grid), out = [];
  for (const c of arrivals('voice', w)) if (!L.some(q => q.c === c)) L.push({ c });
  if (tick % 5 || !L.length) return out;
  for (let i = L.length - 1; i >= 0; i--) {
    const o = L[i]; if (!alive(w, o) && !(o.c?.gone && o.c.inside)) { L.splice(i, 1); continue; }
    const b = holder(w, o), g = o.e != null ? w.get(o.e, 'Genes') : o.c, v = b.whisp;
    if (b.mad) {                                                        // fuera de sí: hasta que se le pasa
      if (b.mad.over == null) { if (tick >= b.mad.until) comeRound(w, o, tick); else madAbout(tick); }
      else if (!b.mad.o && tick > b.mad.over + KEEP) b.mad = undefined;
    }
    if (b.ease) { if (tick >= b.ease.until) b.ease = undefined; else if (tick % 100 === 0 && !b.asleep && !b.inside && !o.c?.away) kindly(ctx, o, tick); }
    if (g?.sway && tick >= g.sway[2]) g.sway = undefined;             // nunca delete: deja lenta a la criatura (being.js)
    if (b.doubt && !(doubtOf(b, b.doubt.who, tick) > 0 && w.has(b.doubt.who, 'Leader'))) b.doubt = undefined;
    if (b.doubt && tick % 20 === 0) mutter(ctx, o.e);
    if (!v) { if (!g?.sway && !b.doubt && !b.mad && !b.ease) L.splice(i, 1); continue; }
    if (v.yes == null) {
      if (tick < v.think) continue;
      const busy = o.e != null && (BUSY.has(b.job?.type) || w.get(o.e, 'Mover')?.aloft || b.canoe != null || b.nb) || (v.k === 'mad' || v.k === 'go') && !!o.c && stuck(o.c);
      if (busy || o.c?.aloft) { v.wait = 'busy'; v.until = tick + TPD; continue; }
      delete v.wait;
      const A = heeds(ctx, o, v); v.yes = A.yes; v.why = A.why; v.when = tick;
      if (A.yes) accept(ctx, o, v); if (!A.yes || v.done) v.until = tick + KEEP;
      out.push({ o, k: v.k, yes: A.yes, why: A.why, cured: v.cured });
    } else if (v.yes && !v.done) follow(ctx, o, v);
    else if (tick >= v.until) b.whisp = null;
  }
  return out;
}

// ---- lo que pesa en su mente ---- (desde think, ai/utility.js, solo para el que aceptó algo y todavía no lo hizo)
export function heedScores(ctx, e, S) {
  const { w } = ctx, b = w.get(e, 'Brain'), v = b.whisp, n = w.get(e, 'Needs');
  if ((v.k === 'go' || v.k === 'danger') && v.x != null) S.Heed = v.pause || S.FleeFire > 0 ? 0 : 7;   // (acá solo llega si hay fuego en la isla o si hizo una pausa: si no, decide heeding)
  else if (v.k === 'rest' && !(S.FleeFire > 0) && n.hunger > 0.08 && (n.thirst ?? 1) > 0.08) { const k = w.has(e, 'Person') ? 'Rest' : 'Sleep'; S[k] = Math.max(S[k] ?? 0, 6); }
}
// ¿Está yendo adonde le dijeron? Lo pregunta think antes que nada. Solo lo frenan las llamas, un parto y desfallecer: come, toma o duerme algo y sigue.
export function heeding(ctx, e) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), v = b.whisp; if (!(v?.yes && !v.done && (v.k === 'go' || v.k === 'danger') && v.x != null)) return false;
  if (madOf(b, tick) || b.nb || b.job?.type === 'Labor') return false;
  if (b.job?.type === 'Heed' && w.get(e, 'Mover').stroke) return true;      // en medio del agua no se pone a hacer otra cosa
  const n = w.get(e, 'Needs'), p = w.get(e, 'Position');
  return !(Math.hypot(p.x - v.x, p.y - v.y) > 3 && rests(v, Math.min(n.hunger, n.thirst ?? 1), n.energy, tick)) && !grid.fireList?.length;
}
// Llegó adonde le dijeron (o no pudo): lo cuenta el trabajo Heed (ai/jobs/heed-jobs.js).
export function arrivedAt(w, o, tick, ok) {
  const v = holder(w, o).whisp; if (!v || v.done) return;
  if (v.k === 'danger') finish(w, o, v, tick, ok ? 'se alejó y se siente a salvo' : 'no encontró cómo alejarse', ok ? 0.04 : 0);
  else finish(w, o, v, tick, !ok ? 'no encontró cómo llegar' : !v.short ? 'fue, miró alrededor y no le pasó nada malo' : boundTo(o.c) !== 'camina' && canSwim(o.e != null ? w.get(o.e, 'Species').id : o.c.k) ? 'llegó hasta lo más cerca que se puede' : 'llegó hasta la orilla: no sabe nadar', ok ? 0.08 : -0.05);
}
// Con quién le dijeron que se arregle (world/together.js).
export const peaceWith = b => (b?.whisp?.k === 'peace' && b.whisp.yes && !b.whisp.done && !b.whisp.asked ? b.whisp.to : null);

// ---- la desconfianza ---- Se contagia hablando y se va sola en unos días.
export const doubtOf = (b, who, tick) => (b?.doubt && b.doubt.who === who ? Math.max(0, b.doubt.w * (1 - (tick - b.doubt.at) / DOUBT)) : 0);
// Qué parte de estos adultos desconfía de esa persona (0 a 1): lo leen la aprobación (society.js) y la lealtad (revolt.js).
export function doubtShare(w, people, who, tick) {
  if (who == null || !people.length) return 0;
  let s = 0; for (const e of people) s += Math.min(1, doubtOf(w.get(e, 'Brain'), who, tick) * 1.3);
  return s / people.length;
}
// Se lo cuenta a otro, y el otro decide si le cree. Devuelve si hablaron de eso.
export function passDoubt(ctx, e, o, faith) {
  const { w, tick, rng } = ctx, b = w.get(e, 'Brain'), ob = w.get(o, 'Brain'), D = b.doubt, k = D ? doubtOf(b, D.who, tick) : 0;
  if (k < 0.2 || o === D.who || lifeStage(w, o) === 'young' || doubtOf(ob, D.who, tick) > k * 0.7 || tick < (ob.deafAt ?? 0)) return false;
  const root = ctx.root ?? ctx.village; let s = faith * 0.75 + own(o, 'duda') * 0.3 + (rng() - 0.5) * 0.1;
  doubtful({ w, root }, o, D.who, 0, d => { s += d; }, () => { s = -9; });
  if (s > 0.3) { ob.doubt = { who: D.who, w: Math.round(Math.min(0.9, k * 0.85 + 0.12) * 100) / 100, at: tick, from: e }; bond(w, o, D.who, -0.12, false); }
  else { ob.deafAt = tick + TPD; bond(w, o, e, -0.04, false); }            // no le gustó que hable mal
  return true;
}
// El que desconfía lo comenta en voz baja con el que tiene al lado (además de cuando charla: human-mind.js).
function mutter(ctx, e) {
  const { w, tick, rng } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  if (b.asleep || b.inside || tick < (b.mutterAt ?? 0) || rng() > 0.15 + mindOf(w, e).social * 0.5) return;
  for (const o of w.query('Person', 'Brain', 'Health')) {
    const q = w.get(o, 'Position'), ob = w.get(o, 'Brain'); if (o === e || !q || Math.hypot(q.x - p.x, q.y - p.y) > 3 || ob.asleep || ob.inside || vidOf(w, o) !== vidOf(w, e)) continue;
    if (!passDoubt(ctx, e, o, clamp(0.45 + opinion(w, o, e) * 0.6, 0.15, 1))) continue;
    b.mutterAt = tick + 250; (ob.hum ??= { y: {} }).heard = { from: e, what: { t: 'doubt' }, at: tick };
    const L = hearing(w, ctx.grid); if (ob.doubt && !L.some(x => x.e === o)) L.push({ e: o });
    return;
  }
}
// Las ganas de irse que le dejó la voz (settlers.js).
export const urgeOf = (b, tick) => (b?.urge != null ? Math.max(0, 1.5 * (1 - (tick - b.urge) / PULL)) : 0);

// ---- en palabras ----
const DOING = { go: 'va para allá', danger: 'se aleja de ahí', rest: 'busca dónde descansar', brave: 'por un día se anima a más', careful: 'por un día anda con más cuidado', peace: 'va a buscar a esa persona', help: 'junta comida para el pueblo', mad: 'está fuera de sí y se le tira a todo', ease: 'por un día no ataca a nadie' };
export function voiceStatus(w, o) {
  const v = holder(w, o)?.whisp; if (!v) return null;
  const say = IDEAS[v.k].say;
  if (v.yes == null) return { say, tone: 'think', text: v.wait ? 'Ahora no puede moverse de donde está: apenas pueda, te hace caso' : 'Escuchó la voz' };
  if (!v.yes) return { say, tone: 'no', text: `No puede: ${v.why}` };
  const doing = v.done ? v.end : v.home ? 'ya fue, y vuelve nadando a la orilla' : v.pause ? 'junta fuerzas y sigue viaje' : DOING[v.k];
  return { say, tone: 'yes', text: v.why && !v.done ? `Te hizo caso, aunque ${v.why}: ${doing}` : `Te hizo caso: ${doing}` };
}
export function voiceThought(w, o, tick) {
  const v = holder(w, o)?.whisp; if (!v || o.e != null && holder(w, o).asleep) return '';
  if (v.yes == null) return v.wait ? '' : 'Escuché algo adentro de mi cabeza. ¿Quién me habla?';
  if (tick - v.when > 500 && (v.done || !v.yes)) return '';
  if (!v.yes) return 'Una voz me pidió algo que no puedo hacer.';
  return { go: v.done ? 'Vine hasta acá porque algo me lo dijo.' : 'No sé por qué, pero siento que tengo que ir para allá.', danger: 'Algo me dice que acá no estoy a salvo.', rest: 'Tenía razón esa voz: me hace falta descansar.', brave: 'Hoy me animo a más.', careful: 'Hoy mejor ando con cuidado.', doubt: 'No sé si puedo confiar en quien nos manda.', leave: '¿Y si empezamos de nuevo en otro lado?', peace: 'Ya está, no quiero seguir en pelea.', help: 'Voy a juntar comida, que alcance para todos.', mad: v.done ? '¿Qué hice? No me acuerdo de nada.' : '¡No puedo parar! ¡Que nadie se me acerque!', ease: 'Hoy no quiero pelear con nadie.' }[v.k] ?? '';
}
// Renglones para «Qué piensa»: cuánto cree en la voz y de quién desconfía.
export function voiceText(w, o, tick) {
  const b = holder(w, o), out = []; if (!b) return '';
  if (b.faith != null || b.whispN) { const f = faithOf(w, o); out.push(f > 0.65 ? 'Confía en la voz que le habla.' : f > 0.4 ? 'No sabe si creerle a la voz que le habla.' : 'No confía en la voz que le habla.'); }
  if (b.doubt && doubtOf(b, b.doubt.who, tick) > 0.1 && w.has(b.doubt.who, 'Person')) out.push(b.doubt.from != null && w.has(b.doubt.from, 'Person') ? `Desconfía de ${nameOf(w, b.doubt.who)} por lo que le contó ${nameOf(w, b.doubt.from)}.` : `Desconfía de ${nameOf(w, b.doubt.who)}.`);
  return out.join(' ');
}
