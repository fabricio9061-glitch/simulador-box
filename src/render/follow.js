// La cámara que acompaña a un ser: un animal, un bicho, un pez, una persona o un barco. main.js le dice en cada cuadro dónde está y
// en qué punto de la pantalla tiene que quedar (lo que la ficha deja libre). Va con un poquito de retraso, para que un cambio de rumbo
// no sacuda la vista, pero nunca se queda tan atrás que se le escape, ni a x10. Acercar y alejar sigue andando mientras lo sigue.
const LAG = 180, GLIDE = 350, NEAR = 4, SLACK = 0.12;                    // ms que tarda en alcanzarlo y en acomodarse; zoom con el que empieza si estaba más lejos; cuánto de la pantalla se le puede adelantar
export class Follow {
  who = null;                                                            // a quién (la entidad o la criatura); null: a nadie
  start(who, cam, [ax, ay], tile) {
    if (who === this.who) return;
    this.who = who; this.caught = false; this.ax = ax; this.ay = ay;
    [this.x, this.y] = cam.toWorld(ax, ay).map(v => v / tile);           // el lugar del mundo que se ve en ese punto: de ahí sale a buscarlo
    this.zoom = cam.z < 3 ? NEAR : null; this.z = cam.z;
  }
  stop() { const was = this.who != null; this.who = null; return was; }
  step(ms, cam, x, y, [ax, ay], tile, view) {
    const ease = t => 1 - Math.exp(-Math.min(ms, 100) / t);
    if (cam.z !== this.z) this.zoom = null;                              // quien juega cambió el zoom: manda ese
    if (this.zoom) { cam.z += (this.zoom - cam.z) * ease(GLIDE); if (this.zoom - cam.z < 0.01) { cam.z = this.zoom; this.zoom = null; } }
    this.z = cam.z;
    this.ax += (ax - this.ax) * ease(GLIDE); this.ay += (ay - this.ay) * ease(GLIDE);
    const k = ease(this.caught ? LAG : GLIDE), most = view * SLACK / (tile * cam.z);
    this.x += (x - this.x) * k; this.y += (y - this.y) * k;
    const dx = this.x - x, dy = this.y - y, d = Math.hypot(dx, dy);
    if (d < most * 0.5) this.caught = true;
    else if (this.caught && d > most * 6) this.caught = false;           // apareció en otro lado (lo movió la mano, salió de una cueva): va a buscarlo de nuevo, sin salto
    else if (this.caught && d > most) { this.x = x + dx / d * most; this.y = y + dy / d * most; }
    cam.x = this.ax - this.x * tile * cam.z; cam.y = this.ay - this.y * tile * cam.z;
  }
}
