// El susurro, dibujado: motas de luz que bajan en espiral hasta la cabeza del que lo está escuchando, y un anillo de luz en el suelo
// adonde le dijeron que vaya. Solo píxeles de luz, sin letras. La simulación está en world/whisper.js.
const LIGHT = ['#d8c8ff', '#ffffff', '#b8a0f0', '#fff0c8'];
const TAU = Math.PI * 2;
// list: [{ x, y, h, k }] los que lo están pensando (h: altura de la cabeza, en casillas). spots: [{ x, y }] los lugares.
export function drawWhispers(ctx, cam, tile, vw, vh, now, list, spots) {
  const t = tile * cam.z, q = Math.max(1, Math.round(t / 11));
  for (const s of spots) {
    const x = cam.x + s.x * t, y = cam.y + s.y * t; if (x < -t * 2 || y < -t * 2 || x > vw + t * 2 || y > vh + t * 2) continue;
    for (let r = 0; r < 2; r++) {
      const u = (now / 2200 + r / 2) % 1, R = (0.25 + u * 0.75) * Math.max(t, 14);
      ctx.globalAlpha = (1 - u) * 0.85; ctx.fillStyle = LIGHT[r];
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R * 0.55), q, q); }
    }
  }
  for (const o of list) {
    const x = cam.x + o.x * t, y = cam.y + (o.y - o.h) * t; if (x < -t * 2 || y < -t * 2 || x > vw + t * 2 || y > vh + t * 3) continue;
    const S = Math.max(t, 16);
    for (let i = 0; i < 16; i++) {
      const u = (now / 1500 + i / 16) % 1, a = i * 2.4 + u * 5, r = (1 - u) * 0.75 * S;
      ctx.globalAlpha = Math.min(1, u * 4) * (u > 0.85 ? (1 - u) / 0.15 : 1); ctx.fillStyle = LIGHT[i % LIGHT.length];
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - (1 - u) * 1.3 * S + Math.sin(a) * r * 0.3), q, i % 3 ? q : q * 2);
    }
  }
  ctx.globalAlpha = 1;
}
