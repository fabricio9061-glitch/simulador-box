// El vecino que no hace nada (v519). El que se cierra o se queda duro ante todo lo que pasa cerca aprende, animal por animal, cuál lo deja en paz:
// después de unos cuantos cruces con cabras sin que le pase nada, la cabra ya no lo hace parar. Si una clase de animal lo ataca, empieza de cero.
// Cada uno lo aprende por lo que vivió: c.calm = { cabra: cruces tranquilos }. Es idea del juego a partir de cómo se habitúan los animales en general.
const MOST = 9, PASS = 400;                                              // hasta cuántos cruces cuentan; cuánto dura uno (ticks)
// ¿Sigue en lo suyo? Lo decide una sola vez por cruce.
export function unbothered(c, id, tick, rng) {
  if (c.easyK === id && tick < (c.easyU ?? 0)) return true;
  const n = c.calm?.[id] ?? 0; (c.calm ??= {})[id] = Math.min(MOST, n + 1);
  if (rng() < n / (n + 1.5)) { ignore(c, id, tick); return true; }
  return false;
}
export function ignore(c, id, tick, t = PASS) { c.easyK = id; c.easyU = tick + t; }
export const usedTo = (c, id) => (c.calm?.[id] ?? 0) >= 3;
