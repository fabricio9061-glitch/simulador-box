// node --test herramientas/prueba-especies.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import { World, TownView } from '../src/core/ecs.js';
import { makeRng } from '../src/core/rng.js';
import { spawnAnimal } from '../src/entities/spawn.js';
import { preyNear } from '../src/ai/senses.js';
import { setNow } from '../src/ai/mind.js';
import { groupOf } from '../src/ai/herd.js';

test('La manada respeta la mezcla del cerdolí, los animales encerrados y el orden de cada consulta', () => {
  const w = new World();
  const [hybrid, pig, boar, other] = ['cerdoli', 'pig', 'boar', 'cow'].map(id => {
    const e = w.create();
    w.add(e, 'Species', {id});
    w.add(e, 'Position', {x:5, y:5});
    return e;
  });
  for (const e of [boar, pig, hybrid]) w.add(e, 'Brain', {});
  assert.deepEqual(groupOf(w, hybrid), [boar, pig]);
  assert.deepEqual(groupOf(w, pig), [hybrid]);
  w.add(other, 'Brain', {});   // ahora las listas empatan en tamaño y se usa el orden de Species
  assert.deepEqual(groupOf(w, hybrid), [pig, boar]);
  w.add(boar, 'Livestock', {penned:true});
  assert.deepEqual(groupOf(w, hybrid), [pig]);
  w.get(boar, 'Livestock').penned = false;
  w.get(pig, 'Position').x = 20;
  assert.deepEqual(groupOf(w, hybrid), [boar]);
  w.add(boar, 'Home', {village:1});
  assert.deepEqual(groupOf(new TownView(w, 0), hybrid), []);
  w.remove(boar, 'Brain');
  assert.deepEqual(groupOf(w, hybrid), []);
});

test('El cazador sigue evaluando al instante a dos presas empatadas aunque ya conozca su especie', () => {
  const w = new World(), rng = makeRng(2026);
  const wolf = spawnAnimal(w, rng, 'wolf', 3, 3);
  const a = spawnAnimal(w, rng, 'deer', 4, 3), b = spawnAnimal(w, rng, 'deer', 4, 3);
  w.get(wolf, 'Needs').hunger = 0.4;
  setNow(20, false);
  for (const e of [a, b]) {
    w.get(e, 'Age').ticks = 200000;
    w.get(e, 'Brain').asleep = false;
    w.add(e, 'Livestock', { penned: false });
  }
  const choose = () => preyNear(w, wolf, 10, 20)?.e;
  const first = choose();
  assert.ok(first === a || first === b);
  const second = first === a ? b : a;
  w.get(first, 'Livestock').penned = true;
  assert.equal(choose(), second);
  w.get(second, 'Livestock').penned = true;
  assert.equal(choose(), undefined);
  w.get(first, 'Livestock').penned = false;
  assert.equal(choose(), first);
});
