// Quiénes viven en cada nido, colmena, cueva o madriguera (v457): lo mismo para todos, uno por uno y nunca con una fórmula.
// Cada función devuelve { n, inn, out, eggs, rows, who, guests }: cuántos viven, cuántos están adentro y cuántos afuera ahora, los huevos,
// here (si se dice «acá» en vez de «adentro»), los renglones para la ficha ([dibujo, quién, qué hace]) y, si se los puede elegir, cada uno (el número de un animal grande o la criatura).
// Solo lee. La sección la arma livesSec, en main.js: un nido nuevo se suma acá y sale igual que los demás.
import { onesOf } from './kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { residents } from './warren.js';
import { bearDen, insideDen } from './bear-den.js';
import { caveDen } from './bear-cave.js';
import { folkOf, moundFolk } from './termites.js';
import { ownerOf } from './spiders.js';
import { makerOf, inBed } from './beds.js';
import { ownerOfDen, inDen } from './octopus.js?v=904';
import { badIn, mudId, nestId, whyBad, WHY } from './egg-fate.js';

export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const live = (w, e) => e != null && w.has(e, 'Health') && w.has(e, 'Species');
const pack = (all, inn, rows, more = {}) => ({ n: all.length, inn, out: all.length - inn, eggs: 0, rows: rows.filter(Boolean), who: [], guests: [], ...more });

// ---- colonias: panal, hormiguero, termitero ----
const within = b => !!b.inside || (b.k === 'bee' && b.s === 'in');
function colony(home, tick, queenIs, jobs, idle) {
  const all = folkOf(home); if (!home._m) return null;                    // recién abierta: todavía no se armó
  const q = all.find(b => b.role === 'queen'), crew = all.filter(b => b !== q), inn = crew.filter(within), out = crew.filter(b => !within(b));
  const rows = [q ? ['crown', 'Reina', `${many(Math.max(0, Math.floor((tick - (q.born ?? tick)) / TPD)), 'día', 'días')}. ${queenIs}`] : null, inn.length ? ['home', `${many(inn.length, 'obrera', 'obreras')} adentro`, idle] : null];
  const left = new Set(out);
  for (const [icon, test, text] of jobs) { const l = [...left].filter(test); if (!l.length) continue; l.forEach(b => left.delete(b)); rows.push([icon, `${many(l.length, 'obrera', 'obreras')} afuera`, text]); }
  return pack(all, all.filter(within).length, rows);
}
export const hiveFolk = (h, tick) => colony(h, tick, 'No sale nunca: es la madre de todas', [['sword', b => b.s === 'angry', 'Defienden el panal'], ['flower', () => true, 'Van y vienen de las flores']], 'Esperan su turno para salir');
export const antFolk = (a, tick) => colony(a, tick, 'No sale nunca: es la madre de todas', [['sword', b => b.s === 'swarm', 'Defienden el hormiguero'], ['bread', b => b.carry || b.grub, 'Traen comida'], ['seed', () => true, 'Buscan comida']], 'Esperan su turno para salir');
export function termiteFolk(a) { const all = folkOf(a); return a._m ? pack(all, all.filter(b => b.inside).length, moundFolk(a)) : null; }

// ---- animales grandes: madrigueras y oseras ----
const isKid = (w, e) => lifeStage(w, e) === 'young';
function beasts(w, all, inside, words, notes = {}) {
  const inn = new Set(inside), split = l => { const a = l.filter(e => inn.has(e)).length, b = l.length - a; return [a ? `${a} adentro` : '', b ? `${b} afuera` : ''].filter(Boolean).join(' y '); };
  const kids = all.filter(e => isKid(w, e)), big = all.filter(e => !isKid(w, e));
  return pack(all, all.filter(e => inn.has(e)).length, [big.length ? ['pals', many(big.length, ...words.big), `${split(big)}${notes.big ?? ''}`] : null, kids.length ? ['heart', many(kids.length, ...words.kid), split(kids)] : null], { who: [...big, ...kids] });
}
// Cómo se llama a los de cada madriguera, uno y varios.
export const DIGGER = { rabbit: ['conejo', 'conejos'], mouse: ['ratón', 'ratones'], fox: ['zorro', 'zorros'], meerkat: ['suricata', 'suricatas'], otter: ['nutria', 'nutrias'], aardvark: ['cerdo hormiguero', 'cerdos hormigueros'], ratel: ['tejón de la miel', 'tejones de la miel'] };
const GROWN = ['grande', 'grandes'], KID = { fox: ['cachorro', 'cachorros'] };
export function burrowFolk(w, o, tick) {
  const R = residents(w, o.id, tick), sp = o.sp ?? 'rabbit', same = e => live(w, e) && w.get(e, 'Species').id === sp;
  const all = [...new Set([o.owner, ...R.home, ...R.kits, ...R.inside])].filter(same), inside = R.inside.filter(e => live(w, e));
  return { ...beasts(w, all, inside, { big: GROWN, kid: KID[sp] ?? ['cría', 'crías'] }), guests: inside.filter(e => !same(e)) };
}
export function bearFolk(w, grid, o) {
  if (!o) return pack([], 0, []);
  const inside = insideDen(w, o.id), all = new Set(live(w, o.owner) ? [o.owner] : []);
  for (const e of inside) if (live(w, e)) all.add(e);
  for (const e of w.query('Brain', 'Species', 'Health')) if (w.get(e, 'Species').id === 'bear' && bearDen(w, grid, e) === o) all.add(e);
  return beasts(w, [...all], inside, { big: ['oso grande', 'osos grandes'], kid: ['osezno', 'oseznos'] });
}
// La cueva: los murciélagos del techo y, si la eligió uno, el oso con sus crías.
export function caveFolk(w, grid, k) {
  const bats = onesOf(grid, 'bat').filter(c => c.k === 'bat' && !c.gone && c.cave === k), up = bats.filter(c => c.s === 'roost' || c.s === 'hib').length, B = bearFolk(w, grid, caveDen(grid, k));
  const t = [up ? `${up} ${up === 1 ? 'colgado' : 'colgados'} del techo` : '', bats.length - up ? `${bats.length - up} afuera` : ''].filter(Boolean).join(' y ');
  return { ...B, n: B.n + bats.length, inn: B.inn + up, out: B.out + bats.length - up, bears: B.n, bats: bats.length, rows: [...B.rows, ...(bats.length ? [['wind', many(bats.length, 'murciélago', 'murciélagos'), t]] : [])] };
}

