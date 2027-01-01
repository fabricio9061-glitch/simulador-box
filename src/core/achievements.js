// Los logros: qué hay que hacer para ganar cada uno y cuáles ya se ganaron. Son de quien juega, no de un mundo: se guardan aparte
// (localStorage) y no se pierden al borrar un mundo. No regalan nada ni cambian la simulación: solo cuentan lo que pasó.
//
// Regla del dueño (28 dic): un logro se gana HACIENDO algo. Ninguno puede salir solo por tener el juego abierto. Si el mundo puede cumplirlo
// sin que nadie toque nada, no va en LIST. Los `id` no se cambian: son los que después se cargan en Steam.
//
// test(f) recibe lo que hizo quien juega (world/feats.js: did, freed y la cuenta eth del mundo) y contesta sí o no, o un número si el logro
// lleva cuenta (`goal`). Lo que hace falta mirar con más cuidado (a quién salvó, qué juntó) lo mira world/deeds.js y lo anota con did().
export const GROUPS = [['rescue', 'Al rescate'], ['god', 'Tu mano'], ['power', 'Tus poderes'], ['world', 'Hacer mundo'], ['secret', 'Secretos']];
export const LANDS = ['cherry', 'jungle', 'savanna', 'desert', 'frost'];   // los pinceles que ponen un bioma
// tier: 1 bronce, 2 plata, 3 oro.
export const LIST = [
  { id: 'tortuga', group: 'rescue', tier: 2, name: 'Dale, arriba', text: 'Con tu mano, ayudá a girarse a una tortuga que quedó patas arriba', test: f => f.did.tortuga > 0 },
  { id: 'pez', group: 'rescue', tier: 1, name: 'Respirá, respirá', text: 'Devolvé al agua a un pez que coleteaba en tierra', test: f => f.did.pez > 0 },
  { id: 'perdido', group: 'rescue', tier: 1, name: 'Con mamá', text: 'Llevá a una cría que se alejó hasta donde está su madre', test: f => f.did.perdido > 0 },
  { id: 'zafo', group: 'rescue', tier: 1, name: 'Hoy no', text: 'Levantá a alguien justo cuando lo están cazando y soltalo lejos del cazador', test: f => f.did.zafo > 0 },
  { id: 'salvavidas', group: 'rescue', tier: 1, name: 'Salvavidas', text: 'Sacá a una persona del agua y dejala en tierra firme', test: f => f.did.salvavidas > 0 },
  { id: 'sed', group: 'rescue', tier: 2, name: 'El último trago', text: 'Llevá a un animal muerto de sed hasta la orilla y que llegue a tomar', test: f => f.did.sed > 0 },
  { id: 'hielito', group: 'rescue', tier: 2, name: 'Sangre fría', text: 'Sacá de la nieve o del agua helada a un reptil que se estaba helando', test: f => f.did.hielito > 0 },
  { id: 'varados', group: 'rescue', tier: 2, name: 'De vuelta al mar', text: 'Devolvé al mar a un tiburón, una orca o una ballena que quedó en seco', test: f => f.did.varados > 0 },
  { id: 'llamas', group: 'rescue', tier: 2, name: 'Al agua, rápido', text: 'Meté en el agua a alguien que se está prendiendo fuego', test: f => f.did.llamas > 0 },
  { id: 'mojado', group: 'rescue', tier: 1, name: 'Balde de agua', text: 'Con el poder Agua, apagá a alguien que se está quemando', test: f => f.did.mojado > 0 },
  { id: 'bombero', group: 'rescue', tier: 2, name: 'Bombero del cielo', text: 'Con el poder Agua, apagá 30 casillas en llamas', goal: 30, test: f => f.did.apaga ?? 0 },
  { id: 'lejos', group: 'rescue', tier: 1, name: 'Acá no, bicho', text: 'Sacá a un animal peligroso de las tierras de un pueblo y dejalo bien lejos', test: f => f.did.lejos > 0 },
  { id: 'garras', group: 'rescue', tier: 3, name: 'De las garras', text: 'Sacale de las garras a un dragón lo que se está llevando por el aire', test: f => f.did.sueltapresa > 0 },
  { id: 'separa', group: 'rescue', tier: 2, name: 'Basta, che', text: 'Separá con la mano a dos personas que se están peleando', test: f => f.did.pelea > 0 },

  { id: 'mano', group: 'god', tier: 1, name: 'Por el aire', text: 'Levantá a una criatura con la mano', test: f => f.did.mano > 0 },
  { id: 'coleccion', group: 'god', tier: 3, name: 'Los conozco a todos', text: 'Levantá con la mano 40 especies distintas', goal: 40, test: f => Object.keys(f.did).filter(k => k.startsWith('alza_')).length },
  { id: 'valiente', group: 'god', tier: 2, name: 'Sin miedo', text: 'Levantá un león, un oso, un cocodrilo, un tiburón y una orca', goal: 5, test: f => ['lion', 'bear', 'caiman', 'shark', 'orca'].filter(k => f.did['alza_' + k] > 0).length },
  { id: 'dragon', group: 'god', tier: 3, name: 'Domador de leyendas', text: 'Levantá un dragón con la mano', test: f => f.did.alza_dragon > 0 },
  { id: 'pesada', group: 'god', tier: 2, name: 'La más pesada', text: 'Levantá una ballena', test: f => f.did.alza_whale > 0 },
  { id: 'hormiga', group: 'god', tier: 1, name: 'Con dos dedos', text: 'Levantá una hormiga', test: f => f.did.alza_ant > 0 },
  { id: 'domicilio', group: 'god', tier: 2, name: 'Comida a domicilio', text: 'Dejale una presa al lado a un cazador y que se la coma', test: f => f.did.domicilio > 0 },
  { id: 'gallinero', group: 'god', tier: 1, name: 'El zorro cuida', text: 'Soltá un zorro al lado de una gallina', test: f => f.did.gallinero > 0 },
  { id: 'celestina', group: 'god', tier: 2, name: 'Flechazo', text: 'Juntá a un macho y una hembra que estaban lejos y que esperen cría', test: f => f.did.celestina > 0 },
  { id: 'citaciega', group: 'god', tier: 3, name: 'Cita a ciegas', text: 'Presentale un jabalí a una cerda, o un cerdo a una jabalina, y que esperen un cerdolí', test: f => f.did.cruza > 0 },
  { id: 'amigo', group: 'god', tier: 2, name: 'Buscando familia', text: 'Llevá a un pueblo un perro o un gato sin dueño y que una familia lo adopte', test: f => f.did.amigo > 0 },
  { id: 'rosa', group: 'god', tier: 1, name: 'Te queda el rosa', text: 'Llevá un camaleón a los cerezos y que tome ese color', test: f => f.did.rosa > 0 },
  { id: 'calor', group: 'god', tier: 1, name: 'Vacaciones raras', text: 'Llevá un pingüino al desierto', test: f => f.did.calor > 0 },

  { id: 'volcan', group: 'power', tier: 1, name: 'Furia', text: 'Hacé entrar en erupción un volcán', test: f => f.did.erupcion > 0 },
  { id: 'meteoro', group: 'power', tier: 1, name: 'Piedra del cielo', text: 'Hacé caer un meteorito', test: f => f.did.meteoro > 0 },
  { id: 'sol', group: 'power', tier: 1, name: 'Que salga el sol', text: 'Usá el poder Sol', test: f => f.did.sol > 0 },
  { id: 'rayo', group: 'power', tier: 1, name: 'Del cielo', text: 'Prendé fuego el bosque con un rayo', test: f => f.did.rayo > 0 },
  { id: 'elementos', group: 'power', tier: 2, name: 'Los elementos', text: 'Usá fuego, lava, agua y terremoto', goal: 4, test: f => ['fire', 'lava', 'water', 'quake'].filter(k => f.did['echa_' + k] > 0).length },
  { id: 'ola', group: 'power', tier: 1, name: 'El mar enojado', text: 'Mandá una gran ola', test: f => f.did.ola > 0 },
  { id: 'avisaola', group: 'power', tier: 3, name: 'El que ya la vivió', text: 'Que alguien que sobrevivió a una gran ola avise a tiempo a los demás en la siguiente', test: f => f.did.avisaola > 0 },
  { id: 'reloj', group: 'power', tier: 1, name: 'Para atrás y para adelante', text: 'Usá el Reloj y que alguien termine siendo neandertal', test: f => f.did.reloj > 0 },
  { id: 'balanza', group: 'power', tier: 2, name: 'La mitad', text: 'Usá la balanza', test: f => f.did.balanza > 0 },
  { id: 'choque', group: 'power', tier: 1, name: 'Chau, lava', text: 'Echá agua sobre la lava hasta templarla', test: f => f.did.choque > 0 },
  { id: 'nave', group: 'power', tier: 1, name: 'No estamos solos', text: 'Llamá a la nave nodriza', test: f => f.did.nave > 0 },
  { id: 'navesuelta', group: 'power', tier: 2, name: 'Fuera de mi isla', text: 'Con un rayo, hacé que la nave nodriza suelte a alguien', test: f => f.did.navesuelta > 0 },
  { id: 'navemano', group: 'power', tier: 3, name: 'Ese es mío', text: 'Sacale a alguien de la luz de la nave nodriza con la mano', test: f => f.did.navemano > 0 },
  { id: 'platocae', group: 'power', tier: 2, name: 'Objeto volador derribado', text: 'Que caiga un platillo de la nave nodriza', test: f => f.did.platocae > 0 },
  { id: 'naveflecha', group: 'power', tier: 3, name: 'De este mundo no se llevan a nadie', text: 'Que tus aldeanos volteen a flechazos un platillo o la nave nodriza', test: f => f.did.naveflecha > 0 },
  { id: 'navecae', group: 'power', tier: 3, name: 'La caída del cielo', text: 'Que caiga la nave nodriza', test: f => f.did.navecae > 0 },
  { id: 'mercadomano', group: 'power', tier: 2, name: 'Envío a domicilio', text: 'Levantá con la mano a alguien que va a comerciar y dejalo junto al puesto de mercado del otro pueblo', test: f => f.did.mercadomano > 0 },
  { id: 'vaca', group: 'power', tier: 1, name: 'Vaca voladora', text: 'Que un tornado tuyo levante una vaca', test: f => f.did.vaca > 0 },
  { id: 'calesita', group: 'power', tier: 2, name: 'La calesita', text: 'Levantá a 10 seres con un mismo tornado', goal: 10, test: f => f.did.vuelo ?? 0 },
  { id: 'rayocaza', group: 'power', tier: 3, name: 'Justicia divina', text: 'Con un rayo, salvá a un animal del que lo venía cazando', test: f => f.did.rayocaza > 0 },
  { id: 'milagro', group: 'power', tier: 2, name: 'Nacido con estrella', text: 'Bendecí a alguien y que se salve de milagro', test: f => f.did.milagro > 0 },
  { id: 'elegido', group: 'power', tier: 3, name: 'El elegido', text: 'Bendecí a una persona y que esa persona venza a un dragón o a un mutante gigante', test: f => f.did.elegido > 0 },
  { id: 'leyenda', group: 'power', tier: 2, name: 'La leyenda vuelve', text: 'Reviví a un guerrero que murió con un título ganado', test: f => f.did.leyenda > 0 },
  { id: 'seguidores', group: 'power', tier: 3, name: 'Algo tiene', text: 'Bendecí a una persona y que cinco vecinos se den cuenta y la sigan', goal: 5, test: f => f.did.seguidores ?? 0 },
  { id: 'revive', group: 'power', tier: 1, name: 'De vuelta', text: 'Reviví a alguien', test: f => f.did.revive > 0 },
  { id: 'ultimorama', group: 'power', tier: 3, name: 'Que no se corte la rama', text: 'Reviví a alguien de una familia en la que ya no quedaba nadie vivo', test: f => f.did.ultimorama > 0 },
  { id: 'reencuentro', group: 'power', tier: 3, name: 'El abrazo', text: 'Reviví a una persona y que corran a abrazarla', test: f => f.did.reencuentro > 0 },
  { id: 'rebelion', group: 'power', tier: 2, name: 'Mal consejero', text: 'Convencé a un pueblo de rebelarse contra su corona', test: f => f.did.rebelion > 0 },
  { id: 'envos', group: 'power', tier: 3, name: 'Volvé en vos', text: 'Con un susurro de paz, calmá a alguien que estaba fuera de sí', test: f => f.did.envos > 0 },
  { id: 'cumplido', group: 'power', tier: 1, name: 'Palabra cumplida', text: 'Pedile algo a un pueblo y que alguien lo cumpla', test: f => f.did.pedidocumplido > 0 },
  { id: 'rezo', group: 'power', tier: 1, name: 'Alguien escucha', text: 'Respondé el rezo de alguien', test: f => f.did.rezo > 0 },
  { id: 'diosquerido', group: 'power', tier: 3, name: 'Dios querido', text: 'Ganate con lo que hacés el cariño de un pueblo de seis o más', test: f => f.did.diosquerido > 0 },
  { id: 'diostemido', group: 'power', tier: 3, name: 'Dios perverso', text: 'Que un pueblo de seis o más te tenga miedo por lo que le hiciste', test: f => f.did.diostemido > 0 },
  { id: 'ofrenda', group: 'power', tier: 1, name: 'Para vos', text: 'Pedí una ofrenda y que alguien la deje en tu altar', test: f => f.did.ofrenda > 0 },
  { id: 'porcarino', group: 'power', tier: 3, name: 'De corazón', text: 'Que cinco del mismo pueblo te lleven por cariño lo que pediste', test: f => f.did.porcarino > 0 },
  { id: 'perdon', group: 'power', tier: 2, name: 'Perdón', text: 'Perdoná a alguien que habían elegido para un sacrificio', test: f => f.did.perdon > 0 },
  { id: 'senegaron', group: 'power', tier: 2, name: 'Ni por vos', text: 'Pedí una vida y que el pueblo se plante', test: f => f.did.senegaron > 0 },
  { id: 'todosuna', group: 'power', tier: 3, name: 'Todos a una', text: 'Pedile algo a un pueblo de cinco o más y que todos digan que sí', test: f => f.did.pedidotodos > 0 },
  { id: 'firma', group: 'power', tier: 2, name: 'Bajen las armas', text: 'Firmá la paz con un reino que estaba en guerra con el tuyo', test: f => f.did.firma > 0 },

  { id: 'orc', group: 'world', tier: 1, name: 'Suena el tambor', text: 'Poné un orco en el mundo', test: f => f.did.orc > 0 },
  { id: 'elf', group: 'world', tier: 1, name: 'Raíces', text: 'Poné un elfo en el mundo', test: f => f.did.elf > 0 },
  { id: 'dwarf', group: 'world', tier: 1, name: 'Manos a la roca', text: 'Poné un enano en el mundo', test: f => f.did.dwarf > 0 },
  { id: 'alien', group: 'world', tier: 1, name: 'Vienen en paz', text: 'Poné un alien en el mundo', test: f => f.did.alien > 0 },
  { id: 'persona', group: 'world', tier: 1, name: 'El primero', text: 'Poné un aldeano en el mundo', test: f => f.did.persona > 0 },
  { id: 'islita', group: 'world', tier: 1, name: 'Islita propia', text: 'Levantá una isla nueva en medio del agua', test: f => f.did.islita > 0 },
  { id: 'tierra', group: 'world', tier: 1, name: 'Tierra nueva', text: 'Sacá del agua 300 casillas de tierra', goal: 300, test: f => f.did.tierra ?? 0 },
  { id: 'puente', group: 'world', tier: 2, name: 'A pie', text: 'Uní con tierra dos islas que estaban separadas', test: f => f.did.puente > 0 },
  { id: 'lavatierra', group: 'world', tier: 2, name: 'Así nacen las islas', text: 'Echá lava en el mar hasta que asome tierra', test: f => f.did.lavatierra > 0 },
  { id: 'oasis', group: 'world', tier: 2, name: 'Oasis', text: 'Hundí el desierto hasta hacerle una laguna', test: f => f.did.oasis > 0 },
  { id: 'pinceles', group: 'world', tier: 2, name: 'Pintor de mundos', text: 'Pintá cerezos, selva, sabana, desierto y nieve', goal: 5, test: f => LANDS.filter(k => f.did['pinta_' + k] > 0).length },
  { id: 'ajolote', group: 'world', tier: 1, name: 'De vuelta a casa', text: 'Soltaste un ajolote. En libertad casi no quedan', test: f => (f.eth.ajoloteSuelto ?? 0) > 0 },
  { id: 'ajolotecria', group: 'world', tier: 2, name: 'Pegados en las plantas', text: 'Soltá ajolotes en un lago y que nazcan crías de sus huevos', test: f => (f.eth.ajoloteNace ?? 0) > 0 },
  { id: 'ajolotepata', group: 'world', tier: 3, name: 'Como nueva', text: 'Que a un ajolote que soltaste le vuelva a crecer lo que perdió', test: f => (f.eth.ajoloteRecupera ?? 0) > 0 },
  { id: 'olvido', group: 'world', tier: 2, name: 'Nadie se acordó', text: 'Soltá ardillas y que de una semilla que enterraron y se olvidaron nazca un árbol', test: f => (f.eth.ardillaArbolTuyo ?? 0) > 0 },
  { id: 'truco', group: 'world', tier: 1, name: 'Acá no hay nada', text: 'Que una ardilla que soltaste haga como que entierra una semilla para engañar a la que la mira', test: f => (f.eth.ardillaEnganaTuya ?? 0) > 0 },
  { id: 'ronda', group: 'world', tier: 2, name: 'Nadie las invitó', text: 'Soltá hadas, y que de tanto bailar en el mismo claro les salga un círculo entero de hongos', test: f => (f.eth.hadaAnillo ?? 0) > 0 },
  { id: 'cuenco', group: 'world', tier: 3, name: 'Un cuenco de leche', text: 'Que un aldeano les deje comida a las hadas que soltaste y ellas le devuelvan el favor', test: f => (f.eth.hadaPremia ?? 0) > 0 },
  { id: 'agualimpia', group: 'world', tier: 2, name: 'Agua limpia', text: 'Soltá un unicornio y que alguien enfermo o envenenado se cure con el agua que limpió con el cuerno', test: f => (f.eth.unicornioCura ?? 0) > 0 },
  { id: 'falda', group: 'world', tier: 2, name: 'En su falda', text: 'Que un unicornio que soltaste se duerma con la cabeza en la falda de una muchacha', test: f => (f.eth.unicornioFalda ?? 0) > 0 },
  { id: 'unileyenda', group: 'world', tier: 3, name: 'Lo vieron, de verdad', text: 'Soltá un unicornio cerca de un pueblo y que, de tanto verlo y contarlo, se vuelva una leyenda', test: f => (f.eth.unicornioLeyenda ?? 0) > 0 },
  { id: 'guardauni', group: 'world', tier: 2, name: 'A él no', text: 'Que alguien se ponga adelante de un unicornio que soltaste para que no lo maten por el cuerno', test: f => (f.eth.unicornioLoDefienden ?? 0) > 0 },
  { id: 'floresuni', group: 'world', tier: 2, name: 'No se merecía quedar tirado', text: 'Que alguien encuentre muerto a un unicornio y lo entierre', test: f => (f.eth.unicornioEntierro ?? 0) > 0 },
  { id: 'perdonuni', group: 'world', tier: 3, name: 'Le volvió el color', text: 'Que un unicornio vivo perdone a alguien que comió la carne de otro', test: f => (f.eth.unicornioPerdona ?? 0) > 0 },
  { id: 'plantado', group: 'world', tier: 3, name: 'Ni un paso atrás', text: 'Que un aldeano vaya hasta la guarida del dragón que soltaste, se le plante adelante y vuelva para contarlo', test: f => (f.eth.dragonPlantado ?? 0) > 0 },
  { id: 'tributo', group: 'world', tier: 2, name: 'Con la panza llena', text: 'Que un pueblo le deje carne al dragón que soltaste para que no baje, y que se la coma', test: f => (f.eth.dragonOfrenda ?? 0) > 0 },
  { id: 'teniarazon', group: 'world', tier: 2, name: 'Tenía razón', text: 'Que uno que no creía en Pie Grande lo vea con sus propios ojos y le dé la razón al que se lo contó', test: f => (f.eth.pieGrandeTeniaRazon ?? 0) > 0 },
  { id: 'lasespera', group: 'world', tier: 2, name: 'Volvieron', text: 'Que alguien que extrañaba a las hadas que soltaste vuelva al lugar donde las vio y las encuentre', test: f => (f.eth.hadaReencuentro ?? 0) > 0 },
  { id: 'enjambre', group: 'world', tier: 2, name: 'Buscan casa', text: 'Soltá hormigas o abejas y que elijan entre todas dónde hacer su nido', test: f => f.eth.enjambreElige > 0 },
  { id: 'tresreinos', group: 'world', tier: 3, name: 'Tres coronas nuevas', text: 'Fundá 3 reinos en un mismo mundo poniendo gente lejos una de otra', goal: 3, test: f => f.did.reinos ?? 0 },
  { id: 'arca', group: 'world', tier: 2, name: 'El arca', text: 'Soltá con tu mano 25 seres distintos', goal: 25, test: f => f.freed },
  { id: 'noe', group: 'world', tier: 3, name: 'No falta ninguno', text: 'Soltá con tu mano 50 seres distintos', goal: 50, test: f => f.freed },

  { id: 'rompehielos', group: 'secret', tier: 1, name: 'Rompehielos', text: 'Una explosión o un terremoto partió el hielo del mar', test: f => f.eth.hieloRoto > 0 },
  { id: 'majestad', group: 'secret', tier: 2, name: 'Su majestad vuela', text: 'Levantaste por el aire a quien lleva la corona', test: f => f.did.rey > 0 },
  { id: 'elefhielo', group: 'secret', tier: 1, name: 'Patas en el hielo', text: 'Dejaste un elefante en la isla de hielo', test: f => f.did.elefhielo > 0 },
  { id: 'cocopueblo', group: 'secret', tier: 1, name: 'Visita sorpresa', text: 'Soltaste un cocodrilo en el medio de un pueblo', test: f => f.did.cocopueblo > 0 },
  { id: 'piegrande', group: 'secret', tier: 3, name: 'Yo lo vi', text: 'Encontraste y tocaste al Pie Grande que anda suelto por los bosques', test: f => f.did.piegrande > 0 },
  { id: 'otravez', group: 'secret', tier: 1, name: '¿Otra vez vos?', text: 'Levantaste cinco veces al mismo', test: f => f.did.mismo >= 5 },
  { id: 'tortugavuela', group: 'secret', tier: 1, name: 'Tortuga sin escalas', text: 'Un tornado o una explosión tuya hizo volar a una tortuga, que cayó patas arriba', test: f => f.eth.tortugaVuela > 0 },
];
// Los de antes de la v506, que se ganaban solos con el mundo andando. El dueño los sacó: ya no se pueden ganar ni cuentan en el total. Quedan
// acá, con su medalla y su traducción, para que a quien los ganó no se le borren: el menú se los muestra aparte.
export const RETIRED = [
  { id: 'cria', group: 'wild', tier: 1, name: 'Nueva vida', text: 'Que nazca la primera cría de un animal' },
  { id: 'crias', group: 'wild', tier: 2, name: 'Isla llena', text: 'Que nazcan 500 crías en un mismo mundo' },
  { id: 'caceria', group: 'wild', tier: 1, name: 'Ley de la selva', text: 'Que los animales cacen 300 presas en un mismo mundo' },
  { id: 'viejo', group: 'wild', tier: 1, name: 'Una vida entera', text: 'Que un animal llegue a morir de viejo' },
  { id: 'osera', group: 'wild', tier: 1, name: 'Casa propia', text: 'Que un oso termine de cavar su osera' },
  { id: 'nuez', group: 'wild', tier: 2, name: 'El inventor', text: 'Que un mono descubra solo cómo partir una nuez' },
  { id: 'cerdoli', group: 'wild', tier: 2, name: 'Ni cerdo ni jabalí', text: 'Que un jabalí y un cerdo tengan cría: el cerdolí' },
  { id: 'ballenita', group: 'wild', tier: 2, name: 'La más grande', text: 'Que nazca una ballena' },
  { id: 'duelo', group: 'wild', tier: 3, name: 'Duelo en la orilla', text: 'Que un jaguar cace un cocodrilo' },
  { id: 'anio', group: 'wild', tier: 1, name: 'Mundo con historia', text: 'Que un mundo cumpla 3 años' },
  { id: 'cinco', group: 'wild', tier: 3, name: 'Paciencia', text: 'Que un mundo cumpla 15 años' },
  { id: 'cronica', group: 'wild', tier: 2, name: 'Para contarlo', text: 'Que el historial de un mundo junte 30 sucesos grandes' },
  { id: 'todas', group: 'wild', tier: 3, name: 'No falta nadie', text: 'Tener vivas todas las especies después de 3 años' },
  { id: 'mudanza', group: 'wild', tier: 1, name: 'A otra parte', text: 'Que un animal se vaya lejos porque le faltaba comida o agua, y se quede a vivir allá' },
  { id: 'enboca', group: 'wild', tier: 1, name: 'Madre con dientes', text: 'Que un cocodrilo lleve a su cría en la boca hasta el agua' },
  { id: 'panzaarriba', group: 'wild', tier: 2, name: 'Una mano amiga', text: 'Que una tortuga dé vuelta a otra que quedó patas arriba' },
  { id: 'golondrinas', group: 'wild', tier: 2, name: 'Chicas pero bravas', text: 'Que las golondrinas echen a un águila o a un búho' },
  { id: 'carnada', group: 'wild', tier: 2, name: 'La pescadora', text: 'Que una garza descubra sola cómo pescar con carnada' },
  { id: 'topo', group: 'wild', tier: 1, name: 'Nariz de estrella', text: 'Que un topo cace una isoca bajo tierra' },
  { id: 'torito', group: 'wild', tier: 2, name: 'De larva a torito', text: 'Que una isoca termine de crecer y se vuelva un bicho torito' },
  { id: 'libelula', group: 'wild', tier: 1, name: 'Ropa nueva', text: 'Que una libélula joven salga del agua y estrene sus alas' },
  { id: 'tela', group: 'wild', tier: 1, name: 'Cayó en la red', text: 'Que una araña atrape a alguien en su tela' },
  { id: 'colores', group: 'wild', tier: 2, name: 'Duelo de colores', text: 'Que dos camaleones se midan a puro color hasta que uno afloje' },
  { id: 'zorritos', group: 'wild', tier: 2, name: 'Mudanza a upa', text: 'Que una zorra mude a todos sus cachorros a otra madriguera' },
  { id: 'crecida', group: 'wild', tier: 2, name: 'El atajo', text: 'Que un pez pase de un lago a otro por la crecida' },
  { id: 'nadadora', group: 'wild', tier: 1, name: 'Primera zambullida', text: 'Que una nutria chica aprenda a nadar' },
  { id: 'martillo', group: 'wild', tier: 1, name: 'Martillo propio', text: 'Que una nutria marina abra su comida a golpes contra la piedra que guarda' },
  { id: 'cunamar', group: 'wild', tier: 2, name: 'Cuna de panza', text: 'Que nazca una nutria marina' },
  { id: 'balsa', group: 'wild', tier: 1, name: 'Que no nos lleve el mar', text: 'Que dos nutrias marinas duerman juntas entre las algas' },
  { id: 'pradera', group: 'wild', tier: 2, name: 'Jardineras del mar', text: 'Que las nutrias marinas se coman 40 erizos de mar, los que pelan el fondo de algas' },
  { id: 'corriente', group: 'wild', tier: 1, name: 'Adonde lleve el agua', text: 'Que una cría de erizo de mar o de almeja viaje con la corriente y se asiente en el fondo' },
  { id: 'hondo', group: 'wild', tier: 1, name: 'Más abajo, más abajo', text: 'Que una almeja se salve de una nutria marina enterrándose más hondo' },
  { id: 'pulpocangrejo', group: 'wild', tier: 1, name: 'Salto de pulpo', text: 'Que un pulpo salte del agua y atrape un cangrejo en la orilla' },
  { id: 'puertapiedra', group: 'wild', tier: 1, name: 'Puerta de piedra', text: 'Que un pulpo termine de tapar la entrada de su cueva con piedras' },
  { id: 'tinta', group: 'wild', tier: 1, name: 'Se hizo de noche', text: 'Que un pulpo largue su nube de tinta para escaparse' },
  { id: 'invisible', group: 'wild', tier: 2, name: 'Acá no hay nadie', text: 'Que un cazador pase de largo al lado de un pulpo que se puso del color del fondo' },
  { id: 'ochobrazos', group: 'wild', tier: 2, name: 'Ocho brazos para cuidar', text: 'Que nazcan los pulpitos que una madre cuidó sin comer' },
  { id: 'coraje', group: 'wild', tier: 1, name: 'La sed puede más', text: 'Que un animal muerto de sed se anime a tomar agua aunque sepa que ahí hay peligro' },
  { id: 'lombrihoja', group: 'wild', tier: 1, name: 'Jardinera de noche', text: 'Que una lombriz asome de noche y se lleve una hoja a su galería' },
  { id: 'lombricitas', group: 'wild', tier: 2, name: 'Las dos son mamá', text: 'Que dos lombrices se encuentren y las dos queden listas para poner capullos' },
  { id: 'hocico', group: 'wild', tier: 1, name: 'Arado con hocico', text: 'Que un cerdo o un jabalí saque una lombriz revolviendo la tierra' },
  { id: 'rama', group: 'wild', tier: 1, name: 'En puntas de pie', text: 'Que un oso se pare en dos patas y baje una rama para comer la fruta' },
  { id: 'limpieza', group: 'wild', tier: 1, name: 'Limpieza a domicilio', text: 'Que un erizo de mar o un pez loro le saque las algas de encima a un coral' },
  { id: 'colonia', group: 'wild', tier: 2, name: 'Un lugar para siempre', text: 'Que una cría de coral encuentre dónde pegarse y forme su colonia' },
  { id: 'pedazo', group: 'wild', tier: 2, name: 'De una astilla', text: 'Que un pedazo que la tormenta le quebró a un coral forme otra colonia' },
  { id: 'nochecoral', group: 'wild', tier: 2, name: 'La gran noche', text: 'Que los corales larguen sus huevos, una sola noche por año' },
  { id: 'color', group: 'wild', tier: 3, name: 'Vuelve el color', text: 'Que un coral blanqueado por el calor se recupere' },
  { id: 'pichon', group: 'lands', tier: 1, name: 'Nido de piedritas', text: 'Que nazca un pingüino' },
  { id: 'hielo', group: 'lands', tier: 1, name: 'A salvo', text: 'Que una foca se salve subiéndose a un iceberg o a una placa de hielo' },
  { id: 'blanco', group: 'lands', tier: 2, name: 'Ropa de nieve', text: 'Que a un zorro o a un conejo se le ponga todo el pelaje blanco' },
  { id: 'orcas', group: 'lands', tier: 3, name: 'La dueña del mar', text: 'Que una orca cace un tiburón' },
  { id: 'crac', group: 'lands', tier: 1, name: '¡Crac!', text: 'Que un elefante voltee un árbol' },
  { id: 'velorio', group: 'lands', tier: 2, name: 'No se olvidan', text: 'Que un elefante se quede al lado de uno de los suyos que murió' },
  { id: 'escuela', group: 'lands', tier: 2, name: 'La escuelita', text: 'Que una suricata le enseñe a una cría a comer escorpiones' },
  { id: 'pinzas', group: 'lands', tier: 1, name: 'Baile de pinzas', text: 'Que dos escorpiones bailen agarrados hasta el final' },
  { id: 'perezoso', group: 'lands', tier: 2, name: 'Sin apuro', text: 'Que nazca un perezoso' },
  { id: 'boa', group: 'lands', tier: 2, name: 'La rama equivocada', text: 'Que una boa atrape a alguien que se posó en su árbol' },
  { id: 'rugido', group: 'lands', tier: 1, name: 'Se oye hasta la otra punta', text: 'Que un león ruja para avisar dónde vive su manada' },
  { id: 'leoncito', group: 'lands', tier: 2, name: 'Uno más en la manada', text: 'Que nazca un león' },
  { id: 'manadanueva', group: 'lands', tier: 3, name: 'Cambio de rey', text: 'Que un león se quede con una manada que no era suya' },
  { id: 'alcecito', group: 'lands', tier: 2, name: 'Patas largas', text: 'Que nazca un alce' },
  { id: 'planta', group: 'lands', tier: 1, name: 'De acá no me muevo', text: 'Que un alce se plante y canse a los que lo querían cazar' },
  { id: 'cruce', group: 'lands', tier: 1, name: 'La otra costa', text: 'Que una foca, un pingüino o un oso polar cruce nadando entre la costa nevada y la isla de hielo' },
  { id: 'vuelvecasa', group: 'lands', tier: 2, name: 'Nadando a casa', text: 'Que un animal de tierra se vaya nadando de la isla de hielo y llegue a la costa' },
  { id: 'puas', group: 'lands', tier: 1, name: 'No me toques', text: 'Que un erizo pinche a quien se lo quería comer' },
  { id: 'torre', group: 'lands', tier: 2, name: 'La primera piedra', text: 'Que una pareja de termitas funde un termitero nuevo' },
  { id: 'baobab', group: 'lands', tier: 1, name: 'Lluvia de fruta', text: 'Que un elefante sacuda un baobab y se coma lo que cae' },
  { id: 'clan', group: 'lands', tier: 2, name: 'Todas juntas', text: 'Que un grupo de suricatas se mude y estrene madriguera' },
  { id: 'fogata', group: 'people', tier: 1, name: 'Fuego', text: 'Que los aldeanos enciendan su primera fogata' },
  { id: 'techo', group: 'people', tier: 1, name: 'Un techo', text: 'Que los aldeanos levanten su primera choza' },
  { id: 'hijo', group: 'people', tier: 1, name: 'Nacido acá', text: 'Que nazca el primer hijo de un aldeano' },
  { id: 'nieto', group: 'people', tier: 2, name: 'Tres generaciones', text: 'Que nazca un nieto' },
  { id: 'rebano', group: 'people', tier: 1, name: 'Buen pastor', text: 'Que la gente críe 10 animales en sus corrales' },
  { id: 'oficio', group: 'people', tier: 1, name: 'Manos expertas', text: 'Que alguien llegue a ser experto en su oficio' },
  { id: 'suenos', group: 'people', tier: 2, name: 'Sueños cumplidos', text: 'Que los aldeanos vivos hayan cumplido 10 sueños' },
  { id: 'invierno', group: 'people', tier: 2, name: 'Gente de la nieve', text: 'Que un pueblo de 5 personas pase 6 días en la tierra nevada sin que nadie muera de hambre ni de frío' },
  { id: 'cesta', group: 'people', tier: 1, name: 'Manos llenas', text: 'Que alguien se cuelgue su primera cesta' },
  { id: 'cana', group: 'people', tier: 1, name: 'Hilo y palo', text: 'Que alguien tenga su caña de pescar' },
  { id: 'entretodos', group: 'people', tier: 1, name: 'Entre todos', text: 'Que varios vecinos levanten juntos una construcción' },
  { id: 'cuento', group: 'people', tier: 1, name: 'Al calor del fuego', text: 'Que alguien cuente una historia entera junto a la fogata' },
  { id: 'paces', group: 'people', tier: 2, name: 'Borrón y cuenta nueva', text: 'Que dos que se pelearon hagan las paces' },
  { id: 'adios', group: 'people', tier: 1, name: 'El último adiós', text: 'Que la gente despida a uno de los suyos y le haga su tumba' },
  { id: 'lago', group: 'people', tier: 2, name: 'Que vuelvan los peces', text: 'Que alguien deje descansar un lago porque quedan pocos peces' },
  { id: 'noquiero', group: 'people', tier: 1, name: 'Libre albedrío', text: 'Que alguien le diga que no a su líder' },
  { id: 'mascota', group: 'people', tier: 1, name: 'Uno más en la familia', text: 'Que una familia adopte un perro o un gato' },
  { id: 'ladrido', group: 'people', tier: 2, name: 'Buen perro', text: 'Que un perro espante a ladridos a un animal peligroso' },
  { id: 'vasijas', group: 'people', tier: 1, name: 'Barro y fuego', text: 'Que un pueblo cocine sus primeras vasijas' },
  { id: 'veinte', group: 'realm', tier: 1, name: 'Pueblo chico', text: 'Llegar a 20 habitantes' },
  { id: 'sesenta', group: 'realm', tier: 3, name: 'Pueblo grande', text: 'Llegar a 60 habitantes' },
  { id: 'castillo', group: 'realm', tier: 2, name: 'Del campamento al castillo', text: 'Que un pueblo levante su ayuntamiento' },
  { id: 'muralla', group: 'realm', tier: 3, name: 'De piedra', text: 'Que un pueblo termine su muralla de piedra' },
  { id: 'talleres', group: 'realm', tier: 2, name: 'De todo un poco', text: 'Tener molino, herrería, colmenar, taberna y plaza en un mismo pueblo' },
  { id: 'obsidiana', group: 'realm', tier: 2, name: 'Vidrio de fuego', text: 'Que los aldeanos guarden obsidiana, la roca que deja la lava' },
  { id: 'puerto', group: 'realm', tier: 2, name: 'A la mar', text: 'Que un pueblo tenga su primer barco' },
  { id: 'corona', group: 'realm', tier: 2, name: 'Nace un reino', text: 'Que la capital corone a su rey o a su reina' },
  { id: 'heredero', group: 'realm', tier: 3, name: 'Larga vida', text: 'Que la corona pase a quien hereda' },
  { id: 'pueblos', group: 'realm', tier: 2, name: 'Tierra de tres pueblos', text: 'Que vivan 3 pueblos en el mismo mundo, con 5 personas cada uno' },
  { id: 'mina', group: 'realm', tier: 2, name: 'Bajo la montaña', text: 'Que un pueblo termine de abrir su mina de carbón' },
  { id: 'arreglo', group: 'realm', tier: 2, name: 'Como nueva', text: 'Que alguien arregle una construcción en ruinas' },
  { id: 'lampara', group: 'realm', tier: 2, name: 'Luz en las ventanas', text: 'Que un pueblo prenda sus lámparas de aceite' },
  { id: 'ballenero', group: 'realm', tier: 3, name: 'Tres palos', text: 'Que un pueblo muy avanzado construya un barco ballenero' },
  { id: 'alianza', group: 'realm', tier: 2, name: 'Mejor juntos', text: 'Que dos reinos firmen una alianza' },
  { id: 'paz', group: 'realm', tier: 2, name: 'Basta de guerra', text: 'Que dos reinos en guerra firmen la paz' },
  { id: 'coronas', group: 'realm', tier: 3, name: 'Tres coronas', text: 'Que reinen 3 reyes o reinas a la vez en el mismo mundo' },
  { id: 'ladrillo', group: 'realm', tier: 2, name: 'Ladrillo a ladrillo', text: 'Que un pueblo levante una casa de ladrillo' },
  { id: 'escudo', group: 'realm', tier: 1, name: 'A cubierto', text: 'Que un guerrero se haga su escudo' },
  { id: 'guardia', group: 'realm', tier: 1, name: 'Acá no pasás', text: 'Que un guerrero de guardia espante a un animal peligroso' },
  { id: 'hermanos', group: 'realm', tier: 3, name: 'Vienen los nuestros', text: 'Que los guerreros de un pueblo hermano lleguen a defender a otro' },
  { id: 'puntales', group: 'realm', tier: 2, name: 'Otra vez adentro', text: 'Que un pueblo vuelva a abrir una mina que se derrumbó' },
  { id: 'planes', group: 'realm', tier: 1, name: 'Cambio de planes', text: 'Que un pueblo deje una obra que no lo convence' },
  { id: 'cero', group: 'god', tier: 2, name: 'De la nada', text: 'Llegar a 20 habitantes en un mundo que empezó desde cero' },
  { id: 'sana', group: 'god', tier: 3, name: 'La tierra perdona', text: 'Que la tierra radiactiva de una bomba gigante termine de sanar con los días' },
  { id: 'varado', group: 'secret', tier: 1, name: 'Fuera del agua', text: 'Un tiburón, una ballena o una orca quedó fuera del agua' },
  { id: 'actor', group: 'secret', tier: 1, name: 'Gran actuación', text: 'Una pata se hizo la herida y un zorro le creyó' },
  { id: 'panal', group: 'secret', tier: 1, name: 'No se toca', text: 'Las abejas mataron a quien molestó su panal' },
  { id: 'nadar', group: 'secret', tier: 2, name: 'Mal día para nadar', text: 'Un tiburón cazó a un animal de tierra' },
  { id: 'cueva', group: 'secret', tier: 1, name: 'Esta cueva es mía', text: 'Dos osos se desafiaron por la misma cueva' },
  { id: 'muerta', group: 'secret', tier: 1, name: 'La mejor actriz', text: 'Una culebra se hizo la muerta y el cazador le creyó' },
  { id: 'piedrita', group: 'secret', tier: 1, name: 'Ladrón de piedritas', text: 'Un pingüino le robó una piedra del nido al vecino' },
  { id: 'pisada', group: 'secret', tier: 1, name: 'Mirá dónde pisás', text: 'Alguien pisó un escorpión y se llevó un pinchazo' },
  { id: 'soga', group: 'secret', tier: 2, name: 'La que se escapó', text: 'Una ballena arponeada cortó la soga y se fue' },
  { id: 'cena', group: 'secret', tier: 1, name: 'Cena para uno', text: 'Una araña se comió al macho que la vino a ver' },
  { id: 'espuma', group: 'secret', tier: 1, name: 'Perfume raro', text: 'Un erizo probó un sabor nuevo y se untó las púas con espuma' },
  { id: 'arrebato', group: 'secret', tier: 1, name: '¡Era mía!', text: 'Un macho de nutria marina le sacó la comida de las manos a una hembra' },
  { id: 'lentos', group: 'secret', tier: 1, name: 'Guerra en cámara lenta', text: 'Dos corales se pelearon por el lugar a puro tentáculo' },
];
const BY_ID = Object.fromEntries([...LIST, ...RETIRED].map(a => [a.id, a]));

