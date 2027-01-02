// Animación procedural de las criaturas chicas: como los animales grandes (rig.js), ninguna tiene cuadros dibujados a mano.
// El cuerpo está armado por partes (cabeza, cuerpo, patas, brazos, alas, cola) y cada cuadro sale de lo que la criatura
// está haciendo en el mundo en ese momento:
// · las patas pisan según lo que avanza, así no resbalan (el mono camina en cuatro patas y trepa mano tras mano según lo
//   que sube, el cangrejo mueve las patas de a pares, la tortuga se arrastra empujando con las aletas);
// · las alas baten en un ciclo continuo (más fuerte al subir, planeando al bajar o en círculos), se pliegan en picada;
// · la cola es una cadena con resorte que se queda atrás al arrancar y se balancea sola;
// · la cabeza mira alrededor, parpadean, respiran, se rascan, se acicalan, y cada una con sus propios tiempos al azar:
//   nunca hay dos que hagan lo mismo a la vez.
// critterRig(c, x, y, z, ms) da el cuadro de la criatura (un lienzo con su borde) y dónde apoyarlo; putRig lo dibuja.
import { flinch, JOINTED } from './flinch.js?v=939';
import { jolt } from './body.js?v=939';
import { applyWrithe, paintedH } from './writhe.js?v=939';
import { wetCoat } from './birth-art.js?v=939';
import { motion, recall } from './rig-kit.js?v=939';
import { holdPose, posed } from './pose.js?v=939';
import { charred } from './burning.js?v=939';
import { marked } from './marks.js?v=939';
import { hurting, hurtOf } from './hurt-now.js?v=939';
import { bigCat, biteOfC, ownBite } from './zombie-acts.js?v=939';
import { monkeyBody } from './primate.js?v=939';
import { monkeyBaby } from './monkey-baby.js?v=939';
import { anteaterBaby } from './anteater-baby.js?v=939';
import { nestling } from './young.js?v=939';
import { anteaterDraw } from './rig-beasts.js?v=939';
import { frogBody, crabBody } from './shore-bodies.js?v=939';
import { scorpionBody } from './scorpion-body.js?v=939';
import { chameleonBody } from './chameleon-body.js?v=939';
import { lizardBody } from './lizard-body.js?v=939';
import { squirrelBody, squirrelPeek } from './squirrel-body.js?v=939';
import { hedgehogBody } from './hedgehog-body.js?v=939';
import { moleBody } from './mole-body.js?v=939';
import { turtleBody } from './sea-turtle.js?v=939';
import { tortoiseBody } from './tortoise-body.js?v=939';
import { fishDraw, sharkDraw, orcaDraw, chickDraw, babyDraw } from './rig-water.js?v=939';
import { jaguarBody, caimanBody, anteaterBody } from './bodies.js?v=939';
import { heronDraw } from './rig-heron.js?v=939';
import { parrotBody, toucanBody } from './jungle-birds-body.js?v=939';
import { slothBody } from './sloth-body.js?v=939';
import { coralBody } from './coral-body.js?v=939';
import { seaOtterBody, urchinBody, clamBody } from './sea-otter-body.js?v=939';
import { axolotlBody } from './axolotl-body.js?v=939';
import { octopusBody } from './octopus-body.js?v=939';
import { camazotzBody } from './camazotz-body.js?v=939';
import { krakenBody } from './kraken-body.js?v=939';
import { fairyBody } from './fairy-body.js?v=939';
import { dragonBody } from './dragon-body.js?v=939';
import { sealBody, leopardBody, penguinBody, polarBody } from './cold-bodies.js?v=939';
import { duckBody, raptorBody, owlFly, owlPerch, swallowBody, batBody } from './avian.js?v=939';
import { overlay } from './embrace.js?v=939';

