// Lo que tiene en la cabeza el animal elegido, pintado sobre el mundo:
// · el cono de lo que ve (hasta dónde y hacia dónde mira) y el círculo de hasta dónde oye a alguien que corre;
// · una línea hacia el peligro que está vigilando, o hacia donde sonó la alarma que oyó;
// · los lugares que recuerda: peligro (rojo), comida (verde) y agua (celeste); cuanto más fresco el recuerdo, más se ve.
import { TILE } from './terrain-render.js';
import { SPECIES } from '../data/species.js';
import { sightOf, fovOf, heading, strength, hearRange, alarmFresh, OTHER } from '../ai/mind.js';
import { sightC, hearC, headingC, sensesOf, dozing } from '../world/critter-mind.js';

const KINDS = [['danger', '255,96,80'], ['food', '132,214,96'], ['water', '96,176,255']];

export function drawMind(ctx, w, cam, e, alpha, tick) {
  if (e == null || !w.has(e, 'Brain') || w.has(e, 'Person') || w.has(e, 'Carcass') || !w.has(e, 'Health') || !w.has(e, 'Position')) return;
  const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id];
  const near = m?.lx != null && Math.hypot(p.x - m.lx, p.y - m.ly) < 1.4;   // igual que el dibujo del animal (entre dos ticks)
  const x = near ? m.lx + (p.x - m.lx) * alpha : p.x, y = near ? m.ly + (p.y - m.ly) * alpha : p.y;
  const al = alarmFresh(b, tick);
  const focus = b.aware && tick < b.aware.until && w.has(b.aware.e, 'Position') ? [w.get(b.aware.e, 'Position'), '255,110,90', `Lo vigila${who(w.get(b.aware.e, 'Species')?.id)}`] : al ? [al, '255,200,110', `Oyó una alarma${al.by ? ` de ${nameOf(al.by)}` : ''}`] : null;
  paint(ctx, cam, x, y, b.mem, tick, b.asleep ? 0 : sightOf(w, e), heading(w, e), fovOf(sp, b.job), hearRange(w, e), focus);
}
// La misma mente, de una criatura chica (pato, mono, rana...): lo que ve, lo que oye y lo que recuerda.
export function drawCritterMind(ctx, cam, c, tick, night) {
  if (!c || c.gone || !c.mi) return;
  const x = c.rx ?? c.x, y = c.ry ?? c.y;
  const last = (c.mem?.danger ?? []).reduce((a, m) => (!a || m.at > a.at ? m : a), null);   // lo último que lo asustó, si fue recién
  const focus = last && tick - last.at < 120 ? [{ x: last.x + 0.5, y: last.y + 0.5 }, '255,110,90', `Lo asustó${who(last.k)}`] : null;
  FOOD_LABEL = c.k === 'bee' || c.k === 'butterfly' ? 'Néctar acá' : 'Comió acá';   // las abejas y mariposas recuerdan las flores
  paint(ctx, cam, x, y, c.mem, tick, dozing(c) ? 0 : sightC(c, night), headingC(c), sensesOf(c).fov, hearC(c), focus);
  FOOD_LABEL = 'Comió acá';
}
let FOOD_LABEL = 'Comió acá';
function paint(ctx, cam, x, y, mem, tick, sight, ang, fov, hear, focus) {
  const S = TILE * cam.z, cx = cam.x + x * S, cy = cam.y + y * S, u = Math.max(2, Math.round(S * 0.12));
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.5);
  const labels = [];                                                     // cada marca con su cartel, para que se entienda qué es
  // recuerdos
  for (const [kind, col] of KINDS) for (const mm of mem?.[kind] ?? []) {
    const s = Math.min(1, strength(mm, kind, tick));
    if (s < 0.08) continue;
    const mx = cam.x + (mm.x + 0.5) * S, my = cam.y + (mm.y + 0.5) * S;
    ctx.setLineDash([u * 2, u * 2]); ctx.strokeStyle = `rgba(${col},${0.12 + 0.2 * s})`;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.stroke();
    marker(ctx, mx, my, u * (1.6 + s), kind, col, 0.35 + 0.6 * s);
    labels.push([mx, my + u * (2.6 + s), kind === 'danger' ? `Peligro${who(mm.k)}` : kind === 'food' ? FOOD_LABEL : 'Tomó agua acá', col, 0.5 + 0.5 * s]);
  }
  ctx.setLineDash([]);
  // vista y oído
  if (sight > 0) {
    const r = sight * S, a = ang, f = fov;
    ctx.fillStyle = 'rgba(255,250,215,0.13)'; ctx.strokeStyle = 'rgba(255,250,215,0.55)';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a - f, a + f); ctx.closePath(); ctx.fill(); ctx.stroke();
    labels.push([cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, 'Ve hasta acá', '255,250,215', 0.9]);
  }
  ctx.setLineDash([u, u * 2]); ctx.strokeStyle = 'rgba(200,225,255,0.5)';
  ctx.beginPath(); ctx.arc(cx, cy, hear * S, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  labels.push([cx, cy - hear * S, 'Oye hasta acá', '200,225,255', 0.9]);
  // lo que lo tiene en vilo
  if (focus) {
    const fx = cam.x + focus[0].x * S, fy = cam.y + focus[0].y * S;
    ctx.strokeStyle = `rgba(${focus[1]},0.8)`; ctx.lineWidth = Math.max(1.5, u * 0.7);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(fx, fy); ctx.stroke();
    marker(ctx, fx, fy, u * 2.4, 'danger', focus[1], 0.95);
    labels.push([fx, fy + u * 4, focus[2], focus[1], 1]);
  }
  const fs = Math.max(10, Math.min(13, Math.round(S * 0.28)));
  ctx.font = `${fs}px "Tiny5", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const placed = [];
  for (const [lx, ly, text, col, a] of labels) {                          // un cartel por marca (si se pisan, el siguiente baja)
    const w = ctx.measureText(text).width + 8, h = fs + 4;
    let yy = Math.round(ly);
    while (placed.some(([px, py, pw]) => Math.abs(px - lx) < (pw + w) / 2 && Math.abs(py - yy) < h)) yy += h;
    placed.push([lx, yy, w]);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,16,24,0.78)'; ctx.fillRect(Math.round(lx - w / 2), yy - h / 2, Math.round(w), h);
    ctx.fillStyle = `rgb(${col})`; ctx.fillText(text, Math.round(lx), yy + 1);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
const nameOf = k => SPECIES[k]?.name.toLowerCase() ?? OTHER[k] ?? (k === 'human' ? 'aldeano' : k);
const who = k => (k ? `: ${nameOf(k)}` : '');

// Marcas en píxeles: un "!" en un rombo (peligro), una hojita (comida), una gota (agua).
function marker(ctx, x, y, r, kind, col, a) {
  const q = Math.max(1, Math.round(r / 3));
  x = Math.round(x); y = Math.round(y);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,16,24,0.85)';
  ctx.beginPath(); ctx.moveTo(x, y - r - q); ctx.lineTo(x + r + q, y); ctx.lineTo(x, y + r + q); ctx.lineTo(x - r - q, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgb(${col})`;
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(20,16,24,0.9)';
  if (kind === 'danger') { ctx.fillRect(x - q / 2, y - q * 2, q, q * 2.4 - q); ctx.fillRect(x - q / 2, y + q * 0.6, q, q); }
  else if (kind === 'food') { ctx.fillRect(x - q / 2, y - q, q, q * 2); ctx.fillRect(x - q * 1.5, y - q / 2, q * 3, q); }
  else { ctx.fillRect(x - q / 2, y - q * 1.5, q, q); ctx.fillRect(x - q, y - q / 2, q * 2, q * 1.5); }
  ctx.globalAlpha = 1;
}
