// El mundo sin vida (Mundo nuevo → Sin vida): terreno, agua y plantas, y ningún ser que se mueva. Quien juega pone la vida, y nadie llega
// por su cuenta: ni nadando, ni volando, ni con la corriente. Lo que se suelta vive y cría como en cualquier isla; si se extingue, no vuelve solo.
// grid.lifeless lo pone main.js al crear o abrir el mundo (viaja en params). Si agregás una especie: la marca de que ya se sembró va en SEEDED
// (o BUGS_SEEDED) y la de cuándo llegó la última de afuera, en CAME (o BUGS_CAME). Lo que llega sin una marca así pregunta grid.lifeless en su
// archivo. herramientas/revisar.mjs crea un mundo así, deja pasar los días y avisa si aparece alguien.
import { yearOf } from '../core/calendar.js?v=914';

const SEEDED = ['init', 'pondInit', 'seaInit', 'shoreInit', 'jaguarInit', 'caimanInit', 'heronInit', 'tortoiseInit', 'jungleInit', 'coldInit', 'marinaInit', 'octoInit', 'coralInit', 'scorpionInit', 'chamInit', 'lizInit', 'squirrelInit', 'hedgeInit', 'moleInit', 'piranhaInit', 'whaleInit', 'swInit'];
const CAME = ['chamIn', 'lizIn', 'marinaIn', 'moleIn', 'squirrelIn', 'hedgeIn', 'heronIn', 'slothIn', 'polarIn', 'tortIn', 'sharkIn', 'penguinIn', 'octoIn', 'parrotIn', 'toucanIn', 'scorpionIn', 'sealIn', 'leopardIn', 'orcaIn', 'whaleIn'];
const FLOWN = ['owl', 'eagle', 'anteater', 'swallow', 'bat', 'frog'];
const BUGS_SEEDED = ['init', 'flyInit', 'mosqInit', 'dungInit', 'torInit', 'torFew', 'wormInit', 'dfInit', 'beetleInit', 'spiderInit'], BUGS_CAME = ['flyCame', 'mosqCame', 'torCame', 'wormCame', 'dfCame', 'beetleCame', 'spiderCame'];
const mark = (o, keys, v) => { for (const k of keys) o[k] = v; };

// Antes de cada paso de las criaturas: todo figura como ya sembrado, y como si el último de cada especie acabara de llegar.
export function hushCritters(grid, cs, tick) {
  mark(cs, SEEDED, true); mark(cs, CAME, tick); mark(cs.arrived2 ??= {}, FLOWN, tick); cs.coralIn = yearOf(tick);
  const B = (cs.batInit ??= {}); (grid.caves ?? []).forEach((c, k) => { if (!B[k]) { B[k] = true; c.bats = 0; } });
}
export function hushBugs(bl, tick) {
  if (!bl.flyInit) bl.flies = 0;
  mark(bl, BUGS_SEEDED, true); mark(bl, BUGS_CAME, tick); mark(bl.came ??= {}, ['hopper', 'cricket', 'butterfly'], tick);
}
