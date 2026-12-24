export const TILE = 6;   // píxeles por casilla

// Lo que queda de pantalla alrededor del mapa, en hasta 4 franjas sin encimarse y en píxeles enteros (se meten menos de un
// píxel debajo del mapa, que se dibuja después). Mucho más barato que recortar con clip.
export function aroundMap(ctx, cam, mw, mh, vw, vh) {
  const k = ctx.getTransform().a || 1, up = v => Math.ceil(v * k) / k, dn = v => Math.floor(v * k) / k, lim = (v, m) => Math.max(0, Math.min(m, v));
  const l = lim(up(cam.x), vw), r = lim(dn(cam.x + mw), vw), t = lim(up(cam.y), vh), b = lim(dn(cam.y + mh), vh);
  if (r <= l || b <= t) return [[0, 0, vw, vh]];
  return [[0, 0, vw, t], [0, b, vw, vh - b], [0, t, l, b - t], [r, t, vw - r, b - t]].filter(([, , w, h]) => w > 0 && h > 0);
}
