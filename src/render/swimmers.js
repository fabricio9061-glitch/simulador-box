// Los que nadan bajo el agua, vistos desde arriba (peces de laguna y renacuajos), con el cuerpo de verdad: una cadena de
// puntos que sigue el camino exacto que hizo la cabeza (como en Rain World), así al girar el cuerpo se curva por donde
// pasó; encima, la onda del coletazo que corre de la cabeza a la cola, más rápida y más amplia cuando huye o persigue.
const ST = new WeakMap();
// c: la criatura; hx, hy: su cabeza (en casillas); n: puntos; seg: largo de cada tramo (casillas); fast: apurado.
export function swimChain(c, hx, hy, n, seg, dt, fast, f, dir = [f, 0], wave = 1) {
  let s = ST.get(c);
  if (!s || s.n !== n || Math.hypot(s.p[0][0] - hx, s.p[0][1] - hy) > seg * n * 3) {
    s = { n, ph: Math.random() * 6, p: [] };
    for (let i = 0; i < n; i++) s.p.push([hx - dir[0] * i * seg, hy - dir[1] * i * seg]);
    ST.set(c, s);
  }
  const P = s.p, moved = Math.hypot(P[0][0] - hx, P[0][1] - hy);
  P[0][0] = hx; P[0][1] = hy;
  for (let i = 1; i < n; i++) {                                         // cada punto va detrás del anterior, a su distancia
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
    if (d > seg) { b[0] = a[0] + dx / d * seg; b[1] = a[1] + dy / d * seg; }
    else if (d < seg * 0.3 && moved < 1e-4) { b[0] += (a[0] - dir[0] * seg - b[0]) * 0.02; b[1] += (a[1] - dir[1] * seg - b[1]) * (dir[1] ? 0.02 : 0); }   // quieto: se estira despacio hacia atrás
  }
  const speed = moved / Math.max(dt / 1000, 1e-3) / seg;                 // tramos por segundo
  s.ph += (dt / 1000) * (fast ? 16 : 4 + Math.min(8, speed * 1.5));
  const amp = (fast ? 0.55 : 0.25 + Math.min(0.3, speed * 0.05)) * seg * wave;
  // con la onda: cada punto se corre de costado (perpendicular a su tramo), más hacia la cola
  return P.map((p, i) => {
    const q = P[Math.max(0, i - 1)], r = P[Math.min(n - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], d = Math.hypot(dx, dy) || 1;
    const w = Math.sin(s.ph - i * 0.9) * amp * (i / (n - 1)) ** 1.4;
    return [p[0] - dy / d * w, p[1] + dx / d * w];
  });
}
// Pinta la cadena: ancho por punto (en píxeles del dibujo), con el lomo oscuro y la aleta de la cola.
export function paintSwimmer(ctx, pts, widths, cam, t, P, body, back, tailW = 2, fin = null) {
  const snap = v => Math.round(v / P) * P, n = pts.length;
  if (fin && n > 3) {                                                     // las aletas de los costados, abiertas y un poco para atrás
    const [x0, y0] = pts[1], [x1, y1] = pts[2], d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d, w = widths[1] / 2 + 0.5;
    ctx.fillStyle = fin;
    for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const x = cam.x + x0 * t + (ux * k * 0.9 - uy * sd * (w + k * 0.8)) * P, y = cam.y + y0 * t + (uy * k * 0.9 + ux * sd * (w + k * 0.8)) * P; ctx.fillRect(snap(x - P / 2), snap(y - P / 2), P, P); }
  }
  ctx.fillStyle = body;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], w = widths[i], steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * t / P));
    for (let k = 0; k < steps; k++) {
      const f = k / steps, x = cam.x + (x0 + (x1 - x0) * f) * t, y = cam.y + (y0 + (y1 - y0) * f) * t, ww = Math.max(1, Math.round(w + (widths[i + 1] - w) * f));
      ctx.fillRect(snap(x - ww * P / 2), snap(y - ww * P / 2), ww * P, ww * P);
    }
  }
  if (back) {                                                            // el lomo
    ctx.fillStyle = back;
    for (let i = 0; i < n - 2; i++) { const [x, y] = pts[i]; ctx.fillRect(snap(cam.x + x * t - P / 2), snap(cam.y + y * t - P / 2), P, P); }
  }
  const [ax, ay] = pts[n - 2], [bx, by] = pts[n - 1], dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  ctx.fillStyle = body;                                                  // la aleta de la cola, abierta en V
  for (const sd of [-1, 1]) for (let k = 1; k <= tailW; k++) ctx.fillRect(snap(cam.x + (bx + dx / d * k * P / t * 0.8 + nx * sd * k * P / t) * t - P / 2), snap(cam.y + (by + dy / d * k * P / t * 0.8 + ny * sd * k * P / t) * t - P / 2), P, P);
}
