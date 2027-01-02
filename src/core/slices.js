// Reparte cada paso del mundo entre varios cuadros. A x1 hay un paso cada seis cuadros: si se hace entero en uno, ese cuadro tarda más que
// los demás y se nota un tironcito diez veces por segundo. Acá el paso se corta en pedazos (los yield de worldStep(), en main.js), se hace uno
// por cuadro y termina antes de que toque el siguiente. Los seres hacen lo mismo, en el mismo orden: lo único que cambia es cuándo se calcula.
//
// Mientras el paso está a medias se sigue dibujando el anterior. Por eso todo se ve `lag` pasos más tarde (menos de una décima de segundo),
// y lo que mueve a los animales grandes (desde el pedazo LAST en adelante) va junto, en el cuadro en que el paso termina.
import { GameClock } from './time.js';

export const LAST = 1;                                                   // lo que devuelve el yield de antes de movementSystem
const kindOf = tick => (tick % 200 === 0 ? 3 : tick % 50 === 0 ? 2 : tick % 10 === 0 ? 1 : 0);   // los pasos múltiplos de 10, 50 y 200 traen más trabajo

// El reloj del juego, que además sabe qué hora es en lo que se está viendo.
export class SliceClock extends GameClock {
  mid = false; lag = 0; queue = 0;                                       // mid: hay un paso a medias; queue: los que tocaban y no empezaron
  get frac() { return super.alpha; }                                     // cuánto del próximo paso ya pasó
  get alpha() { return Math.max(0, Math.min(0.999, super.alpha + (this.mid ? 1 + this.queue : 0) - this.lag)); }   // para dibujar a cada uno entre donde estaba y donde está
  get now() { return this.tick - (this.mid ? 1 : 0) + this.alpha; }      // la hora de lo que se ve, en pasos con decimales
}

// Los mismos cálculos se pueden pedir fuera de worldStep, por ejemplo al fundar un pueblo.
// Ahí hacen falta todos los tramos y el resultado en el momento.
export function finishSteps(it) {
  let step;
  do step = it.next(); while (!step.done);
  return step.value;
}

export class Slices {
  #clock; #make; #it = null; #ready = false; #spent = 0; #kind = 0; #cost = [6, 10, 14, 18]; #beat = 1 / 6; #all = 0; #mean = 0;
  constructor(clock, make) { this.#clock = clock; this.#make = make; }
  get mid() { return !!this.#it; }
  // Lo menos que hay que darle por cuadro (ms) para que x3 y x10 no terminen yendo más lento que x1: alcanza para x1,5, y nunca más de medio cuadro.
  least(frame) { return Math.min(frame / 2, this.#mean * 1.5 * frame / 100); }

  // Un paso a medias se termina ya: antes de que quien juega toque algo, de guardar, de pausar.
  finish() { if (!this.#it) return 0; while (!this.#it.next().done); this.#end(); return 1; }
  drop() { this.#it = null; this.#clock.queue = 0; this.#clock.mid = false; }   // el mundo se cambió por otro
  #begin() { this.#clock.queue--; this.#clock.step(); this.#it = this.#make(); this.#ready = false; this.#spent = 0; this.#kind = kindOf(this.#clock.tick); this.#clock.mid = true; }
  #end() { this.#it = null; this.#clock.mid = false; }

  // Lo que toca en este cuadro. due: pasos nuevos; dt: lo que duró el cuadro anterior; whole: sin cortar (hay algo en la mano o un tornado, que se dibujan
  // con lo que el paso va cambiando). stop: si después de un paso hay que frenar. room: cuántos ms puede usar, si
  // quien llama ya hizo la cuenta (a x3 y x10). Devuelve cuántos pasos terminó.
  run(due, dt, whole, stop = () => false, room = 0) {
    const c = this.#clock, t0 = performance.now(); let done = 0;
    this.#beat += (Math.min(1, dt / 100 * c.speed) - this.#beat) * 0.1;  // cuántos pasos pasan por cuadro
    c.queue = Math.min(4, c.queue + due);
    if (!this.#it) c.lag = Math.max(0, Math.min(0.8, 1 - this.#beat * 1.2));   // termina un cuadro antes de que toque el que sigue
    const cap = room ? room : c.queue > 1 ? 18 : Math.max(c.speed > 1 ? 8 : 6, Math.min(18, dt * 0.35));
    for (;;) {
      if (!this.#it) {
        if (!c.queue || (whole && c.frac + c.queue - 1 < c.lag)) break;
        this.#begin();
      }
      if (whole) { this.finish(); done++; if (stop()) { c.queue = 0; break; } if (performance.now() - t0 > cap) break; continue; }
      // rest: lo que queda de este cuadro. Si recién terminó un paso, el que sigue usa solo eso, y no el cuadro entero de nuevo (v950).
      const at = c.frac + c.queue, left = Math.ceil((c.lag - at) / this.#beat), a = performance.now();
      if (!this.#ready) {
        const est = this.#cost[this.#kind], rest = cap - (a - t0), some = left > 0 ? Math.min(rest, Math.max(0.6, Math.max(est - this.#spent, est * 0.15) / left * (left > 1 ? 1.1 : 1.4))) : rest;
        let now = a; do { if (this.#it.next().value === LAST) { this.#ready = true; break; } now = performance.now(); } while (now - a < some);
        this.#spent += performance.now() - a;
        if (!this.#ready) break;
        this.#cost[this.#kind] += (this.#spent - this.#cost[this.#kind]) * 0.15;
      }
      if (at < c.lag) break;
      this.finish(); done++;
      if (stop()) { c.queue = 0; break; }                               // pasó algo grande y el mundo se frena en este paso
      if (performance.now() - t0 > cap) break;
    }
    this.#all += performance.now() - t0; if (done) { const each = this.#all / done; this.#mean += (each - this.#mean) * 0.05; this.#all = 0; }   // lo que cuesta un paso entero
    return done;
  }
}
