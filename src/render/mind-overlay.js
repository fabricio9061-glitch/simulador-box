// Lo que tiene en la cabeza el animal elegido, pintado sobre el mundo:
// · el cono de lo que ve (hasta dónde y hacia dónde mira) y el círculo de hasta dónde oye a alguien que corre;
// · una línea hacia el peligro que está vigilando, o hacia donde sonó la alarma que oyó;
// · los lugares que recuerda, cada uno con un cartelito pixel art (peligro, lo que comió ahí, agua); cuanto más fresco, más se ve.
import { tr } from '../core/lang.js?v=941';
import { TILE } from './terrain-render.js?v=941';
import { cada } from '../data/snake-kinds.js?v=941';
import { SPECIES } from '../data/species.js';
import { sightOf, fovOf, heading, strength, hearRange, alarmFresh, OTHER } from '../ai/mind.js';
import { FOODWEB, PRODUCERS, FISH_ID } from '../data/foodweb.js';
import { mindIcon } from './mind-icons.js?v=941';
import { sightC, hearC, headingC, sensesOf, dozing } from '../world/critter-mind.js';
import { NOSE, scentTrail } from '../ai/smell.js';
import { reachAt } from '../world/scent.js';

const KINDS = [['danger', '255,96,80'], ['food', '132,214,96'], ['water', '96,176,255'], ['smell', '206,170,246']];
const TREMOR = 'Siente el suelo temblar hasta acá (oye poco)', TONGUE = 'Huele con la lengua hasta acá';
const SMELL_COL = '206,170,246';

export function drawMind(ctx, w, cam, e, alpha, tick) {
  if (e == null || !w.has(e, 'Brain') || w.has(e, 'Carcass') || !w.has(e, 'Health') || !w.has(e, 'Position')) return;
  const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id];
  const near = m?.lx != null && Math.hypot(p.x - m.lx, p.y - m.ly) < 1.4;   // igual que el dibujo del animal (entre dos ticks)
  const x = near ? m.lx + (p.x - m.lx) * alpha : p.x, y = near ? m.ly + (p.y - m.ly) * alpha : p.y;
  const al = alarmFresh(b, tick);
  const focus = b.aware && tick < b.aware.until && w.has(b.aware.e, 'Position') ? [w.get(b.aware.e, 'Position'), '255,110,90', `Lo vigila${who(w.get(b.aware.e, 'Species')?.id)}`, 'watch']
    : al?.smell ? [al, SMELL_COL, `Huele${al.k === 'fuego' ? ' humo' : who(al.k)} en el viento`, 'nose'] : al?.saw ? [al, '255,110,90', `${al.saw === 'hoot' ? 'Oyó' : 'Vio'}${who(al.k)}`, al.saw === 'hoot' ? 'alarm' : 'watch'] : al ? [al, '255,200,110', `Oyó una alarma${al.by ? ` de ${nameOf(al.by)}` : ''}`, 'alarm'] : null;
  EATER = w.get(e, 'Species').id; WORDS_NOW = senseWords(EATER);
  NOSE_NOW = [(NOSE[EATER] ?? 0) * (b.asleep ? 0.5 : 1), scentTrail(b, tick), b.job?.type === 'Track'];
  paint(ctx, cam, x, y, b.mem, tick, b.asleep ? 0 : sightOf(w, e), heading(w, e), fovOf(sp, b.job), hearRange(w, e), focus);
  NOSE_NOW = null;
  EATER = null;
}
// La misma mente, de una criatura chica (pato, mono, rana...): lo que ve, lo que oye y lo que recuerda.
export function drawCritterMind(ctx, cam, c, tick, night) {
  if (!c || c.gone || !c.mi) return;
  const x = c.rx ?? c.x, y = c.ry ?? c.y;
  const last = (c.mem?.danger ?? []).reduce((a, m) => (!a || m.at > a.at ? m : a), null);   // lo último que lo asustó, si fue recién
  const focus = last && tick - last.at < 120 ? [{ x: last.x + 0.5, y: last.y + 0.5 }, '255,110,90', `Lo asustó${who(last.k)}`, 'danger'] : null;
  EATER = c.k === 'pfish' ? FISH_ID[c.sp] : c.k;                                                           // sin saber qué comió: se adivina por lo que come su especie
  WORDS_NOW = senseWords(c.k);
  const nose = c.k === 'whale' ? ((c.dp ?? 0) < 0.1 && c.s !== 'beached' ? 3 : 0) : NOSE[c.k] ?? 0;   // (la ballena huele solo arriba, cuando respira)
  NOSE_NOW = [nose * (dozing(c) ? 0.5 : 1), scentTrail(c, tick), !!c.trk];
  paint(ctx, cam, x, y, c.mem, tick, dozing(c) ? 0 : sightC(c, night), headingC(c), sensesOf(c).fov, hearC(c), focus);
  NOSE_NOW = null;
  EATER = null;
}
let EATER = null, NOSE_NOW = null, WIND = null, WORDS_NOW = null;
// No todos sienten igual. La ballena oye lejísimos (bajo el agua el sonido viaja muy bien) y huele poco: tiene olfato, pero
// solo puede oler el aire cuando sube a respirar. Los peces sienten el agua que se mueve y la huelen; el krill siente el
// agua. El murciélago se guía por su eco. La víbora huele con la lengua, siente el suelo temblar y oye poco (por la
// mandíbula). De las aves de la isla, la que usa el olfato es el buitre (huele la carroña); las demás se guían por la vista y el oído.
const HEAR_TXT = { orca: 'Oye hasta acá: hace chasquidos y escucha el eco', whale: 'Oye hasta acá (bajo el agua el sonido llega lejos)', pfish: 'Siente y huele el agua hasta acá', shark: 'Siente y huele el agua hasta acá',
  tadpole: 'Siente el agua moverse hasta acá', krill: 'Siente el agua moverse hasta acá', bat: 'Su eco le llega hasta acá', snake: TREMOR, ...cada(TREMOR) };
