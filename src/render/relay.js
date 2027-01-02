// El dibujo por relevos: que la pantalla vaya a 60 cuadros por segundo aunque el aparato no llegue a armar el mundo entero en cada uno.
//
// Armar un dibujo (cada árbol, cada animal, cada ola) puede costar más que lo que dura un cuadro, y a x3 o x10 el mundo también pide su parte. En vez de
// mostrar menos cuadros, el dibujo se arma de a pedazos en 2 a 4 cuadros (hasta 8 en un aparato flojo). Mientras tanto se vuelve a mostrar el último, y no como una foto: cada
// ser va corrido hasta el lugar exacto donde está en ese momento (gpu.js, over), y la lluvia, las chispas, el fuego y las luces se hacen de nuevo.
// Lo que cambia más de a poco es la postura, que ya iba a unas 15 por segundo (pose.js). Un aparato al que le sobra no usa nada de esto.
//
// Los seres viven igual: esto es solo cómo se reparte el dibujo. Con algo en la mano o la tierra temblando, se dibuja entero.
//
// Si la cámara se mueve (arrastrar, acercar, seguir a uno), el último dibujo se corre o se agranda con ella. Para que no falte un borde, Eye mira hacia
// dónde va la cámara y el dibujo se arma con un margen de ese lado. Si igual no alcanza, ese cuadro se dibuja entero.
const MOST = 4, LEAST = 2;                                                // en cuántos cuadros se reparte cada dibujo
const TIGHT = 0.64;                                                        // lo mínimo del cuadro que se llena
const WEAK = 8, FAST = 6, HUGE = 20;                                                 // y hasta cuántos si ni así llega a 60 (un celular flojo), o si el mundo va atrasado a x10

