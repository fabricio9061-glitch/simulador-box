// El ataque del que enfermó por el Mutágeno (world/mutagen-sick.js), para cualquier cuerpo: se da vuelta sobre el lomo, patalea, se arquea y rueda.
// Copiado del animal intoxicado de verdad (manual veterinario MSD): cae, el cuello se le va para atrás y las patas se le mueven solas.
// Vale para el dibujo de costado, apoyado en el suelo: se aplasta y se da vuelta sobre su propio eje, que es lo que se ve cuando un cuerpo rueda de lado.
// Las patas y el lomo los mueve cada cuerpo (body.js: D.fit; rig-human.js: lie 'writhe'; snake-body.js: 'writhe'). Los que nadan se sacuden en su lugar.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// now: el paso del mundo, con su pedacito. null: no le está dando un ataque.
export function fitOf(b, now) {
  const T = b?.tox; if (!T || !(now >= T.from && now < T.fit)) return null;
  return Math.max(0.02, Math.min(1, (now - T.from) / 7, (T.fit - now) / 9));   // cae rápido y le cuesta un poco más enderezarse
}
// k: lo de fitOf. t: segundos. q: 0 a 1, para que no se sacudan todos igual. { sy: 1 parado, -1 panza arriba; rot, dx, dy }
export function writheAt(k, t, q = 0) {
  const s = q * 40, roll = Math.max(0, Math.sin(t * 1.9 + s)) ** 3, j = Math.sin(t * 31 + s);
  const flip = k * (1 - 0.3 * roll); let sy = Math.cos(Math.PI * flip); if (Math.abs(sy) < 0.45) sy = sy < 0 ? -0.45 : 0.45;
  return { sy: Math.round(sy * 8) / 8, rot: k * (Math.sin(t * 5.2 + s) * 0.13 + Math.sin(t * 2.3 + s) * 0.1), dx: k * (Math.sin(t * 2.6 + s) * 1.6 + (j > 0.3 ? 1 : j < -0.3 ? -1 : 0) * 0.6), dy: k * Math.max(0, Math.sin(t * 7.3 + s)) * 1.2 };
}
// Mueve el lienzo: el punto de apoyo ya está en (0, 0). h: lo alto que es el cuerpo, en píxeles de pantalla; u: lo que mide un punto del dibujo.
export function applyWrithe(ctx, W, h, u) {
  ctx.translate(Math.round(W.dx * u), -Math.round(h * Math.abs(W.sy) / 2 + W.dy * u)); ctx.rotate(W.rot); ctx.scale(1, W.sy); ctx.translate(0, Math.round(h / 2));
}
// Lo alto que es de verdad lo pintado, desde el renglón foot del cuadro para arriba. Se mide una vez por ataque y por criatura.
const tall = new WeakMap();
export function paintedH(b, img, foot = img.height) {
  const was = tall.get(b); if (was && was.from === b.tox?.from && was.H === img.height) return was.h;
  let h = foot * 0.6;
  try { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { h = foot - Math.floor(i / 4 / c.width); break; } } catch {}
  h = clamp(h, 2, foot); tall.set(b, { from: b.tox?.from, H: img.height, h }); return h;
}
// Los colores planos (los insectos que se pintan por partes): el mismo, tirando a rosado.
const blushed = new Map();
export function blush(col, k) {
  if (col[0] !== '#' || col.length !== 7) return col;
  const f = k > 0.4 ? 0.5 : 0.3, key = col + f; let c = blushed.get(key); if (c) return c;
  c = '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(col.slice(i, i + 2), 16) * (1 - f) + [226, 92, 178][n] * f).toString(16).padStart(2, '0')).join(''); blushed.set(key, c); return c;
}