// ---- aves y pingüinos ----
// Un nido es { kind, home } (la casilla del árbol o de la roca), { kind: 'swallow', j } (el número en grid.swallowNests) o { kind: 'penguin', id }.
const nestAt = (grid, s) => (s.kind === 'swallow' ? grid.swallowNests?.[s.j] : s.kind === 'penguin' ? grid.critterState?.penguinNests?.find(n => n.id === s.id) : s.kind === 'bare' ? (grid.bareNests?.some(n => n.i === s.home) ? s : null) : s.home >= 0 ? s : null);
const belongs = (c, s) => c.k === s.kind && !c.gone && !c.away && !c.floater && (s.kind === 'swallow' ? c.nest === s.j : s.kind === 'penguin' ? c.nid === s.id : c.home === s.home);
// Los que no van a nacer, juntos los que se perdieron por lo mismo: 2 huevos podridos, y por qué.
const badRows = bad => { const by = new Map(); for (const b of bad) { const y = whyBad(b), q = by.get(y); if (q) q[1]++; else by.set(y, [b, 1]); } return [...by].map(([y, [b, n]]) => ['egg', `${many(n, 'huevo', 'huevos')} ${n > 1 && b.why !== 'dud' ? WHY[b.why][0] + 's' : WHY[b.why][0]}`, y]); };
const ALOFT = new Set(['fly', 'out', 'soar', 'dive', 'chase', 'hunt']);     // pasa por arriba: no está en el nido
export function nestFolk(grid, s) {
  const N = nestAt(grid, s); if (!N || N.gone) return null;
  if (s.kind === 'squirrel') return dreyFolk(grid, s);
  const all = (grid.critters ?? []).filter(c => belongs(c, s)), [x, y] = s.kind === 'swallow' || s.kind === 'penguin' ? [N.x, N.y] : [s.home % grid.w + 0.5, ((s.home / grid.w) | 0) + 0.5];
  const inNest = c => (c.young && (c.inNest || (c.nest === true) || c.s === 'nest')) || !!c.sit || (Math.hypot(c.x - x, c.y - y) < 0.9 && !ALOFT.has(c.s));
  const big = all.filter(c => !c.young), kids = all.filter(c => c.young), egg = N.eggs > 0 ? N.eggs : big.reduce((n, c) => n + (c.eggs?.n > 0 && (c.eggs.home == null || c.eggs.home === s.home) ? c.eggs.n : 0), 0);
  const bad = badIn(grid, s.kind === 'swallow' ? mudId(N) : s.kind === 'penguin' ? 'p' + s.id : nestId(s.kind, s.home));
  const split = l => { const a = l.filter(inNest).length, b = l.length - a; return [a ? `${a} acá` : '', b ? `${b} afuera` : ''].filter(Boolean).join(' y '); };
  return pack(all, all.filter(inNest).length, [big.length ? ['pals', many(big.length, 'adulto', 'adultos'), split(big)] : null, kids.length ? ['heart', many(kids.length, 'pichón', 'pichones'), split(kids)] : null, egg ? ['egg', many(egg, 'huevo', 'huevos'), 'Todavía sin nacer'] : null, ...badRows(bad)], { eggs: egg, lost: bad.length, who: [...big, ...kids], here: 'acá' });
}
// La bola de ramitas de la ardilla: la dueña (o el dueño) y las crías.
function dreyFolk(grid, s) {
  const all = onesOf(grid, 'squirrel').filter(c => belongs(c, s)), inn = c => c.s === 'drey' || c.s === 'pup', o = all.find(c => !c.mom), kids = all.filter(c => c.mom), k = kids.filter(inn).length; if (!o || !(o.drey > 0)) return null;
  return pack([o, ...kids], all.filter(inn).length, [['crown', o.sex === 'F' ? 'La dueña' : 'El dueño', inn(o) ? 'Está adentro' : 'Salió, y vuelve a dormir acá'], kids.length ? ['heart', many(kids.length, 'cría', 'crías'), k === kids.length ? 'Adentro' : 'Jugando por las ramas'] : null], { who: [o, ...kids], built: o.drey });
}
// Los nidos que hay en un árbol.
const TREE_BIRDS = ['squirrel', 'eagle', 'owl', 'heron', 'parrot', 'toucan'];
export function nestsInTree(grid, i) {
  const out = [];
  for (const kind of TREE_BIRDS) { const s = { kind, home: i }, F = nestFolk(grid, s); if (F && (F.n || F.eggs)) out.push({ s, F }); }
  (grid.swallowNests ?? []).forEach((n, j) => { if (n.gone || !n.built || n.on !== 'tree2' || Math.floor(n.y) * grid.w + Math.floor(n.x) !== i) return; const s = { kind: 'swallow', j }; out.push({ s, F: nestFolk(grid, s) }); });
  return out;
}