// ---- lo ganado ----
const KEY = 'simuladorbox.logros';
// got: { id: { at, world, day } }; best: la mejor cuenta de los que llevan número; did: lo que hizo quien juega; freed: qué soltó.
export const state = { got: {}, best: {}, did: {}, freed: [] };
const plain = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(o) {                                                      // suma, nunca saca: puede haber otra pestaña abierta con lo suyo
  if (!plain(o)) return;
  for (const [id, g] of Object.entries(plain(o.got) ? o.got : {})) if (BY_ID[id] && plain(g)) state.got[id] ??= { at: String(g.at ?? ''), world: String(g.world ?? ''), day: +g.day || 1 };
  for (const k of ['best', 'did']) for (const [id, n] of Object.entries(plain(o[k]) ? o[k] : {})) if (Number.isFinite(n)) state[k][id] = Math.max(state[k][id] ?? 0, n);
  if (Array.isArray(o.freed)) state.freed = [...new Set([...state.freed, ...o.freed.filter(k => typeof k === 'string')])];
}
const read = () => { try { merge(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch {} };
let dirty = false;
export function flush() {
  if (!dirty) return;
  read(); dirty = false;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
read();

export const has = id => !!state.got[id];
export const total = LIST.length;
export const count = () => LIST.filter(a => has(a.id)).length;
export const old = () => RETIRED.filter(a => has(a.id));                    // los de antes que ganó
export const progress = a => Math.min(a.goal ?? 1, Math.floor(state.best[a.id] ?? 0));
// Lo que hace quien juega, contado desde main.js y world/deeds.js: 'tortuga', 'alza_' + especie, 'echa_' + elemento, 'pinta_' + bioma...
export const off = { on: false };                                         // on: en una pelea no se gana nada (world/arena.js)
export function did(what, n = 1) { if (n > 0 && !off.on) { state.did[what] = (state.did[what] ?? 0) + n; dirty = true; } }
// Lo que no se suma sino que se alcanza (cuántos a la vez): queda el más alto.
export function didMax(what, n) { if (n > (state.did[what] ?? 0) && !off.on) { state.did[what] = n; dirty = true; } }
// Lo mismo, para lo que no se suma: guarda la vez que más.
export function most(what, n) { if (!off.on && n > (state.did[what] ?? 0)) { state.did[what] = n; dirty = true; } }
export function freed(id) { if (!off.on && !state.freed.includes(id)) { state.freed.push(id); dirty = true; } }

// Una cuenta nueva: guarda la mejor y dice si con esto se gana.
export function win(a, value, world, day) {
  if (a.goal && value > (state.best[a.id] ?? 0)) { state.best[a.id] = value; dirty = true; }
  if (!(a.goal ? value >= a.goal : value)) return false;
  state.got[a.id] = { at: new Date().toISOString(), world, day }; dirty = true;
  return true;
}
