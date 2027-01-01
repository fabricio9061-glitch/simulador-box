// Lo que lleva consigo cada criatura chica o insecto al guardar la partida: su plan, la suerte, cuánto cree en la voz,
// la idea que está pensando, el carácter prestado por un día y lo que sospecha de los demás.
// Los animales grandes y la gente no pasan por acá: su Brain se guarda entero.
// Además avisa cuando entra al mundo uno que ya traía algo: las abejas, hormigas y termitas que dormían adentro del nido, y las de un enjambre suelto,
// aparecen un rato después de abrir la partida, cuando las listas de marcados ya están armadas. Un sistema que lleve una lista así usa arrivals().
const PLAIN = ['luck', 'luckAt', 'luckSaves', 'luckSeen', 'luckNext', 'faith'];
const flat = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v == null || typeof v !== 'object'));
export function packCarried(c, o) {
  for (const k of PLAIN) if (c[k] != null) o[k] = c[k];
  // Su plan (ai/inner.js) puede seguir avanzando después de guardar. Copiamos los pasos, sin referencias al mundo.
  const p = c.plan, done = c.planDone;
  if (Number.isFinite(c.planAt)) o.planAt = c.planAt;
  if (p && Array.isArray(p.steps) && p.steps.every(s => typeof s === 'string') &&
      Number.isInteger(p.i) && p.i >= 0 && p.i < p.steps.length && typeof p.text === 'string' && Number.isFinite(p.until)) {
    o.plan = { steps: p.steps.slice(), i: p.i, text: p.text, on: !!p.on, until: p.until };
    if (Number.isFinite(p.at)) o.plan.at = p.at;
    if (Number.isFinite(p.base)) o.plan.base = p.base;
  }
  if (done && Number.isFinite(done.at) && typeof done.text === 'string') o.planDone = { at: done.at, text: done.text };
  if (c.sway) o.sway = [...c.sway];
  if (c.whispN) o.whispN = [...c.whispN];
  if (c.whisp) o.whisp = { ...c.whisp };
  if (c.ease) o.ease = { ...c.ease };
  if (c.mad) { const M = c.mad; o.mad = { at: M.at, until: M.until, style: M.style, n: M.n, hits: 0, foe: null, last: null, next: 0, over: M.over, ...(M.z || M.zed ? { z: M.z, zed: M.zed, rise: M.rise, end: M.end, chase: 0, ...(M.o ? { o: flat(M.o), trail: M.trail } : null) } : null) }; }   // fuera de sí (world/frenzy.js)
  if (c.zv) o.zv = { ...c.zv }; if (c.zimm) o.zimm = 1; if (c.zbit) o.zbit = { ...c.zbit }; if (c.tox) o.tox = { ...c.tox }; if (c.stain) o.stain = 1;                    // la infección zombie (zombie.js)
  if (c.omen) o.omen = JSON.parse(JSON.stringify(c.omen));
  return o;
}
const waiting = { luck: [], voice: [] };
export function carries(c) {                                             // desde adopt (critter-mind.js), al entrar al mundo
  if (c.luck) waiting.luck.push(c);
  if (c.whisp || c.sway || c.mad && !c.mad.z && !c.mad.zed || c.ease) waiting.voice.push(c);
}
// Los que entraron desde la última vez y siguen en este mundo.
export function arrivals(kind, w) {
  if (!waiting[kind].length) return waiting[kind];
  const l = waiting[kind].filter(c => w.get(c.e, 'Critter') === c); waiting[kind] = []; return l;
}
