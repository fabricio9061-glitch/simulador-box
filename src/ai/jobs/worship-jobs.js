// Lo que se ve hacer en el altar (world/worship.js): rezar, levantarlo, la fiesta, y voltear el de los otros.
import { RAW_MEATS, meatOf } from '../../data/meats.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst, floatText } from '../../core/fx.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { foodOn, tally } from '../../world/brawl.js?v=947';
import { believesHeretic, creed, fe, feOf, foldOf } from '../../world/faith.js?v=947';
import { askText } from '../../world/prayers.js?v=947';
import { beastText, couldNot, gave, giftName, pickGift } from '../../world/offerings.js?v=947';
import { displayName } from '../../entities/spawn.js';
import { SPECIES } from '../../data/species.js';
import { partsOf } from '../../world/hunting.js';
import { plumpOf } from '../../world/reserves.js';
import { cutTree, uprootStump } from '../../world/trees.js';
import { toolSpeed, wearTool } from '../../world/workshops.js?v=947';
import { edible, altarFor, altarMess, altars, caught, eatGift, lay, nextStep, ofGod, prayed, startAltar, toGod, toppled, voiceAt } from '../../world/worship.js?v=947';

const pos = (w, e) => w.get(e, 'Position'), far = (w, e, x, y) => Math.hypot(pos(w, e).x - x, pos(w, e).y - y), walking = (w, e) => w.get(e, 'Mover').path.length > 0;
const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(pos(ctx.w, e)), path = findPath(ctx.grid, a, b, x, y, { gates: true, maxNodes: 7000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const look = (w, e, x) => { const p = pos(w, e); p.dir = 'side'; if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };
const live = (w, a) => a != null && w.has(a, 'Structure') && w.has(a, 'Position') && w.get(a, 'Structure').kind === 'shrine';
// Un lugar libre adelante o a los costados del altar. near: el más cercano a esa casilla (para bailar alrededor).
function stand(ctx, e, a, near = null) {
  const { w, grid } = ctx, [x, y] = tileOf(pos(w, a)), used = new Set(); for (const o of w.query('Person', 'Brain')) { const s = o !== e && w.get(o, 'Brain').job?.seatAt; if (s != null && s !== false) used.add(s); }
  const L = []; for (let dy = -1; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const X = x + dx, Y = y + dy, i = Y * grid.w + X, d = Math.hypot(dx, dy * 1.2); if ((Math.abs(dx) < 2 && dy < 1) || d < 1.2 || d > 4.8 || !grid.inside(X, Y) || !grid.passable(X, Y) || grid.blocked[i] || used.has(i)) continue; L.push([near ? Math.abs(Math.hypot(X - near[0], Y - near[1]) - 1.5) : d + (dy < 1 ? 1.4 : 0) + (Math.abs(dx) + dy) % 2 * 0.8, i]); }
  return L.sort((p, q) => p[0] - q[0])[0]?.[1] ?? null;
}
// Camina a su lugar. true: ya está; null: no se puede llegar.
function reach(ctx, e, job) {
  const { w, grid } = ctx, x = job.seatAt % grid.w, y = (job.seatAt / grid.w) | 0; if (far(w, e, x + 0.5, y + 0.5) < 0.8 && !walking(w, e)) return true;
  if (!walking(w, e)) { if ((job.tries = (job.tries ?? 0) + 1) > 4 || !goTo(ctx, e, x, y)) return null; } return false;
}
const done = (ctx, e, job) => { job.act = null; job.here = false; ctx.w.get(e, 'Mover').run = false; };

export const WORSHIP_JOBS = {
  Pray: {
    label: 'Va a rezar',
    start(ctx, e, job) {
      const { w, grid, village: v, rng } = ctx, c = creed(w, e), q = feOf(w, e); job.k = c.k; job.t = 0; job.long = 55 + (e % 5) * 12;
      const P = q?.pray, near = c.k ? altarFor(w, v, c.k) : null; if (P?.k === 'you' && !P.said && !q.hide && (P.air || near == null || !(w.get(near, 'Structure').lv > 0))) { job.solo = job.ok = true; job.k = 'you'; w.get(e, 'Mover').path = []; job.label = `Pide ${askText(w, P)}`; return; }   // sin altar: se arrodilla donde está
      if (!c.k || !v?.center) return;
      if (q.hide) {                                                        // un rincón apartado, detrás de algo
        job.hid = true; const [px, py] = tileOf(pos(w, e)); for (let n = 0; n < 14; n++) { const a = rng() * 6.28, r = 7 + rng() * 6, x = Math.floor(px + Math.cos(a) * r), y = Math.floor(py + Math.sin(a) * r); if (grid.inside(x, y) && grid.passable(x, y) && goTo(ctx, e, x, y, { maxNodes: 2500 })) { job.seatAt = y * grid.w + x; job.ok = true; job.label = 'Se aleja sin que lo vean'; return; } } return;
      }
      job.on = altarFor(w, v, c.k); job.ok = live(w, job.on) && (job.seatAt = stand(ctx, e, job.on)) != null; if (!job.ok) { fe(w, e).prayDay = Math.floor(ctx.tick / TPD); return; }
      const st = w.get(job.on, 'Structure'), need = feOf(w, e).pray, f = foodOn(w, e); if (need && need.for !== 'food' && f && (st.gifts?.length ?? 0) < 12) job.gift = f; job.label = `Va a rezarle ${toGod(c.k)}`;
    },
    step(ctx, e, job) {
      if (job.solo) { const P = feOf(ctx.w, e)?.pray; if (!P) return 'DONE'; job.act = 'pray'; job.here = true; if (++job.t > 20) P.said = true; return job.t < job.long ? 'RUNNING' : 'DONE'; }
      const { w, grid, tick, village: v } = ctx; if (!job.ok || (!job.hid && !live(w, job.on))) return 'FAIL'; const r = reach(ctx, e, job); if (r === null) { fe(w, e).prayDay = Math.floor(tick / TPD); return 'FAIL'; } if (!r) return 'RUNNING';
      job.here = true;
      if (job.hid) {
        job.label = 'Reza a escondidas'; job.act = 'pray';
        if (tick % 15 === e % 15) for (const o of w.query('Person', 'Brain', 'Home')) { const b = w.get(o, 'Brain'); if (o === e || b.asleep || b.inside || (w.get(o, 'Home').village ?? 0) !== (v?.id ?? 0) || far(w, e, pos(w, o).x, pos(w, o).y) > 4.5) continue; const H = feOf(w, e).hide; fe(w, e).hide = undefined; const bad = believesHeretic(w, o, e); fe(w, e).hide = H; if (bad) { caught(w, grid, v, e, o, tick); floatText(pos(w, o).x, pos(w, o).y - 1.2, '¿A quién le estás rezando?'); return 'DONE'; } }
      } else {
        const st = w.get(job.on, 'Structure'); look(w, e, pos(w, job.on).x); if (job.gift) { if (take(w.get(e, 'Inventory'), job.gift, 1)) (st.gifts ??= []).push({ k: job.gift, at: tick, by: e }); job.gift = null; }
        if (tick % 10 === 0 || job.act == null) { const L = mates(w, job.on, 'Pray'); job.act = L.length > 2 && voiceAt(w, v, st, L) === e ? 'speak' : 'pray'; } job.label = job.act === 'speak' ? `Reza en voz alta ${toGod(job.k)}` : `Le reza ${toGod(job.k)}`;
      }
      if (++job.t < job.long) return 'RUNNING'; prayed(w, grid, e, job.hid ? null : w.get(job.on, 'Structure'), job.hid ? [] : mates(w, job.on, 'Pray').filter(o => o !== e), tick); return 'DONE';
    },
    end: done,
  },
  // Lo que le pediste (world/offerings.js): busca lo que eligió, lo lleva al altar y lo deja.
  Offer: {
    label: 'Busca algo para dejarte',
    start(ctx, e, job) {
      const { w, grid, village: v } = ctx, g = feOf(w, e)?.give, a = altarFor(w, v, 'you'); if (!g || !live(w, a)) return; job.on = a; job.t = 0; const G = pickGift(w, grid, v, e, g); if (!G) return; job.g = G; job.ph = 'get';
      if (G.from === 'mine') { job.ok = true; job.ph = 'took'; return; }
      if (G.from === 'store') { job.label = 'Busca en el almacén algo para dejarte'; job.ok = goTo(ctx, e, ...tileOf(pos(w, v.storage)), { adjacent: true }); return; }
      if (G.from === 'field') { job.label = 'Sale a buscar flores para tu altar'; job.ok = goTo(ctx, e, G.i % grid.w, (G.i / grid.w) | 0); if (!job.ok) (g.no ??= []).push(G.i); return; }
      (grid.cowReserved ??= new Set()).add(G.e); job.cow = G.e; job.label = `Va a buscar ${beastText(w, G.e)} para tu altar`; job.ok = goTo(ctx, e, ...tileOf(pos(w, G.e)), { adjacent: true });
    },
    step(ctx, e, job) { const r = this.go(ctx, e, job); if (r === 'FAIL') job.fail = true; return r; },
    go(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, G = job.g; if (!job.ok || !live(w, job.on) || ++job.t > 2600) return 'FAIL';
      if (job.ph === 'get') {
        if (walking(w, e)) return 'RUNNING';
        if (G.from === 'pen') {
          if (!w.has(G.e, 'Livestock') || w.get(G.e, 'Health').hp <= 0) return 'FAIL'; const q = pos(w, G.e); if (far(w, e, q.x, q.y) > 2.2) return (job.chase = (job.chase ?? 0) + 1) < 12 && goTo(ctx, e, ...tileOf(q), { adjacent: true }) ? 'RUNNING' : 'FAIL';
          look(w, e, q.x); job.act = 'pat'; if ((job.calm = (job.calm ?? 0) + 1) < 30) return 'RUNNING'; job.act = null; Object.assign(w.get(G.e, 'Livestock'), { led: true, leader: e }); w.get(G.e, 'Brain').nextThink = tick; job.label = `Lleva ${beastText(w, G.e)} a tu altar`;
        } else if (G.from === 'field') {
          if (!grid.flower?.[G.i]) return 'FAIL'; job.act = 'pat'; if ((job.cut = (job.cut ?? 0) + 1) < 40) return 'RUNNING'; job.act = null; grid.flower[G.i] = 0; if (grid.nectar) grid.nectar[G.i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); job.load = 'flowers';
        } else if (far(w, e, pos(w, v.storage).x, pos(w, v.storage).y) > 3.4 || !take(w.get(v.storage, 'Inventory'), G.k, 1)) return 'FAIL'; else job.load = G.k;
        job.ph = 'took';
      }
      if (job.ph === 'took') { if (G.from === 'mine') { const g = feOf(w, e).give; if (G.k === 'flowers') { if (!g?.held) return 'FAIL'; g.held = undefined; } else if (!take(w.get(e, 'Inventory'), G.k, 1)) return 'FAIL'; job.load = G.k; } job.seatAt = stand(ctx, e, job.on); if (job.seatAt == null) return 'FAIL'; if (job.load) job.label = `Lleva ${giftName(job.load)} a tu altar`; job.ph = 'go'; }
      const pen = G.from === 'pen', q = pen && w.has(G.e, 'Health') ? pos(w, G.e) : null; if (pen && (!q || w.get(G.e, 'Health').hp <= 0)) return 'FAIL';
      if (job.ph === 'go') { if (pen && far(w, e, q.x, q.y) > 3.5) { w.get(e, 'Mover').path = []; job.tries = 0; return (job.lag = (job.lag ?? 0) + 1) < 500 ? 'RUNNING' : 'FAIL'; } if (pen && job.lag) job.lag = 0; const r = reach(ctx, e, job); if (r === null) return 'FAIL'; if (!r) return 'RUNNING'; job.ph = 'put'; job.s = 0; }
      look(w, e, pos(w, job.on).x); job.here = true; job.act = pen ? 'pray' : 'pat'; if (pen) { w.get(G.e, 'Mover').path = []; job.label = 'Da las gracias antes de la ofrenda'; } if (++job.s < (pen ? 90 : 36)) return 'RUNNING';
      const st = w.get(job.on, 'Structure');
      if (pen) {                                                            // sin mostrarlo: el animal ya no está, y queda la carne para todos
        const name = beastText(w, G.e), I = w.get(e, 'Inventory'), n = Math.max(1, Math.round(4 * (w.get(G.e, 'Genes')?.size ?? 1) * SPECIES[w.get(G.e, 'Species').id].meat / 60 * plumpOf(w, G.e))), h = w.get(G.e, 'Health'); const cut = meatOf(w.get(G.e, 'Species').id); for (const [k, x] of Object.entries(partsOf(w, G.e))) put(I, k, x);
        h.hp = 0; h.cause = 'carneada'; gave(w, grid, v, e, st, cut, tick, name); for (let k = 1; k < n && st.gifts.length < 16; k++) st.gifts.push({ k: cut, at: tick, by: e }); grid.cowReserved?.delete(G.e); job.cow = null;
      } else { const k = job.load; job.load = null; gave(w, grid, v, e, st, k, tick); }
      job.ok2 = true; return 'DONE';
    },
    end(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, I = w.get(e, 'Inventory'); if (job.load && job.load !== 'flowers' && I) I.items[job.load] = (I.items[job.load] ?? 0) + 1; if (job.load === 'flowers' && feOf(w, e)?.give) feOf(w, e).give.held = true; job.load = null;   // las flores las guarda para después
      if (job.cow != null) { grid.cowReserved?.delete(job.cow); const l = w.has(job.cow, 'Livestock') ? w.get(job.cow, 'Livestock') : null; if (l?.led) { l.led = false; l.leader = null; } } if (!job.ok2) couldNot(w, e, v, tick, job.fail || !job.ok); done(ctx, e, job);
    },
  },
  // El sacrificio (world/sacrifice.js): van al altar, rezan. El elegido también, o se esconde.
  Rite: {
    label: 'Va al altar',
    start(ctx, e, job) {
      const { w, grid, village: v, rng } = ctx, R = v?.rite, a = R ? altarFor(w, v, 'you') : null; if (!live(w, a)) return; job.on = a; job.me = R.who === e; job.hid = job.me && R.mood === 'hide';
      if (job.hid) { const [px, py] = tileOf(pos(w, a)); job.label = 'Se esconde'; for (let n = 0; n < 16; n++) { const t = rng() * 6.28, r = 12 + rng() * 8, x = Math.floor(px + Math.cos(t) * r), y = Math.floor(py + Math.sin(t) * r); if (grid.inside(x, y) && grid.passable(x, y) && goTo(ctx, e, x, y)) { job.seatAt = y * grid.w + x; job.ok = true; return; } } return; }
      job.seatAt = stand(ctx, e, a); job.ok = job.seatAt != null; job.label = job.me ? 'Camina hacia el altar' : 'Va al altar, sin hablar';
    },
    step(ctx, e, job) {
      const { w, village: v } = ctx, R = v?.rite; if (!job.ok || !live(w, job.on)) return 'FAIL'; if (!R || (job.hid && R.mood !== 'hide')) return 'DONE'; const r = reach(ctx, e, job); if (r === null) return 'FAIL'; if (!r) return 'RUNNING';
      if (job.hid) { job.act = null; job.label = 'Se queda sin hacer ruido'; return 'RUNNING'; } job.here = true; look(w, e, pos(w, job.on).x); job.act = job.me ? 'pray' : 'head'; job.label = job.me ? 'Reza en el altar' : 'Acompaña con la cabeza baja'; return 'RUNNING';
    },
    end: done,
  },
  RaiseAltar: {
    label: 'Junta piedras para un altar',
    start(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, c = creed(w, e); if (!c.k || !v?.center) return; job.on = altarFor(w, v, c.k) ?? startAltar(w, grid, v, e, tick); job.trips = job.cleared = 0; job.ok = live(w, job.on) && aim(ctx, e, job); tally(grid, job.ok ? 'altarVa' : 'altarNoPuede'); if (!job.ok) fe(w, e).altarAt = tick + TPD / 3;
    },
    step(ctx, e, job) {
      const { w, grid, tick, village: v, rng } = ctx; if (!job.ok || !live(w, job.on)) return job.trips ? 'DONE' : 'FAIL'; const st = w.get(job.on, 'Structure'), p = pos(w, job.on);
      if (walking(w, e)) { job.act = null; return 'RUNNING'; }
      if (job.ph === 'clear') {                                            // saca lo que tapa el lugar: la madera y las bayas son suyas
        const i = job.tile, tree = grid.tree[i], x = i % grid.w, y = (i / grid.w) | 0; if (far(w, e, x + 0.5, y + 0.5) > 2.2) return 'FAIL'; look(w, e, x + 0.5); job.act = tree ? 'chop' : 'pat'; if (job.t % 15 === 0) burst(x + 0.5, y + 0.3, grid.bush?.[i] ? 'leaf' : 'wood', rng);
        if (++job.t < (tree ? 90 * toolSpeed(w, e, 'axe') : 40)) return 'RUNNING'; const I = w.get(e, 'Inventory');
        if (grid.bush?.[i]) { const b = Math.floor(grid.berries[i] ?? 0); grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); grid.treeVersion++; if (b > 0) put(I, 'berries', b); }
        else { if (tree) { cutTree(grid, i, tick); wearTool(w, e, 'axe'); } uprootStump(grid, i); put(I, 'wood', tree ? 3 : 1); }
        job.act = null; return ++job.cleared < 5 && aim(ctx, e, job) ? 'RUNNING' : 'DONE';
      }
      if (job.ph === 'get') {
        if (job.item) { if (far(w, e, job.tx + 0.5, job.ty + 0.5) > 3.4 || !v.storage || !w.has(v.storage, 'Inventory') || !take(w.get(v.storage, 'Inventory'), job.item, 1)) return job.trips ? 'DONE' : 'FAIL'; }
        else { job.act = 'pat'; if (++job.t < 22) return 'RUNNING'; }      // busca una piedra que le guste y la levanta
        job.ph = 'put'; job.t = 0; job.act = null; job.load = job.item ?? 'stone'; job.slab = job.load === 'stone'; if (!goTo(ctx, e, ...tileOf(p), { adjacent: true })) { if (job.item) w.get(v.storage, 'Inventory').items[job.item]++; return 'FAIL'; } job.label = `Lleva ${job.item === 'wood' ? 'madera' : 'una piedra'} al altar ${ofGod(st.god)}`; return 'RUNNING';
      }
      if (st.lv + 1 !== job.stage) return 'DONE';                          // otro puso la última: su carga vuelve al almacén, no empieza la etapa que sigue
      job.slab = false; look(w, e, p.x); job.act = st.lv ? 'hammer' : 'pat'; job.label = st.lv ? `Arma ${st.lv === 1 ? 'la figura del altar' : 'el templo'}` : 'Acomoda las piedras del altar'; if (tick % 14 === 0) burst(p.x, p.y + 0.3, job.load === 'wood' ? 'wood' : 'stone', rng); if (++job.t < 26) return 'RUNNING';
      const end = lay(w, grid, v, job.on, e, job.item, tick); job.load = null; job.act = null; job.trips++; if (end || job.trips >= 4 || !aim(ctx, e, job)) return 'DONE'; return 'RUNNING';
    },
    end(ctx, e, job) { const { w, village: v } = ctx; if (job.load && job.item && v?.storage != null && w.has(v.storage, 'Inventory')) { const I = w.get(v.storage, 'Inventory').items; I[job.item] = (I[job.item] ?? 0) + 1; } done(ctx, e, job); fe(w, e).altarAt = ctx.tick + (v?.want ? 80 : 260); },
  },
  Feast: {
    label: 'Va a la fiesta',
    start(ctx, e, job) {
      const { w, village: v } = ctx, P = v?.feast; if (!P || !live(w, P.shrine)) return; job.on = P.shrine; job.at = P.at; job.seatAt = stand(ctx, e, job.on); job.ok = job.seatAt != null; job.label = `Va a la fiesta del altar ${ofGod(P.k)}`; if (!job.ok) return;
      if (P.by === e) floatText(pos(w, e).x, pos(w, e).y - 1.2, '¡Hoy hay fiesta!');
      const f = fe(w, e), mine = w.get(e, 'Inventory'); if (f.bring?.at === P.at && mine && take(mine, f.bring.k, 1)) job.gift = f.bring.k;   // venía con algo en la mano y paró en el camino
      const S = v.storage != null && w.has(v.storage, 'Inventory') ? v.storage : null, st = w.get(job.on, 'Structure'); if (S != null && f.fetchAt !== P.at && (st.gifts?.length ?? 0) < 24 && goTo(ctx, e, ...tileOf(pos(w, S)), { adjacent: true })) { job.fetch = S; f.fetchAt = P.at; job.label = 'Busca algo para llevar a la fiesta'; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, village: v, rng } = ctx, P = v?.feast; if (!job.ok || !live(w, job.on)) return 'FAIL'; if (!P || P.at !== job.at) return 'DONE'; const st = w.get(job.on, 'Structure'), x = pos(w, job.on).x;
      if (job.fetch != null) {
        if (walking(w, e)) return 'RUNNING'; const inv = w.has(job.fetch, 'Inventory') ? w.get(job.fetch, 'Inventory') : null, k = inv && ['bread', 'fish', ...RAW_MEATS, 'honey', ...edible()].find(k => countOf(inv, k) > 1); if (k && take(inv, k, 1)) { job.gift = k; fe(w, e).bring = { at: P.at, k }; } job.fetch = null; job.label = job.gift ? 'Lleva comida a la fiesta' : 'Va a la fiesta';
      }
      const r = reach(ctx, e, job); if (r === null) return 'FAIL'; if (!r) { if (P.phase !== 'dance') job.act = null; return 'RUNNING'; }
      job.here = true; look(w, e, x); if (job.gift) { (st.gifts ??= []).push({ k: job.gift, at: tick, by: e }); job.gift = null; fe(w, e).bring = undefined; }
      if (P.phase === 'gather') { job.act = null; job.label = 'Espera a que empiece la fiesta'; }
      else if (P.phase === 'rite') { job.act = P.voice === e ? 'speak' : 'head'; job.label = P.voice === e ? (P.tale ? `Cuenta: «${P.tale}»` : 'Da las gracias en voz alta') : 'Escucha la historia'; }
      else if (P.phase === 'eat') { if (!job.ate && tick - P.since > e % 40) { const k = eatGift(w, e, st); job.ate = k ?? 'nada'; } job.act = job.ate && job.ate !== 'nada' && tick - P.since < 40 + e % 40 ? 'sip' : null; job.label = job.ate && job.ate !== 'nada' ? 'Come con los demás lo que trajeron' : 'Charla con los demás'; }
      else if (P.voice === e) { job.act = 'flute'; job.label = 'Toca la flauta'; }
      else { job.act = 'dance'; job.label = 'Baila alrededor del altar'; if (tick % 55 === e % 55 && rng() < 0.7) { const s = stand(ctx, e, job.on, tileOf(pos(w, e))); if (s != null) { job.seatAt = s; job.tries = 0; } } }
      return 'RUNNING';
    },
    end(ctx, e, job) { const { w } = ctx; if (job.gift) { const I = w.get(e, 'Inventory'); if (I) I.items[job.gift] = (I.items[job.gift] ?? 0) + 1; } done(ctx, e, job); },
  },
  Topple: {
    label: 'Sale de noche',
    start(ctx, e, job) {
      const { w, village: v } = ctx, k = creed(w, e).k, f = feOf(w, e); job.on = altars(w).find(a => { const st = w.get(a, 'Structure'); return (st.village ?? 0) === (v?.id ?? 0) && st.lv > 0 && k && st.fold !== foldOf(k); }) ?? null; job.t = 0; job.ok = live(w, job.on) && !!f && goTo(ctx, e, ...tileOf(pos(w, job.on)), { adjacent: true });
    },
    step(ctx, e, job) {
      const { w, grid, tick, village: v, rng } = ctx; if (!job.ok || !live(w, job.on)) return 'FAIL'; if (walking(w, e)) return 'RUNNING'; const p = pos(w, job.on); if (far(w, e, p.x, p.y) > 2.6) return 'FAIL';
      look(w, e, p.x); job.act = 'rock'; job.label = 'Voltea el altar de los otros'; if (tick % 12 === 0) burst(p.x, p.y, 'stone', rng); if (++job.t < 90) return 'RUNNING'; toppled(w, grid, v, e, job.on, tick); return 'DONE';
    },
    end: done,
  },
};
const mates = (w, a, type) => [...w.query('Person', 'Brain')].filter(o => { const j = w.get(o, 'Brain').job; return j?.type === type && j.on === a && j.here; });
// La próxima carga: una piedra suelta de por ahí para el primer altar; para lo demás, del almacén.
function aim(ctx, e, job) {
  const { w, grid, tick, village: v, rng } = ctx, N = nextStep(w, v, job.on, tick); if (!N) return false; job.stage = N.lv;
  if (N.lv === 1) { const at = tileOf(pos(w, e)), L = altarMess(grid, ...tileOf(pos(w, job.on))).map(i => [Math.hypot(i % grid.w - at[0], ((i / grid.w) | 0) - at[1]), i]).sort((a, b) => a[0] - b[0]); for (const [, i] of L.slice(0, 4)) if (goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 2500 })) { job.ph = 'clear'; job.tile = i; job.t = 0; job.label = 'Despeja el lugar para el altar'; return true; } if (L.length) return false; }
  job.ph = 'get'; job.t = 0; job.item = N.item ?? null;
  if (job.item) { [job.tx, job.ty] = tileOf(pos(w, v.storage)); job.label = `Busca ${job.item === 'wood' ? 'madera' : 'piedra'} para el altar`; return goTo(ctx, e, job.tx, job.ty, { adjacent: true }); }
  const [ax, ay] = tileOf(pos(w, job.on)); job.label = 'Busca piedras sueltas para el altar';
  for (let n = 0; n < 16; n++) { const a = rng() * 6.28, r = 3 + rng() * 4, x = Math.floor(ax + Math.cos(a) * r), y = Math.floor(ay + Math.sin(a) * r), i = y * grid.w + x; if (grid.inside(x, y) && grid.passable(x, y) && !grid.farm[i] && !grid.built[i] && !grid.blocked[i] && goTo(ctx, e, x, y, { maxNodes: 2500 })) return true; }
  return false;
}
