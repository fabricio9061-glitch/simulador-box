import { noteEcsDeath } from '../ai/social.js';
import { friendDied } from '../world/social.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { mourn } from '../world/family.js';
import { noteFallen } from '../world/memorial.js';
import { burntBody } from '../world/sear.js';
import { marked } from '../ai/larder.js';

const HUMAN_MEAT = 40;
// Sin salud, el animal se convierte en cadáver con carne; el cadáver se pudre en 3 días.
export function deathSystem(w, tick, stats) {
  for (const e of [...w.query('Health')]) {
    const h = w.get(e, 'Health');
    if (h.hp > 0 || !w.has(e, 'Species')) continue;                     // las criaturas chicas mueren por su lado (critter-mind.js)
    const sp = SPECIES[w.get(e, 'Species').id], size = w.get(e, 'Genes')?.size ?? 1;
    stats.deaths[h.cause ?? 'otra'] = (stats.deaths[h.cause ?? 'otra'] ?? 0) + 1;
    const dk = ((stats.deathsOf ??= {})[w.get(e, 'Species').id] ??= {}); dk[h.cause ?? 'otra'] = (dk[h.cause ?? 'otra'] ?? 0) + 1;   // de qué muere cada especie
    mourn(w, e, tick); friendDied(w, e); noteEcsDeath(w, e, h.cause);     // los suyos que estaban cerca lo vieron
    noteFallen(w, e, h.cause, tick);                                     // muerto por un animal: tendrá su memorial                                                    // su familia queda de duelo
    const home = w.get(e, 'Home');
    if (home?.hut != null && w.has(home.hut, 'Structure')) {                  // libera su cama
      const s = w.get(home.hut, 'Structure'); s.owners = s.owners.filter(o => o !== e);
    }
    if (h.cause === 'carneada' || h.cause === 'balanza') { w.destroy(e); continue; }   // la carne ya la llevó el aldeano; o se hizo luz (world/balance.js)
    const human = w.has(e, 'Person');                                   // el cuerpo de una persona también es carne: lo que la mató
    for (const c of ['Health', 'Needs', 'Mover', 'Brain', 'Age', 'Home', 'Inventory', 'Vital', ...(human ? ['Person', 'Soldier', 'Mood'] : [])]) w.remove(e, c);   // (o un carroñero) se lo puede comer
    w.add(e, 'Carcass', marked({ meat: (human ? HUMAN_MEAT : sp.meat) * size, rotAt: tick + 3 * TICKS_PER_DAY, cause: h.cause ?? 'otra', human, ...(human && home ? { town: home.village ?? 0 } : {}), ...burntBody(h.cause, tick) }, human ? 'human' : w.get(e, 'Species').id));   // (qué era: lo usan los que lo comen, ai/larder.js)
  }
  for (const e of [...w.query('Carcass')]) {
    const c = w.get(e, 'Carcass');
    if (c.meat <= 0 || tick >= c.rotAt) w.destroy(e);
  }
}