// ---- la tela de la araña ----
export function webFolk(grid, q) {
  const o = ownerOf(grid, q), kids = (grid.bugs ?? []).filter(b => b.k === 'spider' && b.s === 'ball' && !b.gone && b.by0 === q.y && Math.hypot(b.bx - q.x, b.bz - q.z) < q.r + 0.6 && b !== o), all = [...(o ? [o] : []), ...kids], eggs = q.sac?.n ?? 0;
  return pack(all, all.length, [o ? ['crown', o.sex === 'M' ? 'Araña macho' : 'Araña hembra', o.sex === 'M' ? 'El dueño de la tela' : 'La dueña de la tela'] : null, kids.length ? ['heart', many(kids.length, 'cría', 'crías'), 'Recién nacidas, todas juntas'] : null, eggs ? ['egg', many(eggs, 'huevo', 'huevos'), 'En la bolsa de seda'] : null], { eggs, who: o ? [o] : [], here: 'acá' });
}
// ---- la cueva del pulpo: vive uno solo ----
export function octoFolk(grid, d) {
  const o = ownerOfDen(grid, d), inn = o && inDen(o) ? 1 : 0;
  return pack(o ? [o] : [], inn, [o ? ['crown', o.young ? 'Pulpito' : o.sex === 'M' ? 'Pulpo macho' : 'Pulpo hembra', d.eggs ? 'Cuida sus huevos' : inn ? 'Está adentro' : 'Salió, y vuelve a su cueva'] : null, d.eggs ? ['egg', many(d.eggs, 'huevo', 'huevos'), 'Colgados del techo'] : null], { eggs: d.eggs, who: o ? [o] : [] });
}
// ---- los nidos de huevos que alguien cuida: la pata, la cocodrila, el pez macho ----
export function clutchFolk(parent, near, eggs, title) {
  return pack(parent ? [parent] : [], parent && near ? 1 : 0, [parent ? ['pals', title, near ? 'Está acá, con los huevos' : 'Salió, y vuelve al nido'] : null, ['egg', many(eggs, 'huevo', 'huevos'), 'Todavía sin nacer']], { eggs, who: parent ? [parent] : [], here: 'acá' });
}
// ---- los nidos y refugios del suelo (world/beds.js) ----
// De ramas o de pasto: quién lo armó y quiénes están acostados ahí ahora.
export function pileFolk(w, b) {
  const maker = makerOf(w, b), inside = inBed(w, b), all = [...new Set([...(maker != null ? [maker] : []), ...inside])];
  return { ...beasts(w, all, inside, { big: GROWN, kid: ['cría', 'crías'] }), maker, inside };
}
// La cueva o el refugio de uno solo: el dueño y, si tiene, las crías que duermen con él.
const IN_LAIR = { crab: c => c.s === 'hole' || c.s === 'hib', scorpion: c => c.s === 'hole', hedgehog: c => c.s === 'den' || c.s === 'pup', lizard: c => c.s === 'den' };
export function lairFolk(grid, b) {
  const o = b.o, inn = IN_LAIR[b.kind], f = o.sex === 'F', kids = onesOf(grid, o.k).filter(c => c.k === o.k && !c.gone && c.mom === o), kin = kids.filter(inn).length;
  return pack([o, ...kids], (inn(o) ? 1 : 0) + kin, [['crown', f ? 'La dueña' : 'El dueño', inn(o) ? 'Está adentro' : 'Salió, y vuelve a dormir acá'], kids.length ? ['heart', many(kids.length, 'cría', 'crías'), kin ? 'Duermen adentro' : 'Afuera, con la madre'] : null], { who: [o, ...kids] });
}
