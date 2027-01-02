import { lifeFor } from '../world/mettle.js?v=933';
import { newBrain, newHealth, newMover, newNeeds } from '../world/being.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { randomGenes } from '../systems/genetics.js';
import { giveName } from '../world/family.js';
export { clamp } from '../core/math.js';

// Crea un animal con todos sus componentes.
// opts: ageFrac (edad inicial como fracción de su vida), genes (heredados), mother (id), sex.
export function spawnAnimal(w, rng, speciesId, x, y, { ageFrac = 0.3, genes = null, mother = null, sex = null, race = null, tone = null } = {}) {
  const sp = SPECIES[speciesId], e = w.create();
  w.add(e, 'Position', { x: x + 0.5, y: y + 0.5, face: rng() < 0.5 ? 1 : -1 });
  w.add(e, 'Species', { id: speciesId });
  w.add(e, 'Sex', { sex: sex ?? (rng() < 0.5 ? 'M' : 'F') });
  w.add(e, 'Age', {
    ticks: Math.floor(ageFrac * sp.maxAgeDays * TICKS_PER_DAY),
    max: Math.floor(sp.maxAgeDays * TICKS_PER_DAY * (1 + rng.gauss() * 0.1) * (genes?.frail ?? 1)),   // frail: secuela de la radiación (world/mutants.js)
  });
  w.add(e, 'Genes', genes ?? randomGenes(sp, rng));
  const life = lifeFor(sp.maxHp * (sp.femHp && w.get(e, 'Sex').sex === 'F' ? sp.femHp : sp.maleHp && w.get(e, 'Sex').sex === 'M' ? sp.maleHp : 1), w.get(e, 'Genes'), speciesId === 'human' ? race ?? w.get(mother, 'Person')?.race : null);   // la hembra del gorila pesa la mitad que él, y el gallo bastante más que la gallina
  w.add(e, 'Health', newHealth({ hp: life, max: life }));
  w.add(e, 'Needs', newNeeds(mother ? { hunger: 1, energy: 1, thirst: 1, sleep: 1 } : { hunger: 0.6 + rng() * 0.4, energy: 0.7 + rng() * 0.3, thirst: 0.6 + rng() * 0.4, sleep: 0.85 + (e * 0.6180339 % 1) * 0.15 }));
  w.add(e, 'Mover', newMover({ path: [], run: false }));
  w.add(e, 'Brain', newBrain({ job: null, nextThink: Math.floor(rng() * 10), asleep: false, label: 'Pensando', ...(speciesId !== 'human' ? { home: [x, y] } : {}) }));   // su querencia: donde nació
  w.add(e, 'Family', { mother, generation: mother != null ? (w.get(mother, 'Family')?.generation ?? 0) + 1 : 0, children: 0 });
  if (speciesId === 'human') giveName(w, e, rng, race ?? w.get(mother, 'Person')?.race, tone);                        // los aldeanos tienen nombre propio
  return e;
}

// Etapa de vida: 'young' | 'adult' | 'old'.
export function lifeStage(w, e) {
  const a = w.get(e, 'Age'), sp = SPECIES[w.get(e, 'Species').id];
  if (!a) return w.get(e, 'Carcass')?.small ? 'young' : 'adult';
  if (a.ticks < sp.adultDays * TICKS_PER_DAY && !sp.mutant) return 'young';   // (la cría que mutó: world/mutant-kid.js)
  return a.ticks > a.max * 0.8 ? 'old' : 'adult';
}

// Nombre según sexo y edad: Toro, Vaca, Ternero, Ternera, Lobo, Loba...
export function displayName(w, e) {
  const person = w.get(e, 'Person');
  if (person) return person.name;
  const was = w.get(e, 'Brain')?.mad?.was?.who; if (was) return was.name;   // el que se volvió zombie (world/zombie.js)
  const pet = w.get(e, 'Pet'); if (pet) return pet.name;                // el perro o el gato de una familia lleva el nombre que le pusieron
  const sp = SPECIES[w.get(e, 'Species').id], sex = w.get(e, 'Sex')?.sex ?? 'F';
  return lifeStage(w, e) === 'young' ? sp.names['young' + sex] : sp.names[sex];
}