const NOSE_TXT = { snake: TONGUE, ...cada(TONGUE), vulture: 'Huele la carroña hasta acá', whale: 'Huele el aire hasta acá (al respirar)' };
const senseWords = k => [HEAR_TXT[k] ?? 'Oye hasta acá', NOSE_TXT[k] ?? 'Huele hasta acá'];
const NOSE_MIN = 1.6;                                                    // menos que esto casi no huele: no se dibuja
// El viento de ahora (lo pone main.js): para dibujar hasta dónde le llega el olor.
export const setWind = wd => { WIND = wd; };

// Qué ícono y qué cartel lleva cada recuerdo de comida: según lo que comió ahí (o lo que suele comer su especie).
const PLANT = { pasto: ['grass', 'Buen pasto acá'], bayas: ['berry', 'Comió bayas acá'], miel: ['honey', 'Miel acá'], campo: ['wheat', 'Comió del campo acá'],
  hongos: ['shroom', 'Comió hongos acá'], hojas: ['leaf', 'Comió hojas acá'], frutos: ['berry', 'Comió frutos acá'], semillas: ['wheat', 'Semillas acá'], nectar: ['flower', 'Néctar acá'], algas: ['leaf', 'Algas acá'], cultivos: ['wheat', 'Comió del campo acá'], huevos: ['egg', 'Comió huevos acá'], alevines: ['fish', 'Comió alevines acá'],
  ramitas: ['twig', 'Comió ramitas acá'], peces: ['fish', 'Pescó acá'], termitas: ['bug', 'Comió termitas acá'],   // (lo que come el alce no se caza)
  'carroña': ['carrion', 'Comió carroña acá'], escondite: ['meat', 'Escondió su presa acá'], despensa: ['wheat', 'Su despensa'] };
