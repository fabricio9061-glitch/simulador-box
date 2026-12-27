// Los logros: qué hay que hacer para ganar cada uno y cuáles ya se ganaron. Son de quien juega, no de un mundo: se guardan aparte
// (localStorage) y no se pierden al borrar un mundo. No regalan nada ni cambian la simulación: solo cuentan lo que pasó.
//
// Regla del juego: nada de mentira. Cada logro mira el mundo de verdad (nacimientos, muertes, casas, oficios) y se escribe con lo mismo
// que muestra el Resumen. Los `id` no se cambian: son los que después se cargan en Steam.
//
// test(f) recibe los hechos del mundo (world/feats.js) y contesta sí o no, o un número si el logro lleva cuenta (`goal`).
const YEAR = 24;                                                        // días que dura un año
export const GROUPS = [['wild', 'Vida salvaje'], ['people', 'La gente'], ['realm', 'Pueblo y reino'], ['god', 'Tu mano'], ['secret', 'Secretos']];
// tier: 1 bronce, 2 plata, 3 oro.
export const LIST = [
  { id: 'cria', group: 'wild', tier: 1, name: 'Nueva vida', text: 'Que nazca la primera cría de un animal', test: f => f.born > 0 },
  { id: 'crias', group: 'wild', tier: 2, name: 'Isla llena', text: 'Que nazcan 500 crías en un mismo mundo', goal: 500, test: f => f.born },
  { id: 'caceria', group: 'wild', tier: 1, name: 'Ley de la selva', text: 'Que los animales cacen 300 presas en un mismo mundo', goal: 300, test: f => f.hunted },
  { id: 'viejo', group: 'wild', tier: 1, name: 'Una vida entera', text: 'Que un animal llegue a morir de viejo', test: f => f.oldAge > 0 },
  { id: 'osera', group: 'wild', tier: 1, name: 'Casa propia', text: 'Que un oso termine de cavar su osera', test: f => f.eth.oseraLista > 0 },
  { id: 'nuez', group: 'wild', tier: 2, name: 'El inventor', text: 'Que un mono descubra solo cómo partir una nuez', test: f => f.eth.inventaNuez > 0 },
  { id: 'cerdoli', group: 'wild', tier: 2, name: 'Ni cerdo ni jabalí', text: 'Que un jabalí y un cerdo tengan cría: el cerdolí', test: f => f.eth.cruza > 0 },
  { id: 'ballenita', group: 'wild', tier: 2, name: 'La más grande', text: 'Que nazca una ballena', test: f => f.births.whale > 0 },
  { id: 'duelo', group: 'wild', tier: 3, name: 'Duelo en la orilla', text: 'Que un jaguar cace un cocodrilo', test: f => f.deathsOf.caiman?.jaguar > 0 },
  { id: 'anio', group: 'wild', tier: 1, name: 'Un año entero', text: `Que un mundo cumpla un año (${YEAR} días)`, goal: YEAR, test: f => f.days },
  { id: 'cinco', group: 'wild', tier: 3, name: 'Paciencia', text: 'Que un mundo cumpla 5 años', goal: YEAR * 5, test: f => f.days },
  { id: 'todas', group: 'wild', tier: 3, name: 'No falta nadie', text: 'Tener vivas todas las especies después de un año', test: f => f.days >= YEAR && f.missing === 0 },

  { id: 'persona', group: 'people', tier: 1, name: 'El primero', text: 'Poné un aldeano en el mundo', test: f => f.did.persona > 0 },
  { id: 'fogata', group: 'people', tier: 1, name: 'Fuego', text: 'Que los aldeanos enciendan su primera fogata', test: f => f.wildStart && f.towns.some(v => f.built(v.storage)?.kind === 'camp') },
  { id: 'techo', group: 'people', tier: 1, name: 'Un techo', text: 'Que los aldeanos levanten su primera choza', test: f => f.wildStart && f.towns.some(v => v.huts?.some(h => f.built(h))) },
  { id: 'hijo', group: 'people', tier: 1, name: 'Nacido acá', text: 'Que nazca el primer hijo de un aldeano', test: f => f.births.human > 0 },
  { id: 'nieto', group: 'people', tier: 2, name: 'Tres generaciones', text: 'Que nazca un nieto', test: f => f.grandchild },
  { id: 'rebano', group: 'people', tier: 1, name: 'Buen pastor', text: 'Que la gente críe 10 animales en sus corrales', goal: 10, test: f => f.livestock },
  { id: 'oficio', group: 'people', tier: 1, name: 'Manos expertas', text: 'Que alguien llegue a ser experto en su oficio', test: f => f.expert },
  { id: 'suenos', group: 'people', tier: 2, name: 'Sueños cumplidos', text: 'Que los aldeanos vivos hayan cumplido 10 sueños', goal: 10, test: f => f.dreams },
  { id: 'invierno', group: 'people', tier: 2, name: 'Gente de la nieve', text: 'Que un pueblo de 5 personas pase 6 días en la tierra nevada sin que nadie muera de hambre ni de frío', test: f => f.goodWinter },

  { id: 'veinte', group: 'realm', tier: 1, name: 'Pueblo chico', text: 'Llegar a 20 habitantes', goal: 20, test: f => f.people },
  { id: 'sesenta', group: 'realm', tier: 3, name: 'Pueblo grande', text: 'Llegar a 60 habitantes', goal: 60, test: f => f.people },
  { id: 'castillo', group: 'realm', tier: 2, name: 'Del campamento al castillo', text: 'Que un pueblo levante su ayuntamiento', test: f => f.towns.some(v => f.built(v.storage)?.hall) },
  { id: 'muralla', group: 'realm', tier: 3, name: 'De piedra', text: 'Que un pueblo termine su muralla de piedra', test: f => f.towns.some(v => f.walled(v)) },
  { id: 'talleres', group: 'realm', tier: 2, name: 'De todo un poco', text: 'Tener molino, herrería, colmenar, taberna y plaza en un mismo pueblo', goal: 5, test: f => Math.max(0, ...f.towns.map(v => ['mill', 'smithy', 'apiary', 'tavern', 'plaza'].filter(k => f.built(v[k])).length)) },
  { id: 'obsidiana', group: 'realm', tier: 2, name: 'Vidrio de fuego', text: 'Que los aldeanos guarden obsidiana, la roca que deja la lava', test: f => f.towns.some(v => f.stored(v, 'obsidian') > 0) },
  { id: 'puerto', group: 'realm', tier: 2, name: 'A la mar', text: 'Que un pueblo tenga su primer barco', test: f => f.boats > 0 },
  { id: 'corona', group: 'realm', tier: 2, name: 'Nace un reino', text: 'Que la capital corone a su rey o a su reina', test: f => f.kings.length > 0 },
  { id: 'heredero', group: 'realm', tier: 3, name: 'Larga vida', text: 'Que la corona pase a quien hereda', test: f => f.newKing },
  { id: 'pueblos', group: 'realm', tier: 2, name: 'Tierra de tres pueblos', text: 'Que vivan 3 pueblos en el mismo mundo, con 5 personas cada uno', goal: 3, test: f => f.towns.filter(v => f.peopleOf(v) >= 5).length },

  { id: 'volcan', group: 'god', tier: 1, name: 'Furia', text: 'Hacé entrar en erupción un volcán', test: f => f.did.erupcion > 0 },
  { id: 'tierra', group: 'god', tier: 1, name: 'Tierra nueva', text: 'Sacá del agua 300 casillas de tierra', goal: 300, test: f => f.did.tierra ?? 0 },
  { id: 'arca', group: 'god', tier: 2, name: 'El arca', text: 'Soltá con tu mano 25 seres distintos', goal: 25, test: f => f.freed },
  { id: 'cero', group: 'god', tier: 2, name: 'De la nada', text: 'Llegar a 20 habitantes en un mundo que empezó desde cero', goal: 20, test: f => (f.start === 'zero' ? f.people : 0) },

  { id: 'varado', group: 'secret', tier: 1, name: 'Fuera del agua', text: 'Un tiburón, una ballena o una orca quedó fuera del agua', test: f => f.beached },
  { id: 'actor', group: 'secret', tier: 1, name: 'Gran actuación', text: 'Una pata se hizo la herida y un zorro le creyó', test: f => f.eth.zorroEnganado > 0 },
  { id: 'panal', group: 'secret', tier: 1, name: 'No se toca', text: 'Las abejas mataron a quien molestó su panal', test: f => f.stung },
  { id: 'nadar', group: 'secret', tier: 2, name: 'Mal día para nadar', text: 'Un tiburón cazó a un animal de tierra', test: f => f.sharkOnLand },
  { id: 'cueva', group: 'secret', tier: 1, name: 'Esta cueva es mía', text: 'Dos osos se desafiaron por la misma cueva', test: f => f.eth.cuevaDesafio > 0 },
  { id: 'rayo', group: 'secret', tier: 1, name: 'Del cielo', text: 'Un rayo prendió fuego el bosque', test: f => f.did.rayo > 0 },
];
const BY_ID = Object.fromEntries(LIST.map(a => [a.id, a]));

