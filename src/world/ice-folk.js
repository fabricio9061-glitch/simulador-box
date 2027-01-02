// La gente que se queda en la isla de hielo aprende a vivir ahí, como los inuit. Qué hacían los de verdad, y qué se tomó de ahí:
// · El iglú se levanta con bloques cortados de nieve dura con un cuchillo de hueso, puestos en espiral y cada vez más inclinados hacia adentro, y se
//   tapan las juntas con nieve. La nieve guarda el calor: con la gente adentro y una lámpara, afuera hiela y adentro se puede estar sin abrigo
//   (thecanadianencyclopedia.ca, Igloo).
// · La lámpara (qulliq) es un cuenco que quema grasa de foca o de ballena con una mecha de musgo. Alumbra, calienta, cocina y derrite nieve para
//   tomar, y hay que cuidarla todos los días (en.wikipedia.org/wiki/Qulliq).
// · A la foca que descansa se le acercan arrastrándose, quietos cada vez que levanta la cabeza; a la que está en el agua la esperan en el borde, sin
//   moverse, a veces horas (d.umn.edu, Netsilik; historymuseum.ca). La carne se reparte; el cuero, los huesos y la grasa se usan enteros.
// · Donde no hay árboles, la madera es la que trae el mar.
// Nadie nace sabiéndolo: a uno que pasa frío o hambre se le ocurre, prueba, y los que lo ven aprenden (Brain.ice = lo que sabe cada uno).
import { meatIn } from '../entities/meat.js';
import { onesOf } from './kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { isleAt, isleTile } from './ice-isle.js';
import { canHut, rehome } from './housing.js';
import { drawnBox } from './drawn-room.js';
import { coldShore, seaAt } from './cold-shore.js';
import { isPup } from './seals.js';
import { berthFree, berthsTaken, umiakSystem } from './umiak.js?v=953';

export const BLOCKS = 16, IGLOO_BEDS = 3, LAMP_FULL = 3;                 // bloques que lleva un iglú, camas de adulto, y cuántas cargas de grasa entran en la lámpara
const DRIFT_MAX = 4, DRIFT_EVERY = Math.round(TPD * 0.55);               // troncos que puede haber a la vez, y cada cuánto llega uno
export const SEAL_KEEP = 6;                                              // con menos focas grandes que estas nadie caza: hay que dejar que críen

// ¿Es un pueblo de la isla de hielo? (Si el hielo donde estaba se hundió, deja de serlo.)
export const iceTown = (grid, v) => !!v?.center && !v.race && isleAt(grid, v.center[0], v.center[1]);
export const knows = (w, e, k) => !!w.get(e, 'Brain')?.ice?.[k];
const teach = (w, e, k) => { (w.get(e, 'Brain').ice ??= {})[k] = 1; };
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
const grown = (w, e) => lifeStage(w, e) !== 'young';
const folk = (w, v) => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
export const igloosOf = (w, v) => (v.huts ?? []).filter(h => w.has(h, 'Structure') && w.get(h, 'Structure').igloo);
export const openIgloo = (w, v) => (v.iglooAt != null && w.has(v.iglooAt, 'Structure') && w.get(v.iglooAt, 'Structure').kind === 'igloo' ? v.iglooAt : null);
export const storeOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null);

