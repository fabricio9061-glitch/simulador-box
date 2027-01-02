// Lo que cada uno aprende de lo que le pasa (no lo trae de nacimiento: lo junta viviendo).
// · Miedo aprendido: al que lo atacó o casi lo caza (un cocodrilo, un búho, un zorro...) le tiene más miedo cada vez: lo
//   ve venir de más lejos y se esconde antes. Si pasan muchos días sin sustos, se le va pasando de a poco.
// · Cazar: cada cazador lleva la cuenta de cuántas veces intentó con cada presa y cuántas le salió; con el tiempo
//   prefiere lo que mejor le sale (un cocodrilo que siempre pierde a los peces se dedica a los patos).
// · Cómo cazar y cómo escapar (acercarse más, llegar por atrás, quebrar, esconderse): ai/craft.js.
// · Las crías aprenden de la madre: nacen con parte de sus miedos (lo vieron en ella) y de su experiencia de caza.
// Se guarda en c.learn (las criaturas) o en el Brain (los animales grandes), con la partida.
import { good } from '../world/luck.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { teachWays, waysText } from './craft.js';

const FEAR_FADE = 12 * TICKS_PER_DAY;                                   // a los ~12 días sin sustos, el miedo baja a un tercio
const L = c => (c.learn ??= { fear: {}, hunt: {} });

