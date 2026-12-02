// Cámara 2D: posición en pantalla (x, y) y zoom (z), en píxeles CSS.
export class Camera {
  x = 0; y = 0; z = 1;
  fit(viewW, viewH, worldW, worldH) {
    this.z = Math.min(viewW / worldW, viewH / worldH) * 0.96;
    this.x = (viewW - worldW * this.z) / 2;
    this.y = (viewH - worldH * this.z) / 2;
  }
  zoomAt(factor, sx, sy) {
    const nz = Math.max(0.3, Math.min(12, this.z * factor));
    this.x = sx - (sx - this.x) * nz / this.z;
    this.y = sy - (sy - this.y) * nz / this.z;
    this.z = nz;
  }
  pan(dx, dy) { this.x += dx; this.y += dy; }
  toWorld(sx, sy) { return [(sx - this.x) / this.z, (sy - this.y) / this.z]; }
}
