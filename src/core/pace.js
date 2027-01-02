// A qué ritmo avanza el mundo de verdad. Dos cosas: medir la velocidad real (el aparato puede no llegar a la que se pidió) y repartir el
// tiempo entre la simulación y el dibujo. Nunca se saltea ni se junta un paso: cuando se dibuja menos, los seres viven exactamente lo mismo.
import { SPEEDS, TICKS_PER_SECOND } from './time.js';

export const MAX_SPEED = 100;                                             // «Máx»: lo que dé el aparato (ninguno llega a x100)
export const PACES = [...SPEEDS, MAX_SPEED];
export const paceName = s => (s === MAX_SPEED ? 'Máx' : `x${s}`);

const phone = globalThis.matchMedia?.('(pointer:coarse)');
// ms: lo que puede simular de corrido · duty: parte del tiempo que trabaja (el resto descansa, para que no se caliente) · draw: parte que dibuja
const PLAN = { calm: { ms: 18, duty: 1, draw: 1 }, max: { ms: 60, duty: 0.95, draw: 0.08 }, maxPhone: { ms: 34, duty: 0.65, draw: 0.12 } };

export class Pace {
  #marks = []; #at = 0; #rest = 0; #drawn = 0; #cost = 0; #ticks = 0;
  real = null;                                                            // velocidad real de los últimos dos segundos; null: todavía no se sabe

  reset() { this.#marks.length = 0; this.real = null; this.#ticks = 0; this.#rest = 0; }
  // x1, x3 y x10 se dibujan en todos los cuadros; en «Máx», cada tanto.
  plan(speed) {
    if (speed >= MAX_SPEED) return phone?.matches ? PLAN.maxPhone : PLAN.max;
    return PLAN.calm;
  }
  // A x10 el mundo pide más de lo que muchos aparatos pueden. Usa lo que deja el dibujo: hasta completar un cuadro de 60 por segundo si dibujar le lleva
  // poco, o uno de 30 si no. Lo que no entra se atrasa (y al lado del reloj dice a cuánto va), pero la pantalla sigue pareja. (Antes hacía pasos enteros
  // y dibujaba cada tanto: en una PC común daba 4 cuadros por segundo.)
  room(fit = 1) { const d = this.#cost + 2; return d < 9 ? Math.max(3, 15.5 * fit - d) : Math.max(8, 32 - d); }   // fit: cuánto del cuadro aguanta el aparato (relay.js)
  // ¿Le toca simular ahora, o está descansando?
  mayRun(now) { return now >= this.#rest; }
  ran(now, ms, ticks, plan) { this.#ticks += ticks; if (plan.duty < 1) this.#rest = now + ms / plan.duty; }
  // ¿Se dibuja este cuadro? busy: quien juega está tocando o moviendo el mapa, y ahí se dibuja siempre.
  mayDraw(now, plan, busy) { return busy || plan.draw === 1 || now - this.#drawn >= Math.min(1000, this.#cost / plan.draw); }
  drew(now, ms) { this.#drawn = now; this.#cost = this.#cost ? this.#cost * 0.7 + ms * 0.3 : ms; }
  // Se llama en cada cuadro en que el mundo corre.
  measure(now) {
    if (now - this.#at > 1000) this.#marks.length = 0;                    // hubo un corte (la pestaña escondida, el menú): se empieza de nuevo
    this.#at = now; this.#marks.push([now, this.#ticks]);
    while (now - this.#marks[0][0] > 2500) this.#marks.shift();
    const [t, n] = this.#marks[0];
    if (now - t > 1200) this.real = (this.#ticks - n) / (now - t) * 1000 / TICKS_PER_SECOND;
  }
  // Lo que se lee al lado del reloj («va a x4», el «va a» lo pone el estilo): nada si va como se pidió.
  text(speed) {
    if (!speed || this.real == null || (speed < MAX_SPEED && this.real > speed * 0.9)) return '';
    return `x${(this.real < 9.95 ? this.real.toFixed(1).replace(/\.0$/, '') : String(Math.round(this.real))).replace('.', ',')}`;
  }
}
