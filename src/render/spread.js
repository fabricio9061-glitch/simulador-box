// Los que están quietos en el mismo lugar (durmiendo, echados, posados en la misma rama o en el mismo nido) se dibujan
// uno al lado del otro en vez de uno encima del otro. Es solo el dibujo: en el mundo siguen en su lugar.

// n lugares alrededor del punto, en filas de a 2 o 3 (centrados); 1 = el ancho (o el alto) de uno.
export function slots(n) {
  const cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i % cols;
    out.push([c - (inRow - 1) / 2 + (r % 2 && inRow === cols ? 0.22 : 0), r - (rows - 1) / 2]);
  }
  return out;
}

const NONE = [];
const clamp = v => Math.max(-1.2, Math.min(1.2, v));
// items: los que están quietos. pos(it) → [u, v]: dónde se ve (u: a lo ancho, v: a lo alto de la pantalla, en casillas).
// size(it) → [ancho, alto] de su dibujo. key(it): un número fijo de cada uno, para que el orden no cambie entre cuadros.
// Devuelve un Map con [du, dv] para los que hay que correr. Primero los que están en el mismo punto se ponen en filas;
// después se empujan de a pares hasta que ninguno tape a otro (de costado, mejor que uno delante del otro).
export function spreadOut(items, pos, size, key) {
  const n = items.length, P = items.map(pos), S = items.map(size), off = items.map(() => [0, 0]);
  const order = items.map((_, i) => i).sort((a, b) => key(items[a]) - key(items[b]));
  const cells = new Map(), cellOf = i => Math.floor(P[i][0]) + Math.floor(P[i][1]) * 65536;
  for (const i of order) { const k = cellOf(i); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }
  const near = (i, f) => {
    const cx = Math.floor(P[i][0]), cy = Math.floor(P[i][1]);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const j of cells.get(cx + dx + (cy + dy) * 65536) ?? NONE) if (j !== i) f(j);
  };
  // 1) en el mismo punto (más cerca que media figura): en filas
  const group = new Array(n).fill(-1), groups = [];
  for (const i of order) {
    if (group[i] >= 0) continue;
    const g = [i]; group[i] = groups.length;
    near(i, j => { if (group[j] < 0 && Math.abs(P[j][0] - P[i][0]) < S[i][0] * 0.45 && Math.abs(P[j][1] - P[i][1]) < S[i][1] * 0.45) { group[j] = group[i]; g.push(j); } });
    groups.push(g);
  }
  for (const g of groups) {
    if (g.length < 2) continue;
    g.sort((a, b) => key(items[a]) - key(items[b]));
    const s = slots(g.length);
    g.forEach((i, k) => { off[i][0] = s[k][0] * S[i][0] * 0.9; off[i][1] = s[k][1] * S[i][1] * 0.9; });
  }
  // 2) los que todavía se tapan con un vecino: se empujan
  const pairs = [];
  for (let i = 0; i < n; i++) near(i, j => { if (j > i) pairs.push([i, j]); });
  for (let it = 0; it < 8; it++) {
    let moved = false;
    for (const [i, j] of pairs) {
      const mu = (S[i][0] + S[j][0]) / 2 * 0.8, mv = (S[i][1] + S[j][1]) / 2 * 0.8;
      let du = P[j][0] + off[j][0] - P[i][0] - off[i][0], dv = P[j][1] + off[j][1] - P[i][1] - off[i][1];
      if (Math.abs(du) >= mu || Math.abs(dv) >= mv) continue;
      if (Math.abs(du) < 1e-4) du = key(items[i]) < key(items[j]) ? 1e-4 : -1e-4;
      const ou = mu - Math.abs(du), ov = mv - Math.abs(dv);
      if (ou * 0.35 <= ov) { const s = Math.sign(du); off[i][0] -= s * ou / 2; off[j][0] += s * ou / 2; }   // de costado
      else { const s = Math.sign(dv) || 1; off[i][1] -= s * ov / 2; off[j][1] += s * ov / 2; }
      moved = true;
    }
    if (!moved) break;
  }
  const out = new Map();
  items.forEach((it, i) => { if (Math.abs(off[i][0]) > 1e-3 || Math.abs(off[i][1]) > 1e-3) out.set(it, [clamp(off[i][0]), clamp(off[i][1])]); });
  return out;
}
