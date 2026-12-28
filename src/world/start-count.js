// Con cuántos empieza una isla nueva. Hasta la v550 casi todas las especies tenían un número fijo, así que en una isla chica, con un tercio de la
// tierra, vivían los mismos que en una mediana, y «Pocos» daba lo mismo que «Normal». Ahora sale del lugar que hay, con un piso de dos parejas por
// especie (docs/REGLAS.md). Es solo el comienzo: no es un tope, y después cada especie crece o baja según lo que vive cada uno.
// grid.fauna es la opción «Animales al empezar»: 0,4 (pocos), 1 (normal) o 2 (muchos). Una partida guardada no la usa: ya empezó.
import { mapArea } from './area.js';

const MIDDLE = 160 * 120;                                                // la isla mediana (SIZES, en terrain.js) es la medida: ahí `middle` queda tal cual
const area = grid => mapArea(grid.w, grid.h) / MIDDLE, wish = grid => grid.fauna ?? 1;

// Los que se reparten por toda la isla (vacas, ciervos, ratones...), de a parejas: más tierra, más parejas. «Muchos» es el doble en cualquier tamaño;
// «Pocos», en una isla chica, da lo mismo que «Normal», porque ya está en el piso.
export const startPairs = (grid, middle, least = 2) => { const n = middle * area(grid), w = wish(grid); return w > 1 ? Math.round(Math.max(least, n) * w) : Math.max(least, Math.round(n * w)); };
// Los que viven en un solo lugar o en familia (topos, erizos, isocas...): menos en una isla chica, nunca más que en la mediana.
export const startFew = (grid, middle, least = 4) => Math.max(Math.min(least, middle), Math.round(middle * Math.min(1, area(grid) * wish(grid))));
