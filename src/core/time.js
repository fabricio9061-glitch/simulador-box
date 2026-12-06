// Reloj del juego. Todo se mide en días de juego; la simulación avanza en ticks fijos.
export const TICKS_PER_SECOND = 10;
export const TICKS_PER_DAY = 3600;          // 1 día = 6 minutos reales a velocidad x1 (días y noches largos)
export const SPEEDS = [0, 1, 3, 10];

export class GameClock {
  tick = TICKS_PER_DAY * 0.25;              // empieza a las 06:00 del día 1
  speed = 1;
  #acc = 0;

  // Devuelve cuántos ticks hay que simular para dtMs de tiempo real. El reloj avanza de a uno con step().
  advance(dtMs) {
    this.#acc += Math.min(dtMs, 250) / 1000 * TICKS_PER_SECOND * this.speed;
    const n = Math.floor(this.#acc);
    this.#acc -= n;
    return n;
  }
  step() { this.tick++; }
  get alpha() { return this.#acc; }          // cuánto del próximo tick ya pasó (para dibujar entre un tick y el siguiente)
  get day() { return Math.floor(this.tick / TICKS_PER_DAY) + 1; }
  get dayFraction() { return (this.tick % TICKS_PER_DAY) / TICKS_PER_DAY; }   // 0 = medianoche
  get hour() { return this.dayFraction * 24; }
  get isNight() { const h = this.hour; return h < 6 || h >= 20; }
  label() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    return `Día ${this.day} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  // Oscuridad de 0 (día) a 1 (medianoche), con amanecer y atardecer suaves.
  darkness() {
    const h = this.hour;
    if (h >= 7 && h < 19) return 0;
    if (h >= 5 && h < 7) return 1 - (h - 5) / 2;
    if (h >= 19 && h < 21) return (h - 19) / 2;
    return 1;
  }
}
