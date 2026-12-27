// Las clases de serpiente. Todo lo que valga para cualquiera de ellas pregunta isSnake(id), nunca id === 'snake'.
// 'snake' es la culebra: conserva el nombre de cuando había una sola, para que las partidas viejas sigan andando.
export const SNAKES = ['snake', 'viper', 'cobra', 'boa'];
const SET = new Set(SNAKES);
export const isSnake = id => SET.has(id);
// Para las tablas por especie: cada(v) les da el mismo valor a las tres que se sumaron (la culebra ya tiene el suyo).
export const cada = v => ({ viper: v, cobra: v, boa: v });
export const VENOMOUS = new Set(['viper', 'cobra']);
// "una cobra", para contar quién picó. by: la causa que quedó anotada (en las partidas viejas, 'serpiente').
export const biterName = by => ({ escorpión: 'un escorpión', cobra: 'una cobra', 'víbora cornuda': 'una víbora cornuda', culebra: 'una culebra', boa: 'una boa' })[by] ?? 'una serpiente';