export class Relay {
  on = false; full = 0; light = 1; cuts = 0; most = MOST; #sim = 0; #since = 0; #pace = 0; #at = 0;                   // full: lo que cuesta un dibujo entero; light: mostrarlo de nuevo con lo de encima; cuts: cuántos cuadros hubo que dibujar enteros igual
  // Cuánto queda en el cuadro (ms) para el dibujo y para el mundo.
  #left(period) { return period * 0.9 * this.fit - this.light - 0.8; }
  // Por relevos, el dibujo usa lo que sobre del cuadro; y a x10 y sin llegar, el mundo también. Pero no todos los aparatos muestran a tiempo un cuadro trabajado hasta el final: un iPhone con 15 ms de
  // trabajo en cada uno daba 42 por segundo (v929). fit: qué parte del cuadro se puede llenar en este. Si llegan tarde cuadros cuyo trabajo entraba en el tiempo, baja enseguida, y si llegan bien
  // sube de a poquito, sin pasar de donde falló la última vez. Si ni con lo mínimo mejora, la demora viene de otro lado y se vuelve a usar entero.
  fit = 1; worked = 0; #top = 1; #topAt = 0; #low = 0; #off = 0; #n = 0; #late = 0;   // worked: los ms de trabajo del cuadro anterior (lo anota main.js)
  #suit(now, period, fast) {
    const late = this.#n > 8 ? this.#late / this.#n : 0; this.#n = this.#late = 0;
    if (!this.on && !fast || now < this.#off) return;
    if (now - this.#topAt > 30000) this.#top = 1;                          // cada tanto prueba de nuevo: pudo haber sido otra cosa
    if (late < 0.12) { this.#low = 0; this.fit = Math.min(1, Math.max(this.fit, this.#top), this.fit + 0.01); return; }
    if (this.fit > TIGHT) { this.#top = this.fit - 0.04; this.#topAt = now; this.fit = Math.max(TIGHT, this.fit - 0.06); this.#low = 0; }
    else if (++this.#low > 12) { this.fit = this.#top = 1; this.#low = 0; this.#off = now + 30000; }
  }
  // Una vez por cuadro. sim: ms que llevó el mundo; behind: el mundo viene atrasado y usaría todo lo que le den. Contesta si conviene repartir.
  // took: lo que tardó el cuadro anterior; fast: a x10 y sin llegar.
  look(now, period, sim, behind, took = period, fast = false) {
    this.#sim += (sim - this.#sim) * 0.05; this.#pace += (Math.min(100, took) - this.#pace) * 0.08;
    this.#n++; if (took > period * 1.4 && this.worked < period) this.#late++;
    if (now - this.#at > 500) {                                            // de a un cuadro más o menos, dos veces por segundo
      this.#at = now; this.#suit(now, period, fast); const slow = this.on && this.#pace > period * 1.12, roomy = this.full / (this.most - 1) + this.#sim < this.#left(period) * 0.8;
      const weak = Math.max(WEAK, Math.min(HUGE, Math.ceil(this.full / 12)));   // con miles a la vista, un dibujo entero lleva todavía más cuadros
      if (slow && this.most < weak || fast && this.on && this.most < FAST) this.most++;
      else if (this.most > MOST && !slow && (!this.on || !fast && roomy || fast && this.most > FAST)) this.most--;
    }
    if (now - this.#since < 700) return this.on;
    const all = this.full + this.#sim + 1, on = this.on ? behind || all > period * 0.65 : (behind && this.full > 4) || all > period * 0.85;
    if (on !== this.on) { this.on = on; this.#since = now; }
    return on;
  }
  whole(ms) { this.full += (ms - this.full) * (this.full ? 0.1 : 1); }
  // Los ms de este cuadro para seguir armando el dibujo: lo que deja el mundo, sin tardar más de `most` cuadros ni apurarse a menos de LEAST.
  // spent: lo que ya gastó el mundo en este cuadro. Si fue un paso pesado, el dibujo cede y sigue en el próximo.
  share(period, behind, spent = 0) {
    const need = behind ? 1e9 : this.#sim * 1.15, much = Math.max(1, this.full / this.most, Math.min(this.full / LEAST, this.#left(period) - need));
    return spent > this.#sim * 1.5 ? Math.max(1, Math.min(much, this.#left(period) - spent)) : much;
  }
  // Y los que puede usar el mundo a x10.
  room(period, behind) { return Math.max(3, this.#left(period) - this.share(period, behind)); }
}

// Hacia dónde va la cámara: cuánto se movió por cuadro, de a poco.
export class Eye {
  #x = null; #y = 0; #z = 1; #vx = 0; #vy = 0; #vz = 0;
  see(cam, vw, vh) {
    const k = cam.z / this.#z, dx = this.#x == null ? 1e9 : cam.x - this.#x, dy = cam.y - this.#y;
    if (Math.abs(dx) > vw || Math.abs(dy) > vh || k > 1.5 || k < 0.66) this.#vx = this.#vy = this.#vz = 0;   // saltó a otro lado
    else { this.#vx += (dx - this.#vx) * 0.4; this.#vy += (dy - this.#vy) * 0.4; this.#vz += (Math.log(k) - this.#vz) * 0.4; }
    this.#x = cam.x; this.#y = cam.y; this.#z = cam.z;
  }
  // El margen de cada lado (izquierda, arriba, derecha, abajo), en píxeles de la página: lo que se va a ver mientras ese dibujo esté en uso.
  pad(cam, vw, vh, frames = MOST * 2 + 1) {
    const k = Math.exp(-this.#vz * frames), px = cam.x + this.#vx * frames, py = cam.y + this.#vy * frames;
    const side = (v, most) => (v < 1 ? 0 : Math.min(Math.ceil(most * 0.25 / 32), Math.ceil(v * 1.15 / 32)) * 32);
    return [side(px * k - cam.x, vw), side(py * k - cam.y, vh), side((vw - px) * k + cam.x - vw, vw), side((vh - py) * k + cam.y - vh, vh)];
  }
}
