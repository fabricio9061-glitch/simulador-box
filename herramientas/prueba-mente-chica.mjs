// node herramientas/prueba-mente-chica.mjs
import { fed, vitalsSystem } from '../src/world/vitals.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { decide } from '../src/ai/critter-brain.js';
import { planText } from '../src/ai/inner.js';

const animal = (k, datos) => ({ k, e: 13, x: 1, y: 1, s: 'idle', vf: 0.56, ve: 0.78, vs: 0.4, ...datos });
const pensar = (c, tick, o) => decide(c, tick, () => 0.5, o);
const cuerpo = (c, tick) => vitalsSystem({ critters: [c] }, tick);
const lago = { can: ['Graze', 'Sleep', 'Rest', 'Explore', 'Hide'], night: false };

test('Meter el pico no alcanza y descansar despierto tampoco cumple el paso de dormir', () => {
  const c = animal('duck');
  assert.equal(pensar(c, 2400, lago), 'Graze');
  assert.deepEqual(c.plan.steps, ['Graze', 'Sleep']);
  c.s = 'dabble';
  cuerpo(c, 2420);
  pensar(c, 2420, lago);
  assert.equal(c.plan.i, 0);
  c.caught = 'sea';
  cuerpo(c, 2440);
  pensar(c, 2440, lago);
  assert.equal(c.plan.i, 1);
  assert.equal(c.plan.on, false);
  assert.match(planText(c, 2440), /comer ✓/);
  assert.doesNotMatch(planText(c, 2440), /ahora/);

  const noche = { ...lago, night: true };
  c.s = 'idle';
  assert.equal(pensar(c, 3100, noche), 'Sleep');
  cuerpo(c, 3120);
  pensar(c, 3120, noche);
  assert.equal(c.plan.i, 1);
  assert.ok(!c.planDone);
  c.s = 'sleep';
  cuerpo(c, 3140);
  pensar(c, 3140, noche);
  assert.equal(c.plan, null);
  assert.equal(c.planDone.at, 3140);
});

test('El murciélago come de noche y comprueba el sueño cuando se despierta de día', () => {
  const c = animal('bat', { vf: 0.46, vs: 0.32 });
  const vuelo = { can: ['Hunt', 'Rest', 'Sleep', 'Explore'], prey: 1, night: false };
  assert.equal(pensar(c, 720, vuelo), 'Hunt');
  fed(c, 0.49);
  const cueva = { can: ['Rest', 'Sleep'], night: true };
  assert.equal(pensar(c, 1080, cueva), 'Sleep');
  assert.equal(c.plan.i, 1);
  c.s = 'roost';
  for (let t = 1100; t <= 2400; t += 20) cuerpo(c, t);
  c.s = 'out';
  pensar(c, 2400, cueva);
  assert.equal(c.planDone.at, 2400);
});

test('El más sociable busca al grupo. Perderlo de vista no es reencontrarlo', () => {
  const mono = social => animal('monkey', { mi: [0.5, 0.5, 0.5, social, 0.5], vs: 0.8 });
  const c = mono(0.9), otro = mono(0.2), selva = { can: ['Eat', 'Social', 'Explore'], alone: 0.7 };
  assert.equal(pensar(c, 1300, selva), 'Social');
  assert.equal(pensar(otro, 1300, selva), 'Eat');
  assert.ok(!otro.plan);
  pensar(c, 1320, { ...selva, alone: undefined });
  assert.equal(c.plan.i, 0);
  assert.equal(c.plan.on, false);
  assert.equal(pensar(c, 1340, { ...selva, alone: 1 }), 'Social');
  assert.equal(pensar(c, 1360, { ...selva, alone: 0 }), 'Eat');
  assert.equal(c.plan.i, 1);
  fed(c, 0.6);
  pensar(c, 1380, { ...selva, alone: 0 });
  assert.equal(c.planDone.at, 1380);
});

test('Si pierde la presa, cambia de idea o se asusta, puede retomar la caza', () => {
  const c = animal('pfish', { vf: 0.35, ve: 0.35 });
  const mar = { can: ['Hunt', 'Explore', 'Rest', 'Hide'], prey: 1 };
  assert.equal(pensar(c, 1500, mar), 'Hunt');
  pensar(c, 1520, { ...mar, prey: 0 });
  assert.equal(c.plan.i, 0);
  assert.equal(c.plan.on, false);
  assert.equal(pensar(c, 1540, mar), 'Hunt');
  assert.equal(pensar(c, 1560, { ...mar, extra: { Explore: 4 } }), 'Explore');
  assert.equal(c.plan.i, 0);
  assert.equal(c.plan.on, false);
  c.scareAt = 1580;
  pensar(c, 1580, { ...mar, fear: 1 });
  assert.equal(c.plan.on, false);
  assert.equal(pensar(c, 1700, mar), 'Hunt');
  fed(c, 0.6);
  assert.equal(pensar(c, 1720, mar), 'Rest');
  assert.equal(c.plan.i, 1);
  c.s = 'rest';
  cuerpo(c, 1740);
  pensar(c, 1740, mar);
  assert.equal(c.planDone.at, 1740);
});

test('Si la búsqueda falló, espera sin dar por hecho que comió. Un plan vencido se descarta', () => {
  const c = animal('fairy');
  const bosque = { can: ['Eat', 'Explore', 'Sleep'], night: false };
  assert.equal(pensar(c, 600, bosque), 'Eat');
  c.cd = { Eat: 860 };
  assert.equal(pensar(c, 620, bosque), 'Explore');
  assert.equal(c.plan.i, 0);
  assert.equal(c.plan.on, false);
  assert.equal(pensar(c, 860, bosque), 'Eat');
  assert.equal(c.plan.on, true);
  pensar(c, c.plan.until + 1, bosque);
  assert.ok(!c.plan && !c.planDone);
});

test('Un pez puede cambiar las algas por una presa sin saltarse la comida', () => {
  const c = animal('pfish');
  const agua = { can: ['Graze', 'Hunt', 'Sleep', 'Explore'], night: false };
  assert.equal(pensar(c, 2500, agua), 'Graze');
  assert.equal(pensar(c, 2520, { ...agua, prey: 1, extra: { Graze: 0 } }), 'Hunt');
  assert.deepEqual(c.plan.steps, ['Hunt', 'Sleep']);
  assert.equal(c.plan.i, 0);
});

test('Para el pingüino, juntar piedras no es buscar comida', () => {
  const c = animal('penguin', { vf: 0.75 });
  const hielo = { can: ['Eat', 'Rest', 'Sleep', 'Forage'], night: false, extra: { Forage: 1 } };
  assert.equal(pensar(c, 2500, hielo), 'Forage');
  assert.deepEqual(c.plan.steps, ['Eat', 'Sleep']);
  assert.equal(c.plan.on, false);
  pensar(c, 2520, hielo);
  assert.equal(c.plan.i, 0);
});
