import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';
import { hash } from '../core/rng.js';

// El cerdolí: la cruza de jabalí y cerdo. De verdad son la misma especie (Sus scrofa) y sus crías son fértiles: se cruzan
// entre ellas y con cualquiera de los dos. Acá está todo lo que lo define: sus valores, qué come, quién lo come y quién se
// junta con quién. main.js lo importa antes que nada: así las listas que se arman al empezar ya lo encuentran.
//
// La sangre (genes.blood) va de 0 (cerdo) a 1 (jabalí) y la cría queda en el medio de sus padres. Con casi toda de un lado,
// la cría ya es de ese lado: el nieto de un cerdolí que siempre se cruzó con cerdos vuelve a ser cerdo.
SPECIES.cerdoli = {
  name: 'Cerdolí', names: { M: 'Cerdolí', F: 'Cerdolí hembra', youngM: 'Cerdolí bebé', youngF: 'Cerdolí bebé' }, diet: 'grass', walk: 0.04, run: 0.105, scale: 0.82,
  berries: true, omni: true, eatsEggs: true, crops: true, tameable: true, product: 'meat',   // se arrima a los pueblos y a los campos más que el jabalí
  thirstDays: 2.5, hungerDays: 2.3, energyDays: 0.5, napAt: 0.3, alert: 0.5, shelter: 'forest', herd: true, guards: 9, maxHp: 90, maxAgeDays: 110, adultDays: 16,
  nocturnal: false, sight: 7, meat: 55, wallows: true,
  gestationDays: 9, restAfterBirth: 1, litter: [3, 5], twinChance: 0,    // más crías que el jabalí, menos que la cerda
  colors: ['#7a5d4c', '#66503f', '#8c6c5a', '#58463c'], spot: '#c8a08c',   // pelo oscuro, a veces con manchas claras
};
FOODWEB.cerdoli = { name: 'Cerdolí', level: 1, eats: [...FOODWEB.boar.eats] };
CAUSE.cerdolí = 'cerdoli';
// Lo caza quien caza al jabalí o al cerdo.
for (const [id, f] of Object.entries(FOODWEB)) {
  if (!f.eats.includes('boar') && !f.eats.includes('pig')) continue;
  f.eats.push('cerdoli');
  SPECIES[id]?.prey?.push('cerdoli');
}

const BLOOD = { pig: 0, cerdoli: 0.5, boar: 1 };
const swine = id => id in BLOOD;
// ¿Son de los suyos? El cerdolí anda con cerdos y con jabalíes; el cerdo y el jabalí, entre ellos, no hacen manada.
export const kindred = (a, b) => a === b || (a === 'cerdoli' && swine(b)) || (b === 'cerdoli' && swine(a));
// ¿Pueden tener cría, aunque no sean iguales?
export const crossable = (a, b) => a !== b && swine(a) && swine(b);

// Qué nace de esa madre y ese padre: { id, blood }. blood solo si no es pura.
export function offspring(mom, dad, momGenes, dadGenes) {
  if (!swine(mom) || !swine(dad)) return { id: mom };
  const blood = ((momGenes?.blood ?? BLOOD[mom]) + (dadGenes?.blood ?? BLOOD[dad])) / 2;
  return { id: blood > 0.8 ? 'boar' : blood < 0.2 ? 'pig' : 'cerdoli', ...(blood > 0 && blood < 1 ? { blood } : {}) };
}
// ¿Hoy le tienta alguien que no es de los suyos? Lo decide cada uno: el curioso y el valiente, más seguido.
export const tempted = (e, mind, day) => hash(e, day, 77) < 0.1 + 0.3 * (mind.curious + mind.bold) / 2;

// De quién salió, para la ficha.
const SHE = { pig: 'una cerda', boar: 'una jabalí', cerdoli: 'una cerdolí' }, HE = { pig: 'un cerdo', boar: 'un jabalí', cerdoli: 'un cerdolí' };
export function bloodText(id, genes, fam) {
  if (!swine(id) || (genes.blood == null && id !== 'cerdoli')) return '';
  const pct = Math.round((genes.blood ?? BLOOD[id]) * 100), from = fam?.mix ? `Cría de ${SHE[fam.mix[0]]} y ${HE[fam.mix[1]]}. ` : '';
  return `${from}Tiene ${pct}% de sangre de jabalí y ${100 - pct}% de cerdo.`;
}
