// Cómo se reparten las camas entre parejas: node --test herramientas/prueba-parejas.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { TICKS_PER_DAY as DAY } from '../src/core/time.js';
import { rehome } from '../src/world/housing.js';

const CALM = { bold: 0.5, nervous: 0.5, social: 0.5, curious: 0.5 };
function town(beds) {
  const w = new World(), v = { id: 0, huts: [], log: [] };
  for (const b of beds) { const h = w.create(); w.add(h, 'Structure', { kind: 'hut', owners: [], beds: b, level: 1, village: 0 }); v.huts.push(h); }
  const who = (name, sex, hut, mind = {}, temper = 'justo') => {
    const e = w.create(); w.add(e, 'Home', { village: 0, hut: hut == null ? null : v.huts[hut] }); w.add(e, 'Age', { ticks: 40 * DAY, max: 500000 }); w.add(e, 'Species', { id: 'human' }); w.add(e, 'Sex', { sex }); w.add(e, 'Person', { name, temper });
    w.add(e, 'Family', { partner: null, mother: null, father: null }); w.add(e, 'Genes', { mind: { ...CALM, ...mind } }); w.add(e, 'Brain', {}); w.add(e, 'Health', { hp: 10, max: 10 }); w.add(e, 'Bonds', { of: {} }); w.add(e, 'Position', { x: 5, y: 5 });
    if (hut != null) w.get(v.huts[hut], 'Structure').owners.push(e); return e;
  };
  const love = (a, b, k = 0.4) => { w.get(a, 'Family').partner = b; w.get(b, 'Family').partner = a; w.get(a, 'Bonds').of[b] = k; w.get(b, 'Bonds').of[a] = k; };
  return { w, v, who, love, home: e => w.get(e, 'Home').hut, run: (n = 3) => { for (let k = 1; k <= n; k++) rehome(w, v, k * 300); } };
}
// La captura: Leonel, Eva y Dante en la casa de tres camas; Carmen, afuera.
function musgoso(mind, temper) { const T = town([3]), L = T.who('Leonel', 'M', 0, mind, temper), E = T.who('Eva', 'F', 0, mind, temper), D = T.who('Dante', 'M', 0), C = T.who('Carmen', 'F'); T.love(L, E); T.love(D, C); return { ...T, L, E, D, C }; }