const DRAW = { camazotz: camazotzBody, dragon: dragonBody, octopus: octopusBody, axolotl: axolotlBody, kraken: krakenBody, seaotter: seaOtterBody, urchin: urchinBody, coral: coralBody, clam: clamBody, seal: sealBody, leopard: leopardBody, penguin: penguinBody, polar: polarBody, parrot: parrotBody, toucan: toucanBody, sloth: slothBody, monkey: (c, s, t, o) => (c.young && c.mom ? monkeyBaby : monkeyBody)(c, s, t, o), duck: duckBody, owl: (c, s, t, o) => c.young && c.nest ? nestling(c, s, t) : (c.s === 'perch' || c.s === 'eat' || c.s === 'roost' ? owlPerch(c, s, t, o) : owlFly(c, s, t)), eagle: (c, s, t, o) => (c.young && c.nest ? nestling : raptorBody)(c, s, t, o), vulture: (c, s, t, o) => (c.young && c.nest ? nestling : raptorBody)(c, s, t, o), heron: (c, s, t, o) => (c.young && c.nest ? nestling : heronDraw)(c, s, t, o),
  swallow: (c, s, t, o) => (c.young && c.inNest && c.s === 'roost' ? nestling : swallowBody)(c, s, t, o), fish: fishDraw, shark: sharkDraw, orca: orcaDraw, bat: batBody, jaguar: jaguarBody, anteater: (c, s, t, o) => (c.young && c.mom && c.mom.carry ? anteaterBaby : anteaterBody)(c, s, t, o), frog: frogBody, crab: crabBody, scorpion: scorpionBody, mole: moleBody, fairy: fairyBody, squirrel: (c, s, t, o) => (c.peek ? squirrelPeek : squirrelBody)(c, s, t, o), hedgehog: hedgehogBody, chameleon: chameleonBody, lizard: lizardBody, turtle: turtleBody, tortoise: tortoiseBody, caiman: caimanBody };
// Cuánto más chica se dibuja la cría que el adulto, cuando camina sola.
export const KID = { anteater: 0.7, monkey: 0.75, caiman: 0.42, turtle: 0.45, crab: 0.6 };
const PACED = new Set(['polar', 'anteater', 'monkey', 'jaguar', 'caiman', 'duck', 'tortoise', 'turtle', 'crab', 'scorpion', 'mole', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'frog']);   // los que pisan con patas de verdad y cuentan los pasos en puntos de su dibujo
export const rigged = c => !!DRAW[c.k];

// o: lo que la criatura no sabe de sí misma y el dibujo necesita (night: es de noche; wet: la tortuga está en el agua;
// fps: cuántos cuadros nuevos por segundo, como mucho; pick: la criatura elegida, que va con el borde amarillo).
export function critterRig(c, x, y, z, timeMs, o) {
  const f = DRAW[c.k];
  if (!f) return null;
  const t = timeMs / 1000, was = recall(c), fps = o?.fps ?? 30;
  if (was && holdPose(was, t, fps, `${o?.pick === c}|${o?.zoom ?? 1}`)) return was.held;
  const s = motion(c, x, y, z, t);
  if (o?.size && PACED.has(c.k)) s.step /= o.size * (c.young ? KID[c.k] ?? 1 : 1);   // un animal dibujado más chico da más pasos para el mismo camino: si no, los pies patinan
  s.sick = (c.vt?.ill?.k === 'peste' || c.vt?.ill?.k === 'mutageno') && c.vt.ill.sev > 0.2 ? c.vt.ill.sev : 0;
  s.fps = o?.fps ?? 30; s.pick = o?.pick === c; s.zoom = o?.zoom ?? 1;
  // en qué está su atención (lo que vio u oyó, critter-mind.js): adelante o atrás, según hacia dónde mira el dibujo
  const L = c.look, tick = o?.tick;
  s.att = L && tick != null && tick < L.until && Math.abs(L.x - c.x) + Math.abs(L.y - c.y) > 0.3 ? { behind: (L.x - c.x) * (c.face ?? 1) < -0.25 } : null;
  // lo que muestra el cuerpo (ai/body.js): dudando, duro de miedo u olfateando
  s.mood = c.pose && (tick == null || tick < c.pose.until) ? c.pose.k : null;
  if (s.mood === 'freeze') s.att = { behind: false };                     // de frente a lo que lo asusta
  if (!c.mad?.z) {                                                        // le acaban de pegar (flinch.js): se defiende a su manera, solo mientras se lo dibuja
    const H = o?.hurt && !c.dead ? o.hurt : null, back = H && flinch(c, H, tick ?? 0); s.flinch = H && H.u < 8 && H.k > 0.1 ? H : null; if (JOINTED.has(c.k) && !c.aloft && c.s !== 'shell') jolt.hit = s.flinch;
    try { return posed(s, f(c, s, t, o)); } finally { back?.(); jolt.hit = null; }
  }
  // zombie (zombie-acts.js): mientras muerde, el cuerpo hace su propio gesto de pegar o de comer
  const T = (tick ?? 0) + (o?.alpha ?? 0), zu = biteOfC(c, T), own = ownBite(c, zu), was0 = c.s, spo = c.spo, cat = (c.k === 'jaguar' || c.k === 'polar') && !c.young;
  hurting(hurtOf(c.hq ?? c.ph ?? s.q, c.k));                                     // sus daños (zombie-hurt.js)
  if (own) c.s = own; if (cat) c.spo = bigCat(c, T, o?.preyOf?.(c)); s.zu = zu;
  try { return posed(s, f(c, s, t, o)); } finally { c.s = was0; c.spo = spo; hurting(null); }
}

