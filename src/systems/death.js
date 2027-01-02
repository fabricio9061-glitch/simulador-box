import { noteEcsDeath } from '../ai/social.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { whoWas } from '../world/farewell.js';
import { lineageDeath } from '../world/lineage.js?v=950';
import { soulOf, LOSES } from '../world/soul.js';
import { plumpOf } from '../world/reserves.js';
import { burntBody } from '../world/sear.js';
import { lifeStage } from '../entities/spawn.js';
import { size as sizeNow } from '../world/mutant-kid.js?v=950';
import { kidSize, kidMeat } from '../data/kid-size.js';
import { hooks } from '../world/mad.js';
import { marked } from '../ai/larder.js';

const HUMAN_MEAT = 40;
// Sin salud, el animal se convierte en cadáver con carne; el cadáver se pudre en 3 días.
export function deathSystem(w, tick, stats) {
  for (const e of w.query('Species', 'Health')) {
    const h = w.get(e, 'Health');
    if (h.hp > 0) continue;                                             // las criaturas chicas mueren por su lado (critter-mind.js)
    hooks.slain?.(w, e, h.cause);                                       // ¿lo venció alguien? (world/renown.js)
    const sp = SPECIES[w.get(e, 'Species').id], size = w.get(e, 'Genes')?.size ?? 1;
    stats.deaths[h.cause ?? 'otra'] = (stats.deaths[h.cause ?? 'otra'] ?? 0) + 1;
    const dk = ((stats.deathsOf ??= {})[w.get(e, 'Species').id] ??= {}); dk[h.cause ?? 'otra'] = (dk[h.cause ?? 'otra'] ?? 0) + 1;   // de qué muere cada especie
    if (h.cause !== 'nave nodriza') noteEcsDeath(w, e, h.cause);                                        // los suyos que estaban cerca lo vieron
    const Z = w.get(e, 'Brain')?.mad?.was;                               // era un zombie: el cuerpo es de quien era antes (world/zombie.js)
    const who = w.has(e, 'Person') ? whoWas(w, e, tick) : Z?.who ?? null;           // quién era y quién lo quería: su familia se entera cuando lo ve o se lo cuentan
    if (w.has(e, 'Person')) lineageDeath(stats, e, h.cause, tick);          // y en el árbol de su familia
    const home = w.get(e, 'Home') ?? Z?.has.Home;
    if (home?.hut != null && w.has(home.hut, 'Structure')) {                  // libera su cama
      const s = w.get(home.hut, 'Structure'); s.owners = s.owners.filter(o => o !== e);
    }
    if (h.cause === 'carneada' || h.cause === 'balanza' || h.cause === 'nave nodriza') { w.destroy(e); continue; }   // la carne ya la llevó el aldeano; o se hizo luz (world/balance.js); o se lo llevaron (world/mothership.js)
    const size0 = sizeNow(w, e, tick), id = w.get(e, 'Species').id, kid = w.has(e, 'Age') && lifeStage(w, e) === 'young' ? kidSize(id, w.get(e, 'Age').ticks) : size0 < 1 ? size0 : 0;   // la cría deja un cuerpo de cría
    const human = w.has(e, 'Person') || !!Z?.human;                                   // el cuerpo de una persona también es carne: lo que la mató
    const plump = human ? 1 : plumpOf(w, e);                            // el que venía comiendo bien deja más carne
    const soul = soulOf(w, e, tick);                                    // quién era: queda con el cuerpo, por si quien juega lo revive (world/revive.js)
    for (const c of ['Mover', ...LOSES]) w.remove(e, c);                // (o un carroñero) se lo puede comer
    w.add(e, 'Carcass', marked({ meat: (human ? HUMAN_MEAT : sp.meat) * size * plump * (kid ? kidMeat(id, kid) : sp.fem && w.get(e, 'Sex')?.sex === 'F' ? sp.fem ** 2 : 1), ...(kid ? { small: kid } : {}), rotAt: tick + 3 * TICKS_PER_DAY, cause: h.cause ?? 'otra', human, soul, ...(who ? { who } : {}), ...(Z ? { zed: 1 } : {}), ...(human && home ? { town: home.village ?? 0 } : {}), ...burntBody(h.cause, tick) }, human ? 'human' : w.get(e, 'Species').id));   // (qué era: lo usan los que lo comen, ai/larder.js)
  }
  for (const e of [...w.query('Carcass')]) {
    const c = w.get(e, 'Carcass');
    if (c.meat <= 0 || tick >= c.rotAt) w.destroy(e);
  }
}
