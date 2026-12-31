// El estandarte del enviado: una vara con un paño del color de su pueblo y un nudo blanco, para que de lejos se vea que viene a hablar (ai/jobs/envoy-jobs.js).
const shade = (hex, k) => `rgb(${[1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))).join(',')})`;
// pole: dónde lo agarra (rig-human.js), en puntos del cuerpo; sin eso va clavado al lado. Se dibuja detrás del cuerpo, así los dedos quedan por delante de la vara.
// (cx, by): los pies; s: lo que mide un punto del cuerpo; k: 1 de cerca, 0,5 de lejos; walks: caminando, el paño queda para atrás.
export function drawBanner(ctx, e, p, cx, by, s, k, ms, color, walks, pole, H = 40) {
  const f = p.face < 0 ? -1 : 1, side = p.dir === 'side', u = Math.max(1, s * k), bob = pole ? -pole.dy * u : walks ? Math.round(Math.abs(Math.sin(ms / 140 + e)) * u) : 0;
  const x = Math.round(pole ? cx + (f > 0 ? pole.x - 16 : 15 - pole.x) * s * k : cx + (side ? f * 8 : -f * 9) * s * k), y0 = Math.round(by - (pole && !walks ? 1 : 2) * u - bob), y1 = y0 - H * u, back = pole && !side ? Math.sign(x - cx) : -f;
  ctx.fillStyle = '#3b2413'; ctx.fillRect(x - u, y1 - u, 3 * u, (H + 2) * u); ctx.fillStyle = '#9a6a3a'; ctx.fillRect(x, y1, u, H * u);   // la vara llega hasta el suelo
  ctx.fillStyle = '#e8d9a0'; ctx.fillRect(x - u, y1 - 2 * u, 3 * u, 2 * u);
  const lit = shade(color, 1.18), dark = shade(color, 0.72), edge = shade(color, 0.42), W = 11, T = 9;
  for (let i = 0; i < W; i++) {                                            // el paño, columna por columna: ondea más en la punta
    const w = Math.round(Math.sin(ms / (walks ? 130 : 260) + e - i * 0.7) * (i / W) * 1.8), X = x + back * (i + 1) * u - (back < 0 ? 0 : 0), top = y1 + (1 + w) * u, h = T - (i > W - 4 ? (i - (W - 4)) * 1 : 0), cut = i > W - 4 ? Math.floor((T - h) / 2) : 0;
    ctx.fillStyle = edge; ctx.fillRect(X, top + (cut - 1) * u, u, (h + 2) * u);
    ctx.fillStyle = color; ctx.fillRect(X, top + cut * u, u, h * u); ctx.fillStyle = lit; ctx.fillRect(X, top + cut * u, u, 2 * u); ctx.fillStyle = dark; ctx.fillRect(X, top + (cut + h - 2) * u, u, 2 * u);
    if (i === W - 1) { ctx.fillStyle = edge; ctx.fillRect(X + back * u, top + cut * u, u, h * u); }
  }
  ctx.fillStyle = '#f4f1e6'; ctx.fillRect(x + (back < 0 ? -2 : 0) * u, y1 + 11 * u, 3 * u, 2 * u); ctx.fillStyle = '#cfcab8'; ctx.fillRect(x + (back < 0 ? -2 : 1) * u, y1 + 13 * u, u, 4 * u); ctx.fillRect(x + (back < 0 ? 0 : 2) * u, y1 + 13 * u, u, 3 * u);   // el nudo blanco
}
