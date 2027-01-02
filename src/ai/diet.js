// La dieta de cada individuo: qué come su especie (la cadena alimentaria, data/foodweb.js), cuánto lo llena cada presa
// según su tamaño, y sus gustos propios. Cada uno nace con una comida favorita (la de la madre o una al azar) y los gustos
// cambian con lo que vive: lo que caza bien y lo llena le gusta más; lo que se le escapa, menos. El curioso y el valiente se
// animan a probar presas nuevas; si le va bien, la suma a su menú.
import { GOOD_FOOD_LIST, GOOD_NAMES } from '../data/harvest.js';
import { FOODWEB, PRODUCERS, FISH_ID } from '../data/foodweb.js';
import { COMMON_MEATS, NAMED_MEATS, isMeat, rawOf } from '../data/meats.js';
import { preyLabel } from '../data/prey-age.js';

// Kilos de comida que da cada presa (más o menos, lo que se come de verdad) y lo que necesita comer cada cazador por día.
export const KG = { camazotz: 190, dragon: 1500,
  dog: 20, cat: 4, elephant: 1500, sobek: 1250, socavon: 620, encono: 700, raigon: 640, amasijo: 480, engendro: 400, lobizon: 210, aracne: 240, atomo: 1300, coloso: 1500, bigfoot: 200, lion: 110, gorilla: 150, ratel: 9, meerkat: 0.7, otter: 8, aardvark: 45, cow: 250, deer: 60, moose: 260, unicorn: 240, boar: 50, pig: 45, cerdoli: 48, sheep: 35, goat: 30, human: 55, caiman: 20, monkey: 7, anteater: 25, turtle: 40, tortoise: 4,
  shark: 90, orca: 1200, parrot: 1, toucan: 0.6, sloth: 5, seal: 55, leopard: 150, seaotter: 24, kraken: 900, axolotl: 0.1, octopus: 3, urchin: 0.2, coral: 1, clam: 0.16, penguin: 6, polar: 200, piranha: 0.4, fox: 5, heron: 2, rabbit: 1.5, chicken: 1.5, duck: 1, owl: 1, snake: 1, viper: 0.3, cobra: 2, boa: 10, mouse: 0.03, frog: 0.08, bat: 0.03, swallow: 0.02, scorpion: 0.01, chameleon: 0.15, lizard: 0.008, fairy: 0.6, squirrel: 0.3, hedgehog: 0.5, mole: 0.05, crab: 0.2,
  carpa: 0.15, trucha: 1.5, sardina: 0.05, caballa: 0.4, lisa: 0.8, pezloro: 0.9, globo: 0.4, lenguado: 0.7, mero: 4, pezsol: 0.12, bagre: 1.4, tadpole: 0.005, cricket: 0.002, hopper: 0.002, bee: 0.001,
  butterfly: 0.001, fly: 0.0005, mosquito: 0.0003, wriggler: 0.0003, maggot: 0.0005, beetle: 0.001, spider: 0.001, dragonfly: 0.001, nymph: 0.001, isoca: 0.005, worm: 0.004, torito: 0.006, caterpillar: 0.002, ant: 0.0002, termite: 0.0003, krill: 0.0005, whale: 900,
};
export const NEED = { camazotz: 12, dragon: 60, dog: 0.8, lion: 7, cat: 0.15, ratel: 0.6, orca: 42, scorpion: 0.003, chameleon: 0.01, lizard: 0.0012, fairy: 0.03, squirrel: 0.03, hedgehog: 0.05, mole: 0.03, seal: 0.6, leopard: 1.5, seaotter: 0.36, kraken: 30, axolotl: 0.006, octopus: 0.3, penguin: 0.2, polar: 5, piranha: 0.04, toucan: 0.06, heron: 0.35, jaguar: 3, caiman: 1.2, shark: 8, eagle: 0.4, owl: 0.12, wolf: 3, bear: 6, fox: 0.5, snake: 0.05, viper: 0.03, cobra: 0.08, boa: 0.2, vulture: 0.6, trucha: 0.05, caballa: 0.04, lenguado: 0.03, mero: 0.12, pezsol: 0.01, bagre: 0.06, globo: 0.02, duck: 0.1, frog: 0.005, human: 1.5, turtle: 0.4 };
// Qué parte del hambre le saca esa presa (1 = lo llena del todo): un pato no llena a un cocodrilo como un ciervo.
export function mealFrac(pred, prey, sz = 1) {
  const kg = (KG[prey] ?? 1) * sz, need = NEED[pred] ?? 1;
  return Math.max(0.03, Math.min(1, kg / need * 0.6));
}
export const idOf = c => c.k === 'pfish' ? FISH_ID[c.sp ?? 0] : c.k;
export const dietOf = id => FOODWEB[id]?.eats ?? [];
const NAMES = id => FOODWEB[id]?.name?.toLowerCase() ?? PRODUCERS[id]?.toLowerCase() ?? id;
const PLURAL = { 'erizo de mar': 'erizos de mar', 'nutria marina': 'nutrias marinas', 'pez loro': 'peces loro', 'pez globo': 'peces globo', 'pez sol': 'peces sol', 'oso polar': 'osos polares', 'foca leopardo': 'focas leopardo', pez: 'peces', saltamontes: 'saltamontes', semillas: 'semillas', bayas: 'bayas', hojas: 'hojas', 'frutos de los árboles': 'frutos de los árboles', ratón: 'ratones', cangrejo: 'cangrejos', escorpión: 'escorpiones', 'tortuga marina': 'tortugas marinas', 'tortuga de tierra': 'tortugas de tierra', persona: 'personas', 'oso hormiguero': 'osos hormigueros', jaguar: 'jaguares', cocodrilo: 'cocodrilos', búho: 'búhos', tiburón: 'tiburones', jabalí: 'jabalíes' };
const plural = n => PLURAL[n] ?? (/[aeiouáéó]$/.test(n) ? n + 's' : n + 'es');
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// La gente come lo que hay en el depósito: cada uno tiene sus comidas preferidas (las aprende en la casa y mirando a los demás).
const HUMAN_FOODS = { fish: 'pescado', meat: 'carne', milk: 'leche', egg: 'huevos', bread: 'pan', berries: 'bayas', honey: 'miel', ...Object.fromEntries(GOOD_FOOD_LIST.map(k => [k, GOOD_NAMES[k]])) };
// Los gustos de este individuo (se arman la primera vez al azar entre lo que come su especie; la cría después copia los de la
// madre: ai/social.js).
function tastes(c, id = idOf(c)) {
  if (id === 'human') { const t = c.taste ?? born(c, id); if (t.ms == null) meatTaste(t); return t; }
  return c.taste ?? born(c, id);
}
// A cada persona unas carnes le gustan más que otras. Lo que trae de nacimiento sale de su número (t.ms) y no se guarda; en t.like queda la que prefiere y las que fue
// probando. Fresca o seca es la misma. Las partidas de antes de la v884, con «carne» a secas, eligen la suya la primera vez.
const inborn = (t, k) => 0.75 + 0.45 * hash(t.ms, 31 + NAMED_MEATS.indexOf(k));
function meatTaste(t) {
  t.ms = Math.floor(Math.random() * 1e6); const k = COMMON_MEATS[Math.floor(hash(t.ms, 17) * COMMON_MEATS.length)], much = isMeat(t.fav); if (!(t.like[k] >= 1.3)) t.like[k] = much ? 1.6 : 1.3; if (much) t.fav = k;
}
// La carne que más le gusta, de las que conoce.
export function favMeat(c) { const t = tastes(c, 'human'); return NAMED_MEATS.filter(k => t.like[k] != null).reduce((a, b) => (a == null || t.like[b] > t.like[a] ? b : a), null); }
function born(c, id) {
  const prey = id === 'human' ? Object.keys(HUMAN_FOODS).filter(k => !isMeat(k) || k === 'meat') : dietOf(id).filter(b => FOODWEB[b] || b === 'carroña' || PRODUCERS[b]);
  const seed = c.uid ?? c.e ?? Math.floor(Math.random() * 1e6);
  const main = prey.filter(b => b !== id && b !== 'carroña' && b !== 'sangre' && !((FOODWEB[b]?.level ?? 0) >= 3)).slice(0, 4);   // la favorita sale de lo que más come su especie (otro cazador, nunca)
  const fav = main[Math.floor(hash(seed, 3) * main.length)] ?? null;
  const like = {};
  for (const b of prey) like[b] = Math.round((0.8 + hash(seed, b.length * 7 + b.charCodeAt(0)) * 0.4) * ((FOODWEB[b]?.level ?? 0) >= 3 ? 0.5 : 1) * 100) / 100;   // otro cazador: se defiende y compite; tienta menos
  if (fav) like[fav] = 1.6;
  return (c.taste = { fav, like, tried: {} });
}
// Cuánto le tienta esa presa (multiplica las ganas; 1 = normal). Lo que no está en su menú: solo si es curioso y valiente.
export function taste(c, prey, id) {
  const t = tastes(c, id); if (id === 'human') prey = rawOf(prey);
  const v = t.like[prey];
  if (v != null) return v;
  if (id === 'human' && isMeat(prey)) return inborn(t, prey);
  const mi = c.mi ?? [], bold = mi[0] ?? 0.5, curious = mi[1] ?? 0.5;
  return bold > 0.55 && curious > 0.55 ? 0.35 + (bold + curious - 1.1) : 0;   // se anima a probar algo nuevo
}
// Comió (o lo intentó): los gustos cambian con la experiencia.
export function ate(c, prey, ok = true, frac = 0.5, id = idOf(c)) {
  if (typeof prey !== 'string' || !(FOODWEB[prey] || PRODUCERS[prey] || KG[prey] || prey === 'carroña' || (id === 'human' && HUMAN_FOODS[prey]))) return;   // (bocados sueltos sin especie: no cuentan como gusto)
  const t = tastes(c, id); if (id === 'human') prey = rawOf(prey);
  const v = t.like[prey] ?? (id === 'human' && NAMED_MEATS.includes(prey) ? inborn(t, prey) : ok ? 0.6 : 0);
  t.like[prey] = Math.round(Math.max(0.3, Math.min(2, v + (ok ? 0.06 + frac * 0.12 : -0.05))) * 100) / 100;
  if (ok && !dietOf(id).includes(prey) && !isMeat(prey)) t.tried[prey] = (t.tried[prey] ?? 0) + 1;   // algo nuevo que ahora sabe comer
  newFav(t);
  if (ok) globalThis.__sbMeal?.(c, id, prey);                                       // los de su especie que están cerca lo ven comer (ai/social.js)
}
function newFav(t) {
  const best = Object.entries(t.like).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] > (t.like[t.fav] ?? 0) + 0.15) t.fav = best[0];   // cambió de comida favorita
}
// Para la ficha: todo lo que come su especie, su favorita y lo nuevo que aprendió.
export function dietText(c, id = idOf(c)) {
  const eats = dietOf(id);
  if (!eats.length) return '';
  const list = eats.map(b => preyLabel(id, b)?.toLowerCase() ?? b).join(', ');
  const t = c ? tastes(c, id) : null, fav = t?.fav ? NAMES(t.fav) : null;
  const tried = t ? Object.keys(t.tried ?? {}).map(NAMES) : [];
  return `Come: ${list}.${fav ? ` Su favorita: ${FOODWEB[t.fav] ? plural(fav) : fav}.` : ''}${tried.length ? ` Aprendió a comer: ${tried.join(', ')}.` : ''}${copiedText(t, NAMES)}`;
}
// Lo que copió: de la madre, y de mirar a los demás.
function copiedText(t, nm) {
  if (!t) return '';
  const top = (o, n) => Object.entries(o ?? {}).filter(([, v]) => v >= n).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([b]) => { const x = nm(b); return FOODWEB[b] ? plural(x) : x; });
  const mom = top(t.mom, 1), seen = top(t.seen, 3).filter(x => !mom.includes(x));
  return `${mom.length ? ` Lo aprendió de su madre: ${mom.join(', ')}.` : ''}${seen.length ? ` Lo copió mirando a otros: ${seen.join(', ')}.` : ''}`;
}
