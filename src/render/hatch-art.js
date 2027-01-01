// El huevo que se abre (la simulación: world/hatching.js). Se mueve, se le hace una rajadura que da la vuelta, salta la tapa y la cría asoma.
import { hash } from '../core/rng.js';
// ancho y alto en puntos del dibujo de su especie, y colores: contorno, sombra, medio, luz (y pintas)
const EGG = {
  heron: [5, 6, '#4e6e70', '#7ea8a8', '#a4cac4', '#cfe6dc'], owl: [5, 6, '#77736c', '#b4b0a8', '#e2ded4', '#fffdf6'], eagle: [6, 7, '#6e6250', '#a89c88', '#d8ccb4', '#f2ead8', '#96785a'], vulture: [6, 7, '#6a5e52', '#a4988a', '#d6cabc', '#f0e8dc', '#7e4e3a'],
  swallow: [3, 4, '#7e7266', '#b8aca0', '#e8dccc', '#fbf4e8', '#a87860'], parrot: [4, 5, '#837b70', '#c8bca8', '#ece4d6', '#fffdf6'], toucan: [4, 5, '#837b70', '#c8bca8', '#ece4d6', '#fffdf6'],
  duck: [5, 6, '#6c705c', '#a8ae94', '#ced4b8', '#eaeed8'], penguin: [9, 11, '#6e7672', '#a8b0aa', '#d6dcd4', '#f6f8f0'], caiman: [5, 7, '#7c705c', '#b8a98c', '#e2d6ba', '#f8f0dc'],
  chicken: [5, 6, '#6a4e36', '#b8946c', '#e0c49c', '#f6e4c4'], snake: [7, 4, '#7a7058', '#bcae90', '#e6dcc2', '#fbf6e6'],
};
const kept = new Map();
// part: 'whole', 'low' (la de abajo, con el borde dentado) o 'cap' (la tapa). crack: 0 a 6.
function shell(kind, part, crack) {
  const key = kind + part + crack; let c = kept.get(key); if (c) return c;
  const [w, h, ...C] = EGG[kind], W = w + 2, H = h + 2, line = h * (kind === 'snake' ? 0.5 : 0.42);
  c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), P = (i, j, k) => { x.fillStyle = k; x.fillRect(i, j, 1, 1); };
  const inside = (i, j) => { const u = (i + 0.5 - W / 2) / (w / 2), v = (j + 0.5 - H / 2) / (h / 2); return u * u * (v < 0 && kind !== 'snake' ? 1 + v * -0.35 : 1) + v * v < 1.02; };
  const edge = i => Math.round(line + 1) + [0, 1, 0, -1][i & 3], has = (i, j) => inside(i, j) && (part === 'whole' || (part === 'low' ? j >= edge(i) : j < edge(i)));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (has(i, j)) { const u = (i + 0.5 - W / 2) / (w / 2), v = (j + 0.5 - H / 2) / (h / 2), l = -u * 0.55 - v * 0.8; P(i, j, C[4] && hash(i, j, 9) > 0.8 ? C[4] : part === 'low' && j === edge(i) ? C[3] : l > 0.35 ? C[3] : l > -0.35 ? C[2] : C[1]); }
    else if (has(i - 1, j) || has(i + 1, j) || has(i, j - 1) || has(i, j + 1)) P(i, j, part === 'low' && inside(i, j) ? '#4a3a30' : C[0]);
  }
  if (part === 'whole' && crack > 0) { const n = Math.ceil(w * crack / 6), i0 = Math.round((W - n) / 2); for (let i = i0; i < i0 + n; i++) if (inside(i, edge(i))) P(i, edge(i), C[0]); if (crack > 3) P(W >> 1, edge(W >> 1), '#2c2018'); }
  kept.set(key, c); return c;
}
const put = (ctx, img, x, y, S, tilt = 0) => { const w = Math.ceil(img.width * S), h = Math.ceil(img.height * S); if (!tilt) { ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h + S), w, h); return; } ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(tilt); ctx.drawImage(img, Math.round(-w / 2), Math.round(-h + S), w, h); ctx.restore(); };
export const eggHigh = kind => EGG[kind][1];
// st: lo que da eggStage. body(): dibuja a la cría entera en su lugar, subida `lift` píxeles de pantalla.
export function drawHatch(ctx, kind, [st, u], x, y, S, ms, seed, body) {
  const [w, h] = EGG[kind];
  if (st === 'egg' || st === 'crack') {
    const beat = (ms / 1000 * (st === 'egg' ? 0.5 : 0.8) + seed) % 1, push = beat < 0.35 ? Math.sin(beat / 0.35 * Math.PI * 4) * (st === 'egg' ? 0.1 : 0.16) : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(Math.round(x - w * 0.4 * S), Math.round(y), Math.ceil(w * 0.9 * S), Math.max(1, Math.round(S)));
    put(ctx, shell(kind, 'whole', st === 'crack' ? Math.min(6, 1 + Math.floor(u * 6)) : 0), x, y, S, Math.round(push * 20) / 20);
    return;
  }
  if (st !== 'out') { body(0); return; }
  ctx.save(); const dy = sinkIn(ctx, kind, u, x, y, S); body(dy); ctx.restore(); openShell(ctx, kind, u, x, y, S, seed);
}
// La cría sube de adentro de la cáscara, de a empujones: recorta en el borde (dentro de un save) y devuelve cuánto más abajo se dibuja.
export function sinkIn(ctx, kind, u, x, y, S) {
  const h = EGG[kind][1], v = Math.max(0, Math.min(1, u - Math.sin(u * Math.PI * 6) * 0.05)), R = 60 * S, line = y - h * 0.5 * S;
  ctx.beginPath(); ctx.rect(Math.round(x - R), Math.round(line - R), Math.round(2 * R), Math.round(R + S)); ctx.clip();
  return Math.round(((1 - v) * 1.3 - 0.25) * h * S);
}
// La mitad de abajo, por delante de ella, y la tapa que cae al costado.
export function openShell(ctx, kind, u, x, y, S, seed) {
  const [w, h] = EGG[kind], side = seed % 1 > 0.5 ? 1 : -1, k = Math.min(1, u * 4);
  put(ctx, shell(kind, 'low', 0), x, y, S);
  put(ctx, shell(kind, 'cap', 0), x + side * (w * 0.9 * k) * S, y + (h * 0.5 * k * k - h * 0.12 * Math.sin(k * Math.PI) * 4) * S, S, side * k * 1.9);
}
// Uno que no va a nacer (world/egg-fate.js): el roto, media cáscara con la yema derramada; el podrido, entero, gris verdoso y con manchas.
export function drawBadEgg(ctx, kind, why, x, y, S) {
  if (!EGG[kind]) return; const [w, h] = EGG[kind], R = (a, b, c, d, k) => { ctx.fillStyle = k; ctx.fillRect(Math.round(x + a * S), Math.round(y + b * S), Math.ceil(c * S), Math.ceil(d * S)); };
  R(-w * 0.45, 0, w, 1, 'rgba(0,0,0,0.18)');
  if (why !== 'broken') { put(ctx, moldy(kind), x, y, S, kind === 'snake' ? 0 : 0.35); return; }
  R(-w * 0.75, -0.4, w * 1.5, 1.6, 'rgba(232,236,214,0.5)'); R(-w * 0.1, -0.8, w * 0.75, 2, '#d8922a'); R(0, -0.8, w * 0.5, 1, '#f6c648');
  put(ctx, shell(kind, 'low', 0), x - w * 0.4 * S, y + S * 0.5, S, -0.6);
}
function moldy(kind) {
  const key = kind + 'moldy'; let c = kept.get(key); if (c) return c; const a = shell(kind, 'whole', 0), m = ['#343a30', '#4c5240', '#6c7258', '#8a8f70'], C = EGG[kind].slice(2);
  c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const x = c.getContext('2d'), A = a.getContext('2d').getImageData(0, 0, a.width, a.height).data;
  for (let j = 0; j < a.height; j++) for (let i = 0; i < a.width; i++) { const q = (j * a.width + i) * 4; if (!A[q + 3]) continue; const k = C.indexOf('#' + [A[q], A[q + 1], A[q + 2]].map(v => v.toString(16).padStart(2, '0')).join('')); x.fillStyle = m[k < 0 || k > 3 ? 2 : k > 0 && hash(i, j, 31) > 0.84 ? 0 : k]; x.fillRect(i, j, 1, 1); }
  kept.set(key, c); return c;
}
// Lo que queda en el suelo.
export function drawShellBits(ctx, kind, x, y, S, seed, k) {
  if (!EGG[kind]) return; const w = EGG[kind][0]; ctx.globalAlpha = Math.min(1, k * 4);
  put(ctx, shell(kind, 'low', 0), x - w * 0.7 * S, y + S, S, -0.5); put(ctx, shell(kind, 'cap', 0), x + w * 0.9 * S, y + 2 * S, S, 1.8 + (seed % 1)); ctx.globalAlpha = 1;
}
