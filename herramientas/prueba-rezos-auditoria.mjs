// node herramientas/prueba-rezos-auditoria.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { newBrain } from '../src/world/being.js';
import { viewGrid } from '../src/world/view.js';
import { tell } from '../src/world/farewell.js';
import { fe } from '../src/world/faith.js';
import { answerPrayer, prayerSystem, settlePrayer, prayerTopic } from '../src/world/prayers.js';

function familia() {
  const w = new World(), v = { id: 0, center: [10, 10] }, grid = { farmList: [], tree: [], bush: [], built: [], w: 180, h: 120 };
  const madre = w.create(), hijo = w.create();
  for (const e of [madre, hijo]) {
    w.add(e, 'Brain', newBrain({}));
    w.add(e, 'Species', { id: 'human' });
    w.add(e, 'Person', { name: e === madre ? 'Rosa' : 'Teo' });
    w.add(e, 'Health', { hp: 100 });
    w.add(e, 'Needs', { hunger: 1 });
    w.add(e, 'Home', { village: e === madre ? 0 : 1 });
    w.add(e, 'Position', { x: e === madre ? 10.5 : 13.5, y: 10.5 });
    w.add(e, 'Mover', { path: [] });
  }
  w.add(hijo, 'Family', { mother: madre });
  w.add(hijo, 'Sick', { severity: 0.95 });
  const q = fe(w, madre);
  q.d.you = 0.95; q.view = 0.7;
  viewGrid(grid);
  return { w, v, grid, madre, hijo, q, pedir: () => prayerSystem(w, grid, v, 80), evaluar: tick => settlePrayer(w, grid, v, madre, tick) };
}

test('Un familiar de otro pueblo solo motiva el rezo cuando lo ve, aun si lo oye detrás de una pared', () => {
  const { w, grid, hijo, q, pedir } = familia(), p = w.get(hijo, 'Position');
  p.x = 150;
  pedir();
  assert.ok(!q.pray);
  p.x = 13.5;
  grid.built[10 * grid.w + 12] = 2;
  w.add(hijo, 'Mover', { run: true, path: [[14, 10]] });
  pedir();
  assert.ok(!q.pray);
  grid.built.length = 0;
  pedir();
  assert.equal(q.pray?.who, hijo);
});

test('Curarse lejos no cambia la fe hasta el reencuentro', () => {
  const { w, hijo, madre, q, pedir, evaluar } = familia();
  pedir();
  assert.equal(q.pray?.for, 'kin');
  const p = w.get(hijo, 'Position');
  p.x = 150;
  w.remove(hijo, 'Sick');
  evaluar(130);
  assert.equal(q.pray?.who, hijo);
  assert.equal(q.view, 0.7);
  p.x = 11;
  w.get(madre, 'Brain').asleep = true;
  evaluar(180);
  assert.ok(q.pray);
  w.get(madre, 'Brain').asleep = false;
  evaluar(230);
  assert.equal(q.prayed.ok, true);
  assert.equal(q.view, 0.88);
});

test('Sin noticias al vencer el plazo no premia ni castiga', () => {
  const { w, v, hijo, q, pedir, evaluar } = familia();
  pedir();
  w.get(hijo, 'Position').x = 150;
  w.remove(hijo, 'Sick');
  evaluar(q.pray.until);
  assert.equal(q.pray, null);
  assert.equal(q.prayed.how, 'unknown');
  assert.equal(q.view, 0.7);
  assert.equal(q.d.you, 0.95);
  assert.equal(v.heard, undefined);
});

test('La muerte solo se reconoce al recibir la noticia', () => {
  const { w, hijo, madre, q, pedir, evaluar } = familia();
  pedir();
  w.get(hijo, 'Position').x = 150;
  w.remove(hijo, 'Health');
  w.remove(hijo, 'Brain');
  evaluar(130);
  assert.ok(q.pray);
  tell(w, madre, hijo, 160, 'se lo contaron');
  evaluar(180);
  assert.equal(q.prayed.dead, true);
});

test('Si no hay adónde espantar al lobo, la ficha conserva el botón y se puede reintentar', () => {
  const { w, grid, v, madre, q } = familia(), lobo = w.create();
  w.add(lobo, 'Brain', newBrain({}));
  w.add(lobo, 'Species', { id: 'wolf' });
  w.add(lobo, 'Health', { hp: 100 });
  w.add(lobo, 'Position', { x: 11, y: 10 });
  w.add(lobo, 'Mover', { path: [] });
  q.pray = { k: 'you', for: 'beast', at: 80, until: 1500, beast: 'wolf' };
  grid.inside = (x, y) => x >= 0 && x < grid.w && y >= 0 && y < grid.h;
  grid.passable = (x, y) => Math.hypot(x - 10, y - 10) < 15;
  const responder = tick => answerPrayer(w, grid, v, v, madre, tick, {});
  const hecho = () => prayerTopic(w, grid, v, v, 140).asks[0].done;
  assert.equal(responder(100).ok, false);
  assert.equal(hecho(), false);
  grid.passable = () => true;
  assert.equal(responder(130).ok, true);
  assert.equal(w.get(lobo, 'Brain').whisp.k, 'go');
  assert.equal(q.pray.hand, 130);
  assert.equal(hecho(), true);
});
