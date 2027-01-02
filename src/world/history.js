// El historial del mundo: lo que pasó, con su fecha, mientras haya mundo. Solo mira y anota: no cambia nada de lo que hacen los seres.
//
// Vive en stats.annals (se guarda con la partida) y no en un pueblo: si un pueblo desaparece, lo que vivió queda escrito.
//   list   lo que pasó, en orden: { t: paso, k: clase, text, big: 1 si fue grande, who: pueblo, x, y: dónde, sp: especie, r: 1 si no se sabe la hora, ic: su dibujo }
//   years  cómo le fue a cada año: { nº: { b, d: personas que nacieron y murieron, p, a: personas y animales al terminar } }
//   seen, bred, gone, top, born, died: lo que hace falta para no contar dos veces lo mismo
//
// De dónde sale: de las noticias que ya da cada sistema (note, en main.js, y el diario de cada pueblo), y de lo que se ve al mirar el mundo
// cada tanto: quién nació, quién murió y de qué, qué especies faltan o volvieron, y cuánta gente hay.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { YEAR, yearOf } from '../core/calendar.js?v=948';
import { allVillages, factionOf } from './kingdoms.js';
import { heads, howText, titleOf } from './farewell.js';
import { nameOf } from './family.js';

export const SCAN = 10;                                                   // cada cuántos pasos se leen los diarios y se mira a la gente
const SMALL_MAX = 1500;                                                   // los sucesos chicos más viejos se olvidan; los grandes, nunca
// Lo que cambia la historia del mundo. Lo demás queda como suceso chico.
const BIG = [
  ['reinos', /un reino aparte|un pueblo nuevo del|Lejos de acá nace otro reino|La vida humana llegó|^¡Rebelión!|le declaró la guerra|fue a la guerra|están en guerra|firmaron la paz|firmaron una alianza|rompieron su alianza|se rindió: vuelve|perdió la guerra|^Revuelta: |se coronó|^Ya no queda nadie en|la capital del reino pasa|^Declaraste la guerra|^Firmaste la paz/],
  ['gente', /^Hazaña: |^Brote de gripe|^La peste|^La enfermedad zombie|zombies? se|se convirtió en zombie$|volvió de la muerte$/],
  ['mundo', /^¡Erupción|prendió fuego|^El fuego destruyó|^La lava sepultó|^El tornado volteó|^El terremoto pasó|^La gran ola|quedó radiactiva|^Un meteorito|^La lluvia de meteoritos|^El meteorito|^La balanza/],
];
// Lo de todos los días de un pueblo: metas, charlas y órdenes que todavía no son un hecho. No entra en la historia.
const NOISE = /^Meta "|la podés ayudar con la Mano|se propuso una meta|abandonó la meta|^(El líder|El consejo|La asamblea) ordenó|no encuentra de dónde sacar|^No había nada que la aldea|^No alcanzó lo que sobraba|duermen? sin techo|pasan? frío: no hay leña|^Se juntaron|se calmó después de su crisis|tuvo una crisis nerviosa|mira con ganas la tierra|que queda cerca es de|^Dejaron sin hacer|espantó a|^Llegó un mercader|^Empezó a llover|^La tormenta terminó|calculó|aprendió|^Desbloqueado|^Nace el Reino|dio la alerta|gobierna .* en nombre/;
const REALM = /guerra|paz|alianza|reino|\brey\b|reina|corona|gobern|\bpueblo\b|votaron|eligieron el consejo|el mando|revuelta|ayuntamiento|castillo|muralla|empalizada|frontera|atacar|soldado|cuartel|echó|en tierra de|ahora es de/;
const LAND = /lluvi|tormenta|rayo|incendio|fuego|volc|lava|Se secó|Volvió el agua|terremoto|tornado|gran ola|radiactiv|meteor|bomba|explot|cayó|El .* retumba|en ruinas/i;
const GOD = /contó que hay una? dios/;                                      // lo que cree alguien es cosa de la gente, aunque sea el dios de la lluvia
const FIRE = /fuego|rayo|chispa/;
// Son una etapa de otro (o gente, que se cuenta aparte): que un día no haya ninguno no quiere decir que la especie se perdió.
const STAGE = new Set(['human', 'fry', 'roe', 'plankton', 'nymph', 'maggot', 'wriggler', 'caterpillar', 'isoca', 'hives', 'anthills']);
const SWARM = new Set(['krill', 'clam', 'urchin', 'coral', 'fish', 'seapez', 'swallow']);   // crían de a cientos, o vienen y se van con el año: su primera cría no es noticia
const CROWDS = [10, 25, 50, 100, 200, 400];
const DIED = { hambre: 'de hambre', sed: 'de sed', frío: 'de frío', calor: 'de calor', vejez: 'de viejo', corazón: 'del corazón', pulmones: 'de los pulmones', branquias: 'de las branquias', panza: 'de la panza', riñones: 'de los riñones', edad: 'de viejo', fuego: 'en el fuego', explosión: 'en una explosión', terremoto: 'en el terremoto', ola: 'en la gran ola', peste: 'de peste', mutágeno: 'por el Mutágeno', zombie: 'convertido en zombie', pelea: 'después de una pelea', asesinato: 'a manos de otra persona' };