// ---- las ideas ----
const IDEA = {
  iglu: { from: 'cold', text: n => `A ${n} se le ocurrió que la nieve dura se puede cortar en bloques y hacer una casa` },
  foca: { from: 'seal', text: n => `${n} miró un rato largo a las focas: tienen carne, cuero y grasa, y si uno se arrastra despacio no se asustan` },
  bote: { from: 'sea', text: n => `${n} se quedó mirando el mar: con palos atados y cueros de foca cosidos se puede armar un bote liviano` },
  lampara: { from: 'fat', text: n => `${n} vio que la grasa de foca arde sin humo: puesta en un cuenco, da luz y calor adentro del iglú` },
};
const LIKE = { Iglu: 'iglu', SealHunt: 'foca', TendLamp: 'lampara', SkinBoat: 'bote', Umiak: 'bote' };     // qué se aprende mirando a otro hacer cada cosa
function ideas(w, grid, v, rng, tick, people) {
  const store = storeOf(w, v), tents = igloosOf(w, v).length;
  for (const e of people) {
    const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), p = w.get(e, 'Position'); if (!grown(w, e) || b.asleep || b.inside || !isleAt(grid, p.x, p.y)) continue;
    const m = mindOf(w, e), I = (b.ice ??= {}), worry = {
      cold: w.get(e, 'Home').hut == null ? Math.max(0, 0.75 - (n.warm ?? 1)) : 0,
      seal: onesOf(grid, 'seal').some(c => c.k === 'seal' && !c.gone && Math.hypot(c.x - p.x, c.y - p.y) < 11) ? 0.25 + Math.max(0, 0.9 - (n.hunger ?? 1)) : 0,
      sea: v.drifted && v.seals ? 0.3 + Math.max(0, 0.8 - (n.hunger ?? 1)) : 0,   // ya sabe que el mar trae madera, y ya tuvo un cuero en la mano
      fat: tents && countOf(store, 'blubber') > 0 ? 0.4 + Math.max(0, 0.7 - (n.warm ?? 1)) : 0,
    };
    for (const k in IDEA) {
      const W = worry[IDEA[k].from]; if (I[k] || !W || v.lore?.[k]) continue;   // la primera vez se le ocurre a uno; después se aprende de los demás
      I['_' + k] = (I['_' + k] ?? 0) + W;                                 // le da vueltas: cuanto más tiempo pasa, más cerca está
      if (rng() < 0.0025 * I['_' + k] * (0.5 + m.curious)) { I[k] = 1; delete I['_' + k]; (v.lore ??= {})[k] = { by: nameOf(w, e), at: tick }; say(v, tick, IDEA[k].text(nameOf(w, e).split(' ')[0])); }
    }
  }
  for (const e of people) {                                               // los que están cerca miran y aprenden
    const j = w.get(e, 'Brain').job?.type, p = w.get(e, 'Position'), k0 = LIKE[j];
    for (const k of Object.keys(IDEA)) if (knows(w, e, k)) for (const o of people) {
      if (o === e || knows(w, o, k) || w.get(o, 'Brain').asleep) continue;
      const q = w.get(o, 'Position'), d = Math.hypot(p.x - q.x, p.y - q.y); if (d < (k0 === k ? 9 : 3) && rng() < (k0 === k ? 0.12 : 0.04)) teach(w, o, k);
    }
  }
}

// Quien juega puso o pidió algo que nadie de ahí sabe usar: el que está más cerca lo mira y lo entiende, y los demás aprenden de él. Devuelve quién.
export function showHow(w, grid, v, k, x, y, tick) {
  const near = folk(w, v).filter(e => grown(w, e) && isleAt(grid, w.get(e, 'Position').x, w.get(e, 'Position').y));
  if (!near.length || near.some(e => knows(w, e, k))) return null;
  const far = e => { const p = w.get(e, 'Position'); return Math.hypot(p.x - x, p.y - y); }, e = near.reduce((a, b) => (far(b) < far(a) ? b : a));
  teach(w, e, k); if (!v.lore?.[k]) { (v.lore ??= {})[k] = { by: nameOf(w, e), at: tick }; say(v, tick, IDEA[k].text(nameOf(w, e).split(' ')[0])); }
  return e;
}

