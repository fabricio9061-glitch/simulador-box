// El agarrado queda en el medio: un brazo del que agarra le pasa por detrás y el otro por delante (el dueño, 30 dic: «estás poniendo la mano izquierda y la derecha en un mismo lado
// cuando realmente el humano debe estar en el medio, y lo hacés con todos»). Vale para todos los cuerpos con manos y para la gente. Cómo:
// 1. El cuerpo que abraza avisa a quién (hugs) justo antes de pintarse, y lo que va por delante se pinta con foreground (rig-kit.js): el brazo de este lado y la cabeza.
// 2. bake deja en el cuadro, además del dibujo entero, un recorte con solo eso: img.front.
// 3. drawEntities pone al que agarra justo detrás del otro (behind), dibuja al otro encima y, apenas terminó, el recorte (overlay, flush).
// El brazo del otro lado no se recorta: queda tapado por el agarrado, y solo asoman los dedos.
const WHO = new Map(), HANG = new Map(), LATE = new Map();                                    // WHO: quién abraza a quién, según el último cuadro · LATE: los recortes que esperan a que se dibuje el agarrado
let BASE = { a: 1, d: 1, e: 0, f: 0 };                                       // cómo está puesto el lienzo antes de dibujar a nadie
export const start = ctx => { LATE.clear(); BASE = ctx.getTransform(); };
export const idOf = e => (typeof e === 'object' ? e.critter?.e ?? e.e ?? null : e);
// Pone en la fila (row: el lugar de cada uno en el orden de dibujo) al que abraza justo detrás del abrazado. Si se abrazan los dos, manda el que ya estaba atrás.
export function behind(list, row, now) {
  if (!WHO.size) return; const at = new Map(); for (const [e, H] of WHO) if (Math.abs(now - H.at) > 250) WHO.delete(e);
  if (!WHO.size) return; for (const e of list) { const k = idOf(e); if (k != null) at.set(k, e); }
  for (const [k, H] of WHO) {
    const a = at.get(k), b = at.get(H.of); if (a == null || b == null) continue; const x = row.get(a), y = row.get(b); if (Math.abs(x - y) > 1.2 || x < y && y - x < 1e-3) continue;
    const back = WHO.get(H.of); if (back?.of === k && (y < x || y === x && H.of < k)) continue;
    row.set(a, y - 5e-4);
  }
}
// Guarda el recorte para después. who: el que agarra · img: su dibujo terminado (mojado, chamuscado...) · F: img.front · a: dónde va, como en drawImage.
export function overlay(ctx, who, img, F, a, now) {
  WHO.set(who, { of: F.of, at: now }); let cv = F.cv; if (F.hang && F.hang[2] > 0.02) { const M = ctx.getTransform(); HANG.set(F.of, { ...spot(M, F, a), k: F.hang[2], a: F.hang[3], dy: F.hang[4], face: Math.sign(M.a) || 1, at: now }); } else HANG.delete(F.of);
  if (img !== F.whole) {                                                    // le pusieron algo encima al dibujo: el recorte se saca de ese
    cv = F.own ??= document.createElement('canvas'); if (cv.width !== img.width || cv.height !== img.height) { cv.width = img.width; cv.height = img.height; }
    const x = cv.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(F.cv, 0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over';
  }
  const M = ctx.getTransform(), alpha = ctx.globalAlpha; if (!LATE.has(F.of)) LATE.set(F.of, []);
  LATE.get(F.of).push(() => { ctx.save(); ctx.setTransform(M); ctx.globalAlpha = alpha; ctx.drawImage(cv, ...a); ctx.restore(); });
}
// Al que levantaron (gestures.js, hoist): cuelga de la boca o del puño del otro, no queda parado en el suelo.
// → { x, y, k, a, face }: el lugar de la pantalla de donde cuelga, cuánto (de 0 a 1) y el ángulo; null: nadie lo tiene en el aire.
export function hanging(id, now) { const H = HANG.get(id); if (!H) return null; if (now - H.at > 120) { HANG.delete(id); return null; } return H; }
const spot = (M, F, a) => { const x = a[0] + (F.foot[0] + F.hang[0]) / F.cv.width * a[2], y = a[1] + (F.foot[1] + F.hang[1]) / F.cv.height * a[3]; return { x: (M.a * x + M.c * y + M.e - BASE.e) / BASE.a, y: (M.b * x + M.d * y + M.f - BASE.f) / BASE.d }; };
// Ya se dibujó este: ahora, los brazos que lo rodean.
export function flush(e) { if (!LATE.size || e == null) return; const k = idOf(e), L = LATE.get(k); if (L) { LATE.delete(k); for (const f of L) f(); } }
