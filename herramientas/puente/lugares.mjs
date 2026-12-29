import { open } from './abrir.mjs';
const { pag, shot, close } = await open(+process.argv[2]);
const r = await pag.evaluate(() => {
  const g = __sb.grid, W = g.w, H = g.h, wet = i => (g.lakeId?.[i] ?? -1) >= 0 ? !!g.lakeWet[i] : false, land = (x, y) => g.passable(x, y);
  // componentes de tierra
  const comp = new Int32Array(W * H).fill(-1), size = []; for (let s = 0; s < W * H; s++) if (comp[s] < 0 && land(s % W, s / W | 0)) { const c = size.length, q = [s]; comp[s] = c; let n = 0; while (q.length) { const i = q.pop(); n++; for (const d of [1, -1, W, -W]) { const j = i + d; if (comp[j] < 0 && land(j % W, j / W | 0)) { comp[j] = c; q.push(j); } } } size.push(n); }
  const big = size.indexOf(Math.max(...size)), out = [], dist = (a, b, max) => { const D = new Map([[a, 0]]); let q = [a]; for (let d = 1; q.length && d < max; d++) { const n = []; for (const i of q) for (const k of [1, -1, W, -W]) { const j = i + k; if (D.has(j) || !land(j % W, j / W | 0)) continue; if (j === b) return d; D.set(j, d); n.push(j); } q = n; } return Infinity; };
  let tot = 0; for (let y = 2; y < H - 10; y++) for (let x = 2; x < W - 10; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { if (!land(x, y) || wet(y * W + x)) continue; let n = 0; while (n < 9 && wet((y + dy * (n + 1)) * W + x + dx * (n + 1))) n++; if (n < 2 || n > 7) continue; const ex = x + dx * (n + 1), ey = y + dy * (n + 1); if (!land(ex, ey)) continue; tot++; const a = comp[y * W + x], b = comp[ey * W + ex]; const other = a !== b; const d = other ? Infinity : dist(y * W + x, ey * W + ex, 120); if (d > n * 5 + 14) out.push({ x, y, v: dy, n, d: d === Infinity ? -1 : d, sz: other ? Math.min(size[a], size[b]) : null, sea: !!g.lakes[g.lakeId[(y + dy) * W + x + dx]]?.sea }); }
  return { W, H, sizes: size.filter(s => s > 30).sort((a, b) => b - a).slice(0, 12), tot, n: out.length, same: out.filter(o => o.sz == null).length, sample: out.filter(o => o.sz == null || o.sz > 60).sort((a, b) => a.n - b.n).filter((o, i, L) => !L.slice(0, i).some(q => Math.hypot(q.x - o.x, q.y - o.y) < 9)).slice(0, 30).map(o => JSON.stringify(o)) };
});
console.log(process.argv[2], r); await close();