const BUG = new Set(['bee', 'butterfly', 'ant', 'termite', 'fly', 'maggot', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm', 'cricket', 'caterpillar', 'hopper', 'spider', 'firefly', 'mosquito', 'wriggler', 'beetle']);
const BUGS = { has: k => BUG.has(k) || !!FOODWEB[k]?.bug };
// (un pez: lo que pescó un pato, una garza, un cocodrilo...)
function foodLook(k) {
  if (EATER === 'whale') return ['fish', 'Comió krill acá'];               // (lo cuela: no lo caza)
  if (EATER === 'krill') return ['leaf', 'Comió plancton acá'];
  if (k && PLANT[k]) return PLANT[k];
  if (k) return BUGS.has(k) ? ['bug', `Cazó${who(k)}`] : ['meat', `Cazó acá${who(k)}`];
  const eats = FOODWEB[EATER]?.eats ?? [];
  if (EATER === 'bee' || EATER === 'butterfly' || (eats.length && eats.every(f => f === 'nectar'))) return ['flower', 'Néctar acá'];
  if (eats.length && eats.every(f => PRODUCERS[f])) return PLANT[eats[0]] ?? ['leaf', 'Comió acá'];
  const n = { fish: 0, bug: 0, meat: 0 };                               // lo que más come su especie
  for (const f of eats) if (FISH_ID.includes(f) || f === 'tadpole') n.fish += 2; else if (BUGS.has(f)) n.bug++; else if (!PRODUCERS[f] && f !== 'carroña') n.meat++;
  const top = n.fish >= n.bug && n.fish >= n.meat && n.fish ? 'fish' : n.bug > n.meat ? 'bug' : n.meat ? 'meat' : 'leaf';
  return top === 'fish' ? ['fish', 'Pescó acá'] : top === 'bug' ? ['bug', 'Cazó bichos acá'] : top === 'meat' ? ['meat', 'Cazó acá'] : ['leaf', 'Comió acá'];
}

// Cartel de un recuerdo de olor: qué olió (mm.s: pred, prey, carr, smoke, kin, rival).
function smellLook(mm) {
  if (mm.s === 'smoke' || mm.k === 'fuego') return 'Olor a humo';
  if (mm.s === 'carr' || mm.k === 'carroña') return 'Olor a carroña';
  if (mm.s === 'keeper') return 'Olor de quien lo cuida';
  if (mm.s === 'kin') return `Olor de su ${mm.r ?? 'familia'}`;
  if (mm.s === 'rival') return `Marca de un rival`;
  if (mm.s === 'mate') return 'Olor de una hembra en celo';
  if (mm.k === 'huevos') return 'Olor a nido con huevos';
  if (mm.k === 'ant') return 'Olor a hormiguero';
  if (mm.s === 'prey') return `Rastro${who(mm.k)}`;
  return `Olió${who(mm.k)}`;
}
function paint(ctx, cam, x, y, mem, tick, sight, ang, fov, hear, focus) {
  const S = TILE * cam.z, cx = cam.x + x * S, cy = cam.y + y * S, u = Math.max(2, Math.round(S * 0.12));
  const px = Math.max(2, Math.min(4, Math.round(S / 9)));                   // tamaño del píxel de los íconos: se leen de lejos y de cerca
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.5);
  const pins = [];                                                       // cada recuerdo es un cartelito con su ícono, clavado en el lugar
  // recuerdos
  for (const [kind, col] of KINDS) for (const mm of mem?.[kind] ?? []) {
    const s = Math.min(1, strength(mm, kind, tick));
    if (s < 0.08) continue;
    const mx = cam.x + (mm.x + 0.5) * S, my = cam.y + (mm.y + 0.5) * S;
    ctx.setLineDash([u * 2, u * 2]); ctx.strokeStyle = `rgba(${col},${0.1 + 0.18 * s})`;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.stroke();
    const [icon, text] = kind === 'danger' ? [mm.k === 'fuego' ? 'fire' : 'danger', mm.k === 'fuego' ? 'Peligro: fuego' : `Peligro${who(mm.k)}`] : kind === 'food' ? foodLook(mm.k) : kind === 'smell' ? [mm.s === 'smoke' || mm.k === 'fuego' ? 'smoke' : mm.s === 'carr' || mm.k === 'carroña' ? 'carrion' : 'nose', smellLook(mm)] : ['water', 'Tomó agua acá'];
    pins.push({ x: mx, y: my, icon, text, col, a: 0.72 + 0.28 * s });   // el cartel siempre se lee; lo viejo se nota en la línea
  }
  ctx.setLineDash([]);
  // vista y oído
  if (sight > 0) {
    const r = sight * S, a = ang, f = fov;
    ctx.fillStyle = 'rgba(255,250,215,0.11)'; ctx.strokeStyle = 'rgba(255,250,215,0.45)';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a - f, a + f); ctx.closePath(); ctx.fill(); ctx.stroke();
    pins.push({ x: cx + Math.cos(a) * r * 0.82, y: cy + Math.sin(a) * r * 0.82, icon: 'see', text: 'Ve hasta acá', col: '255,250,215', a: 0.9, flat: true });
  }
  // olfato: hasta dónde le llega el olor (lejos hacia donde viene el viento, cerca en contra) y el rastro que sigue
  if (NOSE_NOW?.[0] >= NOSE_MIN && WIND) {
    const R = NOSE_NOW[0], N = 40;
    ctx.setLineDash([u * 0.6, u * 1.6]); ctx.strokeStyle = `rgba(${SMELL_COL},0.55)`; ctx.fillStyle = `rgba(${SMELL_COL},0.06)`;
    ctx.beginPath();
    let far = 0, fa = 0;
    for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2, r = reachAt(R, WIND, a) * S; if (r > far) { far = r; fa = a; } k ? ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    pins.push({ x: cx + Math.cos(fa) * far * 0.85, y: cy + Math.sin(fa) * far * 0.85, icon: 'nose', text: WORDS_NOW?.[1] ?? 'Huele hasta acá', col: SMELL_COL, a: 0.9, flat: true });
    const tr = NOSE_NOW[1];
    if (tr) {
      const tx = cam.x + tr.x * S, ty = cam.y + tr.y * S;
      ctx.strokeStyle = `rgba(${SMELL_COL},0.8)`; ctx.lineWidth = Math.max(1.5, u * 0.6); ctx.setLineDash([u, u]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = Math.max(1, u * 0.5);
      pins.push({ x: tx, y: ty, icon: 'nose', text: NOSE_NOW[2] ? (tr.carr ? 'Sigue el olor a carroña' : `Sigue el rastro${who(tr.k)}`) : (tr.carr ? 'Huele carroña' : `Huele${who(tr.k)}`), col: SMELL_COL, a: 1, big: true });
    }
  }
  ctx.setLineDash([u, u * 2]); ctx.strokeStyle = 'rgba(200,225,255,0.45)';
  ctx.beginPath(); ctx.arc(cx, cy, hear * S, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  pins.push({ x: cx, y: cy - hear * S, icon: 'hear', text: WORDS_NOW?.[0] ?? 'Oye hasta acá', col: '200,225,255', a: 0.9, flat: true });
  // lo que lo tiene en vilo
  if (focus) {
    const fx = cam.x + focus[0].x * S, fy = cam.y + focus[0].y * S;
    ctx.strokeStyle = `rgba(${focus[1]},0.75)`; ctx.lineWidth = Math.max(1.5, u * 0.6);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(fx, fy); ctx.stroke();
    pins.push({ x: fx, y: fy, icon: focus[3] ?? 'watch', text: focus[2], col: focus[1], a: 1, big: true });
  }
  ctx.restore();
  PENDING = [pins, px, { x: cam.x, y: cam.y, z: cam.z }];                                                  // los carteles van al final, encima del velo de la noche y la lluvia
}
let PENDING = null, SHOWN = null;
// done: hay un dibujo nuevo abajo. Si no, son los mismos carteles, corridos con la cámara (relay.js).
export function drawMindPins(ctx, cam, done = true) {
  if (done) { SHOWN = PENDING; PENDING = null; }
  if (!SHOWN) return;
  const [pins, px, from] = SHOWN, k = cam.z / from.z;
  ctx.save(); drawPins(ctx, pins.map(p => ({ ...p, x: (p.x - from.x) * k + cam.x, y: (p.y - from.y) * k + cam.y })), px); ctx.restore();
}
const nameOf = k => SPECIES[k]?.name.toLowerCase() ?? OTHER[k] ?? (k === 'human' ? 'aldeano' : k);
const who = k => (k ? `: ${nameOf(k)}` : '');

// Cartelitos (v744), chicos: la línea dorada de los menús en 1 px, adentro oscuro, el dibujo a un punto por píxel y el texto.
// Una puntita baja hasta el lugar, donde queda un punto de luz del color del recuerdo. Los de «hasta acá» van sin puntita.
const ICON = 16, HIGH = 22;
// El material sale de los mismos colores que toda la pantalla (:root de index.html): si cambia allá, cambia acá.
let LOOK = null;
const look = () => LOOK ??= (c => ({ dark: c('--well'), edge: c('--gold'), inside: c('--glass'), ink: c('--ink') }))(k => getComputedStyle(document.documentElement).getPropertyValue(k).trim());
function drawPins(ctx, pins, px) {
  ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.imageSmoothingEnabled = false;
  const placed = [], tail = 4, { dark, edge: rim, inside, ink } = look();
  for (const p of pins) {
    const text = tr(p.text), w = Math.round(ICON + 13 + ctx.measureText(text).width), h = HIGH, dot = Math.min(3, px);
    const bx = Math.round(p.x - w / 2); let by = Math.round(p.y - (p.flat ? h / 2 : tail + h + dot + 1));
    while (placed.some(q => bx < q[0] + q[2] + 2 && bx + w + 2 > q[0] && by < q[1] + q[3] + 2 && by + h + 2 > q[1])) by -= h + 3;   // si se pisan, el siguiente sube
    placed.push([bx, by, w, h]);
    p.at = [text, bx, by, w, h, p.big ? `rgb(${p.col})` : rim];          // lo que lo tiene en vilo lleva el marco de su color
    ctx.globalAlpha = p.a;
    if (!p.flat) {                                                        // el lugar: punto de luz con un halo
      ctx.fillStyle = `rgba(${p.col},0.28)`; ctx.beginPath(); ctx.arc(p.x, p.y, dot * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgb(${p.col})`; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, dot * 0.8), 0, Math.PI * 2); ctx.fill();
      const tx = Math.round(p.x), ty = by + h, end = Math.round(p.y - dot - 1);   // la puntita, en escalones (y un palito si el cartel tuvo que subir)
      ctx.fillStyle = dark; ctx.fillRect(tx - 2, ty - 1, 4, end - ty); ctx.fillStyle = p.at[5]; ctx.fillRect(tx - 1, ty - 2, 2, end - ty + 1);
    }
  }
  for (const p of pins) {                                                 // los carteles, encima de los palitos: ninguno queda tachado
    const [text, bx, by, w, h, edge] = p.at; ctx.globalAlpha = p.a;
    ctx.fillStyle = dark; ctx.fillRect(bx + 1, by, w - 2, h); ctx.fillRect(bx, by + 1, w, h - 2);   // el borde de afuera, con la esquina cortada
    ctx.fillStyle = edge; ctx.fillRect(bx + 1, by + 1, w - 2, h - 2);
    ctx.fillStyle = inside; ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
    ctx.drawImage(mindIcon(p.icon), bx + 4, by + 3, ICON, ICON);
    ctx.fillStyle = p.flat ? `rgb(${p.col})` : ink;
    ctx.fillText(text, bx + ICON + 7, by + h / 2 + 0.5);
  }
  ctx.globalAlpha = 1;
}
