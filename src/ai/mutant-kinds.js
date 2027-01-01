// Lo que cambia de un mutante de tierra a otro, en un solo lugar. El que agregue uno nuevo empieza por acá (docs/ARQUITECTURA.md, «El Mutágeno»).
// cause: con qué nombre queda en los muertos (data/foodweb.js, CAUSE). reach: a qué distancia de costado pega, y tall, cuánto de arriba para abajo. wind, rest: cuánto tarda en
// largar el golpe y en largar el siguiente. hit: lo que saca. does: cómo se dice que pega. wreck: la tarea con que rompe casas. back: les pega de espaldas, con la cola.
// news: cómo se avisa que está rompiendo un pueblo. cries: lo que grita al ir creciendo. act(t, dir): qué se lo ve hacer mientras cambia (en rig.js).
// light: no pesa como un gigante, y no voltea árboles ni hace temblar el suelo al andar.
// foot: medio largo y medio ancho de lo que apoya: ahí abajo no queda ni un hormiguero ni una madriguera (world/trampled.js); si falta, 1,3 por 0,9.
// front: true si a los costados y atrás no ve: al que tiene ahí no lo nota hasta que le pega.
// quake: true si casi no ve y siente los pasos: al que está quieto, lejos, no lo nota.
// owl: true si anda de noche: es a esa hora que sale a romper un pueblo (los que eran animales lo dicen en su propio archivo).
// near: true si le gusta tener árboles cerca de su lugar.
import { snareSpot } from '../world/snares.js?v=868';
export const KIND = {
  coloso: { cause: 'coloso', reach: [0, 2.6], tall: 1.3, wind: 12, rest: 26, hit: 90, does: 'Le pega a', wreck: 'Rampage', news: 'Un coloso furioso rompe', cries: ['¡Uogh!', '¡GRUOOOGH!', '¡GRUOOOGH!'], near: true,
    act: (t, dir) => (dir < 0 ? (t % 50 < 34 ? 'cower' : 'hoot') : t < 40 ? 'cower' : t < 78 ? 'hoot' : t < 104 ? 'cower' : t < 146 ? 'pound' : 'hoot') },
  atomo: { cause: 'atomosaurio', reach: [2, 4], tall: 1.2, wind: 10, rest: 24, hit: 110, does: 'Le tira tarascones a', wreck: 'AtomBlast', news: 'Un atomosaurio furioso derrite', cries: ['¡Tssk!', '¡Skraa!', '¡SKRAAARK!'], act: reptile },
  lobizon: { cause: 'lobizon', reach: [0.35, 1.5], tall: 0.95, foot: [0.8, 0.5], wind: 7, rest: 18, hit: 70, does: 'Destroza a', wreck: 'Rampage', near: true, light: true, news: 'El lobizón, enfurecido, rompe', cries: ['¡Auu!', '¡Grrrauu!', '¡GRRRAAAAU!'],
    act: (t, dir) => (dir > 0 && t > 146 ? 'guard' : 'writhe') },
  engendro: { cause: 'engendro', reach: [0.7, 2.3], tall: 1.1, foot: [1, 0.6], wind: 11, rest: 24, hit: 85, does: 'Aplasta a', wreck: 'Rampage', near: true, light: true, front: true, news: 'Un engendro furioso rompe', cries: ['¡Aaah!', '¡Graaah!', '¡GRAAAOOOH!'],
    act: (t, dir) => (dir > 0 && t > 146 ? 'look' : 'writhe') },
  socavon: { cause: 'socavón', reach: [0.75, 2.2], tall: 1.1, foot: [1.2, 0.7], wind: 12, rest: 27, hit: 90, does: 'Aplasta a', wreck: 'SocSink', near: true, owl: true, quake: true, news: 'Un socavón hunde', cries: ['¡Aaay!', '¡Crrrk!', '¡BRRRRUUUM!'],
    act: (t, dir) => (dir > 0 && t > 146 ? 'look' : 'writhe') },
  encono: { cause: 'encono', reach: [0.7, 2.4], tall: 1.15, foot: [1.1, 0.65], wind: 10, rest: 25, hit: 88, does: 'Le pega a', wreck: 'Rampage', near: true, light: true, front: true, news: 'Un encono furioso rompe', cries: ['¡Aaay!', '¡Grrr!', '¡MUUAAARGH!'],
    act: (t, dir) => (dir > 0 && t > 146 ? 'chest' : 'writhe') },
  raigon: { cause: 'raigón', reach: [0.6, 2.2], tall: 1.1, foot: [1.1, 0.65], wind: 13, rest: 30, hit: 78, does: 'Le pega a', wreck: 'RaiUproot', near: true, light: true, news: 'Un raigón levanta de raíz', cries: ['¡Aaay!', '¡Krooo!', '¡KROOOAK!'],
    act: (t, dir) => (dir > 0 && t > 146 ? 'look' : 'writhe') },
  amasijo: { cause: 'amasijo', reach: [0.6, 2.2], tall: 1.1, foot: [1.2, 0.7], wind: 11, rest: 26, hit: 72, does: 'Le pega a', wreck: 'AmaWreck', near: true, light: true, news: 'Un amasijo desarma, sin tocarlas,', cries: ['¡Blup!', '¡Uuomm!', '¡UUUOOOOMM!'],
    act: (t, dir) => (dir > 0 && t > 146 ? 'look' : 'writhe') },
  aracne: { cause: 'aracne', reach: [0.5, 1.9], tall: 1.05, foot: [1.2, 0.7], wind: 8, rest: 22, hit: 60, does: 'Muerde a', wreck: 'Rampage', near: true, light: true, site: (grid, x, y, rng) => !!snareSpot(grid, x + 0.5, y + 0.5, 7, rng), news: 'Aracne, enfurecida, rompe', cries: ['¡Tsk!', '¡Kssss!', '¡KRRRSSSSS!'],
    act: (t, dir) => (dir > 0 && (t % 43 > 30 || t > 146) ? 'threat' : 'writhe') },
  sobek: { cause: 'sobek', reach: [1.2, 3.6], tall: 1.25, foot: [1.9, 0.9], wind: 10, rest: 26, hit: 120, does: 'Muerde a', wreck: 'Rampage', back: true, news: 'Sobek, furioso, rompe a coletazos', cries: ['¡Jssss!', '¡Grrrom!', '¡GRRROOOOOM!'], act: reptile },
};
function reptile(t, dir) { return dir > 0 && (t % 43 > 30 || t > 146) ? 'roar' : 'writhe'; }