// Lo de abajo del agua: las últimas `cut` filas del cuadro, apagadas, y más cuanto más hondo.
export function putSunk(ctx, r, x, y, S, face, cut) {
  const own = sear.mark ? marked(r.img, sear.mark, sear.who, sear.who.ph ?? 0) : r.img, h = own.height, a = ctx.globalAlpha;
  S /= r.k ?? 1; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1);
  for (let row = h - cut, n = 0; row < h; row += 2, n++) {
    const m = Math.min(2, h - row), y0 = Math.round((row - r.ay - 1) * S), y1 = Math.round((row + m - r.ay - 1) * S);
    ctx.globalAlpha = a * Math.max(0.16, 0.46 - n * 0.08);
    ctx.drawImage(own, 0, row, own.width, m, Math.round(-(r.ax + 1) * S), y0, Math.ceil(own.width * S), y1 - y0);
  }
  ctx.restore();
}

// Dibuja el cuadro con el punto de apoyo (ax, ay del dibujo) en (x, y) de la pantalla, dado vuelta si mira a la izquierda.
// cut: cuántas filas de abajo no se ven (lo que queda bajo el agua).
// r.k: cuántos píxeles del cuadro entran en uno del dibujo (las tortugas se pintan más finas).
// tilt: cuánto se inclina el cuerpo (radianes, nariz arriba si es negativo) sobre el punto de apoyo: en una subida va con
// la cabeza más alta que la cola; en una bajada, al revés (las patas siguen pisando el suelo).
// sear: cuánto está chamuscado el que se está dibujando (critters.js lo pone antes y lo saca después).
// sear.mark: las secuelas de la radiación que se le ven (marks.js); sear.who: de quién son.
// sear.wet: recién nacido, con el pelo mojado (birth-art.js).
// sear.sink: cuántos píxeles de pantalla está hundido (wade.js): de la superficie para abajo se lo ve apagado.
// sear.fit: el ataque del Mutágeno (writhe.js): { W, h }, se da vuelta sobre el lomo y patalea.
// sear.sick: con la peste (0 a 1): baja la cabeza (droop) y tiembla (shake), critters.js.
export const sear = { k: 0, seed: 0, mark: null, who: null, wet: 0, droop: 0, shake: 0, sink: 0, fit: null, e: null };   // e: el número del que se está dibujando
export function putRig(ctx, r, x, y, S, face = 1, cut = 0, tilt = 0) {
  if (sear.sink && !cut) { cut = r.img.height - r.ay - 1 + Math.round(sear.sink / S * (r.k ?? 1)); if (cut > 0) { tilt = 0; putSunk(ctx, r, x, y, S, face, cut); } else cut = 0; }
  S /= r.k ?? 1; if (sear.shake) x += sear.shake * S; if (sear.droop && !cut) tilt += sear.droop;
  const own = sear.mark ? marked(r.img, sear.mark, sear.who, sear.who.ph ?? 0) : r.img, img = sear.k > 0 ? charred(own, sear.k, sear.seed) : sear.wet > 0 ? wetCoat(own, sear.wet) : own, w = img.width, h = img.height - cut;
  if (h <= 0) return;
  const top = Math.round(y - (r.ay + 1) * S), dw = Math.ceil(w * S), dh = Math.ceil(h * S);
  if (sear.fit && !cut) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1); applyWrithe(ctx, sear.fit, paintedH(sear.who, r.img, r.ay + 1) * S, S * (r.k ?? 1));
    ctx.drawImage(img, 0, 0, w, h, Math.round(-(r.ax + 1) * S), Math.round(-(r.ay + 1) * S), dw, dh); ctx.restore(); return;
  }
  const who = sear.e, F = cut || who == null ? null : r.img.front;                      // tiene a uno abrazado: el brazo de este lado va después del otro (embrace.js)
  if (face >= 0 && !tilt) { const a = [Math.round(x - (r.ax + 1) * S), top, dw, dh]; ctx.drawImage(img, 0, 0, w, h, ...a); if (F) overlay(ctx, who, img, F, a, performance.now()); return; }
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  if (face < 0) ctx.scale(-1, 1);
  if (tilt) ctx.rotate(tilt);
  const a = [Math.round(-(r.ax + 1) * S), Math.round(-(r.ay + 1) * S), dw, dh]; ctx.drawImage(img, 0, 0, w, h, ...a); if (F) overlay(ctx, who, img, F, a, performance.now());
  ctx.restore();
}
