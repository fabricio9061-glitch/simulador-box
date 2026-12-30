// Dónde esconderse: el árbol que tapa. Lo usan Pie Grande (ai/bigfoot.js) y la gente que se esconde de él (ai/jobs/bigfoot-jobs.js).
// p: desde dónde · from: de quién (o null) · r: hasta dónde busca · woods: cuánto importa que haya más árboles alrededor. Devuelve [x, y] o null.
export function coverFrom(grid, p, from, r, woods = 1, ok = null) {
  const W = grid.w, cx = Math.floor(p.x), cy = Math.floor(p.y); let best = null, bs = -1e9;
  for (let y = Math.max(1, cy - r); y <= Math.min(grid.h - 2, cy + r); y++) for (let x = Math.max(1, cx - r); x <= Math.min(W - 2, cx + r); x++) {
    if (!grid.tree[y * W + x]) continue;
    // El lugar que el tronco tapa: del otro lado del que mira; atrás (al norte) es donde de verdad no se lo ve.
    for (const [a, b] of [[0, -1], [1, 0], [-1, 0], [1, -1], [-1, -1]]) {
      const tx = x + a, ty = y + b; if (grid.tree[ty * W + tx] || !grid.passable(tx, ty, false) || grid.blocked[ty * W + tx] || ok && !ok(tx, ty)) continue;
      const d = Math.hypot(tx - cx, ty - cy); if (d > r) continue;
      let s = -d * 0.22 + (b < 0 && !a ? 0.9 : 0);
      if (from) { const far = Math.hypot(tx + 0.5 - from.x, ty + 0.5 - from.y), now = Math.hypot(p.x - from.x, p.y - from.y); if (far < now - 1) continue; s += Math.min(9, far - now) * 0.34 + (Math.hypot(x + 0.5 - from.x, y + 0.5 - from.y) < far ? 0.8 : 0); }
      if (woods) { let n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (grid.tree[(ty + v) * W + tx + u]) n++; s += Math.min(8, n) * 0.22 * woods; }
      if (s > bs) { bs = s; best = [tx, ty]; }
    }
  }
  return best;
}
