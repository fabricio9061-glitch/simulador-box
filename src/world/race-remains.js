// Lo que queda de una construcción de otra raza. La ruina (world/ruins.js) guarda en `look` lo justo para volver a dibujarla rota; no lleva `folk` ni
// `alien`, así nada la toma por una en uso ni nadie la da por suya.
// Qué arde: lo de ramas, cueros y madera viva (orcos, neandertales, elfos). La piedra de los enanos y el vidrio de los aliens, no.
const KEYS = ['kind', 'of', 'folk', 'alien', 'level', 'deep', 'horde', 'grove', 'spire', 'pod', 'capsule', 'gate', 'totem', 'heart', 'hearth', 'parts', 'g', 'knots', 'depth'];
export const isRace = st => !!(st.folk || st.alien);
export const lookOf = st => { const L = {}; for (const k of KEYS) if (st[k] != null && st[k] !== false) L[k] = st[k]; return L; };
export const raceBurns = st => (st.folk === 'orc' || st.folk === 'neander' || st.folk === 'elf') && !st.loose && !layFlat(st);
const heart = st => !!(st.capsule || st.gate || st.totem || st.heart || st.hearth);
export const raceStore = st => isRace(st) && heart(st);                     // donde guardan: se quema parte de lo guardado, pero queda en pie
export const layFlat = L => L.kind === 'ring' || L.kind === 'glade' || L.of === 'ring' || L.of === 'glade';   // al ras del suelo: se camina por encima
// «una casa de piedra», «un toldo de cueros», para contarlo en un aviso.
export const female = name => /^(Gran fragua|Ciudad|Torre|[^\s]+as?(\s|$))/i.test(name);
export function anOf(st) {
  const n = st.name ?? 'edificio', many = /^[^\s]+[aeo]s(\s|$)/i.test(n), f = female(n); return `${many ? (f ? 'unas' : 'unos') : f ? 'una' : 'un'} ${n.charAt(0).toLowerCase()}${n.slice(1)}`;
}
