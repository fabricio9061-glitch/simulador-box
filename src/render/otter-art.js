// La nutria en el agua (desde arriba, from-above.js) con lo que se ve alrededor: el hilo de burbujas cuando bucea, la estela en V cuando asoma.
// Y el pescado que se come sentada en la orilla.
import { otterAbove, TOPS } from './from-above.js?v=738';
import { fishFrame } from './fish.js?v=738';

export function drawOtter(ctx, b, o) {
  const s = b.sw, j = b.job, { x, y, p, ms } = o, q = Math.max(1, Math.ceil(p)), meal = j?.meal, fish = meal && meal.sp >= 0 ? TOPS[meal.sp] ?? TOPS[0] : null;
  const r = otterAbove(s, o.rx, o.ry, ms, { U: o.U / p, pick: o.pick, color: o.color, under: s.under, fast: o.run, fish, ill: o.ill, fps: o.fps, face: o.face, fat: o.fat }), a = r.s.a, ca = Math.cos(a), sa = Math.sin(a), v = Math.min(2, r.s.v ?? 0);
  const dot = (d, w, al, n = 1) => { ctx.globalAlpha = al; ctx.fillRect(Math.round(x + (ca * d - sa * w) * p), Math.round(y + (sa * d + ca * w) * p), q * n, q); };
  ctx.fillStyle = '#eaf6ff';
  if (!s.under && v > 0.15) for (const sd of [-1, 1]) for (let k = 0; k < 11; k++) if ((k + Math.floor(ms / 160)) % 4) dot(15 - k * 2.6, sd * (3.4 + k * 0.95), 0.5 * (1 - k / 11), 2);   // la estela
  ctx.globalAlpha = o.pick ? 1 : s.under ? 0.78 : 0.98; const w = Math.ceil(r.img.width * p); ctx.drawImage(r.img, Math.round(x - r.ax * p), Math.round(y - r.ay * p), w, w);
  ctx.fillStyle = '#eaf6ff';
  if (s.under) for (let k = 0; k < 9; k++) {                              // las burbujas quedan atrás, subiendo
    const t = (ms / 900 + k * 0.37) % 1, d = 5 - (k * 5 + t * 5) * Math.min(1, 0.3 + v * 1.6), h = Math.sin(k * 2.3 + ms / 300) * (1 + k * 0.25), al = 0.75 * (1 - k / 10) * (1 - t * 0.5); dot(d, h, al); if (k % 3 === 0) { dot(d - 1.4, h + 1.3, al * 0.7); dot(d + 1, h - 1.4, al * 0.5); }
  } else { const [hx, hy] = r.head, t = ms / 1400 % 1; ctx.globalAlpha = 0.45 * (1 - t); for (let k = 0; k < 14; k++) { const g = k / 14 * 6.283, d = 5 + t * 4; ctx.fillRect(Math.round(x + (hx + Math.cos(g) * d) * p), Math.round(y + (hy + Math.sin(g) * d * 0.8) * p), q, q); } }   // alrededor de la cabeza
  ctx.globalAlpha = 1;
}
// En la orilla: el pescado en la boca mientras sube, y en el suelo, cada vez más corto, mientras lo come.
export function otterCatch(ctx, b, cx, by, face, dw, scale) {
  const j = b?.job, m = j?.type === 'Fish' || j?.type === 'PawFish' ? j.meal : null; if (!m || m.sp < 0 || b.sw) return;
  const eat = j.phase === 'bank' || j.phase === 'eat', left = eat ? 1 - 0.75 * Math.min(1, j.type === 'PawFish' ? j.t / 70 : (j.ate ?? 0) / (60 + m.L * 70)) : 1, L = Math.max(4, Math.round(Math.min(17, 7 + m.L * 7) * left)), img = fishFrame(m.sp, L, Math.min(3, 1.5 + m.L), { dead: true });
  const w = img.width * scale, h = img.height * scale, x = cx + face * dw * (eat ? 0.34 : 0.4), y = by - (eat ? 1 : 6) * scale - h * 0.5;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
}
