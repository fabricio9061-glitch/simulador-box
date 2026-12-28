// El tiempo de cada cuadro. A 60 cuadros por segundo hay 16,7 ms para todo: el mundo, el dibujo y lo que el navegador hace después.
// Lo que puede esperar un cuadro (repintar suelo, agua o pasto, cambiar de pose a un animal) pregunta antes si ya se hizo tarde. Así, cuando
// varias cosas caen juntas se reparten entre cuadros en vez de sumarse en uno. Quien espera tiene que ponerse un tope: en un aparato lento
// siempre es tarde, y sin tope no se haría nunca.
let from = 0;
export const startFrame = () => { from = performance.now(); };
export const late = ms => performance.now() - from > ms;
