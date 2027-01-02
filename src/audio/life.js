// Qué suena y cuándo. Escucha el mundo desde donde está la cámara: lo que se ve grande se oye fuerte, lo que está a un
// costado suena de ese lado. Solo se oye a quien está en la pantalla: lo de afuera calla, salvo lo que sacude la isla entera
// (truenos, explosiones, terremotos, volcanes, tornados y la gran ola). Y no hablan todos juntos: se turnan (room).
//
// Regla del juego: nada suena de mentira. Cada grito, canto o zumbido es de un individuo que existe y está ahí, haciendo
// algo por lo que ese animal de verdad hace ruido. Si en una isla no quedan grillos, la noche queda callada.
//
// La simulación no sabe que esto existe: acá solo se mira. Lo que pasa en un instante (un hachazo, un chapuzón, un
// aullido) llega por core/fx.js (heard), que anota los textos y las partículas.
import { Engine } from './engine.js';
import { Player } from './player.js';
import { callOf } from './voices.js';
import * as fx from '../core/fx.js';                                    // entero: si el navegador todavía guarda el fx.js viejo, sin heard, el juego abre igual
import { settings } from '../core/settings.js?v=951';
import { B, FIRST_LAND, isWood } from '../world/biomes.js';
import { SPECIES } from '../data/species.js';
import { roar, surgeNow } from '../world/wave.js';
import { icyTile } from '../world/ice-sea.js';
import { lifeStage } from '../entities/spawn.js';
import { dozing } from '../world/critter-mind.js';
import { phaseOf } from '../core/calendar.js?v=951';
import { windAt } from '../world/scent.js';
import { hash } from '../core/rng.js';
import { noises } from '../world/swat.js';

