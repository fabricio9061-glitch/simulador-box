// Los hechos que miran los logros (core/achievements.js): nacimientos, muertes, casas, reyes, frío. Acá solo se mira el mundo, nada cambia.
import { CAUSE, FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { LIST, flush, has, state, win } from '../core/achievements.js?v=502';
import { allVillages } from './kingdoms.js';
import { isCapital, realmId, townsOf } from './realm.js?v=502';
import { BUILD } from './build.js';
import { coldAt } from './frost.js';
import { weedAt } from './sea-bed.js';

const sum = o => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
// Cada hecho se cuenta una sola vez por mirada, y solo si algún logro que falta lo pregunta.
function facts({ world: w, grid, village, stats, params, clock, missing }) {
  const own = !village ? [] : village.godStart != null ? allVillages(village) : townsOf(village, realmId(village)),   // en Modo Dios todos los reinos son obra de quien juega
    kept = new Map(), mem = (stats.feats ??= {});
  const once = (k, f) => () => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
  const of = stats.deathsOf ?? {}, births = stats.births ?? {};
  const f = {
    births, deathsOf: of, eth: grid.eth ?? {}, did: state.did, freed: state.freed.length, towns: own, start: params.start,
    days: Math.floor(clock.tick / TICKS_PER_DAY), wildStart: params.start !== 'village',
    built: e => (e != null && w.get(e, 'Structure')) || null,
    stored: (v, k) => (v.storage != null && w.get(v.storage, 'Inventory')?.items[k]) || 0,
    peopleOf: v => heads().get(v.id ?? 0) ?? 0,
    walled: v => { const t = v.wallTiles ?? []; return !!v.stoneWalls && t.length > 0 && t.filter(i => grid.built[i] === BUILD.WALL || grid.built[i] === BUILD.GATE).length >= t.length * 0.95; },   // algún tramo puede no tener lugar
    has: k => { for (const _ of w.query(k, 'Person')) return true; return false; },
    dealt: ok => own.some(v => Object.values(v.relations ?? {}).some(r => r.past?.some(ok))),   // lo que firmaron alguna vez (diplomacy.js)
    bigNews: stats.annals?.bigs ?? 0,   // sucesos grandes del historial (history.js)
    newKing: false, kings: [], goodWinter: false,
  };
  const heads = once('heads', () => { const m = new Map(); for (const e of w.query('Person', 'Health')) { const k = w.get(e, 'Home')?.village ?? 0; m.set(k, (m.get(k) ?? 0) + 1); } return m; });
  const lazy = {
    born: () => sum(births) - (births.human ?? 0) - Object.keys(births).reduce((n, k) => n + (FOODWEB[k]?.bug || k === 'krill' || k === 'tadpole' || k === 'pfish' || k === 'urchin' || k === 'clam' || k === 'coral' ? births[k] : 0), 0),   // de insectos, peces, erizos de mar, almejas y corales nacen cientos: no cuentan
    hunted: () => Object.entries(stats.deaths ?? {}).reduce((n, [c, k]) => n + (CAUSE[c] && CAUSE[c] !== 'human' && c !== 'nutria marina' && c !== 'pulpo' ? k : 0), 0),   // juntar almejas y erizos no es cazar
    oldAge: () => Object.entries(of).reduce((n, [k, c]) => n + (k === 'human' || k === 'urchin' || k === 'clam' || k === 'coral' || FOODWEB[k]?.bug ? 0 : c.vejez ?? 0), 0),
    stung: () => Object.values(of).some(c => c.picaduras > 0),
    sharkOnLand: () => Object.entries(of).some(([k, c]) => c.tiburón > 0 && ((SPECIES[k] && k !== 'human') || k === 'monkey' || k === 'jaguar' || k === 'anteater')),
    people: () => own.reduce((n, v) => n + f.peopleOf(v), 0),
    livestock: () => { let n = 0; for (const _ of w.query('Livestock', 'Health')) n++; return n; },
    boats: () => { const ids = new Set(own.map(v => v.id ?? 0)); let n = 0; for (const b of w.query('Boat')) if (ids.has(w.get(b, 'Boat').village ?? 0)) n++; return n; },
    expert: () => { for (const e of w.query('Skills', 'Person')) if (Object.values(w.get(e, 'Skills')).some(v => v >= 0.6)) return true; return false; },
    dreams: () => { let n = 0; for (const e of w.query('Person', 'Health')) n += w.get(e, 'Person').dreamsDone ?? 0; return n; },
    grandchild: () => { const up = e => { const q = e != null && w.get(e, 'Family'); return q ? [q.mother, q.father].filter(o => o != null) : []; }; for (const e of w.query('Person', 'Health')) if (up(e).some(o => up(o).length)) return true; return false; },
    beached: () => (grid.critters ?? []).some(c => (c.k === 'shark' || c.k === 'whale' || c.k === 'orca') && c.s === 'beached' && !c.gone),
    raft: () => { const z = (grid.critters ?? []).filter(c => c.k === 'seaotter' && c.s === 'sleep' && !c.gone && weedAt(grid, c.x, c.y)); return z.some((a, i) => z.slice(i + 1).some(b => Math.hypot(a.x - b.x, a.y - b.y) < 3)); },
    whiteCoat: () => {                                                    // los que nacen en la nieve ya son blancos: solo vale el que antes se vio de otro color
      const brown = mem.brown ??= {}; let yes = false;
      for (const e of w.query('Fur')) { const c = w.get(e, 'Fur').white; if (c < 0.5) brown[e] = 1; else if (c >= 1 && brown[e]) yes = true; }
      for (const e of Object.keys(brown)) if (!w.has(+e, 'Fur')) delete brown[e];
      return yes;
    },
    mine: () => { const ids = new Set(own.map(v => v.id ?? 0)); return (grid.coalMines ?? []).some(m => m.prog >= 1 && ids.has(m.v)); },
    shield: () => { for (const e of w.query('Soldier')) if (w.get(e, 'Soldier').shield > 0) return true; return false; },
    guarded: () => Object.keys(grid.eth ?? {}).some(k => k.startsWith('guardiaEspanta:')),
    whaler: () => { const ids = new Set(own.map(v => v.id ?? 0)); for (const b of w.query('Boat')) { const t = w.get(b, 'Boat'); if (t.kind === 'whaler' && ids.has(t.village ?? 0)) return true; } return false; },
    missing,
  };
  for (const [k, get] of Object.entries(lazy)) Object.defineProperty(f, k, { get: once(k, get) });

  // Lo que hay que haber visto antes: quién reinaba y desde cuándo aguantan en la nieve. Va con la partida (stats.feats).
  const reigns = mem.kings ??= {};
  for (const v of village ? allVillages(village) : []) {
    const L = v.leader != null && isCapital(v) && w.has(v.leader, 'Health') ? w.get(v.leader, 'Leader') : null;
    if (L?.rank !== 'king' || !own.includes(v)) continue;
    f.kings.push(v.leader); reigns[v.id ?? 0] ??= v.leader;
    if (reigns[v.id ?? 0] !== v.leader) f.newKing = true;
  }
  const dead = (of.human?.hambre ?? 0) + (of.human?.frío ?? 0), W = mem.winter, there = own.some(v => v.center && f.peopleOf(v) >= 5 && coldAt(grid, v.center[0], v.center[1]));
  if (!there) mem.winter = null;
  else if (!W || W.dead !== dead || W.ok != null) mem.winter = { dead, day: f.days };   // murió alguien: se empieza a contar de nuevo (ok: partidas de cuando había invierno)
  else f.goodWinter = f.days - W.day >= 6;
  return f;
}

// Mira el mundo y devuelve los logros recién ganados.
export function check(game) {
  const f = facts(game), fresh = LIST.filter(a => !has(a.id) && win(a, a.test(f), game.params.name ?? '', game.clock.day));
  if (fresh.length) flush();
  return fresh;
}
