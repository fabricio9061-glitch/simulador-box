// Cómo se ven nacer los más chicos (la simulación: world/tiny-birth.js).
import { cloudsOf } from '../world/tiny-birth.js';
import { hash } from '../core/rng.js';
const TAU = Math.PI * 2;
// Bajo el agua: renacuajo o pez. P: el punto del dibujo. st: tinyStage.
export function drawFry(ctx, c, [s, u], x, y, P, ms, eye) {
  const tad = c.k === 'tadpole', body = tad ? '#2a2a1e' : '#5c6a66', a = (c.ph ?? 0) * 2, cx = Math.cos(a), cy = Math.sin(a) * 0.7, T = ms / 1000 + (c.ph ?? 0) * 3;
  const dot = (dx, dy, col, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x + dx * P), Math.round(y + dy * P), Math.ceil(w * P), Math.ceil(h * P)); };
  const bead = al => { ctx.globalAlpha = al; dot(-1.5, -1, tad ? 'rgba(236,242,226,0.85)' : 'rgba(214,240,244,0.6)', 3, 2); dot(-1, -1.5, tad ? 'rgba(236,242,226,0.85)' : 'rgba(214,240,244,0.6)', 2, 3); dot(-1, -1.5, 'rgba(255,255,255,0.8)'); ctx.globalAlpha = 1; };
  if (s === 'in') { const jig = Math.sin(T * 1.7) > 0.3 ? Math.sin(ms / 70) * 0.5 : 0; bead(tad ? 0.75 : 1); dot(-0.5 + jig, -0.5, body); dot((c.ph ?? 0) % 1 > 0.5 ? 0.5 : -1.5, 0.5 * jig, body, 1, 0.6); return; }
  const k = s === 'out' ? u : 1, beat = s === 'out' ? Math.sin(ms / 60) : Math.sin(T * 1.3) > 0.4 ? Math.sin(ms / 80) : Math.sin(ms / 420) * 0.4;
  bead(s === 'out' ? 0.8 : Math.max(0, 1 - u * 1.2) * 0.7);                  // la gelatina vacía se deshace
  const n = 4, slip = k * 2.4;                                   // sale la cola primero; la cabeza, al final
  for (let q = n; q >= 0; q--) { const d = slip - 1 + q, off = beat * (q / n) * 1.3; if (s === 'out' && q > k * n + 1) continue; dot(cx * d - cy * off - 0.5, cy * d + cx * off - 0.5, body, q ? 1 : 1.6, q ? 1 : 1.6); }
  if (!tad) { ctx.globalAlpha = s === 'rest' ? 1 - u * 0.8 : 1; dot(cx * slip - 0.5, cy * slip + 0.5, '#e8a84a', 1.4, 1); ctx.globalAlpha = 1; dot(cx * (slip - 1), cy * (slip - 1) - 0.5, eye ?? '#141210', 0.7, 0.7); }
}
// El pulpito baja a los pulsos: entero, casi transparente al principio. Devuelve cuánto le falta para llegar.
export function sinking(ctx, c, [s, u], P, ms) {
  const k = s === 'out' ? 1 - u : 0, a = (c.ph ?? 0) * 3; ctx.globalAlpha = s === 'out' ? 0.12 + 0.6 * u : 0.72 + 0.28 * u;
  return [Math.round(Math.cos(a) * 40 * k) * P, Math.round(-30 * k + Math.sin(ms / 380) * 3 * k) * P];
}
// El erizo o la almeja que baja al fondo del mar: al principio casi transparente. Devuelve true mientras es larva.
export function drawSettler(ctx, c, [s, u], x, y, P, ms) {
  if (s !== 'out') { ctx.globalAlpha = 0.5 + 0.5 * u; return false; }
  const a = (c.ph ?? 0) * 3, k = 1 - u, X = x + (Math.cos(a) * 34 * k + Math.sin(ms / 500 + a) * 4 * k) * P, Y = y + (-22 * k + Math.sin(ms / 340) * 2 * k) * P, kick = Math.floor(ms / 160) % 3;
  const dot = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(X + dx * P), Math.round(Y + dy * P), Math.ceil(w * P), Math.ceil(h * P)); }, tone = c.k === 'urchin' ? '150,110,190' : '226,208,168';
  dot(-1, -2, 3, 3, `rgba(${tone},${(0.45 + 0.4 * u).toFixed(2)})`); dot(-1, -2, 1, 1, 'rgba(255,255,255,0.7)');
  for (const [i, d] of [[-2, 1], [2, 1], [-2, -2], [2, -2]]) dot(i, d + (kick === 1 ? 1 : 0), 1, 1, `rgba(${tone},0.55)`);
  return true;
}
// Las larvas que se van.
export function drawClouds(ctx, grid, cam, t, vw, vh, ms) {
  const now = grid.tickNow ?? 0, P = Math.max(1, Math.round(t / 32));
  for (const c of cloudsOf(grid)) {
    const u = (now - c.at) / (c.until - c.at), x = cam.x + c.x * t, y = cam.y + c.y * t; if (u < 0 || u >= 1 || x < -60 || y < -60 || x > vw + 60 || y > vh + 60) continue;
    for (let k = 0; k < c.n; k++) {
      const v = Math.min(1, Math.max(0, u * 1.35 - k / c.n * 0.35)); if (v <= 0 || v >= 1) continue;
      const a = hash(k, c.at % 997, 5) * TAU, r = (4 + 40 * hash(k, c.at % 997, 6)) * v, hop = Math.abs(Math.sin(ms / 260 + k)) * 2;
      ctx.globalAlpha = Math.min(1, (1 - v) * 1.6) * 0.8; ctx.fillStyle = k % 3 ? '#f0dcc8' : '#d89a7a'; ctx.fillRect(Math.round(x + Math.cos(a) * r * P), Math.round(y + (Math.sin(a) * r * 0.6 - hop - v * 10) * P), P, P);
      if (hash(k, 7) > 0.5) { ctx.fillStyle = '#2a1c18'; ctx.fillRect(Math.round(x + Math.cos(a) * r * P), Math.round(y + (Math.sin(a) * r * 0.6 - hop - v * 10 + 1) * P), P, P); }
    }
    ctx.globalAlpha = 1;
  }
}
// Insectos. S: el punto. body(): el bicho entero en su lugar; husk(): el capullo vacío (mariposa).
export function drawBugBirth(ctx, b, [s, u], x, y, S, ms, over, body, husk) {
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = over ?? c; ctx.fillRect(Math.round(x + dx * S), Math.round(y + dy * S), Math.ceil(w * S), Math.ceil(h * S)); }, f = (b.face ?? 1) < 0 ? -1 : 1;
  const cut = (x0, y0, w, h, dx = 0, dy = 0) => { ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x + x0 * S), Math.round(y + y0 * S), Math.ceil(w * S), Math.ceil(h * S)); ctx.clip(); ctx.translate(Math.round(dx * S), Math.round(dy * S)); body(); ctx.restore(); };
  if (b.k === 'butterfly') {
    ctx.save(); ctx.globalAlpha *= 0.8; husk(); ctx.restore();
    const wide = s === 'out' ? 1.5 : 1.5 + 9 * u;                          // las alas, dobladas y mojadas, se estiran de a poco
    ctx.save(); if (s === 'rest' && u < 0.7) ctx.translate(0, Math.round(Math.sin(ms / 300) * 0.5) * S); cut(-wide, -14, 2 * wide, s === 'out' ? 3 + 14 * u : 18, 0, s === 'out' ? -4 : -4 + 4 * u * u); ctx.restore(); return;
  }
  if (b.k === 'hopper' || b.k === 'cricket') {
    const q = Math.floor(ms / 130 + (b.ph ?? b.x * 9)) % 3 - 1;
    if (s === 'in') { R(-1 + q * 0.5, -0.5, 2, 1, 'rgba(74,50,28,0.6)'); return; }
    R(-2, -0.5, 4, 1, 'rgba(74,50,28,0.55)');                              // el agujerito por donde salen
    if (s === 'out') { const h = 1 + 4 * u, w = Math.sin(ms / 90) * 0.7; R(-0.6, -h * 0.5, 1.3, h * 0.5, '#d8d0a0'); R(-0.6 + w, -h, 1.3, h * 0.5 + 0.5, '#ece6bc'); R(-0.2 + w, -h, 0.7, 0.7, '#2a2418'); return; }   // un gusanito blanco, con los ojos
    R(-f * 4 - 1, -1.4, 2.4, 1.4, 'rgba(238,232,204,0.8)'); R(-f * 4 - 0.4, -2, 1.2, 0.7, 'rgba(238,232,204,0.6)');   // la piel que deja
    const v = Math.min(1, u * 2.5); cut(-9, -12, 18, 13, v < 1 ? Math.sin(ms / 80) * 0.4 : 0, 0); return;
  }
  // Las que rompen un huevito: el cuerpo se va asomando del lado de la cabeza.
  if (b.k === 'mosquito') { cut(-10, -12, 20, 14, 0, 0); return; }        // de pie sobre su piel vacía
  const E = b.k === 'fly' ? ['#9a6238', '#5c3a20'] : b.k === 'caterpillar' ? ['#f2ecc8', '#c8bc84'] : b.k === 'nymph' ? ['#e6ddb0', '#a89c68'] : ['#fbf6e6', '#cfc4a4'], jig = s === 'in' && Math.sin(ms / 400 + (b.ph ?? 0)) > 0.2 ? Math.sin(ms / 60) * 0.4 : 0, back = -f * 4;
  if (s !== 'in') { const v = s === 'out' ? u : 1, w = 3 + 13 * v, tug = s === 'out' ? Math.max(0, Math.sin(ms / 130)) * 0.8 * f : 0; cut(f > 0 ? -5 : 5 - w, -10, w, 12, -f * (1 - v) * 4 + tug, 0); }
  const left = s === 'rest' ? b.k === 'caterpillar' ? 1 - u : Math.max(0, 1 - u * 1.4) : 1; if (left <= 0) return;   // la oruga se la come; las otras quedan ahí y se deshacen
  ctx.save(); ctx.globalAlpha *= b.k === 'caterpillar' ? 1 : left; const w = b.k === 'caterpillar' ? Math.max(0.8, 2.4 * left) : 2.4; R(back - 1.2 + jig, -1.8, w, 1.8, E[1]); R(back - 1.2 + jig, -1.8, w * 0.7, 1, E[0]); if (s !== 'in') R(back - 1.2 + w * 0.6, -1.8, 0.7, 0.7, E[1]); ctx.restore();
}