test('Los dueños le hacen lugar a Carmen, y se cuenta una sola vez', () => {
  const T = musgoso(); T.run(5); assert.equal(T.home(T.C), T.v.huts[0]); assert.equal(T.home(T.D), T.v.huts[0]); assert.equal(T.v.log.length, 1); console.log(T.v.log[0].text);
});
test('Si no los quieren, Dante se va con ella; los dueños quedan en su casa', () => {
  const T = musgoso({ social: 0.1, nervous: 0.9 }, 'tirano'); T.run(5); assert.equal(T.home(T.C), null); assert.equal(T.home(T.D), null); assert.equal(T.home(T.L), T.v.huts[0]); assert.equal(T.v.log.length, 1); console.log(T.v.log[0].text);
});
test('Si ella espera un hijo y no entran los dos, él le deja la cama y queda así', () => {
  const T = musgoso({ social: 0, nervous: 1 }, 'tirano'); T.w.add(T.C, 'Pregnancy', {}); T.run(5); assert.equal(T.home(T.C), T.v.huts[0]); assert.equal(T.home(T.D), null); assert.equal(T.v.log.length, 1); console.log(T.v.log[0].text);
});
test('El que no la quiere tanto se queda con su cama', () => {
  const T = musgoso({ social: 0.1, nervous: 0.9 }, 'tirano'); T.w.get(T.D, 'Bonds').of[T.C] = 0; T.run(); assert.equal(T.home(T.D), T.v.huts[0]); assert.equal(T.home(T.C), null);
});
test('Cuando hay otra casa, la estrenan los dos que estaban apretados', () => {
  const T = musgoso(); T.run(); const h = T.w.create(); T.w.add(h, 'Structure', { kind: 'hut', owners: [], beds: 2, village: 0 }); T.v.huts.push(h); rehome(T.w, T.v);
  assert.equal(T.home(T.C), h); assert.equal(T.home(T.D), h); assert.equal(T.home(T.L), T.v.huts[0]); assert.equal(T.home(T.E), T.v.huts[0]);
});
test('Una casa nueva es de la pareja antes que de un soltero', () => {
  const T = town([2]), S = T.who('Nico', 'M'), D = T.who('Dante', 'M'), C = T.who('Carmen', 'F'); T.love(D, C); rehome(T.w, T.v); assert.equal(T.home(D), T.v.huts[0]); assert.equal(T.home(C), T.v.huts[0]); assert.equal(T.home(S), null);
});
test('Dos parejas repartidas en dos casas se juntan, y los solteros siguen entrando', () => {
  const T = town([2, 2, 3]), a = T.who('A', 'M', 0), b = T.who('B', 'F', 1), c = T.who('C', 'M', 0), d = T.who('D', 'F', 1); T.love(a, b); T.love(c, d); const S = [1, 2, 3].map(k => T.who(`S${k}`, 'M')); T.run();
  assert.equal(T.home(a), T.home(b)); assert.equal(T.home(c), T.home(d)); for (const s of S) assert.notEqual(T.home(s), null);
});
test('Los que se llevan mal no cuentan como pareja al repartir', () => {
  const T = musgoso(); T.w.get(T.D, 'Bonds').of[T.C] = -0.5; T.w.get(T.C, 'Bonds').of[T.D] = -0.3; T.run(); assert.equal(T.home(T.D), T.v.huts[0]); assert.equal(T.home(T.C), null);
});
test('El castillo lleno recibe a la pareja de quien guía, y el hijo casado se va con la suya', () => {
  const T = town([2, 2]), f = T.w.create(); T.w.add(f, 'Structure', { kind: 'hut', hall: true, owners: [], beds: 2, village: 0 }); T.v.huts.push(f); T.v.castle = f;
  const R = T.who('Rey', 'M', 2), Q = T.who('Reina', 'F'), H = T.who('Hijo', 'M', 2), N = T.who('Nuera', 'F', 0); T.v.leader = R; T.love(R, Q); T.love(H, N); T.w.get(H, 'Family').father = R; T.run(5);
  assert.equal(T.home(R), f); assert.equal(T.home(Q), f); assert.equal(T.home(H), T.home(N)); assert.notEqual(T.home(N), f); const was = [R, Q, H, N].map(T.home); T.run(3); assert.deepEqual([R, Q, H, N].map(T.home), was);
});
// El hijo que creció (v928): R y Q, los padres, y su hijo H en una choza de dos camas.
function nido(beds, mind = {}) { const T = town(beds), R = T.who('Papá', 'M', 0), Q = T.who('Mamá', 'F', 0), H = T.who('Hijo', 'M', 0, mind); T.love(R, Q); Object.assign(T.w.get(H, 'Family'), { mother: Q, father: R }); for (const p of [R, Q]) { T.w.get(H, 'Bonds').of[p] = 0.6; T.w.get(p, 'Bonds').of[H] = 0.6; } return { ...T, R, Q, H }; }
const HOME = { bold: 0.2, curious: 0.2, social: 0.9 }, FREE = { bold: 0.95, curious: 0.95, social: 0.1 };
test('El hijo apegado se queda con los suyos aunque estén apretados y haya otra casa vacía', () => {
  const T = nido([2, 2], HOME); T.run(6); assert.equal(T.home(T.H), T.v.huts[0]); assert.equal(T.v.log.length, 0);
});
test('Con una cama libre en la casa de un vecino tampoco lo mudan', () => {
  const T = nido([2, 2], FREE); T.who('Vecino', 'M', 1); T.run(6); assert.equal(T.home(T.H), T.v.huts[0]);
});
test('El que quiere irse se va solo a la casa vacía, una vez, y no vuelve', () => {
  const T = nido([2, 2], FREE); T.run(6); assert.equal(T.home(T.H), T.v.huts[1]); assert.equal(T.home(T.R), T.v.huts[0]); assert.equal(T.v.log.length, 1); console.log(T.v.log[0].text);
});
test('Al formar pareja estrenan la casa vacía, y los padres se quedan en la suya', () => {
  const T = nido([2, 2, 2], HOME), N = T.who('Nuera', 'F', 1); T.love(T.H, N); T.run(4); assert.equal(T.home(T.H), T.home(N)); assert.notEqual(T.home(N), T.v.huts[0]); assert.equal(T.home(T.R), T.v.huts[0]); assert.equal(T.home(T.Q), T.v.huts[0]);
});
test('Sin casa vacía, la pareja del hijo entra con la familia', () => {
  const T = nido([2], HOME), N = T.who('Nuera', 'F'); T.love(T.H, N); T.run(4); for (const e of [T.R, T.Q, T.H, N]) assert.equal(T.home(e), T.v.huts[0]); console.log(T.v.log[0].text);
});
test('Primero la casa para el que duerme afuera, después para el que quiere irse', () => {
  const T = nido([2, 2], FREE), A = T.who('A', 'M'), B = T.who('B', 'F'); T.love(A, B); T.run(4); assert.equal(T.home(A), T.v.huts[1]); assert.equal(T.home(B), T.v.huts[1]); assert.equal(T.home(T.H), T.v.huts[0]);
});
test('Al azar: nadie pierde el lugar por nada, las listas cierran y no van y vienen', () => {
  let x = 7; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) {
    const T = town(Array.from({ length: 1 + Math.floor(r() * 4) }, () => 2 + Math.floor(r() * 3))), L = Array.from({ length: 2 + Math.floor(r() * 12) }, (_, k) => T.who(`P${k}`, k % 2 ? 'F' : 'M', null, { social: r(), nervous: r(), bold: r() }, ['justo', 'generoso', 'tirano'][Math.floor(r() * 3)]));
    for (let k = 0; k + 1 < L.length; k += 2) if (r() < 0.7) T.love(L[k], L[k + 1], r() - 0.2);
    T.run(6); const was = L.map(T.home), logs = T.v.log.length; T.run(4);
    assert.deepEqual(L.map(T.home), was, `caso ${n}`); assert.equal(T.v.log.length, logs);
    const all = T.v.huts.flatMap(h => T.w.get(h, 'Structure').owners); assert.equal(new Set(all).size, all.length); for (const h of T.v.huts) { const s = T.w.get(h, 'Structure'); assert.ok(s.owners.length <= s.beds + 1); for (const o of s.owners) assert.equal(T.home(o), h); }
  }
});