export function fearOf(c, kind, tick) {
  const f = c.learn?.fear?.[kind];
  if (!f) return 0;
  return f.v * Math.exp(-Math.max(0, tick - f.at) / FEAR_FADE);
}
// El miedo más grande que le quedó (para estar más alerta en general).
export function wariness(c, tick) {
  let m = 0;
  for (const k in c.learn?.fear ?? {}) m = Math.max(m, fearOf(c, k, tick));
  return m;
}
// Lo atacaron (o lo vio atacar a uno de los suyos): le tiene más miedo a esa clase de animal.
// seen: no le pasó a él, lo vio (cómo cazaban a uno de los suyos): se cuenta aparte.
export function learnFear(c, kind, amount, tick, seen = false) {
  if (!kind || !(amount > 0)) return;
  const f = L(c).fear, v = fearOf(c, kind, tick), o = f[kind];
  f[kind] = { v: Math.round(Math.min(1, v + amount * (1 - v * 0.5)) * 100) / 100, at: tick, n: (o?.n ?? 0) + (seen ? 0 : 1), ...(seen || o?.s ? { s: (o?.s ?? 0) + (seen ? 1 : 0) } : {}) };
}
// Lo lastimó el que quería cazar (se defendió) o lo picó una víbora que pisó: le toma miedo a esa clase de animal. Se
// cuenta aparte de los sustos (h: cuántas veces lo lastimaron; v: con veneno).
export function learnHurt(c, kind, amount, tick, venom = false, hunting = true) {
  if (!kind || !(amount > 0)) return;
  learnFear(c, kind, amount, tick);
  const f = c.learn.fear[kind];
  f.n = Math.max(0, (f.n ?? 1) - 1); if (!f.n) delete f.n;
  f.h = (f.h ?? 0) + 1; if (venom) f.p = (f.p ?? 0) + 1; if (hunting) f.q = 1;   // q: lo lastimó una presa (la deja de buscar)
}
// Un intento de caza: cómo le fue.
export function learnHunt(c, id, ok) {
  if (!id) return;
  const h = L(c).hunt, r = (h[id] ??= [0, 0]);
  r[0]++; if (ok) r[1]++;
  if (r[0] > 40) { r[0] = Math.round(r[0] / 2); r[1] = Math.round(r[1] / 2); }   // lo de hace mucho pesa menos
}
// Qué tan bien le sale cazar eso (lo que no probó nunca: lo que le diga la especie, 'base').
export function huntSkill(c, id, base = 0.35) {
  const r = c.learn?.hunt?.[id];
  return good(c.luck ?? 0, r ? (r[1] + base * 2) / (r[0] + 2) : base);
}
// La cría aprende de la madre: parte de sus miedos y de lo que sabe cazar.
export function teach(child, mom, tick) {
  if (!mom?.learn) return;
  teachWays(child, mom);                                                 // y sus mañas para cazar y escapar
  for (const [k, f] of Object.entries(mom.learn.fear ?? {})) { const v = fearOf(mom, k, tick) * 0.55; if (v > 0.05) L(child).fear[k] = { v: Math.round(v * 100) / 100, at: tick, n: 0 }; }
  for (const [k, r] of Object.entries(mom.learn.hunt ?? {})) if (r[0] >= 3) L(child).hunt[k] = [Math.round(r[0] / 3), Math.round(r[1] / 3)];
}
const PREY = { camazotz: 'camazotz', socavon: 'socavones', encono: 'enconos', raigon: 'raigones', amasijo: 'amasijos', engendro: 'engendros', lobizon: 'lobizones', aracne: 'arañas mutadas', sobek: 'cocodrilos mutados', atomo: 'atomosaurios', bigfoot: 'pie grandes', coloso: 'colosos', lion: 'leones', gorilla: 'gorilas chicos', dog: 'perros', cat: 'gatos', meerkat: 'suricatas', ratel: 'tejones de la miel', otter: 'nutrias', aardvark: 'cerdos hormigueros', seal: 'focas echadas en la orilla', leopard: 'focas leopardo', seaotter: 'nutrias marinas', kraken: 'krakens', axolotl: 'ajolotes', octopus: 'pulpos', urchin: 'erizos de mar', coral: 'corales', clam: 'almejas', surface: 'focas que se asoman', pup: 'crías de foca', penguin: 'pingüinos', chick: 'pichones de pingüino', parrot: 'loros', toucan: 'tucanes', sloth: 'perezosos', piranha: 'pirañas', tadpole: 'renacuajos', carpa: 'carpas', pezloro: 'peces loro', globo: 'peces globo', lenguado: 'lenguados', mero: 'meros', pezsol: 'peces sol', bagre: 'bagres', duck: 'patos', frog: 'ranas', pfish: 'peces', fish: 'peces', monkey: 'monos', sleeping: 'monos dormidos', rabbit: 'conejos', mouse: 'ratones', deer: 'ciervos', moose: 'alces', unicorn: 'unicornios', pig: 'cerdos', cerdoli: 'cerdolíes', boar: 'jabalíes', sheep: 'ovejas', goat: 'cabras', fox: 'zorros', chicken: 'gallinas', scorpion: 'escorpiones', chameleon: 'camaleones', lizard: 'lagartijas', fairy: 'hadas', squirrel: 'ardillas', hedgehog: 'erizos', mole: 'topos', crab: 'cangrejos', turtle: 'tortugas marinas', tortoise: 'tortugas de tierra', hatchling: 'tortuguitas', bat: 'murciélagos', bug: 'bichos', snake: 'culebras', viper: 'víboras', cobra: 'cobras', boa: 'boas', anteater: 'osos hormigueros' };
const PL = { camazotz: 'Camazotz', socavon: 'los socavones', encono: 'los enconos', raigon: 'los raigones', amasijo: 'los amasijos', engendro: 'los engendros', lobizon: 'los lobizones', aracne: 'las arañas mutadas', sobek: 'los cocodrilos mutados', atomo: 'los atomosaurios', bigfoot: 'Pie Grande', coloso: 'los colosos', dragon: 'los dragones', lion: 'los leones', gorilla: 'los gorilas', elephant: 'los elefantes', dog: 'los perros', cat: 'los gatos', meerkat: 'las suricatas', ratel: 'los tejones de la miel', otter: 'las nutrias', aardvark: 'los cerdos hormigueros', orca: 'las orcas', shark: 'los tiburones', seal: 'las focas', leopard: 'las focas leopardo', seaotter: 'las nutrias marinas', kraken: 'el Kraken', axolotl: 'los ajolotes', octopus: 'los pulpos', penguin: 'los pingüinos', polar: 'los osos polares', parrot: 'los loros', toucan: 'los tucanes', sloth: 'los perezosos', piranha: 'las pirañas', heron: 'las garzas', trucha: 'las truchas', caballa: 'las caballas', carpa: 'las carpas', sardina: 'las sardinas', lisa: 'las lisas', pezloro: 'los peces loro', globo: 'los peces globo', lenguado: 'los lenguados', mero: 'los meros', pezsol: 'los peces sol', bagre: 'los bagres', bat: 'los murciélagos', swallow: 'las golondrinas', chicken: 'las gallinas', anteater: 'los osos hormigueros', scorpion: 'los escorpiones', chameleon: 'los camaleones', lizard: 'las lagartijas', fairy: 'las hadas', squirrel: 'las ardillas', hedgehog: 'los erizos', mole: 'los topos', crab: 'los cangrejos', turtle: 'las tortugas marinas', tortoise: 'las tortugas de tierra', caiman: 'los cocodrilos', owl: 'los búhos', eagle: 'las águilas', fox: 'los zorros', snake: 'las culebras', viper: 'las víboras', cobra: 'las cobras', boa: 'las boas', jaguar: 'los jaguares', wolf: 'los lobos', bear: 'los osos', deer: 'los ciervos', moose: 'los alces', unicorn: 'los unicornios', cow: 'las vacas', goat: 'las cabras', sheep: 'las ovejas', pig: 'los cerdos', cerdoli: 'los cerdolíes', mouse: 'los ratones', rabbit: 'los conejos', shark: 'los tiburones', whale: 'las ballenas', krill: 'el krill', human: 'la gente', person: 'la gente', pfish: 'las truchas', duck: 'los patos', frog: 'las ranas', monkey: 'los monos', vulture: 'los buitres', boat: 'los botes', boar: 'los jabalíes', dog: 'los perros' };
// Los bichos y lo que vive pegado al fondo: también se les tiene miedo y se aprende a cazarlos.
const BUGS = { cricket: 'los grillos', hopper: 'los saltamontes', caterpillar: 'las orugas', butterfly: 'las mariposas', bee: 'las abejas', ant: 'las hormigas', termite: 'las termitas', spider: 'las arañas', fly: 'las moscas', mosquito: 'los mosquitos', wriggler: 'las larvas de mosquito', maggot: 'las larvas de mosca', beetle: 'los escarabajos', dragonfly: 'las libélulas', nymph: 'las crías de libélula', isoca: 'las isocas', worm: 'las lombrices', torito: 'los bichos torito', tadpole: 'los renacuajos', urchin: 'los erizos de mar', clam: 'las almejas', coral: 'los corales' };
for (const k in BUGS) PL[k] ??= BUGS[k];
const NAME = k => PL[k] ?? k;
const preyName = k => PREY[k] ?? PL[k]?.replace(/^l[ao]s /, '') ?? k;   // "vacas", nunca el nombre interno
export const kindsName = NAME;                                   // "los jabalíes", "las serpientes"
// Para la ficha: lo que aprendió, en palabras.
export function lessonsText(c, tick) {
  const out = [];
  const fears = Object.keys(c.learn?.fear ?? {}).map(k => [k, fearOf(c, k, tick), c.learn.fear[k].n]).filter(([, v]) => v > 0.1).sort((a, b) => b[1] - a[1]);
  for (const [k, v, n] of fears.slice(0, 2)) {
    const f = c.learn.fear[k], fem = NAME(k).startsWith('las ');
    if (f.h) {                                                          // lo lastimó (se defendió) o lo picó
      out.push(f.p ? `le tiene ${v > 0.6 ? 'mucho ' : ''}miedo a ${NAME(k)} (${f.p > 1 ? `lo picaron ${f.p} veces` : `lo picó ${fem ? 'una' : 'uno'}`})`
        : `que ${NAME(k)} se defienden (${f.h > 1 ? `lo lastimaron ${f.h} veces` : `lo lastimó ${fem ? 'una' : 'uno'}`}${v > 0.45 && f.q ? `; por ahora no ${fem ? 'las' : 'los'} busca` : ''})`);
      continue;
    }
    out.push(`le tiene ${v > 0.6 ? 'mucho ' : ''}miedo a ${NAME(k)}${n > 1 ? ` (se salvó ${n} veces)` : n === 1 ? ' (se salvó de uno)' : c.learn.fear[k].s ? ` (vio ${c.learn.fear[k].s > 1 ? `${c.learn.fear[k].s} veces ` : ''}cómo cazaban a uno de los suyos)` : ' (lo aprendió de su madre)'}`);
  }
  const hunts = Object.entries(c.learn?.hunt ?? {}).filter(([, r]) => r[0] >= 2).sort((a, b) => b[1][0] - a[1][0]);
  const best = hunts.slice().sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0])[0];
  if (best && best[1][1] > 0) out.push(`sabe que cazar ${preyName(best[0])} le sale bien (${best[1][1]} de ${best[1][0]})`);
  const worst = hunts.find(([k, r]) => r[0] >= 3 && r[1] / r[0] < 0.2 && k !== best?.[0]);
  if (worst) { const n = preyName(worst[0]); out.push(`aprendió que ${/as$/.test(n) ? 'las' : 'los'} ${n} se le escapan`); };
  const solo = c.learn?.alone; if (solo && solo.v * Math.exp(-Math.max(0, tick - solo.at) / (8 * TICKS_PER_DAY)) > 0.25) out.push('que no siempre puede contar con los suyos para un alce');   // (ai/big-game.js)
  out.push(...waysText(c));                                             // sus mañas: cómo caza y cómo escapa ahora (ai/craft.js)
  return out.join(' · ');
}
