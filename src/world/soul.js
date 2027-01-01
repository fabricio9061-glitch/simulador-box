// Quién era el que murió, guardado con su cuerpo: su mente y sus recuerdos, su edad, lo que llevaba y quién era. Morir le saca todo eso
// (systems/death.js, critter-mind.js), pero no se pierde: queda en Carcass.soul y, si lo entierran, pasa a su tumba (farewell.js). Con eso
// el poder de revivir (world/revive.js) trae de vuelta al mismo, no a uno parecido.
// Es un módulo suelto y todo lo que guarda es texto y números, así que se guarda con la partida.
import { filled, plain as whole } from './being.js';
export const LOSES = ['Health', 'Needs', 'Brain', 'Age', 'Home', 'Inventory', 'Vital', 'Person', 'Soldier', 'Mood', 'Toll'];
// Lo que la mente tenía entre manos: no sirve al abrir una partida (core/save.js) ni al volver de la muerte. Los recuerdos quedan.
export const restBrain = b => ({ ...filled(b), job: null, nextThink: 0, asleep: false, hibernating: false, inDen: false, den: null, litter: 0, burrow: null, label: 'Pensando', inside: false, inTavern: false, hold: null, resting: false, borne: null, down: undefined, protect: null, ire: null, stand: null, retreat: null, call: null, rutFoe: null, duel: null, playWith: null, chatWith: null, aware: null, shook: null, near: null, alarm: null, curio: null, lodge: null, brawl: null, swing: null });
// Lo que hacía por su pueblo (la guerra, el recado, el viaje de comercio): se olvida al mutar, hacerse zombie o morir. Si vuelve días después, eso ya pasó. No va en restBrain: con esa se guarda la partida, y ahí todo sigue.
export const NO_ERRANDS = { march: null, envoy: null, trade: null, host: null, guest: null, succor: null, captive: undefined };

// Los animales grandes y la gente: se llama antes de sacarles los componentes.
export function soulOf(w, e, tick) {
  const p = w.get(e, 'Position'), has = {};
  for (const k of LOSES) { const d = w.get(e, k); if (d) has[k] = k === 'Brain' ? { ...restBrain(d), ...NO_ERRANDS, mad: undefined, zv: undefined, tox: undefined } : d; }
  const Z = w.get(e, 'Brain')?.mad; if (Z?.z) { Object.assign(has, Z.was?.has, Z.was?.human ? { Vital: undefined } : null); has.Brain.zimm = 1; if (!has.Vital) delete has.Vital; }   // murió zombie: el que vuelve es el de antes (world/zombie.js)
  return { e, at: tick, x: p.x, y: p.y, cause: has.Health?.cause ?? null, has };
}
// Lo que deja de tener el cuerpo cuando lo entierran: su especie, sus genes, su familia, a quién quería.
export function buriedSoul(w, dead) {
  const s = w.get(dead, 'Carcass')?.soul; if (!s) return null;
  const has = { ...s.has };
  for (const [k, m] of w.stores) if (k !== 'Position' && k !== 'Carcass' && k !== 'Critter' && m.has(dead)) has[k] = m.get(dead);
  return { ...s, has };
}

// Las criaturas chicas: ella misma, sin lo que estaba haciendo. Los que quería van por su número (refs).
const REFS = ['mom', 'lead', 'mate', 'mate2', 'bride'];
const DEEP = ['kr', 'calm', 'mem', 'vt', 'dom', 'rel', 'learn', 'pals', 'kith', 'drift', 'ways', 'folk', 'taste', 'omen', 'mut', 'reborn'];
const SKIP = new Set(['gone', 'aloft', 'bodied', 'wrath', 'flock', 'wash', 'cool', 'prey', 'preyE', 'last', 'skip', 'rx', 'ry', 'rz', 'ox', 'oy', 'oz', 'eggs', 'slot', 'look', 'scareAt', 'scareK', 'tow', 'ce']);
const plain = v => v === null || typeof v === 'string' || typeof v === 'boolean' || Number.isFinite(v);
export function critSoul(c, tick) {
  if (!c.mi) return null;
  const o = {}, refs = {};
  for (const [k, v] of Object.entries(whole(c))) {
    if (SKIP.has(k) || k[0] === '_') continue;
    if (REFS.includes(k)) { if (v?.e != null) refs[k] = v.e; continue; }
    if (DEEP.includes(k)) { if (v) o[k] = JSON.parse(JSON.stringify(v)); continue; }
    if (plain(v) || (Array.isArray(v) && v.every(n => typeof n === 'number'))) o[k] = v;
  }
  if (c.vt) o.vt = JSON.parse(JSON.stringify(c.vt));                       // (escondido: no sale al recorrerla)
  return { at: tick, x: c.x, y: c.y, cause: c._H?.cause ?? null, c: o, refs };
}