// [cada cuántos segundos llama, tranquilo y de cerca; a cuántas casillas se lo oye bien]
const HABIT = { camazotz: [60, 14], socavon: [66, 14], encono: [66, 14], raigon: [66, 14], amasijo: [66, 14], engendro: [66, 14], lobizon: [60, 14], aracne: [70, 12], dragon: [60, 16], coloso: [70, 14], atomo: [75, 14], sobek: [78, 14], kraken: [80, 13],
  dog: [40, 11], cat: [38, 5], meerkat: [16, 9], ratel: [45, 6], otter: [45, 6], aardvark: [55, 4], elephant: [34, 15], cow: [38, 11], sheep: [24, 9], goat: [26, 9], pig: [16, 6], cerdoli: [24, 6], boar: [30, 6], deer: [60, 8], moose: [70, 12], unicorn: [75, 16], chicken: [13, 6], rabbit: [50, 2.5], mouse: [30, 2], fox: [55, 9], wolf: [70, 10], lion: [60, 14], gorilla: [45, 7], bigfoot: [90, 9], bear: [32, 9], snake: [35, 3], viper: [60, 3], cobra: [35, 4], boa: [60, 4], viper: [45, 3], cobra: [30, 4], boa: [60, 3],
  duck: [20, 8], frog: [60, 7], owl: [70, 14], eagle: [30, 16], vulture: [45, 6], heron: [40, 10], swallow: [9, 6], parrot: [16, 13], toucan: [24, 11], sloth: [80, 2], monkey: [22, 11], jaguar: [50, 13], polar: [70, 11], seal: [26, 11], leopard: [34, 12], seaotter: [40, 7], octopus: [45, 1.6], axolotl: [60, 0.8], penguin: [20, 9], anteater: [18, 3], bat: [9, 3], scorpion: [40, 1.5], chameleon: [90, 1], lizard: [80, 0.6], fairy: [40, 5], squirrel: [26, 7], hedgehog: [30, 3], mole: [34, 2], crab: [16, 2], turtle: [25, 3], tortoise: [28, 2.5],
  shark: [14, 4], orca: [17, 15], caiman: [40, 11], whale: [22, 18], pfish: [16, 2], tadpole: [25, 1.2], krill: [30, 1.2], cricket: [2.6, 4], hopper: [12, 3], bee: [7, 2.6], fly: [14, 2], dragonfly: [10, 2], butterfly: [25, 1.2], ant: [25, 1.1], termite: [25, 1.1], caterpillar: [18, 1.1], beetle: [22, 1.3],
};
const LOUD = { howl: 34, crow: 24, alarm: 1.5, angry: 1.5, love: 1.5, hurt: 1.3, sleep: 0.35, baby: 0.9, happy: 0.8, blow: 0.8 };   // howl y crow: casillas; los demás multiplican
const FLEEING = new Set(['flee', 'leave', 'angry', 'scatter']), EATING = new Set(['eat', 'graze', 'feed', 'sip', 'pick', 'dabble', 'forage']);
const HOOF = new Set(['cow', 'deer', 'moose', 'unicorn', 'goat', 'boar', 'pig', 'cerdoli', 'sheep']);
// Lo que dicen (floatText, en core/fx.js; no se escribe en el mapa): quién lo dice y cómo suena. El primero que coincide.
const SAID = [
  [/^¡Uoooo/, 'bigfoot', 'howl'], [/^¡GRUA/, 'bigfoot', 'angry'], [/^¡Toc, toc/, '*', 'chop'],
  [/^¡Guau, guau/, 'dog', 'alarm'], [/^¡Guau/, 'dog', 'call'], [/^¡?Miau/, 'cat', 'call'], [/^Prrr/, 'cat|meerkat', 'happy'], [/^¡Jssss/, 'cat', 'angry'],
  [/^¡(Uac|Uiiit)/, 'meerkat', 'alarm'], [/^pip\.\.\./, 'meerkat', 'call'], [/^Prrr\.\.\./, 'meerkat', 'happy'], [/^¡Jjj! ¡Jjj/, 'meerkat', 'angry'], [/^¡Jrrr/, 'ratel', 'angry'], [/^¡Fiii/, 'otter', 'call'], [/^¡Fsss/, 'otter', 'angry'], [/^¡Mmmrrr/, 'aardvark', 'angry'],
  [/^♪ hada/, 'fairy', 'happy'], [/^¡(Ay! ¡)?Fiú/, 'fairy', 'alarm'], [/^¡Chuc/, 'squirrel', 'alarm'], [/^¡Pruu/, 'elephant', 'alarm'], [/^Rrrmm/, 'elephant', 'call'],
  [/^¡GRUO/, 'coloso', 'crow'], [/^¡SKRI/, 'camazotz', 'crow'], [/^¡Skri/, 'camazotz', 'alarm'], [/^¡BLUU/, 'kraken', 'crow'], [/^¡(Blup|Bluo)/, 'kraken', 'alarm'], [/^¡(SKRA|Skra)/, 'atomo', 'crow'], [/^¡(GRRR|Grrro)/, 'sobek', 'crow'], [/^¡(BRRR|Brrr|Crrr)/, 'socavon', 'crow'], [/^¡Aaay/, 'socavon', 'hurt'], [/^Tum/, 'socavon', 'call'], [/^¡(MUUAA|GRRR|Grrr|Uh)/, 'encono', 'crow'], [/^¡Aaay/, 'encono', 'hurt'], [/^Hrrr/, 'encono', 'call'], [/^¡(KROO|Kroo)/, 'raigon', 'crow'], [/^¡Kraak/, 'raigon', 'hurt'], [/^Ñii/, 'raigon', 'call'], [/^¡(UUUO|Uuom)/, 'amasijo', 'crow'], [/^¡Blup/, 'amasijo', 'hurt'], [/^Mmmuo/, 'amasijo', 'call'], [/^¡(GRAAA|Graaa)/, 'engendro', 'crow'], [/^¡Aaah|^¡Mmmgh/, 'engendro', 'hurt'], [/^¿Mmmh/, 'engendro', 'call'], [/^¡AÚÚ/, 'lobizon', 'howl'], [/^¡(GRRRA|Grrra)/, 'lobizon', 'crow'], [/^¡KRRRS/, 'aracne', 'crow'], [/^¡(Tsk!|Kssss)/, 'aracne', 'alarm'], [/^¡FSSHH/, 'atomo', 'angry'],
  [/^¡Poc/, 'gorilla', 'crow'], [/^¡Uh, uh/, 'gorilla', 'love'], [/^¡Uogh/, 'gorilla', 'alarm'], [/^Mmmh/, 'gorilla', 'happy'],
  [/^¡Rroaar/, 'lion', 'angry'], [/^¡Rroooa/, 'lion', 'call'], [/^¡Rrou/, 'lion', 'happy'], [/^¡Rrr!/, 'lion', 'alarm'],
  [/^¡Auuu/, 'wolf', 'howl'], [/^¡Kikirik/, 'chicken', 'crow'], [/^¡Kiii! ¡Kiii/, 'chicken', 'alarm'], [/^¡Coo|^¡Co-c/, 'chicken', 'alarm'], [/^Coc/, 'chicken', 'call'], [/^¡Cloc|^¡Cocor/, 'chicken', 'happy'],
  [/^¡?Muu|^¡Mu!/, 'cow', 'call'], [/^¡?[Bb][eé]+/, 'sheep|goat', 'call'], [/^¡?Me[eé-]/, 'goat', 'call'], [/^¡Fff/, 'deer', 'alarm'], [/^¡Bruu/, 'moose', 'alarm'], [/^¡Hrron/, 'unicorn', 'alarm'], [/^¡Hiioo/, 'unicorn', 'call'], [/^¡?Unnh/, 'moose', 'call'], [/^I+u*\.\.\.|^¡Mmh/, 'deer', 'call'], [/^¡Pum, pum!|^¡Pum!/, 'rabbit', 'alarm'], [/^¡Ii+!/, 'mouse', 'alarm'],
  [/^¡Oinc|^Oinc|^¡Gro|^¡Grrr-oinc|^Grru/, 'pig|boar|cerdoli', 'call'], [/^¡GRO/, 'dragon', 'angry'], [/^¡Fuuush/, 'dragon', 'alarm'], [/^¡GRA/, 'bear', 'angry'], [/^¡Grrr/, 'wolf|fox|bear|dog', 'angry'], [/^¡Rrraa/, 'jaguar', 'angry'], [/^¡Jjjss/, 'caiman', 'angry'], [/^¡Sss/, 'snake|viper|cobra|boa', 'angry'], [/^¡Cuac/, 'duck', 'call'], [/^¡p[ií]o/i, 'duck|swallow|chicken', 'baby'], [/^croac|^croaaa/, 'frog', 'call'],
  [/^¡Uh-uuh|^uh-uuh/, 'owl', 'call'], [/^¡Kek|^¡Uh-uh/, 'monkey', 'alarm'], [/^¡Uuuh/, 'monkey', 'happy'], [/^¡Craaa/, 'heron|eagle|vulture', 'call'], [/^¡Kiii!/, 'eagle', 'call'], [/^¡Uuuup/, 'whale', 'call'], [/^¡Iiii!/, 'orca', 'call'], [/^¡Tsii/, 'bat|swallow', 'alarm'], [/^¡ñeu/, 'caiman', 'baby'], [/^cri-cri/, 'cricket', 'call'], [/^¡Bzzz/, 'bee', 'call'],
  [/^¡Raaa/, 'parrot', 'alarm'], [/^¡Croc/, 'toucan', 'alarm'],
  [/^¡(Clac|Topetazo|Cabezazo|Choque de astas)/, '*', 'antlers'], [/^¡Empuj/, '*', 'punch'], [/^¡Cayó en la orilla/, '*', 'splash'], [/^¡Toc/, '*', 'shell'],
];
const SAID_BY = [
  [/^¡Eh, vos|^¡Basta/, 'shout'], [/^Perdón/, 'sad'],
  [/^¡Cuidado, |^¡Un (oso|zorro|jaguar)!|^¡Auxilio|^¡Cuidado!/, 'alarm'], [/^¡Ay|^¡Demasiadas/, 'hurt'], [/^¡Salud|^¡Te toqué/, 'laugh'], [/^♪/, 'sing'], [/^¡Pez|^¡Cazó|^¡Terminado|^¡A salvo|^¡Te acomp/, 'hello'], [/^Gracias|^Estoy acá|^Ya va a|^Contame|^¡Cuidado por/, 'call'],
];
// Los turnos. URGENT: lo que no espera (un susto, una pelea, un aullido). Segundos hasta que la misma especie vuelve a hablar, y entre una voz y otra cualquiera:
const URGENT = new Set(['alarm', 'angry', 'hurt', 'shout', 'howl', 'crow', 'blow']), AGAIN = { calm: 5, people: 3.5, urgent: 2 }, GAP = { calm: 1.1, urgent: 0.45 };
const TALK = 3, NOISE = 6, HANDS = 3;                                      // voces a la vez (una más si es urgente); ruidos de trabajos, pasos y agua a la vez; a cuántos se les oye la herramienta
const BURST = { wood: ['', 0], stone: ['', 0], soil: ['dig', 5], grass: ['cut', 5], leaf: ['rustle', 5], splash: ['splash', 6], foam: ['pour', 4], steam: ['sizzle', 6], feather: ['flap', 5], heal: ['', 0] };   // hachazos y martillazos van con el dibujo del brazo (work)
const TOOL = { Chop: ['chop', 11], Mine: ['pick', 11], MineIron: ['pick', 11], MineGold: ['pick', 11], MineObsidian: ['pick', 11], MineCoal: ['pick', 8], Build: ['hammer', 11], Upgrade: ['hammer', 11], Mend: ['hammer', 11], LendHand: ['hammer', 11], Craft: ['hammer', 10], Mint: ['hammer', 22], OpenShop: ['hammer', 11] };
const BUSY = { FillDen: ['dig', 1.2, 7], Woodland: ['dig', 1.4, 5], Milk: ['milk', 1.1, 3], Shear: ['cut', 1.3, 4], Forage: ['rustle', 2.6, 4], PickFruit: ['rustle', 2.6, 4], PlantOrchard: ['rustle', 3, 4], Farm: ['rustle', 3, 4], Manure: ['dig', 1.6, 5], EatStored: ['munch', 1.6, 3], DrinkWater: ['sip', 1.6, 3], Drink: ['sip', 1.8, 4], Graze: ['munch', 3.4, 3.4], EatBerries: ['munch', 2.4, 3.4], Browse: ['munch', 2.6, 3.4], EatBranch: ['rustle', 1.7, 7], Bathe: ['splash', 1.8, 5], Uproot: ['knock', 1.2, 7], Caravan: ['coin', 9, 4] };
const DAY_TUNES = ['brote', 'siesta', 'hojas', 'isla'];                    // en la tierra nevada, 'nieve'
let snow = 0;                                                              // cuánta tierra nevada hay en pantalla
const heard = fx.heard ?? [];
const pickOf = l => l[Math.floor(Math.random() * l.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createSound(tilePx) {
  const eng = new Engine(), tune = new Player(eng);
  let S = null, scanAt = 0, bedAt = 0, tuneAt = 0, greeted = null, thunderK = -1, bolt = null, waveAt = 0, lapAt = 0, boomAt = 0, creakAt = 0, brushAt = 0, budget = 0, spokeAt = 0, danger = 0, failed = false, isle = null;
  const tired = new Map(), last = new Map(), swing = new Map(), walkers = new Map(), gate = new Map(), blew = new WeakSet(), puffed = new WeakMap();   // last: cuándo habló cada uno; gate: que un mismo ruido no se amontone
  const V = { x: 0, y: 0, half: 20, hw: 20, hh: 12, h: 10 };
  const sec = () => performance.now() / 1000;

  const seen = (x, y) => Math.abs(x - V.x) < V.hw + 0.5 && Math.abs(y - V.y) < V.hh + 1;   // está en la pantalla
  // ¿Le toca hablar? Cada especie espera desde la última vez que se la oyó, y cuanto más se repite, más espera (hasta el triple): un rebaño no es un coro sin fin.
  function room(id, call) {
    const t = sec(), hot = URGENT.has(call), k = id + (hot ? '!' : ''), q = tired.get(k);
    if (t - spokeAt < (hot ? GAP.urgent : GAP.calm) || (eng.busy.voice ?? 0) >= TALK + (hot ? 1 : 0)) return false;
    const n = q ? q.n * 0.5 ** ((t - q.t) / 25) : 0;
    if (q && t - q.t < (hot ? AGAIN.urgent : id === 'human' ? AGAIN.people : AGAIN.calm) * Math.min(3, 1 + n * 0.4)) return false;
    tired.set(k, { t, n: n + 1 }); spokeAt = t; return true;
  }

  // Cómo se oye desde la cámara algo que está en (x, y) y se oye bien hasta `loud` casillas.
  function hear(x, y, loud) {
    const dx = x - V.x, dy = y - V.y, d = Math.hypot(dx, dy, V.h), g = Math.min(1, (loud / d) ** 1.5);
    return g < 0.03 ? null : { gain: g, pan: dx / V.hw * 0.75 * Math.min(1, V.hw / 9), lp: 1200 + 16000 * Math.min(1, loud * 1.6 / d), echo: clamp(0.06 + d / (loud * 5), 0, 0.4) };
  }
  const open = (k, wait) => { const t = sec(); if (t < (gate.get(k) ?? 0)) return false; gate.set(k, t + wait); if (gate.size > 400) gate.clear(); return true; };
  function foley(id, x, y, loud, { v, gain = 1, bus = 'life', wait = 0.07, rate } = {}) {
    if (bus === 'life' && (!seen(x, y) || (eng.busy.foley ?? 0) >= NOISE)) return false;
    const h = hear(x, y, loud); if (!h || !open(id, wait)) return false;
    if (bus === 'nature') h.echo = 0;                                    // (el eco va con el volumen de los animales y la gente)
    eng.play({ t: 'foley', id, v: v ?? Math.floor(Math.random() * 4) }, { ...h, gain: h.gain * gain * 0.7, rate: rate ?? 0.94 + Math.random() * 0.12, bus, kind: bus === 'life' ? 'foley' : null, send: eng.bus.echoLife });
    return true;
  }
  function speak(id, call, who, x, y, { gain = 1, loud, force } = {}) {
    const c = callOf(id, call); if (!c || (!force && !seen(x, y))) return false;
    const t = sec(), k = who.key ?? who.seed; if (!force && t < (last.get(k) ?? 0)) return false;
    const base = HABIT[id]?.[1] ?? 9, m = LOUD[call] ?? 1, h = hear(x, y, loud ?? (m > 5 ? m : base * m)); if (!h || (!force && !room(id, call))) return false;
    last.set(k, t + 1.1); if (last.size > 900) last.clear();
    eng.play({ t: 'voice', id, call: c, who: { seed: who.seed, sex: who.sex, young: !!who.young, old: !!who.old }, v: Math.floor(Math.random() * 3) }, { ...h, gain: h.gain * gain, rate: 0.98 + Math.random() * 0.04, kind: 'voice', send: eng.bus.echoLife, late: 0.9 });
    return true;
  }
  const whoE = e => { const st = lifeStage(S.world, e); return { seed: e, sex: S.world.get(e, 'Sex')?.sex ?? 'F', young: st === 'young', old: st === 'old' }; };
  const whoC = c => ({ seed: c.e ?? Math.floor((c.ph ?? 0.3) * 1e4), key: c.e ?? c, sex: c.sex ?? 'F', young: !!(c.young || c.mom || c.k === 'duckling') });
  const at = c => [c.x, c.y - (c.z ?? 0)];

  // ---- lo que pasa en un instante ----
  function nearest(ids, x, y, r = 4) {                                    // quién dijo ese texto
    let best = null, bd = r; const any = ids === '*';
    for (const e of S.world.query('Species', 'Position', 'Brain')) { const id = S.world.get(e, 'Species').id; if (!any && !ids.includes(id)) continue; const p = S.world.get(e, 'Position'), d = Math.hypot(p.x - x, p.y - 1 - y); if (d < bd) { bd = d; best = { id, who: whoE(e) }; } }
    for (const l of [S.grid.critters, S.grid.bugs]) for (const c of l ?? []) { if (c.gone || (!any && !ids.includes(c.k))) continue; const d = Math.hypot(c.x - x, c.y - (c.z ?? 0) - 0.7 - y); if (d < bd) { bd = d; best = { id: c.k, who: whoC(c) }; } }
    return best;
  }
  function events() {
    const list = heard.splice(0); if (S.quiet) return;
    for (const v of list.slice(-30)) {
      if (!seen(v.x, v.y)) continue;
      if (v.text == null) { const b = BURST[v.kind]; if (b?.[0]) foley(b[0], v.x, v.y, b[1], { wait: v.kind === 'soil' ? 0.8 : 0.5 }); continue; }
      if (/^\+\d+ (madera|tronco)/.test(v.text)) { foley('treefall', v.x, v.y, 14, { wait: 0.5 }); continue; }
      if (/^¡Fsss/.test(v.text)) { foley('bowstring', v.x, v.y, 8); continue; }
      if (/^¡Al agua/.test(v.text)) { foley('bigsplash', v.x, v.y, 10); continue; }
      if (/^¡(Zas|Ñam|Zarpazo|Lo mordió)/.test(v.text)) { foley('punch', v.x, v.y, 8); const n = nearest('*', v.x, v.y); if (n) speak(n.id, 'angry', n.who, v.x, v.y); continue; }
      const person = SAID_BY.find(s => s[0].test(v.text));
      if (person) { const n = nearest(['human'], v.x, v.y, 3.5); if (n) speak('human', person[1], n.who, v.x, v.y, { loud: person[1] === 'alarm' ? 17 : 8 }); continue; }
      if (v.text === '¡Pum!') { const n = nearest(['human', 'rabbit', 'goat', 'sheep', 'cow'], v.x, v.y); if (n && n.id !== 'rabbit') { foley(n.id === 'human' ? 'punch' : 'antlers', v.x, v.y, 9); if (n.id === 'human') speak('human', 'hurt', n.who, v.x, v.y); continue; } }
      const s = SAID.find(q => q[0].test(v.text)); if (!s) continue;
      if (s[1] === '*') { foley(s[2], v.x, v.y, 9); continue; }
      const n = nearest(s[1].split('|'), v.x, v.y); if (n) speak(n.id, s[2] === 'call' && /^¡/.test(v.text) && n.id !== 'whale' && n.id !== 'owl' ? 'alarm' : s[2], n.who, v.x, v.y);
    }
  }

  // ---- los que están ahí ----
  // Qué diría ahora y cada cuántos segundos. null: callado (acecha, se esconde, está bajo tierra).
  function moodE(e, id, b) {
    const w = S.world, job = b.job?.type, n = w.get(e, 'Needs'), [every, loud] = HABIT[id] ?? [40, 6];
    if (b.inDen || b.inside || b.burrow != null) return null;
    if (b.asleep) return ['sleep', 5, loud * 0.35];
    const young = lifeStage(w, e) === 'young', hp = w.get(e, 'Health');
    if (job === 'Flee' || job === 'FleeFire') return ['alarm', 7, loud * 1.4];
    if (job === 'Hunt' || job === 'Track' || job === 'LieLow') return null;               // al acecho, ni un ruido
    if (job === 'Rut' || job === 'Protect' || job === 'Contest' || job === 'Threaten' || job === 'Charge' || job === 'Frenzy') return ['angry', 3, loud * 1.5];
    if (hp && hp.hp < hp.max * 0.35) return ['hurt', 14, loud];
    if (job === 'Mate') return ['love', 5, loud * 1.4];
    if (young && (n?.hunger ?? 1) < 0.5) return ['baby', 9, loud * 0.9];
    if (young && job === 'Play') return ['happy', 9, loud * 0.8];
    if (id === 'deer' && phaseOf(S.clock.tick) === 2 && w.get(e, 'Sex')?.sex === 'M' && !young) return ['love', 34, 16];   // la brama: una vez por año
    if (w.has(e, 'Livestock') && (n?.hunger ?? 1) < 0.45) return ['call', 10, loud];                          // en el corral, con hambre, reclaman
    if ((n?.social ?? 1) < 0.4) return ['call', every * 0.5, loud];
    return [id === 'wolf' ? 'angry' : 'call', S.night && !SPECIES[id].nocturnal ? every * 3 : every, id === 'wolf' ? 5 : loud];   // el aullido lo decide la manada (llega como texto)
  }
  function moodP(e, b) {
    const w = S.world, job = b.job?.type, L = b.job ?? {}, still = !w.get(e, 'Mover')?.path.length, n = w.get(e, 'Needs') ?? {}, young = lifeStage(w, e) === 'young', mood = w.get(e, 'Mood');
    if (job === 'Lookout' && L.act) return ['shout', 4, 20];             // desde la torre se oye lejos
    if (b.inside) return null;
    if (b.asleep) return ['sleep', 4.5, 2.6];
    if (job === 'Flee' || job === 'FleeFire' || job === 'Hide' || job === 'Evacuate') return ['alarm', 6, 14];
    if (job === 'Watch' && L.act || job === 'Defend' || job === 'Repel' || job === 'Stand' || job === 'Raid' || job === 'March' && L.act || job === 'Expel' || job === 'Brawl' && L.phase !== 'off' || job === 'PartFight') return ['shout', 4, 13];
    if (mood?.break) return [mood.break.kind === 'furia' ? 'shout' : 'cry', 5, 7];
    if (job === 'Mourn' || w.has(e, 'Grief')) return ['cry', 11, 5];
    if (w.has(e, 'Sick')) return ['cough', 9, 5];
    if ((n.warm ?? 1) < 0.3) return ['cold', 9, 4];
    if (young && (n.hunger ?? 1) < 0.35) return ['cry', 12, 6];
    if (L.act === 'speak') return [Math.random() < 0.15 ? 'laugh' : 'call', 2.6, 7];                  // cuenta una historia, habla en la reunión o pide perdón
    if (job === 'Leisure') {
      if (L.kind === 'tag') return ['laugh', 5, 7];
      if (L.kind === 'dance') return [Math.random() < 0.5 ? 'sing' : 'laugh', 7, 7];
      if (L.kind === 'chat' && still) return [Math.random() < 0.12 ? 'laugh' : 'call', 4.2, 5.5];
      if (L.kind === 'fire') return [Math.random() < 0.2 ? 'laugh' : 'call', 8, 5.5];
      return ['hum', 16, 4];
    }
    if (job === 'Comfort') return ['call', 5, 5];
    if (job === 'Train') return ['shout', 6, 9];
    if (TOOL[job] && still) return ['effort', 9, 4.5];
    if ((mood?.stress ?? 0) > 0.65) return ['sad', 22, 5];
    if (young) return ['laugh', 30, 6];
    return [Math.random() < 0.55 ? 'hum' : 'hello', 32, 5];
  }
  function moodC(c) {
    const [every, loud] = HABIT[c.k] ?? [0, 0]; if (!every) return null;
    if (c.under || c.dead || c.k === 'cricket' && !S.crickets) return null;
    if (dozing(c)) return c.k === 'jaguar' ? ['sleep', 5, 4] : null;
    if (c.k === 'whale') { if (c.s === 'blow') { if (!blew.has(c)) { blew.add(c); setTimeout(() => blew.delete(c), 5000); speak('whale', 'blow', { ...whoC(c), key: 'b' + c.e }, c.x, c.y, { loud: 16 }); } return null; } return ['call', every, loud]; }
    if (c.k === 'orca') { if (c.spout != null && c.spout !== puffed.get(c)) { if (puffed.has(c)) speak('orca', 'blow', { ...whoC(c), key: 'b' + c.e }, c.x, c.y, { loud: 12 }); puffed.set(c, c.spout); return null; } return c.s === 'hunt' || c.s === 'wash' ? null : [Math.random() < 0.4 ? 'click' : 'call', every, loud]; }   // cazando no hacen ruido: la foca las oiría
    if (c.k === 'shark') return ['stalk', 'chase', 'lunge', 'strike'].includes(c.s) ? null : ['call', every, loud];
    if (c.k === 'frog' && !c.young) return FLEEING.has(c.s) ? ['alarm', 5, loud] : null;                    // el canto, por turnos, lo decide la laguna (llega como texto)
    if (c.k === 'fly' || c.k === 'bee' || c.k === 'dragonfly') return c.s === 'sit' || c.s === 'rest' || c.s === 'dry' ? null : [c.angry ? 'call' : 'call', c.angry ? 2 : every, loud * (c.angry ? 1.8 : 1)];
    if (c.k === 'hopper') return S.night ? null : ['call', every, loud];
    if (c.s === 'stalk' || c.s === 'lunge' || c.s === 'pounce' || c.s === 'swoop') return null;
    if (FLEEING.has(c.s)) return ['alarm', 5, loud * 1.4];
    if ((c.vh ?? 1) < 0.3) return ['hurt', 14, loud];
    if ((c.young || c.mom) && (c.vf ?? 1) < 0.65) return ['baby', 7, loud * 0.9];
    if (c.young || c.mom) return ['baby', every, loud * 0.8];
    if (c.k === 'owl') return null;                                                                             // ulula cuando el juego lo decide
    return ['call', S.night && !['bat', 'crab', 'scorpion', 'jaguar', 'krill'].includes(c.k) ? every * 3 : every, loud];
  }
  function scan(dt) {
    const w = S.world, opts = [], tools = []; let sum = 0;
    const add = (m, run, x, y) => { if (!m) return; const h = hear(x, y, m[2]); if (!h) return; const r = Math.min(1, 0.35 + h.gain) / m[1]; sum += r; opts.push([r, run, m]); };
    const near = [];
    for (const e of w.query('Species', 'Position', 'Brain')) {
      const p = w.get(e, 'Position'); if (!seen(p.x, p.y) || w.has(e, 'Carcass')) continue;
      const id = w.get(e, 'Species').id, b = w.get(e, 'Brain'), job = b.job?.type, still = !w.get(e, 'Mover')?.path.length;
      add(id === 'human' ? moodP(e, b) : moodE(e, id, b), m => speak(id, m[0], whoE(e), p.x, p.y, { loud: m[2] }), p.x, p.y);
      const k = !b.inside && !b.inDen && still && !b.asleep && BUSY[job]; if (k) add([k[0], k[1], k[2]], m => foley(m[0], p.x, p.y, m[2]), p.x, p.y);
      if (V.half < 13 && !b.inside && !still) { const d = Math.hypot(p.x - V.x, p.y - V.y); if (d < V.half) near.push([e === S.selected ? -1 : d, e, id]); }
      if (id === 'human' && V.half < 34 && !b.inside && still && TOOL[job] && (!['LendHand', 'Mend'].includes(job) || b.job.hit)) tools.push([e === S.selected ? -1 : Math.hypot(p.x - V.x, p.y - V.y), e]);
    }
    const hands = new Set(tools.sort((a, b) => a[0] - b[0]).slice(0, HANDS).map(q => q[1])); for (const e of swing.keys()) if (!hands.has(e)) swing.delete(e); for (const e of hands) if (!swing.has(e)) swing.set(e, 1);   // los más cercanos al medio
    const some = (list, cap) => { const l = [], n = list?.length ?? 0; if (!n) return; for (const c of list) if (!c.gone && seen(c.x, c.y)) l.push(c); const k = Math.min(cap, l.length), q = l.length / (k || 1); for (let i = 0; i < k; i++) { const c = l.length > cap ? pickOf(l) : l[i], m = moodC(c); if (m) add([m[0], m[1] / Math.min(q, 4), m[2]], mm => speak(c.k, mm[0], whoC(c), ...at(c), { loud: mm[2] }), ...at(c)); } };
    some(S.grid.critters, 90); some(S.grid.bugs, 60);
    near.sort((a, b) => a[0] - b[0]); const keep = new Set(near.slice(0, 4).map(q => q[1])); for (const e of walkers.keys()) if (!keep.has(e)) walkers.delete(e); for (const [, e, id] of near.slice(0, 4)) if (!walkers.has(e)) walkers.set(e, { id, d: 0, x: null });
    // Un rebaño entero no habla todo junto: entre todos, a lo sumo uno por segundo, y se turnan.
    const scale = Math.min(1, 1.1 / (sum || 1)); budget = Math.min(2, budget + dt);
    for (const [r, run, m] of opts.sort(() => Math.random() - 0.5)) if (budget >= 1 && Math.random() < 1 - Math.exp(-r * scale * dt)) if (run(m)) budget--;
  }
  // El golpe suena justo cuando baja la herramienta (misma cuenta que render/rig-human.js).
  function strikes(t) {
    for (const n of noises.splice(0)) foley('slap', n.x, n.y, n.how === 'clap' ? 6 : 4.5, { wait: 0.08, gain: n.how === 'clap' ? 0.7 : 0.5, rate: 0.92 + Math.random() * 0.16 });   // a una mosca o un mosquito (world/swat.js)
    for (const [e, was] of swing) {
      const b = S.world.get(e, 'Brain'), k = b && b.job?.recipe !== 'basket' && TOOL[b.job?.type]; if (!k) { swing.delete(e); continue; }
      const p = S.world.get(e, 'Position'), tool = S.world.get(e, 'Tool')?.kind, hammer = k[0] === 'hammer', ph = (t / (hammer ? 0.55 : 0.9) + (e * 0.6180339) % 1) % 1; swing.set(e, ph);
      if (!(was < 0.66 && ph >= 0.66) || S.world.get(e, 'Mover')?.path.length) continue;
      const label = b.job.label ?? '', id = hammer ? (b.job.type === 'Craft' && /hierr|herrer|forj/i.test(label + (b.job.recipe ?? '')) ? 'anvil' : 'hammer') : k[0] === 'chop' ? (tool === 'axe' ? 'chop' : 'knock') : tool === 'pick' ? 'pick' : 'knock';
      foley(id, p.x, p.y, k[1], { wait: 0.05, gain: hammer ? 0.6 : 0.9, rate: 0.92 + ((e * 37) % 17) / 100 + Math.random() * 0.04 });
    }
  }
  function steps() {
    for (const [e, s] of walkers) {
      const p = S.world.get(e, 'Position'), mv = S.world.get(e, 'Mover'); if (!p || !mv) { walkers.delete(e); continue; }
      if (s.x != null) s.d += Math.hypot(p.x - s.x, p.y - s.y); s.x = p.x; s.y = p.y;
      const sc = SPECIES[s.id]?.scale ?? 1; if (sc < 0.6) continue;
      if (s.d < (s.id === 'human' ? 0.32 : 0.36 * sc) * (mv.run ? 1.5 : 1)) continue; s.d = 0;
      const i = Math.floor(p.y) * S.grid.w + Math.floor(p.x), bio = S.map.bio[i], v = bio < FIRST_LAND ? 4 : bio === B.frost ? 2 : bio === B.beach || bio === B.desert || bio === B.waste ? 1 : bio === B.mountain || S.grid.road?.[i] ? 3 : 0;
      foley(mv.run && HOOF.has(s.id) ? 'hoof' : 'steps', p.x, p.y, mv.run ? 4.5 : 2.6, { v, gain: 0.6, wait: 0.05 });
    }
  }

  // ---- el lugar: mar, viento, lluvia, fuego, volcán ----
  function beds(t) {
    const { grid, map, clock } = S, NX = 13, NY = 9, W = map.W, H = map.H; let sea = 0, wood = 0, rock = 0, cold = 0, n = 0; const shore = [], lake = [];
    for (let j = 0; j < NY; j++) for (let k = 0; k < NX; k++) {
      const x = Math.round(V.x + (k / (NX - 1) * 2 - 1) * V.hw), y = Math.round(V.y + (j / (NY - 1) * 2 - 1) * V.hh); n++;
      if (x < 0 || y < 0 || x >= W || y >= H) { sea++; continue; }
      const i = y * W + x, b = map.bio[i], lk = grid.lakeId?.[i] >= 0;
      if (lk) { if (!grid.lakeWet || grid.lakeWet[i]) lake.push([x, y]); } else if (b < FIRST_LAND) { sea++; if (b === B.shallow) shore.push([x, y]); }
      if (b === B.frost || icyTile(map, i)) cold++; if (isWood(b) || grid.tree?.[i]) wood++; if (b === B.hills || b === B.mountain || b === B.snow) rock++;
    }
    sea /= n; wood /= n; rock /= n; cold /= n;
    const low = S.home ? 0 : S.quiet ? 0.35 : 1, near = clamp(14 / V.h, 0.25, 1), wd = grid.wind ?? windAt(grid, clock.tick), storm = grid.storm && clock.tick >= grid.storm.from && clock.tick < grid.storm.until, high = clamp(V.half / 90, 0, 1), wet = grid.weather === 'rain' && cold < 0.5;
    S.snow = snow = clamp(cold * 1.6 - 0.2, 0, 1); eng.snow.frequency.setTargetAtTime(18000 - 14500 * S.snow, eng.now, 0.8);
    const frozen = S.snow > 0.6;
    eng.loop('sea', low * Math.sqrt(sea) * (0.16 + 0.3 * near + wd.s * 0.12));
    let gust = 0; for (const T of grid.tornados ?? []) gust = Math.max(gust, clamp(1.5 - Math.hypot(T.x - V.x, T.y - V.y) / (V.half + 8), 0, 1));   // el rugido del tornado
    eng.loop('wind', low * (gust * 0.9 + 0.05 + 0.42 * wd.s ** 1.6 * (0.6 + rock) + high * 0.12 + (storm ? 0.15 : 0)));
    eng.loop('leaves', low * wood * near * wd.s * (frozen ? 0.1 : 0.75));
    let shower = 0; for (const p of grid.pours ?? []) if (p.k === 'water' && clock.tick < p.until) shower = Math.max(shower, hear(p.x, p.y, 10)?.gain ?? 0);   // el chaparrón de Divinidad
    eng.loop('rain', low * Math.max(shower * 0.6, wet ? 0.3 + 0.25 * near : 0));
    if (!S.quiet && t > waveAt) { waveAt = t + 2.2 + Math.random() * 3.5; const s = pickOf(shore); if (s) foley('wave', s[0], s[1], 10, { gain: 0.8 + wd.s * 0.4, bus: 'nature', wait: 0, rate: 0.85 + Math.random() * 0.3 }); }
    if (!S.quiet && t > lapAt && !frozen) { lapAt = t + 1.4 + Math.random() * 3; const s = pickOf(lake); if (s) foley('lap', s[0], s[1], 6, { bus: 'nature', wait: 0 }); }
    if (!S.quiet && t > creakAt) { creakAt = t + 9 + Math.random() * 20; if (wood > 0.25 && wd.s > 0.5) foley('creak', V.x + (Math.random() - 0.5) * V.hw, V.y, 7, { gain: 0.6, bus: 'nature' }); }
    // fuegos: cada uno con su distancia; el más fuerte dice de qué lado
    const sumUp = (l, loud) => { let g = 0, pan = 0; for (const [x, y] of l) { const h = seen(x, y) && hear(x, y, loud); if (h) { g += h.gain ** 2; pan += h.pan * h.gain ** 2; } } return g ? [Math.min(1, Math.sqrt(g)), pan / g] : [0, 0]; };
    const xy = i => [i % W + 0.5, ((i / W) | 0) + 0.5], cut = (l, k) => (l?.length > k ? l.filter((_, i) => i % Math.ceil(l.length / k) === 0) : l ?? []);
    const hearth = [], tavern = [];
    for (const e of S.world.query('Structure', 'Position')) { const st = S.world.get(e, 'Structure'), p = S.world.get(e, 'Position'); if (st.kind === 'camp' || (st.kind === 'plaza' && st.lit)) hearth.push(st.fireAt ?? [p.x, p.y]); else if (st.kind === 'tavern') { for (const q of S.world.query('Person', 'Brain')) { const b = S.world.get(q, 'Brain'); if (b.inTavern && (b.job?.tav ?? e) === e) { tavern.push([p.x, p.y]); break; } } } }
    const fires = cut(grid.fireList, 60).filter(i => grid.fire?.[i]).map(xy), [cg, cp] = sumUp(hearth, 5), [bg, bp] = sumUp(fires, 9), [lg, lp] = sumUp(cut(grid.lavaList, 60).map(xy), 8), [tg, tp] = sumUp(tavern, 6);
    eng.loop('fire', low * cg * 0.55, cp); eng.loop('blaze', low * bg * 0.95, bp); eng.loop('lava', low * lg * 0.8, lp); eng.loop('chatter', S.quiet ? 0 : tg * 0.4, tp);
    let rum = 0, rp = 0; danger = fires.length > 10 && bg > 0.12 ? 1 : 0;
    for (const v of grid.volcanoes ?? []) { const on = v.state === 'erupting' ? 1 : v.state === 'rumbling' ? 0.4 : 0; if (!on) continue; const h = hear(v.x, v.y, 34); if (!h) continue; if (h.gain * on > rum) { rum = h.gain * on; rp = h.pan; } if (on === 1) { if (h.gain > 0.2) danger = 1; if (!S.quiet && t > boomAt) { boomAt = t + 1.5 + Math.random() * 4; foley('boom', v.x, v.y, 30, { bus: 'nature', wait: 0, rate: 0.75 + Math.random() * 0.4 }); } } }
    for (const q of grid.quakes ?? []) { const h = hear(q.x, q.y, 34); if (h && h.gain > rum) { rum = h.gain; rp = h.pan; } }   // el terremoto
    if (grid.wave) { const V2 = grid.wave, h = hear(V2.x, V2.y, 36); if (h) { const k = Math.min(1, Math.abs(roar(grid.tickNow - V2.born))) * h.gain; if (k > rum) { rum = k; rp = h.pan; } } }   // la gran ola se oye venir
    eng.loop('rumble', low * rum, rp);
    { const C = grid.nave?.crafts[0], h = C && C.z < 16 ? hear(C.x, C.y, 16) : null; eng.loop('hum', low * (h?.gain ?? 0) * 0.55, h?.pan ?? 0); }   // la nave nodriza
    // truenos: con los mismos relámpagos que se dibujan (render/weather.js); el sonido llega después de la luz
    if (storm && !S.quiet) { const k = Math.floor(performance.now() / 1300); if (k !== thunderK) { thunderK = k; if (hash(k, 7, 3) < 0.35 && open('thunder', 3)) eng.play({ t: 'foley', id: 'thunder', v: 0 }, { at: eng.now + 1 + hash(k, 1, 9) * 2.5, gain: 0.35 + hash(k, 2, 9) * 0.3, pan: hash(k, 3, 9) - 0.5, rate: 0.8 + hash(k, 4, 9) * 0.4, bus: 'nature', late: 2 }); } }
    if (S.village?.rivals?.length || S.raid) for (const e of S.world.query('Person', 'Brain', 'Position')) { if (S.world.get(e, 'Brain').job?.type !== 'Raid') continue; const p = S.world.get(e, 'Position'); if (hear(p.x, p.y, 14)) { danger = 1; break; } }
  }
  function music() {
    let want, urgent = false, gap = 35 + Math.random() * 50;
    if (S.home) { want = ['isla', 'luna']; gap = 6; if (!tune.id && !tune.recent.length) want = ['isla']; urgent = tune.id === 'peligro'; }
    else if (danger) { want = ['peligro']; urgent = true; gap = 4; }
    else {
      const h = S.clock.hour, party = !S.quiet && eng.loops.get('fire')?.want > 0.06 && [...S.world.query('Person', 'Brain')].some(e => ['dance', 'fire'].includes(S.world.get(e, 'Brain').job?.kind));
      want = party ? ['fogon'] : S.night ? ['luna'] : snow > 0.5 ? ['nieve'] : DAY_TUNES;
      if (!party && h > 18 && h < 21 && S.world.query('Person').next?.().value != null) want = ['luna', 'fogon'];
      urgent = tune.id === 'peligro';                                    // pasó el peligro: esa se corta; las demás terminan tranquilas
    }
    tune.update({ want, urgent, gap });
  }

  const vol = () => eng.volumes({ master: settings.mute ? 0 : settings.volume / 100, music: settings.volMusic / 100, nature: settings.volNature / 100, life: settings.volLife / 100 });
  const wake = () => { const first = !eng.ctx; if (eng.unlock() && first) { vol(); for (const id of ['sea', 'wind']) eng.get({ t: 'loop', id }); } };
  for (const k of ['pointerup', 'touchend', 'keydown', 'click']) window.addEventListener(k, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) eng.sleep(); else if (eng.ctx) eng.unlock(); });
  document.addEventListener('click', e => { if (e.target.closest?.('button')) ui('click', 0.16); }, true);
  const ui = (id, gain = 0.4) => { if (open('ui' + id, 0.05)) eng.play({ t: 'foley', id, v: 0 }, { gain, bus: 'ui' }); };
  if (window.escritorio) wake();                                          // en el programa de Windows no hace falta esperar el primer toque

  return {
    engine: eng, player: tune, volumes: vol, ui,
    // Cada cuadro. s: { world, grid, map, clock, village, cam, vw, vh, selected, thing, menu, home }
    update(s) { try { this.step(s); } catch (e) { if (!failed) console.error(e); failed = true; } },   // si el sonido falla, el juego sigue
    step(s) {
      if (!eng.on) { heard.length = 0; return; }
      const t = sec(), z = tilePx * s.cam.z; S = s;
      V.hw = s.vw / z / 2; V.hh = s.vh / z / 2; V.half = Math.max(V.hw, V.hh); V.x = (s.vw / 2 - s.cam.x) / z; V.y = (s.vh / 2 - s.cam.y) / z; V.h = Math.max(2.2, V.half * 0.55);
      S.quiet = s.menu || !s.clock.speed || s.clock.speed > 10; S.night = s.clock.isNight; S.snow = snow;
      const h = s.clock.hour; S.crickets = (h < 6 || h > 19.5) && snow < 0.5 && s.grid.weather !== 'rain';
      if (s.grid !== isle) { isle = s.grid; heard.length = 0; }          // mundo nuevo: lo que pasó mientras se armaba no se oye
      events();   // en el menú principal y al crear un mundo suena solo la música: la isla de atrás es un fondo
      if (s.grid.bolt && s.grid.bolt !== bolt && !S.quiet) { const i = s.grid.bolt.i, x = i % s.map.W, p = clamp((x - V.x) / V.hw, -1, 1); eng.play({ t: 'foley', id: 'thunder', v: 1 }, { gain: 0.95, pan: p * 0.5, bus: 'nature', must: true, late: 2 }); } bolt = s.grid.bolt;
      if (s.grid.balance && !s.grid.balance.heard && !S.quiet) {          // la balanza: tres campanadas graves y una lluvia de notas que se apaga
        s.grid.balance.heard = true;
        [[38, 0, 0.6], [45, 0.9, 0.42], [38, 2.2, 0.5]].forEach(([midi, at, gain]) => eng.play({ t: 'note', id: 'bell', midi }, { at: eng.now + at, gain, bus: 'nature', send: eng.bus.echoMusic, echo: 0.6, late: 3, must: true }));
        [86, 81, 78, 74, 69, 66, 62].forEach((midi, i) => eng.play({ t: 'note', id: 'kalimba', midi }, { at: eng.now + 1 + i * 0.42, gain: 0.16 - i * 0.012, pan: i % 2 ? 0.5 : -0.5, bus: 'nature', send: eng.bus.echoMusic, echo: 0.7, late: 3 }));
      }
      if (s.grid.raised && !s.grid.raised.heard && !S.quiet) {            // alguien volvió de la muerte: cuatro campanitas que suben
        s.grid.raised.heard = true;
        [62, 69, 74, 81].forEach((midi, i) => eng.play({ t: 'note', id: 'kalimba', midi }, { at: eng.now + i * 0.17, gain: 0.3 - i * 0.04, bus: 'nature', send: eng.bus.echoMusic, echo: 0.6 }));
      }
      for (const b of s.grid.blasts ?? []) if (!b.heard) {                // cada explosión, según el tamaño y lo lejos que está
        b.heard = true; if (S.quiet && b.t == null) continue;
        const d = Math.hypot((b.x - V.x) / V.hw, (b.y - V.y) / V.hh), big = b.k === 'nuke';
        eng.play({ t: 'foley', id: b.wet && !big ? 'bigsplash' : 'blast', v: big ? 2 : b.r > 4 ? 1 : 0 }, { gain: (big ? 1 : b.r > 4 ? 0.9 : 0.65) / (1 + Math.max(0, d - 1) * (big ? 0.15 : 0.6)), pan: clamp((b.x - V.x) / V.hw, -1, 1) * 0.5, bus: 'nature', must: true, late: 2 });
      }
      for (const f of s.grid.falling ?? []) if (!f.heard && !S.quiet && s.clock.tick >= f.born) { f.heard = true; if (f.k !== 'shard') foley(f.k === 'dynamite' ? 'fuse' : 'whistle', f.x, f.y, V.h * 1.5, { gain: 0.7 }); }
      for (const o of s.grid.pours ?? []) if (!o.heard && !S.quiet && s.clock.tick >= (o.k === 'fire' ? o.born : o.from)) { o.heard = true; if (o.k !== 'water') foley('sizzle', o.x, o.y, V.h * 1.5, { gain: 0.8, wait: 0 }); }
      { const q = s.grid.wave, n = q ? surgeNow((s.grid.tickNow ?? 0) - q.born) : -1; if (n >= 0 && q.heard !== n && !S.quiet) { q.heard = n; foley('bigsplash', q.x, q.y, V.h * 3, { gain: n === 1 ? 1 : 0.7, bus: 'nature', wait: 0 }); foley('wave', q.x, q.y, V.h * 3, { gain: 1, rate: 0.6, bus: 'nature', wait: 0 }); } }   // cada entrada de la gran ola rompe
      for (const C of s.grid.nave?.crafts ?? []) if (C.s === 'lift' && C.heard !== C.who && !S.quiet) { C.heard = C.who; foley('beam', C.x, C.y, V.h * 1.6, { gain: 0.55, wait: 0 }); }
      for (const C of s.grid.nave?.crafts ?? []) if (C.s === 'fall' && !C.wail && C.t >= 0 && !S.quiet) { C.wail = true; foley('whistle', C.x, C.y, V.h * 1.8, { gain: C.kind === 'madre' ? 0.9 : 0.6, rate: C.kind === 'madre' ? 0.55 : 0.9, wait: 0 }); }   // se viene abajo
      for (const [i, D] of s.grid.doors ?? []) if (D.heard !== D.shut) { D.heard = D.shut; if (!S.quiet) foley(D.shut ? 'door' : 'creak', i % s.map.W + 0.5, ((i / s.map.W) | 0) + 0.5, 5, { gain: D.shut ? 0.5 : 0.35, wait: 0.1 }); }   // una puerta de cerca: cruje al abrirse y golpea al cerrarse
      for (const q of s.grid.quakes ?? []) if (!q.heard && !S.quiet) { q.heard = true; const p = clamp((q.x - V.x) / V.hw, -1, 1) * 0.5; eng.play({ t: 'foley', id: 'blast', v: 2 }, { gain: 0.75, rate: 0.7, pan: p, bus: 'nature', must: true, late: 2 }); }
      if (!S.quiet) { strikes(performance.now() / 1000); steps(); if (t - scanAt > 0.35) { scan(Math.min(1, t - scanAt)); scanAt = t; } }
      if (t - bedAt > 0.4) { bedAt = t; beds(t); }
      if (t - tuneAt > 0.5) { tuneAt = t; music(); }
      const now = s.selected ?? s.thing?.o ?? null;                      // al elegir a alguien, contesta con su voz
      if (now !== greeted) { greeted = now; if (now != null && !S.home) this.greet(now); }
    },
    greet(o) {
      const w = S.world;
      if (typeof o === 'number') {
        if (!w.has(o, 'Species') || !w.has(o, 'Brain') || w.has(o, 'Carcass')) return; const id = w.get(o, 'Species').id, b = w.get(o, 'Brain'), p = w.get(o, 'Position');
        speak(id, b.asleep ? 'sleep' : id === 'human' ? (Math.random() < 0.6 ? 'hello' : 'call') : 'call', whoE(o), p.x, p.y, { loud: V.h * 0.9, gain: 0.85, force: true });
      } else if (o?.k && !o.gone && !o.dead && callOf(o.k, 'call')) speak(o.k, 'call', whoC(o), ...at(o), { loud: V.h * 0.85, gain: 0.8, force: true });
    },
    brush(kind) { const t = sec(); if (t < brushAt) return; brushAt = t + 0.16; ui(kind === 'lower' ? 'splash' : kind === 'wet' || kind === 'cherry' || kind === 'jungle' ? 'rustle' : 'earth', 0.3); },
    chime(big) {                                                          // llegó un aldeano: unas notas de kalimba que suben
      if (!eng.on) return;
      (big ? [62, 66, 69, 74, 78, 81] : [74, 81]).forEach((m, i) => eng.play({ t: 'note', id: 'kalimba', midi: m }, { at: eng.now + 0.25 + i * (big ? 0.13 : 0.09), gain: big ? 0.32 : 0.22, pan: (i % 2 ? 0.2 : -0.2), bus: 'ui', send: eng.bus.echoMusic, echo: 0.5, late: 2, must: true }));
    },
    sample(k) { if (!open('sample', 0.5)) return; if (k === 'volLife') { eng.play({ t: 'voice', id: 'sheep', call: 'call', who: { seed: 7, sex: 'F' }, v: 0 }, { gain: 0.6, late: 2 }); } else if (k === 'volNature') eng.play({ t: 'foley', id: 'wave', v: 0 }, { gain: 0.6, bus: 'nature', late: 2 }); else if (k !== 'volMusic' || !tune.id) this.chime(false); },   // para escuchar cómo quedó
  };
}
