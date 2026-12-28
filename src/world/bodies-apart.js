// Dos cuerpos no ocupan el mismo lugar: el que camina se abre del que está parado, y dos que se quedaron encimados se corren
// un paso cada uno. Cada cuerpo es una elipse apoyada en el suelo: larga hacia los costados (se los ve de perfil) y angosta
// hacia el fondo, porque el que está atrás de otro se ve bien.
// · No se separan los que se buscan: el que caza, pelea, amamanta, ordeña, cura o juega con el otro (lo nombra en su trabajo).
// · El que está comiendo, sentado o plantado defendiendo su comida (ai/spoils.js) no se mueve de su lugar; se corre el otro.
// · Un quieto nunca sale de su casilla (sus trabajos cuentan con eso), y nadie empuja a nadie al agua ni contra un cerco.
// · Es un empujón más corto que un paso: nadie queda trabado. Los dormidos no se mueven: los acomoda el dibujo (render/spread.js).
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { openWay } from './height.js';
import { FEET, freeAt, walker } from './solid.js';

// La mitad del largo del cuerpo, en casillas (medido en los dibujos).
const LONG = { lion: 0.5, gorilla: 0.42, dog: 0.33, cat: 0.2, meerkat: 0.13, ratel: 0.22, otter: 0.21, aardvark: 0.32, elephant: 0.95, cow: 0.48, bear: 0.5, deer: 0.42, moose: 0.56, wolf: 0.4, boar: 0.36, pig: 0.36, cerdoli: 0.36, sheep: 0.32, goat: 0.3, fox: 0.28, snake: 0.19, viper: 0.15, cobra: 0.26, boa: 0.4, human: 0.25, chicken: 0.16, rabbit: 0.17, mouse: 0.08 };
const SMALL = { polar: 0.46, seal: 0.31, seaotter: 0.24, octopus: 0.16, penguin: 0.14, sloth: 0.16, parrot: 0.12, toucan: 0.1, jaguar: 0.48, anteater: 0.4, caiman: 0.66, turtle: 0.28, tortoise: 0.17, duck: 0.18, heron: 0.16, monkey: 0.15, scorpion: 0.07, chameleon: 0.09, hedgehog: 0.09, mole: 0.08, crab: 0.12, frog: 0.08, vulture: 0.18, eagle: 0.18 };
export const halfLong = (w, e) => { const id = w.get(e, 'Species').id; return (LONG[id] ?? 0.32 * (SPECIES[id]?.scale ?? 1)) * (w.has(e, 'Age') && lifeStage(w, e) === 'young' ? 0.65 : 1); };
// Lo mismo para cualquiera, también las criaturas chicas (que no son un número).
export const halfOf = (w, x) => typeof x === 'number' ? (w.has(x, 'Species') ? halfLong(w, x) : 0.25) : (SMALL[x.k] ?? 0.2) * (x.young ? 0.6 : 1);
const deep = long => 0.07 + long * 0.22;

const names = (job, o) => { if (job) for (const k in job) if (job[k] === o) return true; return false; };

export function keepApart(w, grid, tick) {
  if (!grid.tree) return;                                                 // (los barcos usan otra grilla)
  const cells = new Map(), all = [];
  const put = b => { const k = Math.floor(b.y) * grid.w + Math.floor(b.x); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(b); };
  for (const e of w.query('Mover', 'Position', 'Species')) {
    if (w.has(e, 'Carcass') || !w.has(e, 'Health')) continue;
    const br = w.get(e, 'Brain'), job = br?.job;
    if (br?.inDen || br?.inside || job?.leap || job?.pz || w.get(e, 'Mover').aloft) continue;
    const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), a = halfLong(w, e), go = m.path.length > 0;
    const b = { e, p, m, job, x: p.x, y: p.y, a, b: deep(a), go, fixed: !!(m.out || m.swim) || br?.asleep || job?.type === 'Contest' || job?.near || job?.seat || job?.seatAt != null || (go && m.path.length === 1 && !!m.path.spot) || tick < (m.freeTill ?? 0) };
    put(b); all.push(b);
  }
  for (const c of grid.critters ?? []) if (walker(c) && SMALL[c.k]) {      // las criaturas chicas andan con su propio código: acá cuentan como algo que se rodea
    const a = SMALL[c.k] * (c.young ? 0.6 : 1); put({ e: null, x: c.x, y: c.y - FEET, a, b: deep(a), fixed: true });
  }
  for (const A of all) {
    if (A.fixed) continue;
    const { p, m } = A, cx = Math.floor(p.x), cy = Math.floor(p.y);
    const near = A.go ? 1.3 : 1;                                           // el que camina lo ve venir y se abre antes
    const home = A.go && m.path.length === 1 && m.path[0][0] === cx && m.path[0][1] === cy;   // ya está en la casilla a la que iba
    let sx = 0, sy = 0, stop = false;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) for (const B of cells.get((cy + oy) * grid.w + cx + ox) ?? []) {
      if (B === A || (!A.go && B.go)) continue;                            // el que está parado no se corre del que pasa
      const rx = A.a + B.a, ry = A.b + B.b, dx = A.x - B.x, dy = A.y - B.y, d = Math.hypot(dx / rx, dy / ry);
      if (d >= near || (B.e != null && (names(A.job, B.e) || names(B.job, A.e)))) continue;
      if (home) { if (!B.go && d < 0.9) stop = true; continue; }
      const side = dx || (B.e == null || A.e > B.e ? 1e-3 : -1e-3);
      if (A.go) {                                                         // caminando: se abre por adelante o por atrás, sin frenar
        const up = Math.abs(dy) > 0.02 ? Math.sign(dy) : (A.e & 1 ? 1 : -1);
        sx += Math.sign(side) * (near - d) * 0.35; sy += up * (near - d);
      } else { sx += Math.sign(side) * (near - d); sy += Math.sign(dy) * (near - d) * 0.3; }   // parado: se corre de costado
    }
    if (stop) { m.path.length = 0; m.vx *= 0.3; m.vy *= 0.3; continue; }     // su lugar justo está ocupado: se queda al lado
    const l = Math.hypot(sx, sy);
    if (l < 0.01) continue;
    const v = A.go ? Math.min(1, l * 2.5) * Math.hypot(m.vx ?? 0, m.vy ?? 0) * 0.75 : Math.min(1, l * 5) * 0.025;
    let x = p.x + sx / l * v, y = p.y + sy / l * v;
    if (!A.go) { x = Math.max(cx + 0.04, Math.min(cx + 0.96, x)); y = Math.max(cy + 0.04, Math.min(cy + 0.96, y)); }
    const gates = m.gates ?? !!SPECIES[w.get(A.e, 'Species').id].opensGates;
    if (Math.floor(x) !== cx || Math.floor(y) !== cy) { if (grid.cost(Math.floor(x), Math.floor(y), gates) === Infinity) continue; }
    if (!freeAt(grid, w, x, y + FEET, 0.1) && freeAt(grid, w, p.x, p.y + FEET, 0.1)) continue;   // ni adentro de un tronco
    if (!openWay(grid, p.x, p.y + FEET, x, y + FEET)) continue;             // ni por encima de un filo
    p.x = x; p.y = y;
  }
}
