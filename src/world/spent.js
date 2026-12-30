// Lo agotado que está un animal perseguido (Brain.spent, de 0 a 1). Corre más rápido que una persona, pero en tandas: si no lo dejan parar se le va el aire y
// se recalienta, y el que lo sigue al trote lo termina alcanzando. Así cazan a pie los san y tantos otros. Quieto, se repone en un par de horas.
const REST = 300;
export const spentOf = (b, tick) => (b?.spent ? Math.max(0, b.spent.k - (tick - b.spent.at) / REST) : 0);
export const spentPace = (b, tick) => 1 - 0.55 * spentOf(b, tick);        // a cuánto le da la carrera