let alert = null;                                                         // el último suceso grande que todavía no miró nadie (main.js decide si frena)
export const takeAlert = () => { const a = alert; alert = null; return a; };
const people = new WeakMap();                                             // mundo → los que se sabe que están vivos

export function annalsOf(stats) { return stats.annals ??= { list: [], years: {}, seen: {}, gone: {}, bred: {}, top: 0, born: 0, died: 0 }; }

function add(A, e, quiet = false) {
  for (let i = A.list.length - 1, n = 0; i >= 0 && n < 60; i--, n++) if (A.list[i].text === e.text && Math.floor(A.list[i].t / TPD) === Math.floor(e.t / TPD)) return null;   // la misma noticia les llega a dos pueblos
  A.list.push(e); A.n = (A.n ?? 0) + 1;
  if (e.big) { A.bigs = (A.bigs ?? 0) + 1; if (!quiet) alert = e; }
  if (A.list.length > SMALL_MAX + (A.bigs ?? 0) + 100) {
    let drop = A.list.length - SMALL_MAX - (A.bigs ?? 0);
    A.list = A.list.filter(o => o.big || drop-- <= 0); A.cut = 1;
  }
  return e;
}
const kindOf = (text, town) => { for (const [k, re] of BIG) if (re.test(text)) return [k, 1]; return [GOD.test(text) ? 'gente' : LAND.test(text) ? 'mundo' : town ? (REALM.test(text) ? 'reinos' : 'gente') : 'animales', 0]; };
// Dónde está pasando: el volcán que hizo erupción o la primera casilla que arde.
function placeOf(grid, text) {
  const v = /rupción|lava/.test(text) && (grid.volcanoes ?? []).find(o => o.state === 'erupting');
  if (v) return { x: v.x, y: v.y };
  const i = FIRE.test(text) && grid.fire ? grid.fire.findIndex(f => f > 0) : -1;
  return i >= 0 ? { x: i % grid.w, y: Math.floor(i / grid.w) } : null;
}

// Una noticia del mundo cuando todavía no hay ningún pueblo que la anote en su diario.
export function noteDown(A, grid, text, tick) {
  if (NOISE.test(text)) return;
  const [k, big] = kindOf(text, false);
  add(A, { t: tick, k, text, ...(big ? { big, ...placeOf(grid, text) } : {}) });
}

// Lo nuevo en el diario de cada pueblo. Cada renglón leído queda marcado (h), que el diario pierde los más viejos.
function readLogs(A, root, grid, tick, quiet) {
  const towns = allVillages(root), today = Math.floor(tick / TPD) + 1;
  for (const v of towns) {
    const log = v.log ?? []; let i = log.length;
    while (i > 0 && !log[i - 1].h) i--;
    for (; i < log.length; i++) {
      const n = log[i]; n.h = 1;
      if (NOISE.test(n.text)) continue;
      const [k, big] = kindOf(n.text, !n.w), who = !n.w && towns.length > 1 && !n.text.includes(factionOf(v).name) ? factionOf(v).name : null;   // w: es del mundo (el tiempo, los animales) y no de este pueblo
      const at = big && k === 'mundo' ? placeOf(grid, n.text) : null, c = at ? [at.x, at.y] : n.w ? null : v.center;
      add(A, { t: n.day === today ? tick : Math.max(0, (n.day - 1) * TPD), k, text: n.text, ...(big ? { big } : {}), ...(who ? { who } : {}), ...(c ? { x: Math.round(c[0]), y: Math.round(c[1]) } : {}), ...(n.day === today ? {} : { r: 1 }) }, quiet);
    }
  }
}

