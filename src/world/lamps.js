// Las lámparas de aceite. Al anochecer, si en el almacén sobra aceite, cada casa con gente prende la suya: un aceite alcanza para dos casas
// por noche. Se ve más luz en las casas y la familia se queda un rato charlando, así que se va a dormir de mejor humor.
// Lo que se quema sale del almacén de verdad. Siempre dejan un poco para comer, y con hambre no prenden ninguna.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf, take } from '../entities/inventory.js';

const DUSK = Math.round(TPD * 19 / 24), BURN = Math.round(TPD * 5 / 24), KEEP = 4;   // a las 19; hasta las 24
export const lampLit = (st, tick) => (st.igloo ? !!st.lit : (st.lamp ?? 0) > tick);   // la del iglú es la de grasa (ice-folk.js)
export function lampSystem(w, v, tick) {
  if (!v || v.storage == null || tick % TPD !== DUSK || (v.lowFood ?? 0) > 0) return;
  const store = w.get(v.storage, 'Inventory'); let left = 0, n = 0;
  for (const h of v.huts ?? []) {
    const st = w.get(h, 'Structure'); if (!st?.owners?.length || st.igloo || st.pod || st.folk) continue;
    if (!left) { if (countOf(store, 'oil') <= KEEP || !take(store, 'oil', 1)) break; left = 2; }
    left--; n++; st.lamp = tick + BURN;
    for (const e of st.owners) {
      const q = w.get(e, 'Needs'), m = w.get(e, 'Mood');
      if (q) q.fun = Math.min(1, (q.fun ?? 1) + 0.12);
      if (m) m.stress = Math.max(0, m.stress - 0.04);
    }
  }
  if (n && !v.lampsAt) (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: 'Prendieron las primeras lámparas de aceite en las casas' });
  if (n) v.lampsAt = tick;
}
