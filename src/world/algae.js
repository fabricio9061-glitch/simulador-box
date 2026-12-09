// Algas: crecen en el agua con luz (más en la orilla bajita y en primavera-verano, casi nada en invierno) y son la base
// de la cadena del agua. En cada lago son una sola reserva (critterState.food[L]: lo que crece por casilla mojada) y en el
// mar otra (critterState.seaAlgae, de 0 a 1). De ahí comen peces, renacuajos, patos, tortugas y cangrejos: lo que se
// comen baja, y se ve en el agua (render/algae.js dibuja más o menos algas según cuánto queda).
const LAKE_CAP = 0.4;                                                    // lo mismo que el tope por casilla de pond-life
const SEA_GROW = [0.06, 0.07, 0.04, 0.012];                              // cuánto se recupera el mar por día, por estación

const wetOf = L => Math.max(1, Math.round(L.size * Math.min(1, L.level / 100 + 0.1)));
// Cuántas algas hay (0 = ninguna, 1 = el agua llena de algas).
export function algaeOf(grid, L) {
  const cs = grid.critterState; if (!L || !cs) return 0;
  if (L.sea) return cs.seaAlgae ?? 0.8;
  return Math.max(0, Math.min(1, (cs.food?.[L.id] ?? 0) / (wetOf(L) * LAKE_CAP)));
}
// Come un bocado de algas (amt: lo mismo que un bocado de pez de pond-life). Devuelve si había.
export function eatAlgae(grid, L, amt) {
  const cs = grid.critterState; if (!L || !cs) return false;
  if (L.sea) {
    const a = cs.seaAlgae ?? 0.8;
    if (a < 0.05) return false;
    cs.seaAlgae = a - amt * 0.004;                                        // el mar es grande: un bocado casi no se nota
    return true;
  }
  const f = cs.food?.[L.id] ?? 0;
  if (f < amt) return false;
  cs.food[L.id] = f - amt;
  return true;
}
// Una vez por día: el mar recupera sus algas (crecen más cuantas más hay, hasta llenar).
export function algaeDay(cs, season) {
  const a = cs.seaAlgae ?? 0.8;
  cs.seaAlgae = Math.max(0, Math.min(1, a + SEA_GROW[season] * (0.3 + a) * (1 - a)));
}
