// El refugio del que no tiene casa (world/lean-to.js): node --test herramientas/prueba-refugio.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { TICKS_PER_DAY as DAY } from '../src/core/time.js';
const V = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js(\?v=\d+)/)[1], L = await import(`../src/world/lean-to.js${V}`);

const CALM = { bold: 0.5, nervous: 0.5, social: 0.5, curious: 0.5, active: 0.5 };
function town() {
  const N = 60, w = new World(), z = () => new Uint8Array(N * N), grid = { w: N, h: N, built: z(), plan: z(), planList: [], farm: z(), blocked: z(), map: { bio: z() }, buildVersion: 0, weather: 'clear', passable: () => true, inside: (x, y) => x >= 0 && y >= 0 && x < N && y < N };
  const camp = w.create(); w.add(camp, 'Structure', { kind: 'camp', village: 0, owners: [] }); w.add(camp, 'Position', { x: 30.5, y: 30.5 }); const v = { id: 0, center: [30, 30], storage: camp, huts: [], log: [] };
  const who = (name, sex, mind = {}) => { const e = w.create(); w.add(e, 'Home', { village: 0, hut: null }); w.add(e, 'Age', { ticks: 40 * DAY, max: 500000 }); w.add(e, 'Species', { id: 'human' }); w.add(e, 'Sex', { sex }); w.add(e, 'Person', { name }); w.add(e, 'Family', { partner: null, mother: null, father: null }); w.add(e, 'Genes', { mind: { ...CALM, ...mind } }); w.add(e, 'Brain', {}); w.add(e, 'Needs', { hunger: 1, sleep: 1, thirst: 1 }); w.add(e, 'Health', { hp: 10, max: 10 }); w.add(e, 'Bonds', { of: {} }); w.add(e, 'Position', { x: 33, y: 33 }); return e; };
  const love = (a, b) => { w.get(a, 'Family').partner = b; w.get(b, 'Family').partner = a; w.get(a, 'Bonds').of[b] = w.get(b, 'Bonds').of[a] = 0.5; }, ctx = (hour, tick = 100) => ({ w, grid, tick, village: v, clock: { hour } });
  const made = (e, tick = 0) => { const h = L.beginLean(w, grid, v, e, [38, 38], null, tick); Object.assign(w.get(h, 'Structure'), { done: 1, until: tick + L.LASTS }); return h; };
  const house = e => { const h = w.create(); w.add(h, 'Structure', { kind: 'hut', owners: [e], beds: 2, village: 0 }); w.add(h, 'Position', { x: 22.5, y: 22.5 }); w.get(e, 'Home').hut = h; v.huts.push(h); return h; };
  return { w, grid, v, who, love, ctx, made, house, run: (tick, hour = 12) => L.leanSystem(w, grid, [v], tick, { hour }) };
}
test('A la tarde, el que no tiene casa quiere hacerse uno; a la mañana no, y el que tiene casa tampoco', () => {
  const T = town(), a = T.who('Ana', 'F'); assert.equal(L.leanTask(T.ctx(18), a)?.k, 'make'); assert.equal(L.leanTask(T.ctx(9), a), null); T.house(a); assert.equal(L.leanTask(T.ctx(18), a), null);
});
test('El vago no se toma el trabajo, salvo que llueva', () => {
  const T = town(), a = T.who('Ana', 'F', { active: 0.1, nervous: 0.3 }); assert.equal(L.wantsLean(T.w, T.grid, a), 0); T.grid.weather = 'rain'; assert.ok(L.wantsLean(T.w, T.grid, a) > 0);
});
test('La pareja entra; un tercero, no', () => {
  const T = town(), a = T.who('Ana', 'F'), b = T.who('Beto', 'M'), c = T.who('Caro', 'F'); T.love(a, b); T.w.get(a, 'Bonds').of[c] = T.w.get(c, 'Bonds').of[a] = 1; const h = T.made(a); T.run(50); assert.deepEqual(T.w.get(h, 'Structure').who, [a, b]); assert.equal(L.leanOf(T.w, c), null);
});
test('Sigue contando como sin casa, y no suma camas', () => { const T = town(), a = T.who('Ana', 'F'), h = T.made(a); assert.equal(T.w.get(a, 'Home').hut, null); assert.equal(T.w.get(h, 'Structure').beds, 0); assert.deepEqual(T.v.huts, []); });
test('Con casa nueva, lo desarma', () => { const T = town(), a = T.who('Ana', 'F'), h = T.made(a); T.house(a); T.run(50); assert.deepEqual(L.leanTask(T.ctx(12), a), { k: 'undo', h }); });
test('Una obra marcada encima lo saca', () => { const T = town(), a = T.who('Ana', 'F'), h = T.made(a), i = 38 * 60 + 40; L.clearLeans(T.grid, T.w); assert.ok(T.w.has(h, 'Structure')); T.grid.plan[i] = 4; T.grid.planList.push(i); L.clearLeans(T.grid, T.w); assert.ok(!T.w.has(h, 'Structure')); assert.equal(T.w.get(a, 'Brain').lean, undefined); });
test('A los días se viene abajo, y antes conviene arreglarlo', () => { const T = town(), a = T.who('Ana', 'F'), h = T.made(a); assert.equal(L.leanTask(T.ctx(18, L.LASTS - DAY / 2), a).k, 'fix'); T.run(L.LASTS); assert.ok(!T.w.has(h, 'Structure')); });
test('Al herido se lo arma quien lo quiere', () => { const T = town(), a = T.who('Ana', 'F'), b = T.who('Beto', 'M'); T.w.get(a, 'Health').hp = 2; T.w.get(b, 'Bonds').of[a] = 0.6; assert.equal(L.leanTask(T.ctx(18), a), null); T.run(200, 17); assert.equal(L.leanTask(T.ctx(18, 210), b)?.e, a); });