// Quién nació y quién murió desde la última vez que se miró.
function watchPeople(A, w, tick, kin) {
  const named = o => { const n = nameOf(w, o); return n === '?' ? kin?.[o]?.n ?? n : n; };   // el que murió antes de que naciera su hijo: su nombre quedó en el árbol genealógico
  const known = people.get(w), now = new Set(w.query('Person', 'Health'));
  if (!known) { people.set(w, now); return; }
  const at = e => { const p = w.get(e, 'Position'); return p ? { x: Math.floor(p.x), y: Math.floor(p.y) } : null; };
  for (const e of now) {
    if (known.has(e)) continue;
    const f = w.get(e, 'Family'), F = w.get(e, 'Sex')?.sex === 'F';
    if (f?.mother == null) continue;                                      // no nació: lo trajo quien juega
    const mom = named(f.mother), dad = f.father != null ? named(f.father) : '?', name = nameOf(w, e), kin = dad !== '?' ? `${mom} y ${dad}` : mom, first = !A.born; A.born++;
    add(A, { t: tick, k: 'gente', text: first ? (F ? `Nació el primer bebé del mundo: ${name}, hija de ${kin}` : `Nació el primer bebé del mundo: ${name}, hijo de ${kin}`) : F ? `Nació ${name}, hija de ${kin}` : `Nació ${name}, hijo de ${kin}`, ...(first ? { big: 1 } : {}), ...at(e), ic: 'heart' });
  }
  const gone = [...known].filter(e => !now.has(e));
  for (const e of gone) {
    const c = w.get(e, 'Carcass'), W = c?.who; A.died++;
    if (!W) continue;                                                     // se hizo luz con la balanza, que ya da su propia noticia
    const how = (DIED[c.cause] ?? howText(c.cause, W.fem)).replace('viejo', W.fem ? 'vieja' : 'viejo'), name = `${titleOf(W)}${W.name}${W.fame ? `, ${W.fame}` : ''}`;
    add(A, { t: tick, k: 'gente', text: how === 'murió' ? `Murió ${name}` : `Murió ${name}: ${how}`, ...(heads(W) || W.fame || (!now.size && e === gone.at(-1)) ? { big: 1 } : {}), ...at(e), ic: 'life' });
  }
  people.set(w, now);
  const top = CROWDS.filter(n => now.size >= n).at(-1) ?? 0;
  if (top > A.top) { A.top = top; add(A, { t: tick, k: 'gente', text: `Ya viven ${top} personas en el mundo`, big: 1, ic: 'pals' }); }
}

// Lee los diarios y mira a la gente. Va en cada paso de la simulación: solo trabaja cada SCAN.
export function historySystem(stats, w, grid, root, tick) {
  if (tick % SCAN) return;
  const A = annalsOf(stats);
  if (root) readLogs(A, root, grid, tick, false);
  watchPeople(A, w, tick, stats.kin?.p);
}

// Cada cuarto de día, con el recuento de todos los seres (row, el mismo del gráfico). names: [id, nombre en plural]; tiny: los insectos y otros
// chiquitos, que van y vienen. alive(id): si queda alguno aunque no esté en el mapa (las aves que migraron).
export function countSpecies(stats, row, tick, { names, tiny, alive, animals }) {
  const A = annalsOf(stats), start = !Object.keys(A.seen).length;
  for (const [k, name] of names) {
    if (STAGE.has(k)) continue;
    const n = row[k] ?? 0, big = tiny.has(k) ? {} : { big: 1 };
    if (n > 0) {
      if (!A.seen[k]) { A.seen[k] = 1; if (!start && !tiny.has(k)) add(A, { t: tick, k: 'animales', text: `Llegan al mundo: ${name}`, sp: k }); }
      else if (A.gone[k] >= 2) add(A, { t: tick, k: 'animales', text: `Vuelve a haber ${name}`, sp: k });
      delete A.gone[k];
    } else if (A.seen[k] && !alive(k)) {
      A.gone[k] = Math.min(9, (A.gone[k] ?? 0) + 1);                       // dos veces seguidas sin ninguno: ahí se da por perdida
      if (A.gone[k] === 2) add(A, { t: tick, k: 'animales', text: `Ya no quedan ${name}`, sp: k, ...big });
    }
    if (!tiny.has(k) && !SWARM.has(k) && stats.births[k] > 0 && !A.bred[k]) { A.bred[k] = 1; if (!A.late) add(A, { t: tick, k: 'animales', text: `Primeras crías: ${name}`, sp: k }); }
  }
  A.late = 0;
  if (tick % YEAR === 0 && tick) {                                        // terminó un año: cómo le fue
    const y = yearOf(tick), b0 = A.sumB ?? 0, d0 = A.sumD ?? 0;
    A.years[y] = { b: A.born - b0, d: A.died - d0, p: row.human ?? 0, a: animals };
    A.sumB = A.born; A.sumD = A.died;
  }
}

// Al empezar un mundo o abrir una partida. Las de antes de que hubiera historial traen la crónica de sus reinos: de ahí sale lo que ya pasó.
export function openHistory(stats, w, grid, root, tick) {
  const A = annalsOf(stats); alert = null;
  people.set(w, new Set(w.query('Person', 'Health')));
  const old = [...(grid.lore ?? []), ...(root?.chronicle ?? [])];
  if (old.length || (tick > TPD && !A.list.length && !A.n)) {
    for (const n of old) { const [k, big] = kindOf(n.text, true); add(A, { t: Math.max(0, (n.day - 1) * TPD), k, text: n.text, r: 1, ...(big ? { big } : {}), ...(n.who && !n.text.includes(n.who) ? { who: n.who } : {}) }, true); }
    if (root) for (const v of allVillages(root)) for (const n of v.log ?? []) n.h = 1;
    A.top = CROWDS.filter(n => people.get(w).size >= n).at(-1) ?? 0;
    A.born ||= stats.births.human ?? 0; A.sumB ??= A.born; A.late = 1;     // lo que nació antes ya es viejo: no es noticia de hoy
    A.list.sort((a, b) => a.t - b.t);
  }
  grid.lore = null; if (root) delete root.chronicle;
}