// ---- los iglús ----
// Dónde entra uno: todo sobre el hielo, sin pisar nidos de pingüino, con aire alrededor de las otras casas y sin tapar un bote guardado.
const IGLOO = drawnBox({ kind: 'igloo' });
export function iglooRoom(w, grid) {
  const nests = grid.critterState?.penguinNests ?? [], near = (list, x, y, r) => list.some(o => Math.hypot(o.x - x, o.y - y) < r), S = [];
  for (const e of w.query('Structure', 'Position')) { const p = w.get(e, 'Position'); S.push([Math.floor(p.x), Math.floor(p.y), w.get(e, 'Structure').kind === 'stash']); }
  const boats = berthsTaken(w.real ?? w);
  return (x, y) => {
    let ok = true;
    for (let dy = -3; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2 && ok; dx++) if (!grid.inside(x + dx, y + dy) || !isleTile(grid.map, (y + dy) * grid.w + x + dx) || !grid.passable(x + dx, y + dy)) ok = false;
    if (!ok || !canHut(grid, x, y, IGLOO) || near(nests, x, y, 3) || S.some(([a, b, tiny]) => Math.abs(a - x) < (tiny ? 3 : 5) && Math.abs(b - y) < (tiny ? 3 : 4))) return false;
    return berthFree(boats, x, y);
  };
}
// Dónde lo ponen ellos: cerca de lo guardado.
function iglooSite(w, grid, v) {
  const [cx, cy] = v.center, fits = iglooRoom(w, grid); let best = null, bs = Infinity;
  for (let y = cy - 14; y <= cy + 14; y++) for (let x = cx - 14; x <= cx + 14; x++) {
    if (!fits(x, y)) continue;
    const s = Math.hypot(x - cx, (y - cy) * 1.2) + ((x * 7 + y * 13) % 5) * 0.4; if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
export function iglooUp(w, v, e) {                                      // ya es una casa
  Object.assign(w.get(e, 'Structure'), { kind: 'hut', name: 'Iglú', igloo: true, beds: IGLOO_BEDS, level: 1, owners: [] }); delete w.get(e, 'Structure').blocks;
  v.huts.push(e); if (v.iglooAt === e) v.iglooAt = null; rehome(w, v);
}
export function iglooDone(w, grid, v, e, tick, by) {
  const first = !igloosOf(w, v).length; iglooUp(w, v, e);
  const who = [...new Set(by)].map(o => (w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : null)).filter(Boolean);
  if (first) say(v, tick, who.length > 1 ? `${who.slice(0, -1).join(', ')} y ${who.at(-1)} terminaron el primer iglú: bloques de nieve, uno arriba del otro, hasta cerrar el techo` : `${who[0] ?? nameOf(w, by.at(-1))} terminó el primer iglú: bloques de nieve, uno arriba del otro, hasta cerrar el techo`, true);
  else say(v, tick, `Hay un iglú nuevo: ya son ${igloosOf(w, v).length}`);
}
// Todos tienen techo, pero no queda cama para un hijo (roomForBaby, reproduction.js, pide una libre). Si hay quien pueda tenerlo y comida guardada para
// unos días, hacen lugar. El campamento crece mientras la caza y la pesca alcancen; si el depósito baja, dejan de agrandarse.
const FED = 3;                                                           // comidas guardadas por persona para animarse
function crowdedHomes(w, v, people, beds) {
  if (people.length + 2 <= beds || !people.some(e => w.get(e, 'Sex')?.sex === 'F' && lifeStage(w, e) === 'adult')) return false;
  const store = storeOf(w, v); return countOf(store, 'fish') + meatIn(store) + countOf(store, 'berries') >= people.length * FED;
}
function planIgloo(w, grid, v, tick, people) {
  if (!v.lore?.iglu || openIgloo(w, v) != null || startAskedIgloo(w, grid, v)) return;
  let beds = 0; for (const h of v.huts) if (w.has(h, 'Structure')) beds += w.get(h, 'Structure').beds ?? 0;
  const roofless = people.filter(e => grown(w, e)).length > beds;
  if (!roofless && !crowdedHomes(w, v, people, beds)) return;
  const at = iglooSite(w, grid, v); if (at) v.iglooAt = markIgloo(w, grid, v, ...at);
}
// Los que pidió quien juega (world/ice-works.js) van primero, de a uno.
export function startAskedIgloo(w, grid, v) {
  const L = v.iglooAsks; if (!L?.length) return false; const [x, y] = L.shift(); if (!L.length) v.iglooAsks = undefined;
  if (!iglooRoom(w, grid)(x, y)) return false;                           // mientras tanto, ahí se puso otra cosa
  v.iglooAt = markIgloo(w, grid, v, x, y); return true;
}
export function markIgloo(w, grid, v, x, y) {
  const e = w.create(); w.add(e, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'igloo', name: 'Iglú a medio hacer', blocks: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[y * grid.w + x] = 1; grid.buildVersion++; return e;
}

// ---- cada pueblo del hielo ----
export function iceTownSystem(w, grid, v, rng, tick) {
  const st = w.get(v.storage, 'Structure'); v.ice = true;
  if (st?.kind === 'stash') st.name = 'Depósito en la nieve';             // lo guardado, a la vista y helado: la carne dura mucho más
  if (tick % 20 === 0) ideas(w, grid, v, rng, tick, folk(w, v));
  if (tick % 100 === 0) { planIgloo(w, grid, v, tick, folk(w, v)); umiakSystem(w, grid, v, tick); if (tick % 300 === 0) rehome(w, v, tick, grid); }
}
// Una vez por día: la lámpara de cada iglú se come una carga de grasa. Sin grasa se apaga.
export const burnLamp = st => (st.lit = !!st.qulliq && (st.fat ?? 0) > 0 && (st.fat--, true));

// ---- qué se hace en el taller, que es el mismo depósito ----
export function iceRecipe(w, v, store, adults) {
  const mine = folk(w, v), have = k => countOf(store, k);
  const all = (item, comp, re) => mine.reduce((n, e) => n + (comp && w.has(e, comp) ? 1 : 0) + countOf(w.get(e, 'Inventory'), item) + (w.get(e, 'Brain').job?.type === 'Craft' && re.test(w.get(e, 'Brain').job.recipe ?? '') ? 1 : 0), have(item));
  const rods = all('rod', 'Rod', /^[iw]?rod$/) + have('net'), few = Math.max(1, Math.ceil(adults / 2));
  const spears = all('spear', 'Spear', /spear$/);
  if (spears < (rods ? Math.max(1, Math.ceil(adults / (rods < few ? 3 : 2))) : 1) && have('wood')) return have('bones') ? 'bspear' : 'ispear';
  if (rods < few) { if (have('bones') > 2 && have('hide') > 2) return 'irod'; if (have('wood')) return 'wrod'; }   // sin cuero ni huesos todavía: una vara del tronco, con un hilo sacado de la ropa
  if (v.lore?.lampara) {
    const need = igloosOf(w, v).filter(h => !w.get(h, 'Structure').qulliq).length - all('lamp', null, /lamp$/);
    if (need > 0) { if (have('stone')) return 'lamp'; if (have('bones') >= 2) return 'blamp'; if (all('knife', 'Knife', /knife$/)) return null; }   // los huesos que haya se guardan para la lámpara
  }
  if (have('bones') && all('knife', 'Knife', /knife$/) < Math.ceil(adults / 3)) return 'iknife';
  if (v.lore?.bote && !v.boated) return null;                             // los cueros que haya, para el bote
  if (all('coat', 'Coat', /coat$/) < mine.length && have('bones')) { if (have('hide') >= 1 && have('feather') >= 4) return 'dcoat'; if (have('hide') >= 2) return 'coat'; }
  return null;
}

// ---- las focas ----
// Con cuántas se puede contar: las grandes que hay. Con pocas, nadie las toca.
export function sealsToSpare(grid) {
  let F = 0, M = 0; for (const c of onesOf(grid, 'seal')) if (c.k === 'seal' && !c.gone && !c.young) c.sex === 'F' ? F++ : M++;
  return F + M > SEAL_KEEP && F > 1 ? { F: F > 2, M: M > 1, plenty: F + M > SEAL_KEEP * 2 } : null;   // plenty: alcanzan para juntar de más; si no, solo se caza lo que hace falta
}
const nursing = (grid, c) => c.sex === 'F' && onesOf(grid, 'seal').some(k => k.k === 'seal' && k.mom === c && !k.gone);
export function sealFor(grid, p, tick, r = 45, busy = null) {            // la mejor para cazar: echada en la isla, o nadando pegada al borde
  const spare = sealsToSpare(grid); if (!spare) return null;
  let best = null, bd = r;
  for (const c of onesOf(grid, 'seal')) {
    if (c.k !== 'seal' || c.gone || isPup(c, tick) || (c.young ? (c.sz ?? 1) < 0.72 : !spare[c.sex]) || busy?.has(c) || c.s === 'flee') continue;
    const dry = isleAt(grid, c.x, c.y), d = Math.hypot(c.x - p.x, c.y - p.y) + (dry ? 0 : 12);
    if (d >= bd || (!dry && (c.under || !seaAt(grid, c.x, c.y) || !edgeBy(grid, c.x, c.y, 9))) || nursing(grid, c)) continue;
    bd = d; best = c;
  }
  return best;
}
export function edgeBy(grid, x, y, r) {                                   // el borde de la isla más cercano a ese punto del agua
  const C = coldShore(grid); let best = null, bd = r;
  for (const i of C.isle) { const X = i % grid.w, Y = (i / grid.w) | 0, d = Math.hypot(X + 0.5 - x, Y + 0.5 - y); if (d < bd && grid.passable(X, Y)) { bd = d; best = [X, Y]; } }
  return best;
}

// ---- la madera que trae el mar ----
// Troncos de verdad, uno por uno: entran flotando del lado del mar abierto, la corriente los arrima y quedan varados en el borde del hielo.
export function driftSystem(grid, rng, tick) {
  const cs = grid.critterState; if (!cs) return;
  const L = (cs.drift ??= []);
  if (tick % 100 === 0 && tick >= (cs.driftAt ??= tick + Math.round(TPD * 0.1)) && L.length < DRIFT_MAX) {
    cs.driftAt = tick + Math.round(DRIFT_EVERY * (0.6 + rng() * 0.8));
    const isle = coldShore(grid).isle; if (!isle?.length) { cs.driftAt = tick + TPD; return; }
    for (let k = 0; k < 12; k++) {
      const i = isle[Math.floor(rng() * isle.length)], x = i % grid.w, y = (i / grid.w) | 0; if (!grid.passable(x, y)) continue;
      const a = rng() * Math.PI * 2, r = 9 + rng() * 5; let X = x + 0.5 + Math.cos(a) * r, Y = y + 0.5 + Math.sin(a) * r, clear = true;
      for (let t = 1; t < r * 2 && clear; t++) { const f = t / (r * 2); if (!seaAt(grid, X + (x + 0.5 - X) * f * 0.88, Y + (y + 0.5 - Y) * f * 0.88)) clear = false; }
      if (!clear || !seaAt(grid, X, Y)) continue;
      L.push({ x: X, y: Y, tx: x + 0.5, ty: y + 0.7, a: Math.floor(rng() * 4), s: 'sea', at: tick }); break;
    }
  }
  for (const o of L) if (o.s === 'sea') {
    const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = 0.012 + 0.004 * Math.sin(tick / 70 + o.a);
    if (d < 0.3 || isleAt(grid, o.x, o.y + 0.1)) { o.s = 'land'; o.at = tick; continue; }
    if (tick - o.at > TPD * 1.5) { o.gone = true; continue; }
    o.x += dx / d * v + Math.sin(tick / 90 + o.a) * 0.002; o.y += dy / d * v;
  } else if (tick % 50 === 0 && !isleAt(grid, o.x, o.y)) { o.s = 'sea'; o.at = tick; }   // se derritió el hielo de abajo
  if (L.some(o => o.gone)) cs.drift = L.filter(o => !o.gone);
}
export const logsAshore = grid => (grid.critterState?.drift ?? []).filter(o => o.s === 'land' && !o.gone);

// ---- los que quedaron solos en la isla ----
// Los dejaron ahí y su pueblo está del otro lado del mar (el que vino a comerciar o va de viaje no cuenta). Al rato se hacen a la idea: se suman al pueblo del hielo, o empiezan uno (main.js).
export function castaways(w, grid, villages, tick) {
  if (tick % 100) return null;
  const by = new Map(villages.map(v => [v.id ?? 0, v])), out = [];
  for (const e of w.query('Person', 'Position', 'Home', 'Brain')) {
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), v = by.get(w.get(e, 'Home').village ?? 0);
    if (w.has(e, 'Carcass') || !isleAt(grid, p.x, p.y) || !v?.center || isleAt(grid, v.center[0], v.center[1]) || w.get(e, 'Mover')?.aloft || b.trade || b.envoy) { if (b.marooned) b.marooned = undefined; continue; }
    b.marooned ??= tick; if (tick - b.marooned > 450) out.push(e);
  }
  return out.length ? out : null;
}

// ---- lo que piensan ----
export function iceThought(w, e) {
  const b = w.get(e, 'Brain'), j = b.job, t = j?.type;
  if (t === 'Iglu') return j.phase === 'cut' ? 'La nieve tiene que estar dura: si se deshace, no sirve.' : j.phase === 'carry' ? 'Este va arriba, un poco inclinado para adentro.' : 'Que calce bien: por la junta entra el viento.';
  if (t === 'SealHunt') return j.phase === 'crawl' ? 'Despacito... levanta la cabeza: quieto.' : j.phase === 'wait' ? 'En algún momento sale a respirar. No me muevo.' : j.phase === 'drag' || j.phase === 'flay' ? 'Hoy comemos todos, y hay grasa para la lámpara.' : 'Voy a ver si hay focas echadas.';
  if (t === 'SkinBoat') return j.phase === 'fit' ? 'Cada costura, dos veces: si entra agua, no se vuelve.' : 'Con esto el mar deja de ser una pared.';
  if (t === 'Umiak') return j.goal === 'home' ? 'A casa, antes de que se levante viento.' : j.goal === 'shore' ? 'Del otro lado hay árboles. Traigo lo que pueda cargar.' : j.goal === 'seal' ? 'Despacio con el remo, que oyen todo.' : 'Mar adentro pican más.';
  if (t === 'TendLamp') return 'Que no se apague: es lo único caliente que tenemos.';
  if (t === 'Driftwood') return 'Un tronco. Acá no crece ninguno: lo trajo el mar.';
  if (!j && b.ice?._iglu > 6) return 'Tanta nieve, y tan dura... Algo se tiene que poder hacer.';
  return '';
}
export const iceKnowText = (w, e) => {
  const I = w.get(e, 'Brain')?.ice; if (!I) return '';
  return [I.iglu && 'Aprendió a levantar un iglú.', I.foca && 'Aprendió a cazar focas arrastrándose por el hielo.', I.lampara && 'Aprendió a cuidar la lámpara de grasa.', I.bote && 'Aprendió a armar y a llevar el bote de cuero.'].filter(Boolean).join(' ');
};
export const layBlock = (w, e, who) => { const st = w.get(e, 'Structure'); st.blocks++; if (!st.by.includes(who)) st.by.push(who); return st.blocks >= BLOCKS; };
