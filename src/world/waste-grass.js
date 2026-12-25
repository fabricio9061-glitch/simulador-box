// (Aparte de waste-life.js para no hacer un círculo de módulos con grid.js.)
// Cuánto pasto aguanta: casi nada al principio, la mitad que una pradera a las tres semanas.
export const wasteGrass = (map, i) => Math.min(0.5, 0.12 + Math.max(0, (map.radDays?.[i] ?? 0) - 3) * 0.022);
