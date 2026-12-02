import { TILE } from './terrain-render.js';
import { KINDS } from '../world/build.js';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { floaters, particles } from '../core/fx.js';
import { spriteFrame, structureFrame, outlined, SPRITE_W, SPRITE_H } from './sprites.js';

const INK = 'rgba(11,17,34,0.8)', PICK = '#f2c94c';

const HUT_ART = { 1: 'hut', 2: 'house', 3: 'stonehouse' };
const TICKS_HALF_DAY = 1200;
const PLAN_ART = { 4: 'hut', 5: 'barracks', 6: 'mill', 7: 'smithy', 8: 'dock' };
const PIXEL = TILE / 8;     // un píxel del sprite mide 1/8 de casilla: el animal ocupa unas 2 casillas

// Dibuja cada animal con su animación: caminar (patas alternan), parpadeo, acostado al dormir, cadáver.
export function drawEntities(ctx, w, cam, selected, timeMs, grid) {
  ctx.imageSmoothingEnabled = false;
  const vw = ctx.canvas.width, vh = ctx.canvas.height;
  if (grid?.farmList) drawFarms(ctx, grid, cam, vw, vh);
  if (grid?.built) drawBuilds(ctx, grid, cam, vw, vh);
  if (grid) for (const i of grid.bushList) {                                  // arbustos de bayas
    if (grid.grassMax(i) === 0) continue;
    const sx = cam.x + ((i % grid.w) + 0.5) * TILE * cam.z, sy = cam.y + (((i / grid.w) | 0) + 0.85) * TILE * cam.z;
    if (sx < -40 || sy < -40 || sx > vw + 40 || sy > vh + 40) continue;
    const s = PIXEL * cam.z, img = structureFrame('bush', Math.floor(grid.berries[i]));
    ctx.drawImage(img, sx - 8 * s, sy - 10 * s, 16 * s, 12 * s);
  }
  for (const egg of w.query('Egg', 'Position')) {                            // nidos con huevos
    const p = w.get(egg, 'Position'), g = w.get(egg, 'Egg');
    const sx = cam.x + p.x * TILE * cam.z, sy = cam.y + p.y * TILE * cam.z, u = PIXEL * cam.z * 0.6;
    if (sx < -20 || sy < -20 || sx > vw + 20 || sy > vh + 20) continue;
    ctx.fillStyle = '#b8923a'; ctx.fillRect(sx - 3 * u, sy + u, 6 * u, 1.5 * u);                 // paja
    ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.ellipse(sx, sy, 1.6 * u, 2 * u, 0, 0, Math.PI * 2); ctx.fill();
    if (g.fertile && grid?.tickNow && g.hatchAt - grid.tickNow < TICKS_HALF_DAY) {   // a punto de nacer: grieta
      ctx.strokeStyle = '#6e5a48'; ctx.lineWidth = Math.max(1, u * 0.5);
      ctx.beginPath(); ctx.moveTo(sx - u, sy - 0.5 * u); ctx.lineTo(sx, sy + 0.3 * u); ctx.lineTo(sx + u, sy - 0.6 * u); ctx.stroke();
    }
  }
  const list = [...w.query('Position', 'Species'), ...w.query('Position', 'Structure'), ...w.query('Position', 'Boat')];
  list.sort((a, b) => w.get(a, 'Position').y - w.get(b, 'Position').y);       // los de abajo tapan a los de arriba
  for (const e of list) {
    const p = w.get(e, 'Position'), st = w.get(e, 'Structure'), boat = w.get(e, 'Boat');
    if (boat) { drawBoat(ctx, cam, p, boat, timeMs, e === selected); continue; }
    if (st?.kind === 'pile') { drawPile(ctx, cam, p, storeOf(w), e === selected); continue; }
    if (st) {                                                                 // choza o almacén
      const s = PIXEL * cam.z * (st.kind === 'dock' ? 1.1 : st.kind === 'memorial' ? 1.2 : 1.6), img = outlined(structureFrame(st.kind === 'hut' ? HUT_ART[st.level ?? 1] : st.kind), e === selected ? PICK : INK);
      const cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.5) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';                                     // sombra hacia el sureste
      ctx.beginPath();
      ctx.moveTo(cx - 6 * s, by - 2 * s); ctx.lineTo(cx + 7 * s, by - 2 * s); ctx.lineTo(cx + 10 * s, by + 1.5 * s); ctx.lineTo(cx - 3 * s, by + 1.5 * s);
      ctx.fill();
      ctx.drawImage(img, cx - 9 * s, by - 11 * s, 18 * s, 14 * s);
      continue;
    }
    const species = w.get(e, 'Species').id, sex = w.get(e, 'Sex')?.sex ?? 'F';
    const g = w.get(e, 'Genes'), carcass = w.get(e, 'Carcass'), brain = w.get(e, 'Brain'), mover = w.get(e, 'Mover');
    const young = w.has(e, 'Age') && lifeStage(w, e) === 'young';
    const scale = PIXEL * cam.z * (g?.size ?? 1) * (young ? 0.65 : 1) * (SPECIES[species].scale ?? 1);
    const phase = (e * 977) % 3000;                                           // cada animal con su propio ritmo
    let pose = 'stand', blink = false, bob = 0;
    if (carcass) pose = 'dead';
    else if (brain?.asleep) pose = 'lie';
    else if (mover?.path.length) {
      const period = mover.run ? 120 : 220;
      const f = Math.floor((timeMs + phase) / period) % 4;                    // ciclo: A, quieto, B, quieto
      pose = f === 0 ? 'stepA' : f === 2 ? 'stepB' : 'stand';
      bob = f % 2 ? 0 : -1;
    } else blink = (timeMs + phase) % 3200 < 140;                             // parpadeo
    const img = spriteFrame(species, sex, g ?? { color: '#999999' }, pose, blink);
    const cx = cam.x + p.x * TILE * cam.z, by = cam.y + p.y * TILE * cam.z + 0.35 * TILE * cam.z;
    const dw = SPRITE_W * scale, dh = SPRITE_H * scale;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';                                       // sombra, corrida hacia el sureste
    ctx.beginPath(); ctx.ellipse(cx + scale, by + scale * 0.6, dw * 0.38, dh * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    if (carcass) { ctx.fillStyle = 'rgba(122,32,26,0.55)'; ctx.beginPath(); ctx.ellipse(cx, by, dw * 0.3, dh * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.save();
    ctx.translate(cx, by - dh + bob * scale);
    if (p.face < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = carcass ? 0.85 : 1;
    ctx.drawImage(outlined(img, e === selected ? PICK : INK), -dw / 2 - scale, -scale, dw + 2 * scale, dh + 2 * scale);
    ctx.restore();
    const fishAt = brain?.job && (brain.job.type === 'FishShore' && brain.job.phase === 'cast' ? brain.job.water : brain.job.type === 'FishBoat' && brain.job.phase === 'fish' ? brain.job.spot : null);
    if (fishAt && !carcass) drawLine(ctx, cam, cx, by - dh * 0.7, p, fishAt, scale, timeMs + phase);
    if (w.has(e, 'Livestock') && !carcass && pose !== 'lie') {              // cencerro del ganado de la aldea
      const bx = cx + (p.face < 0 ? -1 : 1) * dw * 0.22, byy = by - dh * 0.42;
      ctx.fillStyle = '#5e3d22'; ctx.fillRect(bx - scale, byy - scale, scale * 2, scale * 0.8);
      ctx.fillStyle = '#f2c94c'; ctx.fillRect(bx - scale * 0.7, byy - scale * 0.2, scale * 1.4, scale * 1.4);
    }
    const sol = w.get(e, 'Soldier');
    if (sol && !carcass && pose !== 'lie') {                                // soldado: casco y arma al costado
      const f = p.face < 0 ? -1 : 1, hx = cx - 3 * scale, hy = by - dh - 0.6 * scale + bob * scale;
      ctx.fillStyle = INK; ctx.fillRect(hx - 0.5 * scale, hy - 0.5 * scale, 7 * scale, 2.5 * scale);
      ctx.fillStyle = '#9ea3ad'; ctx.fillRect(hx, hy, 6 * scale, 1.5 * scale);
      if (sol.weapon) {
        const wx = cx + f * dw * 0.38, top = by - dh * (sol.weapon === 'lanza' ? 1.15 : 0.8);
        ctx.fillStyle = sol.weapon === 'lanza' ? '#7a5230' : '#c4c8cf'; ctx.fillRect(wx, top, scale, by - top - dh * 0.25);
        ctx.fillStyle = sol.weapon === 'lanza' ? '#c4c8cf' : '#5e3d22';
        if (sol.weapon === 'lanza') ctx.fillRect(wx - 0.5 * scale, top - 2 * scale, 2 * scale, 2 * scale);
        else ctx.fillRect(wx - scale, by - dh * 0.3, 3 * scale, scale);
      }
    }
    if (w.has(e, 'Leader') && !carcass) {                                    // corona del líder
      const kx = cx - 2 * scale, ky = by - dh - (pose === 'lie' ? -dh * 0.4 : 2.6 * scale) + bob * scale;
      ctx.fillStyle = INK; ctx.fillRect(kx - scale * 0.5, ky - scale * 0.5, scale * 5, scale * 2.5);
      ctx.fillStyle = '#f2c94c'; ctx.fillRect(kx, ky + scale, scale * 4, scale);
      ctx.fillRect(kx, ky, scale, scale); ctx.fillRect(kx + 1.5 * scale, ky, scale, scale); ctx.fillRect(kx + 3 * scale, ky, scale, scale);
    }
    if (brain?.asleep && cam.z > 1) {                                         // Zz flotando
      const t = ((timeMs + phase) % 2000) / 2000;
      ctx.globalAlpha = 1 - t; ctx.fillStyle = '#eef2ff';
      ctx.font = `${Math.max(9, Math.round(5 * scale))}px "Pixelify Sans", sans-serif`;
      ctx.fillText('z', cx + dw * 0.3 * (p.face < 0 ? -1 : 1), by - dh * 0.6 - t * 3 * scale);
      ctx.globalAlpha = 1;
    }
  }
}

// Inventario del almacén de la aldea (las zonas de acopio muestran lo que hay guardado).
function storeOf(w) {
  for (const e of w.query('Structure', 'Inventory')) { const k = w.get(e, 'Structure').kind; if (k === 'storage' || k === 'camp') return w.get(e, 'Inventory'); }
  return null;
}
// Zona de acopio: tierra marcada con esquinas y pilas de troncos, piedras y bolsas según lo guardado.
function drawPile(ctx, cam, p, inv, picked) {
  const t = TILE * cam.z, u = t / 6, x = cam.x + (p.x - 0.5) * t, y = cam.y + (p.y - 0.5) * t;
  const n = k => inv?.items?.[k] ?? 0;
  ctx.fillStyle = 'rgba(120,90,50,0.35)'; ctx.fillRect(x, y, t, t);
  ctx.fillStyle = picked ? '#f2c94c' : '#5e3d22';
  for (const [a, b] of [[0, 0], [5, 0], [0, 5], [5, 5]]) ctx.fillRect(x + a * u, y + b * u, u, u);
  const logs = Math.min(3, Math.ceil(n('wood') / 8)), stones = Math.min(3, Math.ceil(n('stone') / 6)), sacks = Math.min(2, Math.ceil((n('wheat') + n('seeds')) / 15));
  for (let k = 0; k < logs; k++) {                                          // troncos apilados
    const ly = y + (3.6 - k * 0.9) * u, lx = x + (0.8 + (k % 2) * 0.3) * u;
    ctx.fillStyle = '#7a5230'; ctx.fillRect(lx, ly, 2.6 * u, 0.9 * u);
    ctx.fillStyle = '#d6aa6e'; ctx.fillRect(lx + 2.6 * u, ly, 0.6 * u, 0.9 * u);
  }
  for (let k = 0; k < stones; k++) {                                        // piedras
    const sx = x + (3.4 + (k % 2) * 1.1) * u, sy = y + (3.8 - (k >> 1) * 1) * u;
    ctx.fillStyle = '#6e737c'; ctx.fillRect(sx, sy, 1.2 * u, 0.9 * u);
    ctx.fillStyle = '#b4b8c0'; ctx.fillRect(sx, sy, 0.8 * u, 0.4 * u);
  }
  for (let k = 0; k < sacks; k++) {                                         // bolsas de trigo
    const sx = x + (3.6 + k * 1.2) * u, sy = y + 1 * u;
    ctx.fillStyle = '#d8c49a'; ctx.fillRect(sx, sy, 1.1 * u, 1.5 * u);
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(sx + 0.3 * u, sy - 0.3 * u, 0.5 * u, 0.4 * u);
  }
}
// Barco: balsa o bote con vela; deja una estela blanca mientras navega y se mece en el agua.
function drawBoat(ctx, cam, p, boat, timeMs, picked) {
  const s = PIXEL * cam.z, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.45) * TILE * cam.z;
  const rock = Math.sin(timeMs / 380 + p.x) * 0.6 * s;
  if (boat.moving) {                                                        // estela en V detrás del barco
    ctx.fillStyle = '#f4f8ff';
    const wl = by - 2.5 * s, back = -p.face;
    for (let k = 0; k < 5; k++) {
      const d = 7 + k * 2.2 + ((timeMs / 120) % 2.2), spread = 0.8 + k * 0.9;
      ctx.globalAlpha = 0.85 - k * 0.16;
      ctx.fillRect(cx + back * d * s - s, wl - spread * s, 2 * s, s);
      ctx.fillRect(cx + back * d * s - s, wl + spread * s, 2 * s, s);
    }
    ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.translate(cx, by - 12 * s + rock);
  if (p.face < 0) ctx.scale(-1, 1);
  ctx.drawImage(outlined(structureFrame(boat.kind), picked ? PICK : INK), -9 * s, -s, 18 * s, 14 * s);
  ctx.restore();
}
// Caña de pescar: línea desde el aldeano hasta el agua, con un corcho que sube y baja.
function drawLine(ctx, cam, hx, hy, p, [wx, wy], scale, t) {
  const tx = cam.x + (wx + 0.5) * TILE * cam.z, ty = cam.y + (wy + 0.55) * TILE * cam.z + Math.sin(t / 260) * scale * 0.6;
  const rx = hx + Math.sign(tx - hx || 1) * 4 * scale, ry = hy - 5 * scale;
  ctx.strokeStyle = '#5e3d22'; ctx.lineWidth = Math.max(1, scale * 0.8);
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(rx, ry); ctx.stroke();                     // caña
  ctx.strokeStyle = 'rgba(240,240,240,0.8)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo((rx + tx) / 2, Math.max(ry, ty) + 4 * scale, tx, ty); ctx.stroke();   // hilo
  ctx.fillStyle = '#d23a4a'; ctx.fillRect(tx - scale, ty - scale, 2 * scale, 1.2 * scale);    // corcho
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(tx - scale, ty + 0.2 * scale, 2 * scale, 0.8 * scale);
}
// Partículas: saltan, caen con gravedad (o flotan si son hojas o polvo) y se apagan.
export function drawParticles(ctx, cam, now) {
  const t = TILE * cam.z, px = Math.max(1, cam.z * 0.9);
  for (let k = particles.length - 1; k >= 0; k--) {
    const q = particles[k], age = now - q.born;
    if (age >= q.life) { particles.splice(k, 1); continue; }
    const s = age / 1000, g = q.drift ? 0.6 : 5;
    const x = cam.x + (q.x + q.vx * s * (q.drift ? 0.5 : 1)) * t, y = cam.y + (q.y + q.vy * s + g * s * s) * t;
    ctx.globalAlpha = 1 - age / q.life;
    ctx.fillStyle = q.color; ctx.fillRect(x, y, px, px);
  }
  ctx.globalAlpha = 1;
}
// Textos flotantes ("¡Pez!", "+3 madera"): suben y se desvanecen en 1,5 s.
export function drawFloaters(ctx, cam, now) {
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.max(11, Math.round(5 * cam.z))}px "Pixelify Sans", sans-serif`;
  for (let k = floaters.length - 1; k >= 0; k--) {
    const f = floaters[k], age = (now - f.born) / 1500;
    if (age >= 1) { floaters.splice(k, 1); continue; }
    const x = cam.x + f.x * TILE * cam.z, y = cam.y + f.y * TILE * cam.z - age * 1.2 * TILE * cam.z;
    ctx.globalAlpha = 1 - age * age;
    ctx.fillStyle = '#1b1712'; ctx.fillText(f.text, x + 1, y + 1);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'start';
}

// Casillas de granja: zona marcada, tierra arada con surcos, brotes que crecen y trigo dorado.
function drawFarms(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, u = t / 6;                   // u = un píxel del mapa ampliado
  for (const i of grid.farmList) {
    const x = cam.x + (i % grid.w) * t, y = cam.y + ((i / grid.w) | 0) * t;
    if (x < -t || y < -t || x > vw || y > vh) continue;
    const st = grid.farm[i];
    if (st === 1) {                                     // zona: marco punteado
      ctx.fillStyle = 'rgba(160,112,60,0.28)'; ctx.fillRect(x, y, t, t);
      ctx.fillStyle = 'rgba(90,60,30,0.6)';
      ctx.fillRect(x, y, u, u); ctx.fillRect(x + t - u, y, u, u); ctx.fillRect(x, y + t - u, u, u); ctx.fillRect(x + t - u, y + t - u, u, u);
      continue;
    }
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x, y, t, t);   // tierra
    ctx.fillStyle = '#5e3d22';                              // surcos
    ctx.fillRect(x, y + u, t, u * 0.8); ctx.fillRect(x, y + u * 4, t, u * 0.8);
    if (st === 3) {                                         // brotes según crecimiento
      const g = grid.growth[i], hgt = Math.max(1, Math.round(1 + g * 3)) * u * 0.8;
      ctx.fillStyle = g < 0.6 ? '#7cc251' : '#9cbf3a';
      for (const k of [0.7, 2.6, 4.5]) { ctx.fillRect(x + k * u, y + u * 1.8 - hgt * 0.5, u * 0.8, hgt * 0.5); ctx.fillRect(x + k * u, y + u * 4.8 - hgt, u * 0.8, hgt); }
    } else if (st === 4) {                                  // trigo maduro (se oscurece si se pudre)
      const rot = Math.min(1, grid.growth[i] / 3);
      ctx.fillStyle = rot > 0.6 ? '#b8923c' : '#e8c34f';
      for (const k of [0.4, 2.3, 4.2]) { ctx.fillRect(x + k * u, y + u * 0.2, u * 1.2, u * 2.2); ctx.fillRect(x + k * u, y + u * 3.2, u * 1.2, u * 2.4); }
      ctx.fillStyle = '#f6dd7a';
      for (const k of [0.4, 2.3, 4.2]) { ctx.fillRect(x + k * u, y + u * 0.2, u * 1.2, u * 0.6); ctx.fillRect(x + k * u, y + u * 3.2, u * 1.2, u * 0.6); }
    }
  }
}

// Cercas, muros y puertas (se unen con sus vecinas) y los planos aún sin terminar, transparentes.
const WALLISH = v => v === 1 || v === 2 || v === 3;
function drawBuilds(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, u = t / 6;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, plan = grid.plan[i], kind = plan || grid.built[i];
    if (!kind) continue;
    const at = (dx, dy) => { const j = i + dy * grid.w + dx; return grid.inside(tx + dx, ty + dy) && (WALLISH(grid.built[j]) || WALLISH(grid.plan[j])); };
    const x = cam.x + tx * t, y = cam.y + ty * t;
    ctx.globalAlpha = plan ? 0.45 : 1;
    if (kind >= 4) {                                          // choza o cuartel en obra: armazón que se llena con la madera entregada
      const dock = kind === 8, s = PIXEL * cam.z * (dock ? 1.1 : 1.6), cx = x + t / 2, by = y + t;
      const k = plan ? grid.planHave[i] / KINDS[kind].need : 1;
      ctx.globalAlpha = 0.3 + 0.5 * k;
      ctx.drawImage(structureFrame(PLAN_ART[kind]), cx - 9 * s, by - 11 * s, 18 * s, 14 * s);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(1, cam.z); ctx.setLineDash([4, 3]);
      if (dock) ctx.strokeRect(x + 1, y + 1, t - 2, t - 2); else ctx.strokeRect(x - t + 1, y - t + 1, 3 * t - 2, 3 * t - 2);
      ctx.setLineDash([]);
      continue;
    }
    if (kind === 1) {                                         // cerca: postes y dos travesaños hacia las vecinas
      const rail = (x2, y2, w2, h2) => { ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x2, y2, w2, h2); };
      for (const ry of [1.2, 3]) {
        if (at(-1, 0)) rail(x, y + ry * u, t / 2, u * 0.8);
        if (at(1, 0)) rail(x + t / 2, y + ry * u, t / 2, u * 0.8);
      }
      if (at(0, -1)) rail(x + 2.4 * u, y - u, u * 0.9, t / 2 + u);
      if (at(0, 1)) rail(x + 2.4 * u, y + t / 2, u * 0.9, t / 2);
      ctx.fillStyle = '#6b4221'; ctx.fillRect(x + 2.2 * u, y - u, u * 1.4, u * 5.5);
      ctx.fillStyle = '#a8743f'; ctx.fillRect(x + 2.2 * u, y - u, u * 1.4, u * 0.6);
    } else if (kind === 2) {                                  // muro: bloques de piedra con algo de altura
      const l = at(-1, 0) ? 0 : u * 0.6, r = at(1, 0) ? 0 : u * 0.6;
      const top = at(0, -1) ? 0 : u * 0.6, bot = at(0, 1) ? 0 : u * 0.4;
      ctx.fillStyle = '#6d717a'; ctx.fillRect(x + l, y - 2 * u + top, t - l - r, t + 2 * u - top - bot);
      ctx.fillStyle = '#9ea3ad'; ctx.fillRect(x + l, y - 2 * u + top, t - l - r, u * 1.6);
      ctx.fillStyle = '#585b63';
      ctx.fillRect(x + l, y + u * 1.4, t - l - r, u * 0.4); ctx.fillRect(x + l, y + u * 3.6, t - l - r, u * 0.4);
      ctx.fillRect(x + 2.8 * u, y - 0.4 * u, u * 0.4, u * 1.8); ctx.fillRect(x + 1.2 * u, y + 1.8 * u, u * 0.4, u * 1.8);
    } else {                                                  // puerta: tablas claras con marco
      const vertical = at(0, -1) || at(0, 1);
      ctx.fillStyle = '#6b4221';
      if (vertical) { ctx.fillRect(x + 1.6 * u, y - u, u * 2.8, t + u); ctx.fillStyle = '#c58b4a'; ctx.fillRect(x + 2 * u, y - 0.6 * u, u * 2, t); }
      else { ctx.fillRect(x, y + 0.4 * u, t, u * 4.6); ctx.fillStyle = '#c58b4a'; ctx.fillRect(x + 0.4 * u, y + 0.8 * u, t - 0.8 * u, u * 3.6);
        ctx.fillStyle = '#8a5a2b'; for (const k of [1.9, 3.9]) ctx.fillRect(x + k * u, y + 0.8 * u, u * 0.3, u * 3.6); }
    }
    ctx.globalAlpha = 1;
    if (plan) {                                               // marco del plano
      ctx.strokeStyle = 'rgba(242,201,76,0.8)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.strokeRect(x + 0.5, y + 0.5, t - 1, t - 1); ctx.setLineDash([]);
    }
  }
}
