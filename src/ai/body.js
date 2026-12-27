// El cuerpo muestra lo que piensa: lo que pasa adentro de la cabeza se ve afuera, sin íconos.
// · Dudar: cuando dos ganas pesan casi lo mismo y está por cambiar de idea, se frena, mira para un lado y para el otro
//   (se da vuelta y vuelve) y recién después arranca. El nervioso duda más rato; el valiente casi no duda.
// · Alerta: ve algo que no le gusta (algo que aprendió a temer, o un cazador) pero todavía lejos: se queda duro, de
//   frente a eso, con la cabeza alta, sin acicalarse ni comer, hasta decidir si se va o no.
// · Olfatear: con hambre y sin nada a la vista, se para cada tanto con la nariz al suelo a buscar el rastro.
// c.pose = { k: 'hes' | 'freeze' | 'sniff', until, a, b, x, y } en las criaturas; brain.hes en los animales grandes.
import { mindOfC } from '../world/critter-mind.js';

// Solo cuando está tranquilo, en el suelo o flotando (no en pleno vuelo, ni huyendo, ni cazando).
const CALM = new Set(['walk', 'idle', 'sit', 'forage', 'float', 'crawl', 'dabble', 'swim', 'graze', 'pick', 'go']);
const KINDS = new Set(['polar', 'duck', 'frog', 'monkey', 'jaguar', 'anteater', 'crab', 'scorpion', 'turtle', 'tortoise', 'caiman']);
const BUSY = new Set(['Hide', 'Hunt', 'Brood', 'Sleep']);
const posable = c => KINDS.has(c.k) && CALM.has(c.s) && !c.flock && !c.drink && !c.prey && !(c.young && c.mom);

// Llamado por el cerebro (critter-brain.js) cuando cambia de idea: si las dos ganas pesan casi lo mismo, duda.
export function hesitate(c, tick, a, b, gap, rng) {
  if (!a || !b || a === b || BUSY.has(a) || BUSY.has(b) || !posable(c) || c.pose || tick < (c.hesAt ?? 0)) return;
  const m = mindOfC(c);
  if (gap > 0.04 + m.nervous * 0.06 - m.bold * 0.02) return;
  c.pose = { k: 'hes', until: tick + Math.round(25 + m.nervous * 50 + rng() * 20), a, b, f: c.face ?? 1 };
  c.hesAt = tick + 500;
}
// Vio algo que no le gusta, lejos todavía: se queda duro mirándolo.
export function freeze(c, x, y, tick) {
  if (!posable(c) || c.pose?.k === 'freeze' || tick < (c.frzAt ?? 0)) return;
  const m = mindOfC(c);
  c.pose = { k: 'freeze', until: tick + Math.round(20 + m.nervous * 40), x, y };
  c.face = x >= c.x ? 1 : -1;
  c.frzAt = tick + 200;
}
// Con hambre y nada a la vista: se para a olfatear el suelo.
export function sniff(c, tick, rng) {
  if (c.k === 'caiman' || c.k === 'turtle' || !posable(c) || c.pose || tick < (c.snfAt ?? 0) || (c.vf ?? 1) > 0.85) return;   // el cocodrilo acecha, no rastrea
  c.pose = { k: 'sniff', until: tick + 25 + Math.floor(rng() * 30) };
  c.snfAt = tick + 250 + Math.floor(rng() * 300);
}
// Le llegó un olor (un cazador, una presa): se frena, levanta el hocico hacia el viento y olfatea el aire.
export function smellAir(c, x, y, tick) {
  if (!posable(c) || c.pose || tick < (c.airAt ?? 0)) return;
  const m = mindOfC(c);
  c.pose = { k: 'air', until: tick + Math.round(18 + m.nervous * 25), x, y };
  c.face = x >= c.x ? 1 : -1;
  c.airAt = tick + 160;
}
// Cada tick, antes de moverse: si está dudando, quieto o olfateando, no avanza (y el que duda se da vuelta y vuelve).
export function bodyPause(c, tick) {
  const p = c.pose;
  if (!p) return false;
  if (tick >= p.until || !CALM.has(c.s) || c.gone) { if (p.k === 'hes') c.face = p.f; c.pose = null; return false; }
  if (p.k === 'hes') c.face = ((p.until - tick) >> 3) % 3 === 1 ? -p.f : p.f;   // mira atrás, vuelve, mira atrás
  if ((p.k === 'freeze' || p.k === 'air') && p.x != null) c.face = p.x >= c.x ? 1 : -1;
  return true;
}
const WORD = { Eat: 'comer', Forage: 'buscar comida', Graze: 'comer', Explore: 'irse a explorar', Social: 'volver con los suyos', Rest: 'descansar', Drink: 'tomar agua', Play: 'jugar', Groom: 'acicalarse', Call: 'cantar', Hunt: 'cazar' };
// Para la ficha: lo que muestra el cuerpo ahora.
export function bodyText(p) {
  if (!p) return '';
  if (p.k === 'hes') return `dudando entre ${WORD[p.a] ?? 'una cosa'} y ${WORD[p.b] ?? 'otra'}`;
  if (p.k === 'freeze') return 'quieto, mirando fijo algo que no le gusta';
  if (p.k === 'air') return 'con el hocico en alto, oliendo el viento';
  return 'olfateando el suelo, buscando un rastro';
}