// ---- lo ganado ----
const KEY = 'simuladorbox.logros';
// got: { id: { at, world, day } }; best: la mejor cuenta de los que llevan número; did: lo que hizo quien juega; freed: qué soltó.
export const state = { got: {}, best: {}, did: {}, freed: [] };
const plain = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(o) {                                                      // suma, nunca saca: puede haber otra pestaña abierta con lo suyo
  if (!plain(o)) return;
  for (const [id, g] of Object.entries(plain(o.got) ? o.got : {})) if (BY_ID[id] && plain(g)) state.got[id] ??= { at: String(g.at ?? ''), world: String(g.world ?? ''), day: +g.day || 1 };
  for (const k of ['best', 'did']) for (const [id, n] of Object.entries(plain(o[k]) ? o[k] : {})) if (Number.isFinite(n)) state[k][id] = Math.max(state[k][id] ?? 0, n);
  if (Array.isArray(o.freed)) state.freed = [...new Set([...state.freed, ...o.freed.filter(k => typeof k === 'string')])];
}
const read = () => { try { merge(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch {} };
let dirty = false;
export function flush() {
  if (!dirty) return;
  read(); dirty = false;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
read();

export const has = id => !!state.got[id];
export const total = LIST.length;
export const count = () => LIST.filter(a => has(a.id)).length;
export const progress = a => Math.min(a.goal ?? 1, Math.floor(state.best[a.id] ?? 0));
// Lo que hace quien juega: 'persona', 'erupcion', 'tierra' (con cuántas casillas). Y 'rayo', que se ve en un instante y no queda anotado en el mundo.
export function did(what, n = 1) { if (n > 0) { state.did[what] = (state.did[what] ?? 0) + n; dirty = true; } }
export function freed(id) { if (!state.freed.includes(id)) { state.freed.push(id); dirty = true; } }

// Una cuenta nueva: guarda la mejor y dice si con esto se gana.
export function win(a, value, world, day) {
  if (a.goal && value > (state.best[a.id] ?? 0)) { state.best[a.id] = value; dirty = true; }
  if (!(a.goal ? value >= a.goal : value)) return false;
  state.got[a.id] = { at: new Date().toISOString(), world, day }; dirty = true;
  return true;
}
