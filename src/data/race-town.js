// Lo que tiene cualquier pueblo y cada raza hace a su manera: la torre, la defensa, el taller y el mercado (el puente está en world/bridge.js).
// Acá está solo la tabla: qué cuesta, cómo se llama, qué hay que saber y qué se cuenta. Cómo se usan está en world/race-town.js, lo que hacen con
// ellas en ai/jobs/town-jobs.js y el dibujo en render/race-town.js. La clave de cada una es el kind que le queda a la construcción terminada.
// El taller de los enanos es su fragua (world/dwarf-folk.js), así que acá no lleva otro.
export const CIVIC = new Set(['lookout', 'guard', 'shop', 'market']);
export const isCivic = st => CIVIC.has(st?.kind) || (CIVIC.has(st?.of) && (st.kind === 'work' || st.kind === 'melt'));
export const civicOf = st => (st.kind === 'work' || st.kind === 'melt' ? st.of : st.kind);
export const raceOf = st => st.folk ?? (st.alien ? 'alien' : null);
export const LOADS = 4;                                                    // cuántas veces puede espantar una defensa antes de que haya que arreglarla

const N = {
  dwarf: { lookout: 'Torre de piedra', guard: 'Trampa de rocas', market: 'Mostrador de piedra' },
  orc: { lookout: 'Atalaya', guard: 'Estacas afiladas', shop: 'Taller de cueros', market: 'Puesto de trueque' },
  elf: { lookout: 'Nido del vigía', guard: 'Zarzal', shop: 'Telar vivo', market: 'Mesa de raíces' },
  alien: { lookout: 'Torre del ojo', guard: 'Velo de luz', shop: 'Taller de vidrio', market: 'Disco de regalos' },
};
export const NAMES = N;
export const TOWN_COST = {
  dwarf: { lookout: 14, guard: 6, market: 8 },
  orc: { lookout: { wood: 8, hide: 1 }, guard: { wood: 5 }, shop: { wood: 4, hide: 2 }, market: { wood: 3, hide: 2 } },
  elf: { lookout: 0.3, guard: 0.14, shop: 0.2, market: 0.16 },            // días con agua, como todo lo que hacen crecer
  alien: { lookout: 11, guard: 6, shop: 9, market: 6 },
};
const each = (race, f) => Object.fromEntries(Object.keys(N[race]).map(k => [k, f(N[race][k], k)]));
export const townDone = race => each(race, (name, kind) => ({ kind, name, beds: 0, ...(kind === 'guard' && { n: LOADS }), ...(kind === 'shop' && { n: 2 }) }));
export const townHalf = race => each(race, name => `${name}: ${race === 'elf' ? 'está creciendo' : 'a medio hacer'}`);
// Qué hay que haber descubierto (race-lore.js). Lo que no está acá se sabe hacer desde siempre.
export const NEEDS = {
  dwarf: { lookout: 'arch' }, orc: { lookout: 'frame', guard: 'point' }, elf: { lookout: 'graft', shop: 'balm' }, alien: { lookout: 'hum', shop: 'glass' },
};
export const BRIDGE = {
  dwarf: { needs: 'arch', item: 'stone', n: 3, name: 'Puente de arco', doing: 'Poniendo las piedras del puente', act: 'hammer', dust: 'stone' },
  orc: { needs: 'frame', item: 'wood', n: 2, name: 'Puente de troncos', doing: 'Atando los troncos del puente', act: 'hammer', dust: 'wood' },
  elf: { needs: 'bridge', name: 'Puente de raíces', doing: 'Guiando las raíces de una orilla a la otra', act: 'twine', dust: 'leaf' },
  alien: { needs: 'glass', name: 'Puente de vidrio', doing: 'Derritiendo la arena de la orilla para el puente', act: 'beam', dust: 'spark' },
};
export const TOWN_WHY = {
  dwarf: { lookout: ['quiere ver qué anda allá afuera', 'no vuelve a dejar que los agarren desprevenidos'], guard: ['prefiere que el que venga lo piense dos veces', 'ya se cansó de que las fieras entren como si nada'], market: ['dice que lo que se guarda y no se usa no vale', 'le gusta que todos pasen a charlar'] },
  orc: { lookout: ['quiere ver la caza antes que nadie', 'el que ve primero pega primero, dice'], guard: ['no quiere fieras olfateando los toldos', 'esta noche quiere dormir'], shop: ['está cansado de ver a los suyos lastimados', 'quiere que se note de lejos que no son presa fácil'], market: ['hay cueros de sobra, y a alguien le sirven', 'le gusta discutir quién hizo la mejor caza'] },
  elf: { lookout: ['quiere mirar el bosque entero', 'algo anda cerca, y quiere verlo venir'], guard: ['no quiere lastimar a nadie, solo que no pasen', 'las espinas también cuidan'], shop: ['no quiere que hagan tantos viajes', 'tiene ganas de probar qué más se puede tejer'], market: ['lo que da el bosque es de todos', 'quiere que se junten también de día'] },
  alien: { lookout: ['quiere mirar más lejos sin molestar a nadie', 'esas luces de ojos en la noche lo inquietan'], guard: ['no quiere que nadie salga lastimado, de ningún lado', 'prefiere una luz a un susto'], shop: ['quiere probar qué más se puede hacer con vidrio', 'hay demasiados viajes al agua'], market: ['quiere regalar lo que sobra', 'dice que dar algo es la mejor forma de mirar a otro'] },
};
export const TOWN_ORDER = {
  dwarf: { lookout: 'levantar una torre de piedra', guard: 'armar una trampa de rocas', market: 'poner un mostrador de piedra' },
  orc: { lookout: 'levantar una atalaya', guard: 'clavar estacas afiladas', shop: 'armar un taller de cueros', market: 'armar un puesto de trueque' },
  elf: { lookout: 'hacer crecer un nido para el que vigila', guard: 'plantar un zarzal', shop: 'hacer crecer un telar vivo', market: 'trenzar una mesa de raíces' },
  alien: { lookout: 'levantar una torre con un ojo', guard: 'tender un velo de luz', shop: 'levantar un taller de vidrio', market: 'dar forma a un disco de regalos' },
};
export const TOWN_FIRST = {
  dwarf: { lookout: n => `${n} puso la última almena: desde la torre se ve venir a cualquiera`, guard: n => `${n} trabó la última roca de la trampa`, market: n => `${n} apoyó la losa del mostrador: ya hay dónde ofrecer lo que sobra` },
  orc: { lookout: n => `${n} ató el último palo de la atalaya, y se subió a gritar`, guard: n => `${n} afiló la última estaca: que se acerquen ahora`, shop: n => `${n} estiró el primer cuero del taller: de ahí van a salir escudos`, market: n => `${n} tendió los cueros del puesto de trueque` },
  elf: { lookout: n => `${n} trenzó el nido del vigía en la punta del árbol`, guard: n => `${n} cruzó la última rama del zarzal: por ahí no pasa nadie sin pincharse`, shop: n => `${n} tendió las primeras hebras del telar vivo`, market: n => `${n} trenzó la mesa de raíces: ya hay dónde compartir` },
  alien: { lookout: n => `${n} abrió el ojo de la torre: ya miran por encima de todo`, guard: n => `${n} prendió el velo de luz`, shop: n => `${n} sopló la primera burbuja del taller de vidrio`, market: n => `${n} terminó el disco de regalos` },
};
export const TOWN_LABEL = {
  dwarf: { lookout: 'Levantando la torre de piedra', guard: 'Armando la trampa de rocas', market: 'Acomodando la losa del mostrador' },
  orc: { lookout: 'Levantando la atalaya', guard: 'Clavando estacas afiladas', shop: 'Armando el taller de cueros', market: 'Armando el puesto de trueque' },
  elf: { lookout: 'Trenzando el nido del vigía', guard: 'Guiando las espinas del zarzal', shop: 'Tendiendo las hebras del telar', market: 'Trenzando la mesa de raíces' },
  alien: { lookout: 'la torre del ojo', guard: 'el velo de luz', shop: 'el taller de vidrio', market: 'el disco de regalos' },   // van después de «Dándole forma a»
};
export const TOWN_PLANT = { lookout: 'Plantando el árbol del vigía', guard: 'Plantando el zarzal', shop: 'Plantando el telar vivo', market: 'Plantando la mesa de raíces' };
