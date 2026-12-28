// El tiempo de cada cuadro. A 60 cuadros por segundo hay 16,7 ms para todo: el mundo, el dibujo y lo que el navegador hace después.
// Lo que puede esperar un cuadro (repintar suelo, agua o pasto, cambiar de pose a un animal) pregunta antes si ya se hizo tarde. Así, cuando
// varias cosas caen juntas se reparten entre cuadros en vez de sumarse en uno. Quien espera tiene que ponerse un tope: en un aparato lento
// siempre es tarde, y sin tope no se haría nunca.
let from = 0;
export const startFrame = () => { from = performance.now(); };
export const late = ms => performance.now() - from > ms;

// Cuánto le cuesta a este aparato llegar a 60, de 0 (le sobra) a 1 (no llega): sube y baja despacio según lo que viene tardando cada cuadro. Con eso
// lo que se mueve solo (las poses, el oleaje, el pasto con el viento) se rehace un poco menos seguido. Nadie vive distinto: es solo el dibujo.
let load = 8;
export const effort = { strain: 0 };
export function endFrame(ms) {
  load += (Math.min(60, ms) - load) * 0.05;
  effort.strain = Math.max(0, Math.min(1, effort.strain + (load > 13.5 ? 0.01 : load < 11 ? -0.005 : 0)));
}
