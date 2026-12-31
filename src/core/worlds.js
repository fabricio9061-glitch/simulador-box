// Los mundos guardados: en el navegador (IndexedDB) o, en el programa de Windows, en archivos (escritorio/partidas.cjs). Cada mundo tiene su propio lugar, con hasta dos copias: la
// automática (`auto`) y la que se guarda a mano (`manual`, para poder volver a ese momento). Antes iban en localStorage,
// que tiene 5 MB para todo: con dos copias de un mundo crecido ya no entraba y el guardado fallaba sin avisar.
import { TICKS_PER_DAY } from './time.js';
import { KEYS, fetchSaved, toText } from './save.js?v=766';

const RESCUE = 'simuladorbox.rescate';                                 // copia de último momento, al cerrar la página
const cache = new Map();                                               // fichas: { id, name, seed, size, start, auto, manual }
const disk = window.escritorio?.partidas;                                // solo en el programa de Windows
let db = null;

const done = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
const NAMES = ['Ceibo', 'Coral', 'Niebla', 'Laurel', 'Ámbar', 'Tormenta', 'Cardo', 'Arena', 'Luna', 'Sauce', 'Cuervo', 'Brisa', 'Musgo', 'Faro', 'Trueno', 'Miel', 'Espina', 'Rocío', 'Bruma', 'Halcón', 'Jade', 'Roble', 'Marea', 'Ceniza'];
export const nameFor = seed => 'Isla ' + NAMES[Math.abs(Math.floor(seed) || 0) % NAMES.length];
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const newest = w => (!w.manual || (w.auto && w.auto.savedAt >= w.manual.savedAt) ? 'auto' : 'manual');
export const list = () => [...cache.values()].filter(w => w.auto || w.manual).sort((a, b) => (b[newest(b)].savedAt > a[newest(a)].savedAt ? 1 : -1));
export const get = id => cache.get(id);

export async function open() {
  if (disk) { for (const w of await disk.lista()) cache.set(w.id, w); return; }
  const req = indexedDB.open('simuladorbox', 1);
  req.onupgradeneeded = () => { req.result.createObjectStore('worlds', { keyPath: 'id' }); req.result.createObjectStore('data'); };
  db = await done(req);
  for (const w of await done(db.transaction('worlds').objectStore('worlds').getAll())) cache.set(w.id, w);
  await moveOld();
  await takeRescue();
}

function write(w, kind, json) {
  if (disk) return disk.guardar(w, kind, json).then(() => { cache.set(w.id, w); return true; }, () => false);
  if (!db) return Promise.resolve(false);
  return new Promise(ok => {
    try {
      const t = db.transaction(['worlds', 'data'], 'readwrite');
      t.objectStore('data').put(json, `${w.id}:${kind}`); t.objectStore('worlds').put(w);
      t.oncomplete = () => { cache.set(w.id, w); ok(true); };
      t.onabort = t.onerror = () => ok(false);                         // sin espacio: queda la copia anterior
      t.commit?.();
    } catch { ok(false); }
  });
}
const card = (data, info) => {
  const p = data.params, w = cache.get(p.id) ?? { id: p.id };
  return { ...w, name: p.name, seed: p.seed, size: p.size, start: p.start, ...info };
};
// info = { day, people, animals, thumb }: lo que muestra la lista sin tener que abrir la partida.
// closing: además deja una copia al instante, por si la página se cierra antes de que termine de escribir.
export function save(kind, data, info, closing = false) {
  const w = card(data, { [kind]: { ...info, savedAt: data.savedAt } }), json = toText(data);
  if (closing && !disk) try { localStorage.setItem(RESCUE, JSON.stringify({ w: { ...w, auto: { ...w.auto, thumb: null } }, savedAt: data.savedAt, data: json })); } catch {}
  return write(w, kind, json);
}
export async function load(id, kind) {
  const json = disk ? await disk.leer(id, kind) : await done(db.transaction('data').objectStore('data').get(`${id}:${kind}`));
  if (!json) throw new Error('no está guardada en este navegador');
  return JSON.parse(json);
}
export function remove(id) {
  if (disk) return disk.borrar(id).then(() => { cache.delete(id); return true; }, () => false);
  return new Promise(ok => {
    const t = db.transaction(['worlds', 'data'], 'readwrite');
    t.objectStore('worlds').delete(id);
    for (const k of ['auto', 'manual']) t.objectStore('data').delete(`${id}:${k}`);
    t.oncomplete = () => { cache.delete(id); ok(true); }; t.onabort = t.onerror = () => ok(false);
  });
}
export function rename(id, name) {
  const w = cache.get(id); if (!w) return;
  w.name = name;
  if (disk) { disk.ficha(w).catch(() => {}); return; }
  try { db.transaction('worlds', 'readwrite').objectStore('worlds').put(w); } catch {}
}

// Partidas de antes de la v230: pasan a ser mundos. Lo viejo se borra solo cuando ya quedó escrito en el lugar nuevo.
async function moveOld() {
  const same = {};
  for (const [kind, key] of Object.entries(KEYS)) {
    const data = fetchSaved(key);
    if (!data?.params) continue;
    const p = data.params, twin = `${p.seed}/${p.size}/${p.shape}`;
    p.id = same[twin] ??= p.id ?? newId(); p.name ??= nameFor(p.seed);
    const w = card(data, { [kind]: { day: Math.floor(data.tick / TICKS_PER_DAY) + 1, savedAt: data.savedAt ?? new Date().toISOString() } });
    if (await write(w, kind, JSON.stringify(data))) try { localStorage.removeItem(key); } catch {}
  }
}
async function takeRescue() {
  try {
    const r = JSON.parse(localStorage.getItem(RESCUE) ?? 'null');
    if (!r) return;
    const have = cache.get(r.w.id);
    if ((have?.auto?.savedAt ?? '') < r.savedAt && !(await write({ ...have, ...r.w, manual: have?.manual ?? r.w.manual, auto: { ...r.w.auto, thumb: have?.auto?.thumb ?? null } }, 'auto', r.data))) return;
    localStorage.removeItem(RESCUE);
  } catch {}
}
