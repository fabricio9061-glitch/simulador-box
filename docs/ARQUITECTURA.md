# Cómo está hecho

JavaScript puro con módulos ES. No hay dependencias, compilación ni pruebas unitarias. `index.html` tiene la interfaz y los estilos; `src/main.js` arranca, corre el bucle y atiende la entrada. Casi todos los archivos empiezan con un comentario que explica qué hacen y por qué: leelo antes de cambiarlos, y dejá uno en los nuevos.

## Carpetas

| Carpeta | Qué tiene |
|---|---|
| `src/core/` | ECS, reloj, azar con semilla, guardado, mundos, opciones |
| `src/data/` | `species.js` (animales grandes) y `foodweb.js` (quién come a quién) y `prey-age.js` (qué presas come solo de chicas) |
| `src/entities/` | Crear seres e inventarios |
| `src/world/` | Las reglas del mundo: terreno, agua, clima, plantas, fuego, casas, pueblo, y la vida de cada especie chica |
| `src/ai/` | Mentes: sentidos, memoria, decisiones, relaciones, conductas. En `jobs/`, cómo se hace cada tarea |
| `src/systems/` | Lo que corre para todos: hambre, edad, movimiento, crías, muerte |
| `src/render/` | Todo el dibujo |
| `src/audio/` | Música, voces y sonidos, hechos con código |
| `src/ui/` | Herramientas, menú e íconos (`icons-land.js`: los de Terreno y Ver, hechos con los dibujos del mapa; `icons-nature.js`: nidos y flores; `icons-town.js`: los edificios de verdad a la mitad; `icons.js`: los chicos) |
| `herramientas/` | Pruebas automáticas, y el dibujo del ícono (`icono/`) |
| `escritorio/` | El programa de Windows (Electron) y cómo se arma |

La simulación no toca el canvas. Solo dibujan `render/`, `ui/` y `main.js`.

## Ideas centrales

- **Tiempo:** 10 ticks por segundo a x1; un día son 3600 ticks (6 minutos). El año dura 8 días (24 hasta la v470) y no hay estaciones: solo cuenta para la edad y la época de cría. La fecha se escribe con `dateText`, `dayText` y `ageText` de `calendar.js`; adentro, los días se cuentan corridos desde el 1. Las partidas de antes se pasan al abrirlas (`core/year-change.js`, con `yearDays` en el guardado): **si una criatura chica nueva guarda un momento o un año en que crió, agregalo ahí solo si existía antes de la v471.** **Trampa:** en una criatura que vive años, la preñez, la crianza y las puestas van en `YEAR`, no en días; si no, la cría se hace grande antes de dejar a la madre. Todo sale de `core/time.js` y `core/calendar.js` (`YEAR`, `YEAR_DAYS`, `HOUR`, `phaseOf`, `hourOf`): no escribas 8, 24, 3600 ni 150 a mano, `revisar.mjs` lo marca como error. Una época de cría se compara con `PD[n]` (n va en sextos de la tanda) y no con un día suelto, que en un año más corto no llega nunca. Lo que dura una acción del cuerpo va en pasos y no depende del calendario.
- **Ritmo** (`core/pace.js`, v460): cada cuadro simula hasta `plan.ms` y después descansa o dibuja según el plan. x1, x3 y x10 dibujan siempre (`room()` dice cuánto mundo entra en el cuadro según lo que costó dibujar); «Máx» (`MAX_SPEED`) casi no dibuja. Nunca junta ni saltea pasos. `pace.real` es la velocidad de verdad de los últimos segundos.
- **Seguir con la cámara** (`render/follow.js`, v500): `followStep` de `main.js` corre justo antes de dibujar y sigue a `chase.who`, que no depende de lo elegido (`selected` o `thing`): desde la v553 se puede cerrar la ficha o mirar la de otro sin soltarlo, y `showChaser` muestra el cartelito `#chaser`. Lo que cambie de mundo tiene que llamar a `chase.stop()`: los números de las entidades se repiten. Lo que mueva la cámara por su cuenta tiene que llamar antes a `unfollow()`; el zoom no hace falta. `mover()` dice a quién se puede seguir.
- **El paso repartido** (`core/slices.js`, v489): a x1, x3 y x10 cada paso se hace en pedazos: uno por cuadro, o los que entren en `room` si va atrasado. `worldStep()` de `main.js` es un generador y cada `yield` es un lugar donde puede quedar a medias; `aiSystem`, `critterSystem` y el de los insectos tienen además su versión cortada en `.parts`. Desde `yield LAST` (justo antes de `movementSystem`) va todo junto. Con un tornado o algo en la mano, y a «Máx», el paso va entero. `core/budget.js` dice si el cuadro ya viene cargado (`late(ms)`): lo que se puede pintar un cuadro después, espera.
- **Las posturas tienen tiempo contado** (`render/pose.js`, v495): volver a pintar el cuerpo de un animal es lo más caro del dibujo. `holdPose` decide si le toca este cuadro y `posed` guarda la postura: de lejos unas 8 por segundo, a media distancia 15, de cerca 24, y nunca más de unos 3 ms por cuadro entre todos. Lo que se mueve en la pantalla (la posición) sigue siendo de cada cuadro. Un cuerpo nuevo que se pinte por cuadro tiene que pasar por ahí. `effort.strain` (`core/budget.js`) dice de 0 a 1 cuán apurada está la máquina.
- **El dibujo por relevos** (`render/relay.js`, v515): si el aparato no llega a 60, el mundo se dibuja en pedazos a lo largo de 2 a 4 cuadros. Si ni así llega a 60, `relay.most` sube de a uno hasta 8; a x10 con el mundo atrasado, hasta 6 (v587). `worldParts()` de `main.js`, `entityParts` y `critterParts` son generadores, y cada `yield` es un lugar donde el dibujo puede quedar a medias. Mientras tanto `gpu.over()` muestra de nuevo el último, con cada ser corrido hasta donde está ahora: `owns()` (`pointed.js`) le dice al pincel de quién es cada tramo y `whereNow()` contesta dónde está. Lo del aire, el clima, el fuego y la noche (`paintOver`) se hace en todos los cuadros. **Con la cámara en movimiento** (v517) cada dibujo se arma con una cámara propia, que no se mueve (`camWith`), y un margen hacia donde va la de verdad (`Eye.pad`); `gpu.look()` corre o agranda la lista entera al mostrarla y `gpu.covers()` dice si llena la pantalla (si no, ese cuadro va entero). Esa cámara cae en un punto justo de la pantalla: sin eso, todo salta de a un punto al cambiar de dibujo. Dentro de `worldParts`, `cam`, `vw` y `vh` son los del dibujo; en `paintOver`, los de la pantalla. Va entero con algo en la mano, la tierra temblando, sin placa o si algo falla. **Trampas:** entre un `yield` y el siguiente el mundo avanza, así que no des por hecho que un ser sigue existiendo; un dibujo nuevo que se mueva tiene que llamar a `owns()` o irá a saltitos; y el corrimiento se corta para abajo (`trunc`) para que nadie retroceda un punto cuando llega el dibujo nuevo. **Otra trampa (v533):** el último dibujo se sigue mostrando mientras se arma el que viene, y usa las mismas texturas. Si un lienzo cambia y pasa a mostrar otro pedazo del mapa, el dibujo viejo lo muestra corrido: así se despegaba la espuma de la orilla. A un lienzo así (que sigue a la cámara) ponele `gpuTwo = true`: `gpu.js` le da dos texturas que se turnan. Los que son siempre del mismo lugar no lo necesitan. `?entero` lo apaga, para comparar; `herramientas/relevos.cjs` mide si se ve igual.
- **La forma de los seres** (`world/being.js`, v585): todos los animales chicos e insectos son de una misma clase por dentro (`Being`), y las mentes y el andar de los grandes y la gente, de otras dos (`Brain`, `Mover`). Con cientos de formas distintas, leerles cualquier campo tardaba unas 50 veces más: era la mitad de lo que costaba cada paso. Una criatura nueva se crea con `being({ k, x, y... })`; para copiarla, `plain(c)` y no `{ ...c }`; nunca `delete`, siempre `= undefined`. Un campo que usan pocas especies va en `RARE`. `node herramientas/formas.mjs` avisa qué falta anotar: corrélo al agregar una especie o muchos campos. Su vida (`vh`, `vf`, `ve`, `vw`, `age`, `agemax`, `fam`) está en la criatura, y sus componentes `Health`, `Needs`, `Age` y `Family` son vistas de esos campos (`critter-mind.js`).
- **La grilla también tiene sus campos anotados** (`world/grid.js`, v585): con más de 128 agregados de a uno, V8 la guardaba como una tabla. `grid.critters` es un `get` de la clase; hasta que `bindCritters` la ata al mundo, contesta la lista suelta de la partida que se está abriendo. **Trampa:** `grid._cw` no dice si ya está atada (`main.js` lo pone antes), lo dice `_tied`.
- **Trampa al medir velocidad:** comparar dos corridas sueltas engaña, porque la nube varía mucho, y un error que deja afuera a los animales parece una mejora. Primero `herramientas/igual.cjs` tiene que decir «igual»; después, `herramientas/a-la-par.cjs` corre las dos versiones turnándose y da la diferencia.
- **El suelo y los icebergs se pintan de a pocas filas** (`ground.js` e `icebergs.js`, v504): `painting` es un generador, cada `yield` es un lugar donde puede quedar por la mitad, y el dibujo se copia entero al final. `repaint` tiene un solo pedazo en marcha (`job`); si cambia el mapa, `syncGround` lo deja y vuelve a anotar sus casillas. `paint(...)` sigue haciendo todo de una vez (al abrir la isla y con el pincel).
- **Un lienzo que cambia seguido y va a la placa se arma con números** (v509): un lienzo 2D de más de unos 128 puntos de lado lo pinta el navegador con la placa, y copiarlo al juego la hace esperar. El perfil de la nube no lo muestra. El pasto (`grass.js`) y el agua escriben en una lista de puntos y la dejan en `gpuRaw`; el lienzo se llena solo si dibuja el 2D.
- **Los dibujos sueltos van en la memoria común** (v510): con la placa prendida, `spy` (`gpu.js`) hace que todo lienzo 2D que no está en la página se cree con `willReadFrequently`. Así copiarlo al atlas no espera a la placa. No hace falta pedirlo en cada dibujo.
- **La capa de carteles (`#top2d`) se borra solo si se pintó algo** (v509, `clearTop` y `restTop` en `main.js`), y tras un segundo vacía se esconde. Lo sabe por `gpuV`: si le pintás con algo que `spy` (`gpu.js`) no vigila, no se entera.
- **Las partes del dibujo en la medición** (`meter.part` en `paintWorld`, v509): cada llamada cierra la parte que termina ahí. Fuera de la medición no hacen nada. Un dibujo nuevo cae en la parte donde lo pongas.
- **`plantedNear` guarda `plant: true` en árboles, tocones y troncos** (v504): es lo que más hay en la lista de dibujo y se pregunta primero. Las huellas de árboles y matas de `solid.js` se comparten entre todos y están congeladas: no les escribas nada.
- **El agua que se mueve va en un hilo aparte** (`render/water-worker.js`, v499): `water.js` le manda el mapa cuando cambia la orilla y le pide un cuadro de olas por vez; la cuenta está en `water-motion.js`, que no puede tocar nada de la página. Sin hilo se hace en el juego, de a pedazos.
- **Las capas de lejos se retocan, no se rehacen** (v535): `farLayer` (`grass.js`) recorre el mapa de a pedazos de 8x8 casillas, todo en 2,5 segundos, y repinta el pedazo donde `farSeen` cambió. `farTrees` (`plants-far.js`) mira el mapa de a 12 filas, compara con lo pintado y retoca alrededor de cada cambio; mientras `farTodo()` diga que falta, hay que seguir llamándola con `more`. Los retoques van con `putImageData` para que a la placa se copie solo ese pedazo: con `drawImage` se copia el mapa entero. Algo nuevo que se vea en esas capas tiene que cambiar el número de `farSeen` o la imagen del árbol, o no se va a actualizar.
- **Trampa: lo que se guarda para volver a usar tiene que poder achicarse** (v561): la imagen de las olas (`begin`, `render/water-motion.js`) solo crecía, y después de ver el mapa entero mandaba 5,6 MB por vez a la placa. El procesador casi no lo nota: hay que contar los bytes de `texSubImage2D`.
- **Trampa: la basura por punto** (v561): en lo que corre para cada punto de un dibujo (`put`, `hull`) no crees listas ni funciones; `put` (`render/rig-kit.js`) va corta para que el navegador la meta adentro de quien la llama.
- **Lo plantado no se ordena en cada cuadro** (`plantedNear` en `render/entity-render.js`, v495): árboles, arbustos, muros, cultivos y demás cosas quietas se juntan y ordenan cada 200 ms o al mover la vista, y se intercalan con lo que se mueve.
- **ECS** (`core/ecs.js`): la entidad es un número y los componentes son datos (`Position`, `Needs`, `Health`, `Species`...).
- **`grid`** guarda lo que es del mapa: pasto, árboles, lagos, fuego, madrigueras.
- **Animales grandes y aldeanos:** `ai/utility.js` puntúa las ganas y elige una tarea; las tareas están en `ai/jobs/`.
- **Criaturas chicas** (aves, peces, monos, jaguar, cocodrilo, tiburón, insectos): son entidades con el componente `Critter`, y `grid.critters` es una vista de ellas. Deciden con `ai/critter-brain.js`, y su vida está en `world/critters.js` y en el archivo de cada una (`caimans.js`, `herons.js`, `whales.js`, `tortoises.js`...).
- **Nombres internos:** `caiman` es el cocodrilo; `pfish`, los peces, con su especie en `sp` (`FISH_ID` en `foodweb.js`).

### Dónde está cada parte de la mente

| Tema | Archivo |
|---|---|
| Carácter, sentidos, memoria | `ai/mind.js`, `ai/smell.js` |
| Planes, mapa mental, pensamiento en primera persona | `ai/inner.js` |
| Aprender de lo vivido / de otros | `ai/learning.js` / `ai/social.js` |
| Mudarse por hambre o sed (`o.lean`, `o.mv`) | `ai/moving.js` |
| El pato sin comida: moscas y otras aguas (`d.nada`, `d.bare`, `d.trip`) | `world/duck-food.js` |
| Pareja, rivales, jerarquía | `ai/relations.js`, `ai/rank.js`, `ai/herd.js` |
| Gustos y dieta de cada uno | `ai/diet.js` |
| Comida chica de zorro, gato y oso: bichos, hormigueros, pesca y pasto (`NabBug`, `OpenAnts`, `PawFish`, `BearGraze`) | `ai/small-fare.js` (v505). Al pescar, el oso entra al agua bajita con `wade` y `Mover.stroke`: `dryOff` lo saca siempre al terminar |
| Qué bichos toma cada especie | `data/bug-menu.js`, sacado de `foodweb.js` |
| Estrés, heridas, enfermedad, vejez | `ai/vitality.js` |
| Conductas propias de especies grandes | `ai/ethology.js`, `ai/jobs/ethology-jobs.js` |
| Conductas propias de las chicas | `ai/critter-ethology.js`, `ai/wild-ethology.js` |
| Qué come de las plantas cada animal grande (bayas, fruta caída, fruta de la rama, hojas) | `ai/forage.js` (v478): `PLANT_FOOD` es la única tabla. `fruitFor` elige la mata o el árbol, `pickings` dice qué hay para él ahí y `biteFruit` lo descuenta. Las tareas son `EatBerries` (`ai/jobs/animal-jobs.js`) y `Browse` (hojas; `leafBy` en `ai/ethology.js`). Un animal nuevo que coma fruta se agrega solo en esa tabla y en `data/foodweb.js` |
| Arrimarse a la comida antes de morder | `ai/reach.js` (animales grandes y aldeanos), `world/bite.js` (criaturas chicas y comida al nido) |
| La mosca con la lluvia y el agua (y qué flota para los peces) | `world/fly-water.js` |
| La larva de mosca, en la carne y en el agua | `world/maggots.js` |
| El escarabajo que caza larvas y huevos de mosca | `world/beetles.js` |
| Las arañas, sus telas y lo que queda pegado | `world/spiders.js`, `render/spiders.js` |
| La libélula y su cría | `world/dragonflies.js` |
| Hormigas y abejas sin nido, buscando casa | `world/swarms.js` |
| Los camaleones: el color del suelo donde están, la lengua, los duelos, los huevos | `world/chameleons.js` (`coverOf` dice sobre qué está y `toneFor` su ánimo: el color sale de los dos; `at` es la mata o el árbol donde está; los pozos con huevos, en `critterState.chamNests`) y `render/chameleon-body.js`. Trepado, se ordena con los árboles aunque tenga altura (`sortedCritter`): si no, la mata lo tapa |
| El erizo africano: la bola, la espuma, la ronda, las crías en fila | `world/hedgehog.js` (`balled`: está hecho una bola; las púas son su entrada en `DEFENSE`, y lo poco que le hace el veneno, en `TOUGH`, los dos en `ai/fight.js`) y `render/hedgehog-body.js` |
| El topo de nariz estrellada: galerías, montoncitos, nadar, crías | `world/star-mole.js` (`deep`: está bajo tierra, así que ni se lo ve ni se lo caza ni choca con nada; `stroke`: nada porque quiere, `flood.js` no lo lleva a la orilla; `hills`: sus montoncitos, de a tres números) y `render/mole-body.js` |
| La isoca y el bicho torito, bajo tierra | `world/toritos.js` |
| Qué madrigueras molestan, quién quiere taparlas y cómo lo hacen | `world/den-trouble.js` (`harm` en cada madriguera u osera, `brain.hole`, `village.holeParty`), `ai/jobs/fill-jobs.js` (FillDen). La boca tapada es `grid.filled` |
| Qué estorba en el pueblo (matas, árboles y madrigueras) y qué opina cada uno | `world/in-the-way.js` (`wayOf`: campo, casa o sendero; `village.bothers`; `brain.bother`; `nag` en cada madriguera, que suma `den-trouble.js`). Lo saca `Uproot` (`ai/jobs/villager-jobs.js`) o FillDen. Lo que frena una obra sigue en `clearing.js`. Para probarlo: `herramientas/armar-estorbos.mjs`, con comida en el almacén (con `lowFood` 2 nadie despeja) |
| Defender la comida, esperar las sobras | `ai/spoils.js` |
| El genio: enojo, miedo, rencor y costumbre; la madre que defiende a su cría, el jabalí bravo, los duelos entre machos | `ai/temper.js` (v347). `brain.ire` es lo que siente ahora y por quién (no se guarda en la partida); `brain.folk`, lo que recuerda de cada persona o animal. Los grandes lo resuelven con las tareas `Threaten`, `Charge` y `LeadAway`; las criaturas chicas, con `c.wrath` en `temperStep`. Cuánto le importa la cría a cada especie y cuánto le molesta que se le arrimen está en `TEMPER` |
| Plantarse, ayudar al atacado y los guardias contra cualquier animal | `ai/stand.js` (v347), tarea `Stand`. `attackers` junta a todos los que atacan a una persona o al ganado; una especie nueva entra sola. `Defend` (`villager-jobs.js`) sigue para lobos y osos que rondan y para la guerra |
| Pegar de cerca (soldados, vecinos, guerra, furia, embestidas, la madre que defiende) | `world/melee.js` (v435). `engage` arrima hasta tocar y reparte lugares, `blowNow` tira el golpe y avisa el tick en que llega (`'hit'` o `'miss'`), `jolt` sacude al que lo recibe, `squareUp` pone frente a frente a dos que se pelean a piñas. Una pelea nueva usa esto: nunca bajar la vida por estar «cerca». El que le pega a un animal tiene que llamar a `handled` (`ai/temper.js`), que es donde el animal decide si pelea o se va |
| Tirar la lanza de caza | `world/spear.js` (v435): `toss`, `tossLands`, `pickUp`. Las lanzas en el aire o clavadas están en `grid.spears` |
| Gente de otro reino que ataca la aldea | `world/invaders.js` (v411). `invaders` dice quién es atacante: en guerra, el enemigo que entra al pueblo; en paz, solo el que le pegó a alguien (`struckBy`, desde `blow` y el saqueo). `guardScore` son las ganas del guardia (tarea `Defend`), `repelScore` las de los vecinos (tarea `Repel`) y `alarm` el grito. Una forma nueva de atacar a personas tiene que llamar a `struckBy` |
| La guardia de noche y la ronda por la frontera | `world/watch.js` (v437), tarea `Watch`. `turnOf` elige el turno (queda en `brain.watch`), `beatOf` parte el borde de `grid.terr` en tramos, `look` es lo que ve y `shy` lo que decide el animal. `spotted` marca al que no se quiso ir: `hostilesNear` e `invaders` lo cuentan aunque esté lejos del centro. **Trampa:** el horario de dormir de una persona no es `clock.isNight` sino `offHours`; el guardia dormido no defiende hasta que lo despiertan (`roused`). La antorcha y su luz: `render/torch.js` |
| La torre de vigía | `world/lookout.js` (v591), tarea `Lookout`. `wantsTower` es cuándo la pide el pueblo (hubo un susto, `village.threatUntil`), `lookoutScore` quién tiene ganas de subir, `inSight` lo que ve, `threatens` si hace falta avisar y `cry` a quién le llega. El que está arriba lleva `brain.inside` y `job.up` (0 a 1, cuánto subió); lo dibuja `drawLookout` en `entity-render.js`. Los números de `BUILD` se guardan en las partidas: 17 torre, 18 puente, 19 mercado, 20 secadero |
| El cocodrilo que arrastra su presa al agua, o sale a buscarla | `world/croc-haul.js`. Un cuerpo que alguien arrastra anota su lugar anterior en `car.pull`, y así `entity-render.js` lo mueve parejo |
| Parto y primeros días | `world/nursery.js` (v519): la osa polar y la jaguar buscan dónde parir (`cradle`), se quedan con las recién nacidas (`mothering`, `STAY`) y salen a cazar solo con hambre. En los animales grandes, `ai/ethology.js`: `hidingYoung` (la que se esconde), `NestBuild` (la chancha pare en su nido) y `FetchKid` (la madre vuelve por el recién nacido que quedó atrás). El tamaño de una cría, viva o muerta: `data/kid-size.js`; el cuerpo lo lleva en `Carcass.small`. **Trampa:** `Carcass.kid` ya existe y es el número de la presa (`ai/larder.js`): usarlo como tamaño cuelga el dibujo |
| La cría con su madre | `world/croc-kids.js` (cocodrilitos: `act` es lo que hace, `reachOf` cuánto se aleja) y `ai/tag-along.js` (`tagAlong`: caminar por la huella de la madre, a su paso; jaguar, oso polar y cocodrilito de mudanza, cuando ya caminan). Los animales grandes, con `Follow`. **Trampas:** no le des a una cría un lugar fijo respecto de la madre, porque se mueven como una sola pieza; `look` es mirar con atención, no miedo (eso es `afraid`); y en el jaguar `hx`, `hy` es su casa, no el rumbo |
| Oler y desenterrar nidos | `ai/jobs/dig-nest.js` |
| Cuánto carga cada aldeano | `world/basket.js`: cambia `Inventory.cap` (8 o 16). Una tarea nueva mira `inv.cap`, nunca un 8 escrito a mano |
| El parto que se ve | `world/birth.js` (v548; tabla `BIRTH`: cuánto empuja, cuánto tarda en salir cada una, si pare parada o echada): `laborTick` corre desde `systems/reproduction.js` y va haciendo nacer de a una (`Pregnancy.lab`); la cría lleva `Brain.nb` y la madre `Brain.fresh`. Las tareas (`Labor`, `AfterBirth`, `Newborn`, `InArms`, `Attend`) están en `ai/jobs/birth-jobs.js`. **Las criaturas chicas** van en `world/critter-birth.js`: `labor(madre, paso, cuántas)` la pone de parto, `onBirth(especie, one, end)` dice cómo nace una, y `c.lab` / `c.nb` son listas de números para que se guarden solas. El dibujo, en `render/birth-art.js`: la que sale va detrás de su madre. **Trampa:** `birth.js`, `birth-jobs.js` y `critter-birth.js` se importan siempre sin `?v=`: guardan listas y con dos direcciones habría dos copias. **Una especie nueva que para:** su fila en la tabla y listo |
| Salir del huevo | `world/hatching.js` (v556; tabla `K`: cuánto hasta la primera rajadura, dando la vuelta, saliendo y secándose). Las criaturas: donde nacen se envuelven en `hatch(c, tick, k)`, que les pone `c.egg`; mientras dura, `hatchStep` reemplaza su paso. La que cuida la nidada espera con `m.tend`, y `onTended(especie, fn)` dice qué hace después. Las gallinas y serpientes son entidades: `Egg.pip` (se raja) y después `Brain.nb.egg`. Una especie nueva que ponga huevos va en `K`, en `EGG` (`render/hatch-art.js`) y lleva `egg` en `world/being.js` (ya está) |
| Nacer, los más chicos | `world/tiny-birth.js` (v560; tabla `K`: huevo cerrado, saliendo, descansando y separación entre hermanos). Se envuelve al nuevo en `hatchTiny(c, tick, k)`, que le pone `c.em`; `tinyStep` reemplaza su paso (en `insects.js`, `critters.js` y `pond-life.js`). `fromSea` hace salir del agua al cangrejo y `cloud` muestra las larvas que se van. Arañas, libélulas, lombrices, isocas y corales ya tenían su propio nacimiento; hormigas, abejas y termitas nacen adentro del nido y salen por la puerta |
| Ir al almacén a buscar el hacha o el pico | `ai/jobs/tool-trip.js` (v456): `goForTool` decide y sale (`job.phase === 'tool'`), `toolStep` llega y agarra. Un trabajo nuevo con hacha o pico usa estas dos: `takeTool` (`world/workshops.js`) no mira dónde está la persona, así que solo se llama cuando ya está en el almacén. `village.toolWear` guarda el desgaste de las devueltas |
| Quiénes viven en un nido, panal, madriguera o cueva | `world/dwellers.js` (v457): solo cuenta, y devuelve lo mismo para todos. La sección la arma `livesSec`, en `main.js`. Un refugio nuevo se suma ahí. Los nidos de aves y pingüinos se tocan y se marcan en `render/nest-pick.js`. |
| Aldeanos | `ai/human-mind.js`, `ai/bedtime.js` (el sueño: `bedtime` corre al final de `think` y pone por debajo de `Rest` lo que puede esperar; una tarea nueva que no pueda esperar va en su lista `URGENT`), `ai/jobs/villager-jobs.js`, `world/tasks.js`, `world/together.js` (lo que hacen entre todos) |

### Dónde está cada parte del dibujo

| Tema | Archivo |
|---|---|
| Suelo, arena, sierra, paredones de cuevas, ladera del volcán, tierra arada y manto de nieve | `ground.js` (`syncGround` rehace solo lo que cambió; `snowAll` pinta la nieve entera al abrir la isla y `snowCanvas`, de a franjas, lo que cambia después; `syncFields` mira en cada cuadro qué campos cambiaron y repinta esas casillas) |
| Árboles, matas, brotes, tocones y quemados | `plants.js` (de lejos, la misma lámina a la mitad: `plants-far.js`) |
| Hormigueros, madrigueras, oseras, nidos, caminos, piedras y minerales | `diggings.js` (la forma de cada uno; `gather` los junta), `ground.js` (los pinta; `syncDigs` mira qué cambió), `nests.js` (las briznas de los nidos de pasto) |
| Los que se queman | `burning.js` (llamas, humo, chamuscado); cuánto y hasta cuándo, `world/sear.js` (`singe`: `sear` y `aflame` en `Health`, en la criatura o en el cadáver). Un peligro nuevo que queme llama a `singe` |
| Huevos de búho, águila y buitre: quién empolla y a quién le llevan comida | `world/brood.js` (`o.eggs`, `o.sit`); los pone y los hace nacer `raptorDay` en `critter-life.js` |
| Nidos de búho, águila, buitre, garza y golondrina | `bird-nests.js` (capa de atrás y de adelante; lo llama `critters.js`) |
| Lo que vive o se posa en un árbol, entre sus hojas | `in-trees.js`: `treeGuests` arma un grupo por árbol en la lista de `drawEntities` y `drawGuests` lo dibuja justo después de él. Si otra copa de más adelante lo taparía, va entre las hojas de esa. Una especie nueva que trepe o se pose se suma en `IN_TREE` (`critters.js`) y en `BODY`. Lo que queda en `hosted` no se vuelve a dibujar en la capa del aire. De lejos sigue todo como antes |
| Qué árbol tiene ramas y dónde se acomoda cada uno | `world/boughs.js` (v455): `branchy`, `strong` (aguanta a uno pesado), `boaBough`, `reachOf` y `perchFit`. La boa es una entidad, no un `critter`: `boasUp` (`entity-render.js`) se la pasa a `treeGuests`, que la ordena entre su rama y las hojas de adelante. El que no tiene copa atrás va con el árbol más cercano (`nearOne`) |
| **Que nada se encime con nada** (v328) | `world/drawn-room.js` (qué casillas tapa cada construcción: si agregás una, poné su medida en `BOX`), `world/no-overlap.js` (corre lo que quedó mal y, con `overlaps`, lo cuenta), `render/apart.js` (aparta el dibujo de las plantas bajas de lo macizo que tengan al lado) |
| Que nada crezca sobre la roca | `world/bare-rock.js` (pasto y flores), `world/trees.js` (árboles y matas) |
| Que árboles, matas y piedras no se encimen | `world/plant-room.js` (corre la mata), `plantable` en `world/trees.js` (lo que se planta) |
| `src/world/beds.js` | Los nidos y refugios del suelo que no son madriguera (gorila, jabalina, erizo, cangrejo, escorpión): dónde está cada uno, de quién es y si se lo toca (v566). La ficha sale de `pileCard` y `lairCard` en `main.js`; uno nuevo se suma en `bedsOf` y ya no lo tapa ninguna planta |
| `src/world/crab-hole.js` | El agua en la cueva del cangrejo (v571): cuánta entra (`intake`: olas, marea, lluvia y chorro de Divinidad), cuándo se derrumba y qué hace cada uno (`tendHole`, `higher`). El dibujo lee `flood` y `dmg` del cangrejo a través de `p.o` en `diggings.js`; el agua de cada ola en la orilla sigue siendo solo dibujo (`floodHole`) |
| `src/world/on-den.js` | Qué casillas ocupa el dibujo de cada casa cavada (hormiguero, termitero, madriguera, osera) y de cada nido con huevos. Las plantas preguntan `onDen` y los caminos `onDig` (v514). Desde la v568 cuenta la forma entera (`shapeOf`): los árboles preguntan `treeOnDen`, las matas `bushOnDen`, las piedras `oreOnDen`, y el que va a cavar, `denRoom`. Un refugio nuevo en el suelo va ahí. **Trampa:** lo usa `trees.js`, así que ni él ni `beds.js` pueden importar nada de `src/ai/` (se arma un círculo y el juego no abre) |
| `src/world/flower-room.js` | Que los girasoles y las demás flores no queden encimados (v320); los girasoles, en `sunflowers.js`: dónde entran, cómo se siembran y que no pisen el dibujo de una casa (v322) |
| Frutales, matas útiles, girasoles y algodón sembrados | `plants.js` (árboles), `herbs.js` (matas e hileras), con lo que cuelga según `world/harvest.js` |
| Flores, pasto, trigo | `flowers.js`, `grass.js`, `wheat.js` (lo pinta) y `farms.js` (lo ordena con quienes caminan) |
| Agua: mar, orilla, olas, lagos y barro | `water.js` (`syncWater` rehace solo lo que cambió; `shoreAt` da la orilla a los demás) |
| Forma de la sierra y del volcán (sin pintar) | `mountain.js`, `coneShape` de `volcano.js` |
| Cráter y borde amarillo del volcán, lava, boca de las cuevas, orden y destello de las piedras | `volcano.js`, `lava.js`, `caves.js`, `ores.js` |
| Cuerpo físico y luz de los animales | `body.js` (se mueve), `flesh.js` (lo pinta), `pixel-light.js`, `rig-kit.js` |
| Animales de lejos, íconos y retrato de la ficha | `beastFrame` de `beasts.js` (los grandes), `portrait.js` (los chicos), `bug-portraits.js` (insectos y krill) |
| Mamíferos y otros grandes | `beasts.js`, `bodies.js`, `primate.js` |
| Aves, agua, playa, insectos | `avian.js`, `rig-heron.js`, `young.js` (pichones), `feathers.js` (alas), `from-above.js` (peces, tiburón, tortuga marina y ballena nadando, desde arriba; cómo giran: `world/steer.js`), `fish.js` (peces de costado), `swimmers.js`, `rig-water.js`, `whale.js`, `shore-bodies.js` (rana y cangrejo), `sea-turtle.js` y `tortoise-body.js` (con el caparazón de `carapace.js`), `insects.js` y `bug-frames.js` |
| Aldeanos | `rig-human.js` (`humanRig` el que se mueve, `humanFrame` quieto, `humanFar` de lejos) |
| Lo que le pasa a alguien, sobre la cabeza (enfermo, nervioso, en crisis, dormido) | `status-icons.js` (`statesOf` decide cuáles; se juntan con `pushStates` y se dibujan al final con `drawStates`) |
| Espantapájaros | `scarecrow.js` |
| Construcciones: materiales y piezas | `build-kit.js` |
| Casas, talleres, molino y ayuntamiento | `houses.js`, `flags.js` |
| Campamento, fogones, carreta, pozo, plaza, muelles, barcos, acopio, memorial | `yard.js` |
| Iglú, depósito en la nieve, troncos del mar, bote de cuero y soga de la foca | `ice-camp.js` |
| Olla de la grasa, soga y arpón, bote del ballenero | `whaling-art.js` |
| Cercas, puertas, empalizadas y murallas | `walls.js` |
| Territorio y fronteras | `borders.js` |
| Luz, reflejos y noche | `shaders.js`, `weather.js` |
| Quién pinta: la placa de video o el lienzo 2D | `gpu.js` (se elige en `setGpu` de `main.js`) |

### Por qué un animal se muere de hambre con comida al lado (v458)

- **Medilo antes de tocar nada:** `node herramientas/medir-fauna.mjs CARPETA SEMILLA DIAS salida.json otter,pig` anota cada muerte con su hambre, su sed y su energía, cada tarea de las especies elegidas (cuánto duró y qué quería hacer) y, en `low`, qué hace a cada rato el que tiene hambre. Unos 40 segundos por día simulado con tres a la vez. Dos corridas iguales no dan lo mismo: comparalas con cuidado.
- **Casi siempre son dos ganas que se turnan.** En `ai/utility.js`: el rendido duerme hasta 0,35 de energía (salvo que lo corran), y con hambre o sed por debajo de 0,35 la tarea de comer o tomar que ya empezó gana 0,3 (`VITAL`). En los aldeanos sin nada que comer (`famished`), `foodHunt` guarda las ganas de buscar comida antes de que el duelo, la gripe o el líder las bajen, y el que cayó rendido duerme hasta 0,35: con el corte en 0,12 se levantaba y volvía a caer cada dos casillas hasta morirse (v507).
- **Trampa: todas las ganas en 0.** Antes ganaba la primera tarea de la lista (`Follow`), que terminaba y volvía a empezar en cada paso: una suricata pasó así 564 pasos quieta hasta morirse. Ahora, sin ganas de nada, `Wander`. Si ponés en 0 las ganas de alguien, dejale siempre alguna.
- **Las criaturas chicas también se miden así:** con `octopus,anteater,eagle` (o la que sea) al final, `medir-fauna.mjs` guarda en `crit` qué hace cada una cada 200 pasos y en `critMuertes` cómo estaba al morir. Mirando la fila de una sola se ve enseguida si da vueltas en el mismo lugar.
- **Trampa: `place` (`world/sea-swim.js`) prueba 40 lugares de toda la costa** y se queda con los que caen a menos de `r`: con un `r` corto casi nunca hay ninguno, devuelve nada y el animal se queda quieto. Así se morían de hambre los pulpos. Para algo cerca, `placeNear`, que prueba alrededor. Las nutrias marinas siguen usando `place` con 8 a 14 casillas: falta mirarlas.
- **El mapa propio del oso hormiguero** es `o.nests` (de a cuatro números: x, y, cuándo estuvo, y si lo encontró casi vacío); lo aprende de la madre arriba del lomo. Lo que se le escapó al pulpo va en `o.shun` (de a dos: quién y hasta cuándo). Van como listas de números porque es lo único que `packCritters` guarda.
- **Trampa: la suma de una despensa no es comida.** Medio trébol y media raíz suman 1, pero `EatLarder` solo come cosas enteras: los conejos entraban y salían hasta morirse. Mirar la cosa que más queda, no el total.
- **Trampa: el olor dura días.** `usedTo` (`ai/smell.js`) hace que no vuelva a dar la alarma por el mismo olor si no es más fuerte.
- **Trampa: el mar es un solo lago** en `grid.lakes`. Marcar un lago como vacío marcaba todo el mar; la nutria usa `M.bare`, por lugar.

### Cómo se planea un pueblo

- `world/townplan.js` decide todos los lugares. `landField` mide la distancia **caminando** desde el centro, sin cruzar agua ni roca; de ahí salen los puntajes de `chooseSite` (edificios), `chooseField` y `growField` (campos), los caminos (`streetSystem`) y el territorio (`claimLand`). Para cambiar dónde va algo se toca ese puntaje, no cada sistema.
- `grid.street`: 2 es camino, 1 es el costado. No se guarda; se rehace con `village.streets`.
- **En qué orden crece un pueblo** (v454): campamento, casas y campo sembrado; recién cuando `village.rooted` es verdadero (`settleDown`, en `housing.js`) se planean corral, muelle, cuartel, talleres y frutales. Una obra nueva que gaste madera tiene que mirarlo, o les saca la de las casas.
- **El trigo de los primeros días** (v454): tarda 8 días en madurar, así que lo que decide si pasan hambre es cuánto siembran en los primeros tres. `village.sowGap` es lo que falta para cuatro casillas sembradas por persona (tres hasta la v523) y sube las ganas de `Farm`; `village.hoeWood` es la madera que las obras dejan para la primera azada; `gleanSpot` busca pasto alto donde juntar semillas. `Farm`, `Forage`, `Chop` y `Build` siguen con lo de al lado (`another`) en vez de volver al pueblo por cada casilla, mata, árbol o tabla: caminar es casi todo el tiempo que gastan.
- **Las reservas quedan a nombre de quien las tomó** (v454): `planReserved`, `farmReserved`, `bushReserved` y las demás guardan quién va a cada lugar. Si esa persona muere o la echan sin cerrar su trabajo, el lugar queda trabado para siempre: así una casa no se terminaba nunca. `freeReserved` (`systems/ai.js`) las suelta cada 600 ticks; una reserva nueva hay que sumarla ahí.
- **Si un pueblo siembra y el campo sigue vacío** (v454), no faltan semillas: algo se come los brotes. `nibbleCrop` (`farm.js`) junta el daño por casilla y a 1 la vuelve tierra arada; el brote rebrota de a `HEAL` por día. Con 48 saltamontes cerca se perdían 8 casillas por día y el pueblo se moría de hambre recién al día 25: una medición de 12 días no lo muestra.
- **Alguien que muere de hambre con el almacén lleno** (v454) suele ser dos ganas que se turnan: salía a comer, a mitad de camino le ganaba `Rest`, volvía a la cama y empezaba de nuevo. `Rest` ya no pisa a `EatStored` con hambre menor a 0,15. Si aparece otro caso, mirar la lista de tareas de esa persona, no la comida del pueblo.
- **De la espiga al almacén** (v525): `reach` y `tieUp` (`villager-jobs.js`) dejan cargar tres casillas de trigo más que la bolsa, y desde 10 se ve la gavilla (`sheaf`, en `rig-human.js`). `village.toReap` es lo maduro que espera y suma granjeros y guerreros. `village.bare` quiere decir que casi no hay nada sembrado: el que tiene la tarea de granjero trabaja la tierra hasta con 0,35 de hambre. Sin eso, `Forage` le ganaba siempre a `Farm` y el pueblo pobre no salía nunca de juntar fruta a 50 casillas.
- **Adónde va un pueblo que se muda** (v525): `chooseSite` (`settlers.js`) cuenta también los lugares a los que ya van otros (`trek.to` y `evac.to`), y `onTheWay` (`safe-place.js`) elige otro si alguien se instaló ahí primero.
- **Ratones amontonados** (v525): `throng` (`reproduction.js`) mira cuántos grandes hay alrededor, con cueva o sin ella. El freno por cueva solo no alcanza, porque los que no tienen cueva criaban sin límite.
- Trampa: `chooseSite` y `chooseField` restan por los árboles y matas que haya (`dirty`, de `clearing.js`). Sin eso elegían el medio del bosque y pasaban los primeros días despejando.
- Trampa: para una persona, tener un animal peligroso cerca no alcanza para correr: `scaredOf` (`shelter.js`) mira qué está haciendo. Antes un oso comiendo a 9 casillas tenía encerrado a medio pueblo todo el día.
- Para medir si crecen: `node herramientas/medir-aldeas.mjs CARPETA SEMILLA DIAS 8,6,4 salida.json`. Un solo cambio puede arreglar una isla y romper otra: probá las tres y los 26 días.
- `world/town.js` busca la muralla más corta (corte mínimo, en cuadras de 4 casillas) que deja adentro lo que hay y lo que falta. El agua no cuesta, la muralla ya hecha cuesta la mitad. Después `tidy` deja un solo contorno (v286): la roca grande queda afuera y hace de muro, salvo que el pueblo la rodee casi entera (entonces queda adentro, sin muralla propia); tapa entradas angostas y rincones, y saca lo que no está unido al centro. Entre dos pueblos del mismo reino que se tocan no hay tramo (`kin`, `realmMates`). `village.wallMask` guarda lo de adentro. Lo que no es del trazado nuevo se desarma en el momento y el material vuelve al almacén. Si cambia la forma de trazar, subí `RULE`: las partidas viejas se vuelven a trazar solas.
- **Quién la levanta y cuándo** (v520): `village.fortify` es 1 si falta muralla y 2 si además hubo guerra o ataque hace poco (`Build` pesa más y también ayudan los soldados). `village.wantStone` hace juntar 30 de piedra con la empalizada ya cerrada: la de piedra no arranca con menos de 20, y con la reserva común de 16 no arrancaba nunca. Lo que tapa un tramo (un árbol, un tocón) no cuenta como obra trabada en `clutterIn`: la muralla sigue por el tramo de al lado. `mendWall` mira cada dos días si quedó un paso abierto (un lago que bajó) y tapa solo ese pedazo.
- Trampa: la muralla tiene que contar también los edificios **en obra** (`buildingsOf`), o pasa por encima de uno que todavía no se levantó.
- `world/gates.js` (`openWays`) corre al trazar la muralla y una vez por día: si desde el centro hay tierra (60 casillas o más) o un pueblo del reino al que no se llega, pone un portón donde menos muralla hay que cruzar. Trampa: dos murallas pegadas necesitan un portón en cada una, enfrentados.
- `world/realm.js` es el reino: `foundRealm` hace de un pueblo un reino aparte (los que pone quien juega y los que se rebelan) y `joinRealm` lo suma a otro (los que se fundan en buenos términos, ver `settlers.js`, y los rendidos). `village.realm` es el id de la capital, `rankIn` dice si alguien es rey, gobernador o líder, y `appoint` y `heirOf` eligen quién sigue. La diplomacia y las guerras son entre capitales (`capitalsOf`); `tieRealms` copia el resultado a los demás pueblos.
- `world/revolt.js` son las rebeliones: `loyaltyGoal` junta los motivos, `wantsOut` es la opinión de cada uno, `secede` separa el pueblo y `settle` cierra la guerra. `v.brokeFrom` es el reino del que se fue mientras dura esa guerra. Para que haya más o menos rebeliones se tocan los pesos de `loyaltyGoal`.
- `world/claims.js` dice de quién es cada casilla (`grid.claim`: el territorio, 4 casillas más y 3 alrededor de cada mojón de `village.mines`), cuánto respeta cada uno lo ajeno (`respect`, `daring`) y qué pasa si lo ven (`claimSystem`, `offend`). El reclamo es `ai/jobs/claim-jobs.js` (Expel) y el mojón se dibuja en `render/landmarks.js`. `world/royal-needs.js` es la decisión diaria del rey: `wants` dice cuánto hace falta, `decide` puntúa comerciar, fundar o pelear, y `settleWars` cierra la guerra. Para que haya más o menos conflictos se tocan `daring` y los puntajes de `decide`.
- La fauna ajena también pasa por `claims.js`: `trackAbroad` se llama en cada paso de una tarea que persigue a un animal (`HuntGame`, `Tame`) porque la presa se mueve, y `goAbroad` en las de lugar fijo (`FishShore`, `FishBoat`). `pickPrey`, `shoreSpot`, `seaSpot` y `wildCowNear` reciben cuánto respeta esa persona lo ajeno (`bar`). Una tarea nueva que saque animales tiene que hacer lo mismo, y parar mientras `job.abroad.held`.
- `world/encroach.js` es construir del otro lado de la frontera: `landHunger` son las ganas de quien manda (umbral 0,55), `landSite` elige el lugar (a 5 casillas de lo propio como mucho) y `village.grabs` anota las obras sin terminar. `claimLand` no le da tierra a ninguna obra (v333): `buildingsOf` devuelve también los planos, sin entidad, y ahí se saltean; terminada la casa, sí, y se rehace la frontera (`standing` en `kingdoms.js` avisa que algo se terminó). `territorySystem` anota en `grid.fieldsLost` los campos sembrados que cambian de reino y `claims.js` ofende al que los pierde. Para que pase más o menos se tocan los pesos de `landHunger`.
- **Corrales** (v382): `world/pen-shape.js` hace las formas (`penShapes`), busca una que entre (`fitPen`), pone la puerta (`penGate`) y redondea los de partidas viejas (`roundPens`, al cargar y antes de la frontera). El anillo tiene que cerrarse por los lados, nunca solo en diagonal, y cada casilla tener dos vecinas: si no, se escapan los animales o el dibujo queda con nudos. `world/pen-yard.js` es el lugar donde no crecen árboles (lo mira `hidesHome`). `claimLand` le da al pueblo más cercano el corral cerrado y el camino hasta él.
- Trampa: `detectPens` tomaba por otro corral el campo de afuera si lo cerraban el mar o la roca. De los dos lados de una puerta vale solo el más chico.
- **Lo hecho da tierra** (v392): `grid.maker` guarda qué pueblo hizo lo que hay en cada casilla (su número más uno; 0, no se sabe). Lo ponen `zoneFarm` y `finishPlan`, y `claimLand` le da a ese pueblo la casilla y 2 más alrededor; los edificios, muelles, minas y frutales los saca de sus propias listas. Una obra nueva que ocupe el suelo tiene que pasar por ahí. `territorySystem` anota en `grid.landLost` la tierra ajena que cambió de reino por algo hecho, y `claims.js` (`loseLand`) ofende al que la pierde. Los campos que un líder manda hacer del otro lado (`startField`, en `encroach.js`) no dan nada hasta tener arada más de la mitad.
- **Cuándo se rehace la frontera** (v413): `territorySystem` mira cada 10 ticks si cambió `placed` (qué construcciones hay y dónde). Trampa: `claimLand` lee los edificios de `grid._cw`; al cargar hay que ponerlo antes de la primera cuenta, y volver a contar al final, porque `clearRoofs` y `noOverlap` pueden correr un edificio.
- Trampa: `grid.farmList` tiene los campos de todos los pueblos. Para contar o trabajar los de uno hay que usar `fieldOwner` (`farm.js`), no `grid.terr`: un campo puede estar en suelo de otro.
- Trampa: en guerra, el roce de frontera y los robos no bajan la opinión; si no, dos vecinos no firman nunca la paz.
- **Las rutas de comercio en el mapa** (v593): `world/routes.js` arma una ruta por cada par de pueblos con cambios (`village.deals`) o con alguien viajando, y busca el camino de verdad (`findPath`, `seaRoute`), uno por vez, recordado dos días. `render/trade-routes.js` lo dibuja: de cerca en el suelo, de lejos por encima de los árboles (en `worldParts`, `above`). Se prende con `settings.routes`.
- **Las fichas «Pueblos» y «Oficios»** (v586): `world/census.js` solo lee. `townLook` junta un pueblo (gente, días de comida, camas, enfermos) y `lacks` dice qué le falta con las mismas cuentas que usan ellos (`demand` de `build.js`, `plan.woodGap`, `toTill`, `toSow`); algo nuevo que un pueblo pueda necesitar se suma ahí. `jobsOf` pone a cada persona en un solo grupo (`GROUPS`); una tarea nueva de `TASKS` lleva su renglón. `ui/town-card.js` arma la ficha y se abre con `thing = { k: 'towns' }`, `{ k: 'town', id }` o `{ k: 'jobs', id }`. `setPanel({ full: true })` hace que una ficha salga entera en el celular.
- **La ficha «Reinos»** (v378): `realmTies` (`world/ties.js`) solo lee y junta, para un reino, el estado, los motivos y los tratos con cada uno de los demás; `ui/realm-card.js` arma la ficha y se abre con `thing = { k: 'realm', id }`. Un trato o un motivo nuevo de la diplomacia se suma en `tie`. Se guardan dos cosas para ella: `relations[id].past` (cambios de estado, en `setState`) y `village.deals` (cambios de caravanas, en `closeDeal`). `relations[b].taken` de a es lo que b sacó en la tierra de a.
- **El comercio** va en tres archivos: `world/market.js` dice cuánto vale cada cosa para cada pueblo y arma el trato (`pack`, `bargain`) sin tocar nada; `world/trade.js` decide una vez por día si alguien sale, adónde y cómo, y mueve las cosas (`closeDeal`); `ai/jobs/trade-jobs.js` es el viaje, y el que atiende (`Haggle`). **Trampa:** hasta la v589 se llamaba `Attend`, igual que la tarea de acompañar un parto, y como todas van a una sola lista (`JOBS`, en `systems/ai.js`) la del parto la tapaba: nadie atendía a los comerciantes. `revisar.mjs` ahora avisa si dos tareas tienen el mismo nombre. Todo el viaje vive en `Brain.trade`, con sus pasos en `phase`, y se guarda con la partida; `village.caravan` es solo el aviso. Mientras dura, el barco lleva `Boat.out` con el que lo usa: no se lo presta, no se derriba su muelle. Si el comerciante muere, el barco queda a la deriva y vuelve al medio día (`upkeep`); si el barco desaparece con él arriba, `wreck` lo deja nadando y sin la carga.
  - **Para probarlo:** `herramientas/comercio/`. `puerto.js` y `pueblo-de-hielo.js` preparan una partida, `seguir.mjs` anota cada paso, `capturas.mjs` saca fotos y `percances.mjs` rompe un viaje a propósito (muere el comerciante, se pierde el barco, el pueblo de destino o el muelle).
  - **Trampa:** una tarea nueva de la gente que mande a alguien a su casa o a su pueblo hace que el que está de viaje vaya y venga sin llegar nunca. Mientras viaja solo puede hacer lo de `ROAD` (`trade-jobs.js`), y `world/on-road.js` dice si está de viaje y qué pueblo tiene más cerca.
  - **Trampa:** la carga del comerciante está en `Brain.trade.bag` y `got`, no en su `Inventory`. Lo que cuente cosas de la gente tiene que mirar ahí también.
- **Lo que construye quien juega** (v532): `townToBuild` (`main.js`) dice para qué pueblo es (el elegido o el más cercano a la cámara) y `placeWork` pone la obra. En Modo Dios, `buildNow` (`world/raise-works.js`) la termina ahí mismo sin esperar al próximo paso; `raiseWorks` es lo que pasa una obra terminada a edificio, y también lo usa `housing.js`. `crowded` mira que el dibujo no quede encimado. `grid.byHand` (`world/by-hand.js`, se guarda) son las casillas puestas a mano: `planWalls` y `encroachSystem` no las tocan. Derribar un edificio en Modo Dios es `takeDown` (`world/take-down.js`, v538): solo al apoyar, no al arrastrar.
- **Cancelar una obra** (v408, `world/give-up.js`): `worksOf` junta las obras del pueblo (cada campo, edificio y corral; no las murallas ni lo que se hace en tierra ajena), `village.works` guarda cuándo se adelantó cada una por última vez, y `dislike` es lo que opina cada adulto. Para que cancelen más o menos se tocan `NO`, `IDLE` y los pesos de `dislike`. Los lugares descartados quedan 12 días en `village.shunned`: todo lo que elija dónde construir tiene que mirar `shunned` (`world/shunned.js`).
- Trampa: al mudar un pueblo (`settleAt`, `radiation.js`) hay que vaciar todo lo que guarda lugares de la aldea vieja (`fields`, `wallMask`, `wallTiles`...). `fields` quedaba y seguían agrandando un campo a 30 casillas.
- `world/settlers.js` son los que se van a fundar otro pueblo. `brain.leave` guarda las ganas de cada adulto (`w`, 0 a 1) y sus motivos; `leaveGoal` los junta, `party` arma el grupo, `chooseSite` elige el lugar y `settle` lo funda cuando llega el primero. El viaje es `village.trek` y lo caminan con la tarea `Settle` (`ai/jobs/settle-jobs.js`). Para que se vayan más o menos seguido se tocan los pesos de `leaveGoal` y `DECIDED`. Como mucho 10 pueblos en el mapa por esta vía. Reemplaza a las colonias viejas, que mudaban a la gente de golpe. Dos viajes a la vez: `chooseSite` esquiva también el destino de los que están en camino, y `settle` vuelve a mirar al llegar si otro pueblo quedó a menos de 24 casillas (v507).
- **Trampa: el pueblo 0 no siempre es el que lleva la lista.** `village` de `main.js` es la raíz (los demás están en `village.rivals`); cuando se queda sin gente la toma otro, con su propio número. En las tareas usá `ctx.root`, no `ctx.byId[0]`, y contá la gente con `countFolk()`.
- Trampa: `lavaNear` y `eruptingNear` devuelven una casilla o **-1**, que en un `if` cuenta como sí: hay que comparar con `>= 0`.
- **La ficha es una sola** (v336). `main.js` arma `{ img, title, sub, tags, act, tiles, secs, body }` y `setPanel` de `ui/card.js` la dibuja. Cuadros: `livingTiles` para un ser vivo, `res(ícono, nombre, valor, color, número, qué significa)` para una cosa. Secciones: `sec(clave, nombre, resumen, html)`; `body` pasa a ser «Qué es». El retrato de árboles, matas, cuevas y mojones sale de su propio dibujo (`ui/card-pics.js`). Ya no existe `withBars`: una rama vieja que lo use tiene que pasar a `withTiles` con `res`.
- **Lo de adentro de cada sección** (v342) se arma con las piezas de `ui/card-bits.js`. Las secciones que comparten todos los seres vivos están una sola vez en `main.js`: `moodSec`, `thinkSec`, `foodSec`, `sensesSec`, `poles`. Los estados, en `stateTags`: uno nuevo se suma ahí, con su dibujo de `status-icons.js`.
- Trampa: las fichas se redibujan solas, y un `click` se pierde si el botón cambia entre apretar y soltar. Los botones `data-dip` se atienden al soltar, buscando qué hay debajo del dedo.
- `render/borders.js` pinta la frontera: de lejos, un solo lienzo sobre los árboles; de cerca, por trozos de 12 casillas. Solo se rehace si cambia `grid.terrVersion`.

### Biomas (v309)

- `biomeAt` (`world/biomes.js`) da el bioma por altura y humedad. Los especiales los pone después `classify` (`terrain.js`): los que trae la isla salen de `map.groves` (manchas elegidas en `placeGroves`) y los del pincel, de `map.painted` (un número de bioma por casilla; 0 es ninguno). Los dos se guardan; una partida vieja no los tiene y queda igual.
- Un bioma nuevo va **al final** de `BIOMES`. Trampa: por eso el índice ya no dice la altura. No compares con `>= B.hills`; solo vale `>= FIRST_LAND`. Para "donde hay bosque", `isWood`.
- Para sumar uno hay que darle valor en cada tabla por bioma (`grep -rn "B.cherry" src` las muestra todas): si falta en `COST` o en `bear-den.js` la cuenta da `NaN`.

### El bioma de cada especie (`world/habitat.js`, v372)

- La tabla `LIVES` dice dónde vive cada una: los suyos y donde también vive bien. **Una especie nueva va ahí**: sin renglón, todo le da igual. Las del mar y la costa nevada no están: tienen su propia lógica.
- `rate` da `home`, `ok`, `far` o `bad` (la nieve, para la que no es de ahí). `bornAt` elige dónde aparece; `lakesFor`, en qué laguna.
- El que está en `far` o `bad` junta `astray` (en el Brain o en la criatura); al llegar a 1 se va: `o.mv` con `bio` puesto (`goingHome`). Sin `bio` es la mudanza por hambre de `ai/moving.js`. El curioso bien comido se queda (`o.likes`).
- El camino es un mapa de distancias por especie (`wayField`, guardado un día en `grid._ways`) y `trail` baja por él: no hace falta `findPath` de punta a punta. Está hecho para caminar; las que vuelan usan `nearestHome`.
- Quien elige un lugar para comer, beber, dormir o pasear resta `dislike`. **Trampa:** sin eso salen de la nieve y vuelven a entrar por el primer pasto que ven. Si agregás una tarea que busca lugar, restalo también.
- Para medirlo: `grid.eth` cuenta `vuelve_<especie>` y `llega_<especie>`.
- **El calor y el frío de cada cuerpo** (`world/body-heat.js`, v461). `degreesAt` da los grados de una casilla y `bodyHeatSystem`, cada 40 ticks y antes de `vitalsSystem`, lleva `o.cal` (−1 helado, 0 a gusto, 1 ahogado de calor; en el Brain o en la criatura) hacia lo que ese lugar le hace a su especie. `o.hab` son los grados que se acostumbró. `longing` lo junta con el hambre y el carácter, y eso llena `astray`; `suits` dice si se puede quedar a vivir. **Una especie nueva de sangre caliente va en `EASE`**: sin renglón no siente nada. Tiene que dar 0 en sus propios biomas. Los reptiles siguen en `cold-blood.js` y los insectos en `bug-cold.js`.
- `homesick` (`habitat.js`) lo resta el que pasea: no se mete donde la pasaría peor y, si está lejos, lo tira el lado de su casa. **Medido** a 10 días sin gente en 2026, 11 y 777: el alce pasaba fuera de la nieve 44, 43 y 48 % del tiempo; ahora 17, 27 y 17 %. Salía a pasear, a dormir y huyendo, no por falta de comida: en la nieve come ramitas y líquenes.

### Los animales de la selva (v364)

- `world/jungle-birds.js` (loro y tucán), `world/sloths.js` y `world/piranhas.js`. Los tres se llaman desde `critters.js` (paso, día, susto, ficha, soltar).
- El hueco del nido es `holeOf(grid, árbol)`: `c.home` es la casilla del árbol. Se elige con `covered`, que cuenta las copas de adelante: si el tronco no se ve, el hueco quedaría dibujado sobre las hojas de otro árbol. Lo pinta `hollow` en `bird-nests.js`; el que está adentro (`c.sit` o `s: 'nest'`) se dibuja solo como cabeza.
- La piraña es un `pfish` con `sp: 5` (`PIRANHA`). Al agregar una especie de pez hay que alargar `FISH_SP` (y `SEA_MIX` si es de mar) en `pond-life.js`, `FISH_ID` y `FOODWEB`, `TOPS` (`from-above.js`), `FISHES` (`fish.js`), y los nombres en `diet.js` y `learning.js`. El largo sale solo de `FISH_SP`. El último de `TOPS` y `FISHES` es el macho del pez loro (`lookOf`): una especie nueva va antes o cambia `LORO_M`.
- **Las costumbres de cada pez** (nido, capullo, inflarse, enterrarse, cambiar de sexo) están en `world/fish-ways.js`. El nido es del macho y se guarda en él: `bx`, `by` (dónde), `bq` (cuánto está hecho), `gd` (hasta cuándo lo cuida). Las puestas, en `critterState.roe[lago]`: `n` son huevos de verdad, uno por cada pez que puede nacer.
- **Cuántos peces entran:** `roomOf` y `layAt` (`pond-life.js`). En un lago todas las especies comparten el tope (`fishCap`) y cuentan también los alevines y los huevos ya puestos; antes cada hembra calculaba sola y el lago terminaba con el doble. En el mar cada especie tiene su parte (`SEA_MIX`) y del mar abierto llega solo lo que falta.
- La cría del perezoso no se dibuja aparte: la madre la lleva en `c._kid`.

### El clima y la tierra nevada (`world/climate.js` y `world/frost.js`, v368)

- No hay `grid.season`. `grid.weather` es `'rain'` o `'clear'`, y `grid.hot` marca un día de calor. Las crías usan `phaseOf(tick)` (0 a 3), un almanaque que no se ve.
- El frío depende del **lugar**: `coldAt(grid, x, y)` y `coldFor(w, grid, e)`. Nieva donde `snowingAt`: hay lluvia y la casilla es de `B.frost`.
- `lookOf(bio)` dice cómo se ve una planta: 3 en la nieve, 0 en el cerezal (en flor), 1 en lo demás. Todo lo que se dibuja con nieve (techos, cuevas, piedras, tocones) mira su propia casilla, no algo global.
- El manto es `snowCanvas` (`ground.js`): pinta solo `B.frost`, y devuelve `null` si la isla no tiene. Al abrir una isla lo pinta entero `snowAll`, que solo mira la parte nevada (v400).
- `B.snow` es otra cosa: la cumbre nevada de la montaña, que no se puede pisar.
- `hearth.js` calcula la leña y la comida que necesita un pueblo; la leña solo cuenta para las casas que están en la nieve.
- Las partidas de antes traen animales en `'hib'`, `hibernating` o de viaje: cada sistema los despierta en su primer paso. No borres esas líneas.
- `reachSea` (v370) estira la nieve hasta el mar en las islas nuevas, sin pinos en las dos casillas de la orilla.
- **El fondo de la costa** (`world/sea-bed.js`, v464): `seaBed(grid)` da el agua bajita, la arena y qué tan buena es para las algas (la misma cuenta que las dibuja, así el que duerme entre algas duerme donde se ven); `seaPath` da el camino más corto rodeando la tierra (`pool`: qué agua se comunica con cuál). Lo usan `shellfish.js` (erizos y almejas; sus crías a la deriva son `critterState.larvae`) y `sea-otters.js`. **Trampa:** `swimLine` mira cada 0,6 casillas y deja cortar esquinas: un animal que vive pegado a la orilla termina en tierra. `swimTo` de las nutrias marinas usa `clear`, que mira cada 0,2 y deja lugar para el cuerpo.
- **Cuánto se hunde quien camina por el agua** (`render/wade.js`, v567): `wadeRows` junta la orilla dibujada (`depthAt`) y la crecida (`brookDepth`, con el mismo cauce de `brook.js`). Es solo dibujo. En una casilla de agua, el que no nada está sobre un muelle, un bote o hielo: no se hunde. Los grandes lo guardan en `WADE` (`entity-render.js`) y las criaturas en `c._wade`; `sear.sink` hace que `putRig` corte y apague solo. Un animal chico nuevo necesita su número en `FLOAT` y, si anda por tierra, estar en `WALKS`.
- **El cangrejo en el agua** (`dip` en `world/shore-life.js`, v539): `wadeIn` lo mete a una casilla de la arena mojada y `dipStep` lo saca por donde entró. `critterSwim` (`flood.js`) lo deja quieto solo en ese estado; si lo asustan pasa a `home` y sale nadando. La nutria marina elige con `findFood` (`sea-otters.js`): primero erizos, almejas y cangrejos en el agua, y solo con hambre y sin nada de eso, un lenguado. Lo que se escapa va por `grab`.
- **Pulpos** (`world/octopus.js`, v475): las cuevas están en `critterState.octoDens` (`dig`, `st` piedras, `mid` restos, `eggs`) y las crías a la deriva en `octoLarvae`; cada pulpo guarda su cueva en `o.den`. La tinta va en `grid.inks` y no se guarda. `world/sea-swim.js` tiene el nado por el fondo (`clear`, `swimTo`, `place`) que comparten con la nutria marina. Trampa: el que llega nadando trae envión (`sv`) y `coast` lo sigue moviendo; al meterlo en un lugar fijo hay que ponerlo en 0 (`tuck`, v488). Otra: no uses `lost` como dato suelto en una criatura, `packCritters` lo toma por un objeto. Lo investigado: animaldiversity.org/accounts/Octopus_vulgaris y en.wikipedia.org/wiki/Common_octopus.
- **Corales** (`world/corals.js`, v467): criaturas `k:'coral'` que no se mueven, con sus estados (`sun`, `feed`, `spar`, `clean`, `spawn`…) elegidos por `decide`. Piensan cada 20 pasos; la cría (`s:'drift'`) nada en todos. `coralsNear(grid, x, y, d)` busca por casilla y es lo que hay que usar desde afuera (peces que se esconden: `reefHides`; mordiscos: `reefBite`; erizos: `urchinClean`). Los esqueletos están en `critterState.coralBones`. **Trampas:** la lista por casilla se rehace cada 100 pasos, así que quien ponga o saque un coral desde `corals.js` llama a `fresh(grid)`; la noche de huevos sale de `calendar.js` (`spawnNight`), no de un número de día; y el que viene con la isla lleva `first: 1`, porque si no cuenta como nacido ahí.
- **La costa fría** (`world/cold-shore.js`, v370): `coldShore(grid)` dice qué orilla de mar toca la nieve (`land`), lo de atrás (`back`) y a cuántas casillas está cada agua (`far`). La usan `seals.js`, `penguins.js` y `polar-bears.js`, que se llaman desde `critters.js`. Si la orilla con nieve es poca, cuenta la que está a 7 casillas o menos.
- La colonia es `critterState.penguinHome` y sus nidos `critterState.penguinNests`; cada pingüino guarda el suyo en `nid`. Dónde pescó cada uno va en `wx`, `wy`, `wt`.
- **Trampa:** los pingüinos se morían de hambre con el mar lleno de peces, porque los peces nuevos salían en cualquier costa. `seaDay` ahora repone aparte los de la costa fría (`coldFish`), sin contar las lisas, que a un pingüino no le entran.
- **La sangre fría de los reptiles** (`world/cold-blood.js`, v442): `coldBloodSystem` corre cada 10 ticks, antes de `vitalsSystem`, y lleva el calor (`warm`, de 0 a 1) hacia el del lugar (`heatAt`): sol, sombra, lluvia, noche según el bioma, agua, madriguera, nieve o mar helado. Vive en la criatura o, en las serpientes, en su `Brain`. Debajo de `COLD` tienen frío; debajo de `NUMB` se acumula `chill` y mueren de `frío`. Cada especie lo usa con `pace` (andar), `thrift` (hambre) e `isCold` (qué decide). Un reptil nuevo: una línea en `KIND`, `pace` en su paso y salir a buscar sol si `isCold`. **Cuidado:** en la nieve tomar sol tiene que ser un rato corto o ir después de `homeward`; si no, se queda ahí hasta la noche y se muere. Los de la isla de hielo se van nadando (`world/ice-exit.js`), pero más de la mitad no llega a la primera mañana.
- **Los insectos y el frío** (`world/bug-cold.js`, v371): `bugChill` corre antes del paso de cada especie y sube `b.cold` (0 a 1) mientras el bicho está en la nieve. Desde `NUMB` no se mueve y en 1 muere de `frío`. Para elegir dónde vive o nace un insecto, mirá `coldTile`.
- `placeFrost` evita el desierto, la selva y los bosques grandes: si le saca mucho monte, no arranca la pareja de jaguares (`jaguarRoom`).

### La selva (`world/jungle.js`, v361)

- Va en `map.painted`, igual que el desierto: `placeJungle` elige el lugar al crear la isla, y una partida de antes no la tiene hasta que la pintan. `isWood` la cuenta como bosque.
- En `foliage(hojas, look, h)` el segundo dato sale del bioma de la casilla: `lookOf(bio)` de `frost.js`.
- La ceiba es más alta que los demás (62 puntos): `perchOf` sube la rama y `behindCanopy` mira más lejos. Nada debe suponer que un árbol mide 48.
- En `PLANTED`, del 5 al 13 son frutales; el 14 y el 15, caoba y ceiba, que sí se talan.

### La sabana (`world/savanna.js`, v374)

- `B.savanna` sale de dos lados: de la altura y la humedad (llanos secos, como siempre) y de `map.painted` (la región con que nace la isla y el pincel). `placeSavanna` va última, para no pisar el desierto, la selva ni la nieve.
- `clump` junta los árboles en montecitos, solo en la parte pintada: la otra queda como estaba para no mover los árboles de los mundos viejos.
- Un **termitero** es una torre de `grid.anthills` con `sp: 'termite'` (`isTermite`). Comparte la lista y el lugar con los hormigueros, pero la vida es otra: `world/termites.js` (v414).
- **Cada termita es un individuo** (`a._m`, con `role`: `queen`, `king`, `worker`, `soldier`, `larva`, `alate`). `a.ants` solo cuenta a las que viven. `keepTermites` (cada 50 ticks) hace comer, crecer y decidir a las de adentro (`urges`, y el motivo queda en `b.why`); `termiteStep` mueve a las de afuera; `termiteDay` es la puesta. Se guardan una por una (`packMounds`, `packLoose`), y al abrir son las mismas. Sirve de modelo para cualquier colonia.
- `world/termite-tower.js` dice dónde están las bocas y las paredes: lo usan la simulación y el dibujo. Las que trepan (`onWall`) se dibujan con la torre, no con los insectos.
- En la sabana pintada sin termiteros llega una reina por día (`antDay`), hasta 10.

### Orcas e icebergs (`world/orcas.js`, `world/icebergs.js`, v386)
- **Un iceberg es piso.** `bergAt(grid, x, y)` dice si ahí hay hielo que aguante; `seaAt` y `canStep` de `cold-shore.js` ya lo cuentan, así que para focas, pingüinos y osos deja de ser mar. Para todo lo demás (`seaWetAt`, peces, orcas, barcos) sigue siendo agua: nadan por debajo. Están en `critterState.bergs` y se guardan. Cuando se mueven llevan a los que tienen encima (`ICE_KINDS`).
- **Escapar:** `refuge` elige entre un iceberg y la orilla, sin pasar por al lado del que lo corre; `lurking` dice si todavía anda cerca. `menaces` es la única lista de quién da miedo.
- **La familia de orcas** es `pod` (un número); la guía sale de `guide()`. Las demás se acomodan a su costado y `apart` no las deja encimarse. La ola es `critterState.wash`, con sus etapas (`look`, `line`, `rush`, `catch`). No se guarda: al abrir, la piensan de nuevo.
- **Trampa:** `logTo` (`steer.js`) sigue derecho cuando no puede doblar, aunque ahí haya tierra. Los que no pueden salir del agua tienen que revisar después del paso (`glide` en `orcas.js`).

### El mar helado (`world/ice-sea.js`, v393)
- **No está en `map.bio`.** Es mar marcado en `map.painted` con `B.icesea`; `bio` sigue diciendo hondo o bajito. Para saber si una casilla lo es: `icyTile(map, i)` (o `icyAt`, que además descarta los lagos). Un bioma de agua nuevo con número mayor que `FIRST_LAND` se tomaría por tierra en medio juego. Si se levanta tierra ahí, sale nevada (`classify`).
- `coldShore` suma `ice` (sus casillas), `chill` (a cuántas queda cada una) y `size` (cuánto lugar frío hay en total). Los cupos de focas, osos y peces miran `size`; los nidos de pingüino, solo la costa.
- Las placas son icebergs con `flat`: están en la misma lista, `bergAt` las cuenta como piso, y dan un paso cada 4 ticks. `freezeSea` pone las que faltan, `floeRoom` dice cuántas. Para contar solo icebergs, `isBerg`.
- `bergAt` busca en pedazos de 8x8 (`nearBy`), porque se lo llama miles de veces por tick.
- **Explosiones sobre el hielo** (`world/ice-break.js`, v401): `blastIce` compara la fuerza que llega (`iceForce`, sale de `BOMBS`) con el radio de cada pedazo y decide si se hace añicos, se parte (`split`), se raja (`b.crk`) o se sacude. `b.bit` son las esquirlas: no cuentan como placa ni como iceberg. `cs.thaw` son los lugares donde no se hiela por un tiempo (se guarda). **Trampa:** sin eso `freezeSea` repone en minutos lo que rompió la bomba. Para otro hielo, como una isla grande: `iceForce` da hasta dónde llega el golpe, `shed` tira las esquirlas y `openWater` deja el agua abierta; falta solo sacarle las casillas.
- **Bucear:** el que pesca pasa por debajo del hielo (`o.under`) y `surfacing` lo saca por el borde. **Trampa:** sin eso el hielo les corta el paso a los peces y los pingüinos se mueren de hambre. Si agregás algo que mire si una foca está arriba del hielo, descartá `c.under`.
- **La comida de ahí** (v396): `iceShare` en `plankton.js` hace ricas las celdas con hielo, y el krill va solo hacia el plancton (`deepAt` lo deja arrimarse más a la costa si hay hielo). El que sale a buscar lejos usa `searchSpot(..., true)` y `diveTo` (`o.dive`): pasa por debajo de las placas sin subirse.

### La isla de hielo (`world/ice-isle.js`, `render/ice-isle.js`, v410)
- Es tierra nevada en `map.bio` (`B.frost`) marcada en `map.painted` con `B.iceisle`: `isleTile(map, i)`. Así el frío y la costa fría funcionan solos. **Trampa:** todo lo que elige una casilla de nieve al azar (nacer, plantar, minerales) tiene que descartarla, porque ahí no hay qué comer; `bornAt` y `randomTile` ya lo hacen.
- `widen` le agrega columnas de mar al mapa del lado de la nieve, antes de ubicarla: **el mapa ya no mide lo que dice `SIZES`** (el mediano pasa de 160 a 214 de ancho). La isla principal queda igual. Lo que calcula cuántos bichos, bosques o cuevas entran usa `mapArea(W, H)` (`world/area.js`), que no cuenta ese mar de más. Las partidas guardadas conservan su mapa.
- **Los viajes** (`cold-shore.js`): `coldShore().way` tiene, para cada casilla de mar, a cuántas queda la isla y a cuántas la costa nevada. `setOut` decide si se va (`o.trip`) y `voyage` lo lleva bajando por esa distancia, siempre por el agua. Con hambre corta el viaje y pesca donde esté. El pingüino usa lo mismo para volver a su colonia.
- **Serpientes** (`render/snake-body.js`, v425): el cuerpo sigue `s.way`, el camino de la cabeza en puntos finos del mundo, y la postura son 48 puntos que se acomodan al cambiar de `act`. El lienzo trae `img.k` (puntos por píxel), `img.drop` (cuántos sobresalen por debajo de los pies: el cuerpo también va para abajo) y `img.shade`; `entity-render.js` los tiene en cuenta. Para probar una postura sin el juego: `snakeCanvas(motion({}, …), 'hood', {…})`.
- **Trampa: el dibujo de la isla no sigue sus casillas** (bordes redondeados, pared al sur), así que tapa mar. `iceSeen(map, x, y)` (`render/ice-isle.js`) dice qué se ve ahí: 1 tapa, 2 pared, 0 agua. `footing` (`render/shore-hop.js`, v424) decide con eso si focas, pingüinos y osos van arriba o nadando, los corre al borde dibujado y hace el salto. Es solo dibujo: `c.x, c.y` no cambian. Los que no van por abajo (`c.under`) se dibujan después del hielo.
- `floeRoom` y `bergRoom` son bajos a propósito; si sobran placas (partidas viejas) se marcan `melt` y se derriten. Con isla, los icebergs se desprenden solo de ella.
- `breakIsle` (`ice-break.js`): la bomba le saca casillas y pide rehacer el terreno. Los picos (`map.peaks`, no se pisan) se recalculan de la forma en `classify`: no se guardan.

- **La lava en el hielo** (v483): el lienzo de la isla se dibuja después del suelo y de la lava (`critters.js`), así que **tapa todo lo que se pinte antes**. `drawLavaOnIce` (`render/lava.js`) la vuelve a poner arriba, solo ahí; otra cosa que vaya en el piso de la isla necesita lo mismo. En `volcanoSystem`, la casilla de hielo se enfría `ICE_COOL` veces más rápido y, cada `SINK` ticks, `meltIsle` abre juntas las que ya se apagaron. `meltBerg` es para placas e icebergs.
- `paint` (`render/ice-isle.js`) repinta solo el pedazo que cambió si el cuadro y los picos siguen iguales. Si cambia hasta dónde mira cada punto, cambiá el margen; se comprueba comparando con `forgetIsles()` (tiene que dar cero puntos distintos). Cada isla pinta solo sus casillas: un pedazo que quedó suelto en un agujero es otra isla.

### Alces (`data/moose.js`, `ai/moose.js`, v407)

- Solo la nieve es su casa (`LIVES.moose`), y no está en `NORTHERN`. Sobre la nieve nunca va a tomar agua: `EatSnow`.
- `StandGround` reemplaza a `Flee` según `stands`, que decide una vez por susto. Usa `fightBack`, y al final manda a retirarse a toda la manada.
- La brama es `RutPit`: deja `eth.call` en los alces que la oyen, y ellos contestan con `AnswerCall`. El apareamiento y la pelea de astas son los comunes (`Mate`, `Rut`).
- `params.moose` marca que la isla ya los tuvo. Sin esa marca, `snowChange` (`main.js`) los trae al abrir una partida vieja con nieve.

### Gorilas (`data/gorilla.js`, `ai/gorillas.js`, `render/gorilla-acts.js`, v528)

- La familia usa el mismo `Brain.eth.pride` que la manada del león (`foreign` en `pride.js` mira a los dos). El que manda es `bossOf(w, pride)`; `eth.silver` dice si ya tiene el lomo plateado y cambia el dibujo.
- Los nidos están en `grid.apeNests` (uno por animal y por noche, `apeBed` dice cuál es el suyo) y `nestsRot` los borra a los dos días y medio. Se guardan con la partida.
- `gorillaAct` decide la pose de casi todo y se llama antes que las comunes en `rig.js`: si devuelve `undefined`, sigue el camino de siempre. Qué golpe es (manotazo, dos puños, agarre) sale de `job.next`, así sirve para el duelo, para `Charge` y `Protect` y para el simulador de peleas, sin guardar nada.
- `params.gorilla` marca que la isla ya los tuvo; una partida vieja con selva los recibe al abrirse.
- `herramientas/revisar.mjs` muestra cuántos hay de cada especie al empezar; mirá ese renglón después de unir ramas: si una unión de ramas duplica `populate()` en `main.js`, todas salen al doble (pasó acá).

### Leones (`data/lion.js`, `ai/lions.js`, `ai/pride.js`, v477)

- La manada está en la mente de cada uno: `Brain.eth.pride`. Los machos sueltos que andan juntos comparten `eth.band`. `foreign(w, a, b)` dice si son de manadas distintas; `herd.js`, `animal-life.js`, `spoils.js`, `smell.js` y `senses.js` lo usan para que un león ajeno no cuente como compañero.
- `pride.js` no importa nada a propósito. `lions.js` y `herd.js` se importan entre sí: usalos solo adentro de funciones.
- **Pelear y cazar** (`ai/lion-moves.js`, v502): la tarea anota `job.move` (el golpe que prepara, o cómo tiene a la presa), `job.next`, `job.hitAt` y `job.did`; `render/lion-acts.js` lo lee y arma la postura (`D.pose`), las manos (`D.reach`, que puede ser una función del cuerpo) y las orejas. En `clinch` los dos quedan con la misma hora en su tarea.
- **Pelear, los demás** (v537): `ai/fight-moves.js` elige el golpe (`pickMove`; `pickBoth` cuando pelean parejo) y lleva el duelo de celo (`spar`: el que desafió mueve a los dos y les copia la misma hora). `render/fight-acts.js` tiene qué se ve (`fightAct`) y la postura de cada momento (`fightMotion`): la cabeza no va a un lugar fijo, `to()` la estira hasta tocar al otro según `foe.d`. Para sumar un animal: `FIGHTS`, `WAYS`, `TIP`, `pickMove` y la línea de `fightPoses` en `beasts.js`. Cómo se prende cada cazador de su presa está en `WAY` (`ai/lion-moves.js`): cuánto la frena y qué tan fácil se le zafa **mueve el equilibrio de las especies**, medilo si lo tocás. El abrazo de los osos (`hugging`, `HUG`) lo usan `bear-cave.js` y `spoils.js` para acercarlos justo antes; los machos de jabalí, cerdo y cerdolí que se embisten a la vez pasan por `shoulder` (la llama `Charge`, en `temper.js`), y `job.grip` dice que están trabados. Los nombres de los modos se comparten entre todos los animales (`MODE` en `beasts.js`): no repitas uno del león o del gorila.
- **Pelear, el jaguar y el oso polar:** son criaturas (`grid.critters`), no tienen tarea. Lo que hacen va en `c.spo`, que arma `bout` (`ai/fight-moves.js`) cada tick: `{ st, move, next, did, hitAt, reel, foe: { d, half, kin } }`, con las mismas horas que un `job`. Lo llenan `spoils.js`, `temper.js`, `arena.js` y `world/jaguar-duel.js` (dos machos por la zona: se acercan, se gruñen, y uno cede o pelean). Se dibuja en `render/jaguar-acts.js` y en `polarBody` (`cold-bodies.js`, con los golpes de `fight-acts.js`). Cazando: `c.near` es a cuánto está la presa (dibuja el salto) y `c.grip` hasta cuándo la aprieta antes de comer.
- **El jaguar que no llega (v577):** si el agua o un barranco le corta el paso, rodea (`goRound`) o deja esa presa por un cuarto de día (`giveUp`). `o.bolt`: hasta cuándo huye. `heed` (`ai/temper.js`): se aparta de la madre que lo amenaza.
- **Trampa:** en el jaguar `hx` y `hy` son el centro de su zona; en casi todas las demás criaturas, hacia dónde van. Un código compartido que escribe el rumbo ahí lo manda a vivir a la esquina del mapa (pasaba al comer y al echar a alguien).
- El que va prendido de otro lleva `Mover.on { e, dx, dy, until }`: `movementSystem` lo coloca al final, cuando la presa ya se movió, y por eso se dibuja parejo. No muevas `Position` desde la tarea: iría a saltos. A la presa la frenan `Mover.clung` y `Mover.drag`. Las dos marcas vencen solas en 2 o 3 ticks, así que no puede quedar nadie pegado.
- `brain.hes.cower` es el que perdió: se queda aplastado y después sale corriendo. `brain.hold.roar`, el que ganó.
- **Filmar una escena:** `node herramientas/filmar/filmar.mjs ESCENA.json CARPETA CUADROS ZOOM CADA` (la carpeta se borra). Con `clear` en la escena saca los árboles de alrededor. `beasts`, `rage` y `chase`: criaturas (jaguar, oso polar, foca), quién está enojado con quién y quién caza a quién (`jaguares.json`, `jaguar-caza.json`, `osos-polares.json`, `oso-polar-caza.json`); `arena`: los bandos del simulador de peleas. `cave`: dos osos en la boca de una cueva (el segundo es el dueño; `osos-cueva.json`); `ire`: dos que ya están enojados entre ellos (`jabalies.json`); `meadow`: en la pradera; `label`: muestra lo que dice la ficha y el enojo. Con `preg: [[madre, padre, pasos]]`, pare a los tantos pasos.
- `rush` y `sprint` (campos de la especie, los lee `Hunt`): a cuántas casillas recién corre, y cuántos ticks aguanta corriendo. `wean`: hasta qué parte de la infancia mama.
- `params.lion` marca que la isla ya los tuvo. Sin esa marca, `lions()` (`main.js`) los trae al abrir una partida vieja con sabana.

### Los de la nieve (`world/winter-coat.js`, v380)

- `NORTHERN` (`world/habitat.js`) son los que también viven en la nieve: `populate` pone ahí la primera manada. El que nació en la nieve lleva `brain.likes = B.frost`, y `kindId` lo trata como otra raza (`'wolf~'`) para elegir adónde ir: su casa es la nieve y vuelve sola a ella.
- El pelaje es el componente `Fur { white }` (0 a 1), solo en zorros y conejos (`MOLTS`). Lo mueve `animalLifeSystem`.
- El color se pasa al dibujo como `'#rrggbb~n'` (n de 1 a 8), y lo entiende `hue` en `render/beasts.js`. Si leés `genes.color` para dibujar un zorro o un conejo, pasalo antes por `coatColor`.
- `showsUp` dice cuánto se lo ve: lo usa `preyNear` en `ai/senses.js`.

### Los escorpiones (`world/scorpions.js`, v385)

- Dónde paran y cavan lo decide `openSpot` (`world/open-spot.js`, v389): cuenta el dibujo entero de piedras, matas, troncos y hormigueros, no solo la huella de `solid.js`. `openRoute`, al lado, busca un camino que las rodee. Sirven para cualquier bicho chico. Al sacar capturas, no los acomodes a mano: usá lugares que ellos eligieron.
- Los nopales y las biznagas son macizos (`CACTUS` en `solid.js`) y de cerca se dibujan en el orden de los que caminan (`cactusItems` en `render/herbs.js`).
- Cómo queda cada cactus o mata después del fuego lo decide `world/cactus-fire.js` (`burntStage` para el gigante, `plantBurn` para nopal, biznaga, algodón, manzanilla, menta y aloe; una mata nueva entra sola y rebrota, salvo que esté en `LIVES_ON`, y su clase de fuego va en `herbFuel`); el mapa, la vista de lejos, las fichas y la huella lo leen de ahí. Trampa: en la lista de `entity-render.js` cada elemento se reconoce por el nombre de su campo, y `cactus` ya es de los nopales; si otro elemento lleva ese campo, aunque valga `false`, no se dibuja.
- Son criaturas de `grid.critters` (`k: 'scorpion'`). `s` dice en qué anda: `hole` (en su cueva), `walk`, `wait` (al acecho), `dash`, `eat`, `dig`, `dance`, `rear` (amenaza), `under` y `ride` (cría en el lomo de la madre). `tucked(o)` es verdadero cuando no se lo ve por su cuenta: usalo antes de dibujarlo, cazarlo o tocarlo.
- La cueva se dibuja en `render/diggings.js`, como la del cangrejo.
- La picadura es `stepSting` en `ai/fight.js`: nunca saca más de un quinto de la vida. `Health.venomBy` dice de quién es el veneno; si un animal nuevo envenena, pasalo ahí o la ficha va a culpar a una serpiente.

### Lo que mantiene parejas a las especies

No hay topes ni fórmulas de cantidad: cada freno es algo que le pasa a un animal. Para medir, `herramientas/medir-fauna.mjs` (6 días en una sola isla, ver REGLAS; unos 4 minutos).

- **Con cuántos empieza cada especie (`world/start-count.js`, v564):** `startPairs` para los que se reparten por la isla y `startFew` para los que viven en un lugar o en familia. Solo cuentan al crear el mundo. Las presas chicas no se achican con la isla: con 5 parejas de ratones y 3 de conejos en una chica casi no quedaba ninguno al día 16.
- **El pasto de al lado antes que la fruta lejana (`farFruit`, `ai/utility.js`, v576):** los chicos que pastan (`scale` hasta 0,5) pierden las ganas de la fruta según lo lejos que está y el hambre que tienen, si hay buen pasto a tres casillas. `b.fruitless`: llegó y ya no quedaba, por un rato no vuelve a salir a buscarla. Sin eso, en una isla chica se morían de hambre caminando.
- `condNeeded` (`data/species.js`): con qué estado físico promedio entra en celo la hembra. Jabalina y cerda también lo tienen. `offFed` (ratón): puede criar fuera de época si viene comiendo muy bien.
- `trail`: hasta dónde rastrea a una pareja por el olor (`mateNear` en `ai/senses.js`), aunque no la vea.
- `o.cond` (topo, `world/star-mole.js`): promedio de dos días de panza; decide si cría y cuántos.
- `ELBOW` (cangrejo, `world/shore-life.js`): lugar que defiende alrededor de su cueva (`crabElbow`). El grande se come al cangrejito que sale del mar en su puerta (`shoreDay`) o que ve afuera (`crablet`).
- El búho pone según lo que cazó la pareja (`raptorDay` en `critter-life.js`): con pocos ratones, ninguno.
- **Los que llegan nadando (`world/castaways.js`, `castawayDay`):** cuando a una especie grande que ya vivió en la isla le falta el macho o la hembra hace cuatro días, llega uno (o una pareja, si no queda nadie) por el mar. No mira cuántos hay, solo si pueden criar. Las criaturas chicas ya tenían lo suyo en cada archivo.
- **El mundo sin vida (`world/lifeless.js`, `grid.lifeless`, v494):** antes de cada paso, `hushCritters` y `hushBugs` marcan cada especie como ya sembrada y como si la última de afuera acabara de llegar. **Trampa:** una especie nueva tiene que sumar sus marcas (`xxInit`, `xxIn` o `xxCame`) a las listas de ese archivo, o aparece sola en el mundo vacío. `revisar.mjs` lo comprueba con 10 días.
- `b.noCarc` (`ai/utility.js`): la carroña a la que no pudo llegar, para no volver a intentarlo con hambre.
- **Susto y madriguera (v498):** `holeSide` (`ai/utility.js`) deja comer al lado de su boca a los que tienen madriguera (`MINDS_OWN`) si el cazador no los mira. El susto de oídas (`job.told` en `Flee`) no se cree dos veces: el que corrió por un aviso y no vio a nadie, un rato después solo levanta la cabeza (`b.looked`, `doubt`), y con hambre tampoco corre por un grito de lejos. Correr por un aviso ajeno cuenta menos en el estrés que una persecución (`told` en `ai/vitality.js`); antes ese estrés dejaba a las conejas sin criar. `oldWarrens` (`main.js`) da a cada pareja de conejos de un mundo nuevo una madriguera ya cavada: sin ella morían casi todos en los primeros días.
- **Gallina:** `b.noBug` (`Graze`) es el rato en que no corre bichos; antes, ocho de cada diez salidas a comer no le daban nada.
- **Rana:** `frogRipe` y `frogDay` (`critter-life.js`) llevan la puesta de cada hembra; no pone en un lago lleno de renacuajos.
- **Pulpo:** cada uno madura a su edad y los primeros empiezan con edades distintas; `pounce` es la caza de peces.
- **Víbora y cobra:** `bothers` y `SLIGHT` (`ai/fight.js`) hacen raro que muerdan a un animal chico que solo pasa. La suricata que las enfrenta (`Mob`) sí se arriesga.
- **Parientes:** `castawayDay` también trae a uno de afuera si todos los adultos que quedan son familia.
- **Zorro (v508):** `underVixen` (`ai/territory.js`, lo usa `systems/reproduction.js`) deja sin celo a la zorra que tiene su casa dentro de la zona de otra más vieja, salvo que venga muy bien comida ([Wildlife Online](https://www.wildlifeonline.me.uk/animals/article/red-fox-breeding-number-of-breeding-vixens)). El lobo mata al zorro que tiene a menos de 7 casillas aunque no tenga hambre (`rival`, en `preyNear`, `ai/senses.js`; [estudio](https://link.springer.com/article/10.1007/s00442-018-4133-3)). **Trampa:** quién come a quién lo manda `data/foodweb.js`; un bucle al final de `data/species.js` pisa lo que se ponga ahí.
- **Búho y conejo:** `smallPrey` (`world/critters.js`) solo le deja los gazapos: el cárabo de verdad no puede con un conejo adulto ([fuente](https://en.wikipedia.org/wiki/Dietary_biology_of_the_tawny_owl)).
- **Mixomatosis:** `bite` en `ILLS` (`ai/vitality.js`): además del contacto, los mosquitos y las pulgas la llevan a los conejos de alrededor cuando no hace frío ([Fenner, Day y Woodroofe, 1956](https://www.cambridge.org/core/journals/epidemiology-and-infection/article/epidemiological-consequences-of-the-mechanical-transmission-of-myxomatosis-by-mosquitoes/593B366B47C89F99C45CEAA2F766B684)). Donde hay muchos juntos corre sola; donde hay pocos se apaga. No mira cuántos hay en la isla. El mosquito que la lleva no se dibuja. La distancia y la chance las elegimos nosotros.
- **Águila y suricata:** `katOdds` (`world/critters.js`) da la chance de que acierte según haya centinela cerca y cuántas compañeras vigilen. Los números los elegimos nosotros.
- **Suricata y rana con hambre:** `HoleUp` (`world/warren.js`) la hace esperar echada hasta las 5; `frogThrift` (`world/vitals.js`) baja lo que gasta la rana con menos de 0,45 de panza.
- **Lechones:** `wean` (`data/species.js`) es qué parte de la infancia mama una cría; en el cerdo, 0,55. La madre espera a la cría que la llama con hambre a menos de 13 casillas (`Nurse`).
- **Lombriz y mosca (v516):** son la base de ranas, suricatas, topos y erizos; si se acaban, detrás caen los cuatro. `b.seed` (`world/worms.js`) es el esperma guardado: `{ par, until }`. `poor` (`world/maggots.js`) manda más lejos a la larva con hambre.
- **Erizo:** `o.cond`, como el topo: decide si cría y cuántos. El erizo y el topo casi llenos no buscan presas.
- **Camaleón que trepa (v572):** `climbTree` (`world/chameleons.js`) lleva la etapa en `o.cl` (1 a 3 subiendo, 4 a 6 bajando) y el árbol en `o.tr`, que sigue puesto cuando `o.at` ya es -1, para bajar por el mismo tronco. `perchAt` da, en un árbol, también el x de la corteza y el del pie: no uses `p[0]` como pie, usá `footOf`. La altura sobre la rama sigue la curva de `limbIn` (`SAG`): si cambia una, cambia la otra. Si le talan el árbol a mitad de camino, baja donde está.
- **Camaleón (v516):** `woo` busca el camino entero hasta la mata de la hembra; si no hay paso, `o.cant` la descarta por un día y medio. `o.seed` es hasta cuándo le sirve el esperma para una sola puesta más (en el [camaleón enano del Cabo](https://pure.uj.ac.za/en/publications/multiple-paternity-and-sperm-storage-in-the-cape-dwarf-chameleon-/) parece durar más de una camada; el plazo es nuestro). `o.upAt` y `o.ateAt` (cuándo subió y cuándo comió) dicen si ya esperó demasiado en esa mata.
- **Suricata (v516):** `smellFood` (`ai/meerkats.js`) huele isocas y, donde la tierra es húmeda, lombrices. Que coma lombrices es una decisión del juego: las fuentes que miramos nombran insectos, arañas, escorpiones, lagartijas y huevos.
- **Trampa:** `leave` del camaleón siempre dice que sí si está arriba de una mata, aunque después no encuentre camino. Lo que tenga que saber si llega se decide ya en el suelo (como `woo`).
- **Plagas del trigo (v523):** `cropBite(id)` (`world/farm.js`) dice cuánto arranca cada uno de una casilla por bocado, según su tamaño; la casilla rebrota `HEAL` por día mientras crece. Uno solo la atrasa y varios juntos la pierden. Los umbrales de un trigal de verdad: [hasta dos saltamontes por metro no hacen daño](https://extensionpubs.unl.edu/publication/g1627/na/html/view), y [un ratón come de 3 a 5 gramos por día](https://agriculture.vic.gov.au/biosecurity/pest-animals/established-pest-animal-species/house-mouse). El granjero saca con la mano a los que ve donde trabaja (`pestAt`, `world/insects.js`; `job.pick`, trabajo `Farm`).
- **Vecino inofensivo (v522, `world/harmless.js`):** `unbothered(c, id, tick, rng)` decide una vez por cruce si sigue en lo suyo; cuenta en `c.calm` los cruces en que esa clase de animal no le hizo nada, y `attacked` lo borra. Lo usan el erizo y el camaleón. Antes, los sustos por cabras y vacas eran cerca de un tercio de la noche del erizo hambriento, y le subían al camaleón el estrés de días, que corta la cría (`breedBlockC`). Quien agregue un animal que se cierra o se queda duro, que lo use.
- **Letargo del erizo (v522):** `torpid` (`world/hedgehog.js`) vale para todo el que ya vive solo y tiene más de 0,4 de comida. El de verdad se aletarga hasta un 84 % del invierno, y los más livianos también ([estudio](https://pubmed.ncbi.nlm.nih.gov/21082184/)).
- **Rana y nutria (v522):** la nutria solo nota a la rana quieta en el fondo a menos de 1,4 casillas. Los anfibios son cerca del 12 % de lo que come la de verdad ([repaso de 64 estudios](https://iris.unito.it/retrieve/e27ce42e-559c-2581-e053-d805fe0acbaa/SMIROLDO%20%20et%20al.%2c%202019.pdf)). `f.leave` ya no borra a la ranita: sale con `frogLeaves`.
- **Búho y lombriz (v518):** `easy` (`owlStep`, `world/critters.js`): si no está muerto de hambre y tiene una lombriz asomada a mano, va por ella y deja al ratón ([el cárabo come lombrices](https://en.wikipedia.org/wiki/Tawny_owl)). Al empezar, `initCritters` pone a cada pareja donde oye más ratones entre seis árboles. El águila solo ve al búho dormido a menos de 4 casillas.
- **Ratón (v518):** `trail: 40`. El macho de verdad usa el triple de terreno que la hembra en época de cría ([estudio](https://www.neuroscience.ox.ac.uk/publications/907881)); los 40 los elegimos nosotros.
- **Trampa al medir:** el embarazo del león (10 días) y el del alce (9) duran más que el año de 8 días. En una prueba de un año nunca se los ve parir: en los 16 días de una medición se ven pocos.

### Suricatas y tejón de la miel (`data/diggers.js`, `ai/meerkats.js`, `ai/ratel.js`, v387)

- `data/diggers.js` agrega las dos especies a `SPECIES` y `FOODWEB`. `main.js` lo importa antes que nada: las listas que se arman al empezar ya las encuentran.
- Los dos comen escarbando (tarea `Grub`, en `meerkats.js`). Cada pozo queda vacío dos días y medio. En el desierto el escorpión que aparece es uno de `world/scorpions.js`; en la sabana sale de la tierra.
- Suricatas: `leads` dice quién manda (la hembra más vieja) y `systems/reproduction.js` solo deja criar a esa. Tareas propias: `Sentinel` (sube a un termitero con `job.pz`), `SunBath`, `Babysit`, `GivePup` y `Mob`.
- Tejón: `FaceOff` lo planta frente a un cazador grande; el olor hace que el otro se retire.
- Las madrigueras son las de `world/warren.js`, con `cap: 0` en `KIND`: no guardan comida, así que con lluvia o de noche aguantan adentro con más hambre que un conejo.
- **La mudanza del grupo (`world/clan-move.js`, v452):** la cuenta de los días malos sigue en `ai/moving.js`; para la que manda, `clanFood` mezcla su hambre con la del grupo. `callClan` elige el lugar (`b.mv.goal`) y cada una decide si la sigue (`b.mv.with`). `settleClan` elige la casa: una con otras suricatas, una vacía, o un raspón nuevo que cavan entre todas.
- **Buscar pareja en otro grupo (`rove`, en `clan-move.js`):** el macho grande que en su grupo solo tiene madre, hermanas o hijas sale de mañana, comido, hacia otra madriguera donde haya una hembra que no sea pariente (`b.mv.rove`, con `b.mv.goal`); la hembra también, menos seguido. Una isla arranca con dos grupos (`meerkats` en `main.js`). **Trampa:** hasta entonces había uno solo, todos hermanos, y al morir el padre no nacía nadie más: si una especie de familia se extingue comiendo bien, mirá `kin` antes que la comida.
- **Trampa:** sin un lugar fijo adonde ir (solo un rumbo), cada noche y cada susto las devolvía a la madriguera vieja y se morían ahí. Mientras viajan, la vieja deja de contar a las diez casillas.
- **Trampa:** muchos bichos cerca no es mucha comida: casi todo lo que hay alrededor de la madriguera son hormigas (llenan 0,02), abejas y larvas que están en el agua. Antes de tocar números, contá lo que de verdad pueden agarrar.
- **Intrusos (`ai/lodgers.js`, v447):** conejos, ratones, nutrias, cerdos hormigueros y tejones metidos en una madriguera de suricatas. Cada una calcula su `annoyance` y opina en `b.lodge` (`tolera`, `vigila` o `echa`; no se guarda); la que echa hace la tarea `Oust`. El echado guarda `b.ousted` (un día). `unwelcome` y `notToSleep` son los filtros que usan `refuge` y `nearestBurrow` para elegir dónde meterse.
- **Trampa:** `lodgers.js` y `warren.js` se importan entre sí. Anda porque solo se usan adentro de funciones; no uses uno en el arranque del otro.
- **Trampa:** sin armarlo a mano casi no se ve: en diez días en 2026, 11 y 777 no entró ningún animal a una madriguera de suricatas. Para probarlo, poné un conejo en la boca con la tarea `Flee` y `burrow` con el id de esa madriguera.
- **Trampa:** si el tejón tiene a la suricata como presa, el grupo se pasa el día escondido. Por eso no está en su lista.

### Perros y gatos (`data/pets.js`, `ai/pets.js`, `ai/jobs/pet-jobs.js`, v421)

- Solo salen del menú: no están en `WILD` ni en lo que se reparte al crear la isla.
- **Lo que piensa el animal** (`ai/pets.js`): `Brain.pet.who[persona]` guarda cuánto confía en cada una (`v`, de -1 a 1) y por qué. Tareas: `PetBeg`, `PetScrap`, `PetGreet`, `PetNear`, `PetBed`, `PetBark` (perro) y `PetHiss` (gato). `Brain.pet.luck` es cómo le viene saliendo pedir: al que nadie le da, sale a cazar.
- **Lo que piensa la gente** (`ai/jobs/pet-jobs.js`): `likes` es el gusto de cada persona, que no cambia; `Brain.hum.pets[animal]` es cuánto se encariñó. Tareas: `PetPat`, `PetFeed`, `PetShoo` y `PetAdopt`. Acariciar es un impulso con azar y no una tarea que compite: si no, el trabajo siempre le gana.
- El adoptado tiene el componente `Pet` (nombre, casa, quién lo adoptó, si entra). `petSystem` lo cuida cuando la familia se muda o muere. Un animal con `Brain.inside` no se dibuja y nadie lo puede cazar.
- Las sobras están en `grid.scraps` y no se guardan.
- De dónde sale: perros de pueblo (pmc.ncbi.nlm.nih.gov/articles/PMC7070567, arxiv.org/pdf/2512.09493), trato en 124 sociedades (pmc.ncbi.nlm.nih.gov/articles/PMC10042878), gatos (nationalgeographic.com/animals/article/how-cats-and-people-grew-to-love-each-other, merckvetmanual.com/behavior/behavior-of-cats/social-behavior-of-cats).

### Volver de la isla de hielo (`world/ice-exit.js`, v480)

- `wayBack(grid)` es cuánto falta hasta la tierra firme desde cada casilla de la isla y del mar (se rehace si cambia el terreno). Para volver se baja por esa cuenta; sirve para cualquier otro que tenga que salir del mar abierto hacia la isla principal.
- Los animales grandes usan la tarea `SwimHome` (`go`, `look`, `swim`) y los chicos `iceExitStep`, antes de `critterSwim`. Cuánto nada cada especie está en `SWIM`; una nueva sin línea ahí usa `V`, y si es una criatura chica hay que sumarla a `SMALL`.
- **Trampa: al guardar se pierden la tarea y `Mover.swim`.** `Brain.crossing` (grandes) e `iced` (chicos) dicen que estaba cruzando: `rescueStranded` no los toca y retoman desde donde estaban. Otro animal que cruce mar abierto necesita lo mismo, o al abrir la partida vuelve a la orilla de la que salió.
- La cría no se tira hasta que su madre está en el agua, y la madre no se va sin ella salvo a la quinta vez que no llega.
- De dónde sale: alces (sciencenorway.no), elefantes, perezosos y erizos (a-z-animals.com).

- **Los insectos** (`world/bug-exit.js`, v512): `bugExit` corre justo antes de `bugChill`. `b.cross` es adonde va, y se guarda. Una especie nueva con alas va en `WING` y `FLYS`. Volando sienten un tercio del frío (`WARMTH`): sin eso se entumecen antes de llegar. **Trampa:** sus propios pasos (`flyStep`, `butterflyStep`…) no corren mientras cruza, así que lo que guarden de su lugar viejo (`home`, `perch`, `mate`) hay que soltarlo al salir.

### Las razas y los aliens (`data/races.js`, `world/alien-folk.js`, `ai/jobs/alien-jobs.js`, `render/alien-camp.js`, v601)

- Uno de otra raza es gente (`Person`, especie `human`) con `Person.race` y `Person.tone` (el color de piel), y su pueblo lleva `v.race`. `iceTown` da falso para un pueblo con raza. No pasan por `societySystem` (elige rey), calles, soldados, corrales ni consejos: cada pueblo con raza corre su propio sistema (`alienTownSystem`), y diplomacia y necesidades del reino lo saltean.
- Solo salen de `summonVillager(x, y, raza)` (menú Vida). `townFor` busca un pueblo de la misma raza; si no hay, `newTown` hace uno. En la consola: `__sb.summon(x, y, 'alien')`.
- `alienScores` deja solo los trabajos de `SAME` y suma los suyos: `Meld` (dar forma), `TendDome`, `Observe`, `Ring` (la ronda), `CradleCare` y `Flash`. `GazeAlien` es de la gente. **Trampa:** un trabajo nuevo de la gente que también valga para ellos va en `SAME`, o no lo hacen nunca.
- Una obra es una construcción `melt` con `of` (qué va a ser) y `parts`; terminada pasa a ser `hut` con `pod: true`, `dome`, `antenna` o `cradle`. La cápsula es el depósito (`stash`) con `capsule: true`. Hay una sola obra por vez.
- La cúpula crece solo con agua (`water`). Si el lago queda a más de 26 casillas juntan el rocío de la vaina.
- Lo que miran queda en `Brain.notes` (hasta 12) y lo que cuentan en la ronda va a la crónica del pueblo. `Brain.star` y `sawStar` son lo que recuerda la gente del primer encuentro.
- En vez de embarazo, `conceive` llama a `cradleConceive`: la cría está en `Structure.baby` y crece solo mientras tenga luz (`glow`).
- La raza, la piel y la luz de las antenas están en las claves de caché de `rig-human.js`: un color nuevo que no entre ahí se ve en otro.
- **Trampa en Windows:** `herramientas/modulos.mjs` no reemplazaba nada si `index.html` tenía fin de línea CRLF, y decía «sin cambios». Corregido.

### La gente de la isla de hielo (`world/ice-folk.js`, `ai/jobs/ice-jobs.js`, v496)

- `iceTown(grid, v)` dice si el pueblo está en la isla; `iceTownSystem` lo marca con `v.ice`, y con eso no hay campos, corrales, calles, fogón ni metas de pueblo. Lo que sabe cada uno está en `Brain.ice` (`iglu`, `foca`, `lampara`) y quién lo inventó en `v.lore`: se le ocurre a uno (`ideas`) y los demás lo aprenden mirando.
- Trabajos: `Iglu`, `SealHunt`, `Driftwood` y `TendLamp`. El iglú en obra es una construcción `igloo`; terminado pasa a ser `hut` con `igloo: true`, así que todo lo de las casas anda igual. `st.qulliq` es que tiene lámpara, `st.fat` la grasa y `st.lit` si está prendida.
- `iceRecipe` es lo que se fabrica ahí. **La primera caña va antes que la segunda lanza**: sin caña pasaban hambre.
- `lure` es rascar el hielo: cada foca decide con su curiosidad y su miedo si viene. La que muere en el agua la trae la soga (`job.reel`); si no, el cuerpo quedaba donde nadie llega.
- Los troncos son `critterState.drift`, se guardan y llegan de a uno.
- **Crecer** (v534): con techo para todos, `crowdedHomes` pide otro iglú si quedan menos de dos camas de más, hay una mujer en edad de tener hijos y el depósito guarda `FED` comidas por persona. `roomForBaby` (`reproduction.js`) es lo que exige la cama libre.
- **Trampa: `ctx.w` es el mundo entero; el `w` de los sistemas de cada pueblo es solo el suyo** (`scoped`). Algo que se llama desde un trabajo y recorre gente tiene que filtrar por `Home.village`: `rehome` no lo hacía y metía a los de otro pueblo en los iglús.
- **Trampa: `iceScores` va antes de `planScores`**, para que valga la inercia; al revés, dejaban cada trabajo a los pocos pasos.
- **Trampa: cuando un trabajo falla, `ai.js` pisa `cooldown[trabajo]` con 60 ticks.** Para esperar más, usar otra clave (`'no' + trabajo`).

### El bote de cuero (`world/umiak.js`, `ai/jobs/ice-boat-jobs.js`, v503)

- Uno por pueblo. Es un `Boat` con `kind: 'umiak'`: `built` (0 a 7: cuatro palos y tres cueros), `land` y `home` (dónde se guarda y la casilla de agua al lado), `ashore` (subido al hielo) y `at` (esperando en la otra costa). No usa muelle: donde se cuentan barcos de pesca, preguntar `fishes(kind)` (`world/fishing.js`).
- Trabajos `SkinBoat` (armarlo) y `Umiak` (los viajes: `fish`, `seal`, `shore`, `home`). `goals` elige para qué se sale según lo que falta en casa; `ashoreScores` decide qué hace el que ya bajó del otro lado, con los trabajos de siempre (`Chop`, `Mine`, `Forage`).
- **Trampa: al guardar se pierde la tarea.** `Brain.canoe` dice que va a bordo y `Brain.trip` que está en la otra costa. Con eso, al abrir vuelve a casa. Todo lo que saque a la gente del agua o la mande lejos tiene que mirar los dos.
- Con un oso polar a menos de 5 casillas del lugar, el que vuelve espera a flote (`bearBy`, `job.hold` guarda lo que le falta remar).
- **Trampa:** el que va en un bote está parado en una casilla de mar. Lo que ataque a los que nadan tiene que descartarlo (`onBoard` en `critters.js`): los tiburones se los comían. Y lo que aparezca al lado de alguien, también: un bebé nacía en el agua, su madre seguía viaje y él se moría de sed. Ahora el parto espera a que ella baje en su casa (`atSea`, `reproduction.js`; en la costa de enfrente, hasta un día), y a la que le falta menos de un día para parir no sale a remar.
- **Trampa:** del otro lado, si la leña siempre vale más que la piedra, nunca traen piedra y el viaje queda como urgente para siempre.

### El tiburón y los botes (`world/shark-boat.js`, v545)

- **El tiburón** (`o.s = 'boat'`, `o.bt`): `tempted` lo llama `sharkStep` cuando no encontró nada mejor que cazar, y `sharkBoat` lo lleva (`come`, `ring`, `ram`). `STARVING` es cuánta hambre hace falta; `SEES` y `SMELLS`, desde dónde nota el bote. `o.boatNo` es hasta cuándo no le interesan. `grid.eth.tiburonBote` y `tiburonChoca` cuentan los intentos y los golpes.
- **El que rema:** no hay un trabajo aparte. El tiburón escribe en el bote (`bt.shark`: dónde está; `bt.hit`: qué pasó; `bt.torn`: cuero roto) y el trabajo de ese bote llama a `riding` en cada paso, que le contesta `fight`, `home` u `over`. **Un trabajo nuevo que saque gente en balsa, bote de pesca o de cuero tiene que llamar a `riding`:** si no, lo chocan y no hace nada. A los barcos grandes no se les arriman (`SMALL`). El comerciante del bote de cuero (`Caravan`, `ai/jobs/trade-jobs.js`) también lo llama: con `home` pega la vuelta con la carga.
- **Trampa: el que cayó al agua no tiene tarea.** `Brain.over` dice que nada hacia su bote y se guarda con la partida; lo mueve `overboard`, no `flood.js`. Mientras lo tenga, `systems/ai.js` no le da trabajo y `rescueStranded` no lo saca a la orilla. Lo que mueva o mande gente tiene que mirarlo, igual que `Brain.canoe`.
- La gente que nada se dibuja hundida hasta el pecho (`swims`, `render/entity-render.js`), se haya caído de un bote o la haya agarrado el agua.

### Nutrias (`data/otters.js`, `ai/otters.js`, `world/otter-swim.js`, v397)

- Un animal grande que entra al agua porque quiere lleva `Mover.stroke` (así `flood.js` no lo arrastra a la orilla) y un cuerpo de nado en `Brain.sw`, que es lo que mueve `steer.js`. `dipIn`, `paddle`, `along`, `cross` y `dipOut` sirven para cualquier otro que haya que hacer nadar. Con `Brain.sw` no lo agarran desde tierra (`senses.js`).
- `shores(grid)` es la lista de orillas; `pickShore` elige por distancia, peces que ve, recuerdos buenos y malos y bioma.
- En la isla de hielo no se cava: todo el que elija dónde hacer cueva o nido en el suelo tiene que preguntar `icy(grid, i)` (`world/ice-isle.js`), porque ahí `map.bio` dice tierra nevada. La nutria que quedó en ella se va con `LeaveIce`.
- La sal del pelo es `memoOf(brain).salt` (0 a 1, se guarda): `soak` la suma en el mar y la saca en lo dulce; `Rinse` es ir a lavarse, y `freshFor` recuerda qué tan lejos queda la dulce más cercana (`null`: no conoce ninguna).
- Las marcas de la orilla están en `grid.spraints` (no se guardan: duran tres días). Al cargar una partida, la que estaba nadando sale a la orilla.
- La guarida es una madriguera más (`KIND.otter` en `world/warren.js`), pero exige agua al lado.
- `kitDen(w, e, tick)` (`world/warren.js`) dice en qué madriguera están las crías de una madre; mientras tenga, no se muda. `FindKid` va a buscar a la que quedó lejos.
- **Trampa:** la cría que mama le pone `Brain.hold` a la madre, y eso corta lo que esté haciendo. Una comida que dura varios pasos tiene que ganarle (en `otterScores`, la fase `bank`), o la madre nunca termina de comer.

### Serpientes (`data/snake-kinds.js`, `data/snakes.js`, `ai/snakes.js`, v394)

- La culebra conserva el id `snake` (por las partidas viejas). Las otras son `viper`, `cobra` y `boa`. **No preguntes `id === 'snake'`:** usá `isSnake(id)`, y `VENOMOUS` para el veneno. `cada(v)` llena una tabla para las tres nuevas.
- Marcas en `Brain`: `buried` (víbora bajo la arena), `perched` (árbol donde está la boa), `toLay` (huevos por poner). `Mover.stroke` es que nada por gusto: `flood.js` no la saca del agua.
- `BurySand` y `Perch` esperan quietas; `lurk` avisa a `Hunt` cuando algo pasa cerca. La boa agarra en `Hunt` y sigue en `squeeze`. `eggLayer` en la especie hace que la preñez termine en `LayEggs`, en un lugar despejado (`openSpot`).
- `ai/wants.js` saca los nombres de `JOBS`, en `systems/ai.js`: una tabla de tareas nueva se suma solo ahí. **Trampa:** dos tareas con el mismo nombre en tablas distintas se tapan. Pasó con `Shelter` (animales) y la de la gente, que desde la v395 es `TakeCover`.
- **Trampa:** importar un módulo una vez con `?v=N` y otra sin nada lo carga dos veces, cada copia con su memoria. Todos los que lo importan van igual.

### Cerdo hormiguero (`ai/aardvarks.js`, `data/diggers.js`, v390)

- `OpenMound` lo lleva al termitero que huele o recuerda; al abrirlo deja `a.open` (cuándo) y `a.side` (de qué lado) en el hormiguero. `termiteLook` suma 8 o 16 según el lado y `plants.js` pinta el boquete. Lo cierra `antDay`. Se va con 12 termitas o menos: si no, entre él y el oso hormiguero vacían la sabana.
- `PeekOut` es el rato en la boca antes de salir; `DigIn`, enterrarse (hace una madriguera a medias con `foundWarren`) o pararse en dos patas.
- La madriguera que deja vacía la heredan otros: `emptyHole` en `world/warren.js` y `pickDen` en `world/fox-den.js`. Pasa a ser de la especie nueva, con `was: 'aardvark'` para que se siga dibujando grande.
- **Trampa:** el que se escondió por un susto (`Flee`) volvía a esperar mientras viera al cazador, aunque estuviera echado a diez casillas, y pasaba el día sin comer. Ahora solo espera si está cerca.

### Lo que vive bajo la tierra (`world/toritos.js`, v423)

- La isoca (`k: 'isoca'`) y el bicho torito (`k: 'torito'`) son el mismo objeto de `grid.bugs`: cambia de `k` al salir de la cámara (`hatch`) y conserva carácter y memoria. `hx, hy` es su galería.
- **Quien está enterrado (`buried`) no se ve, no se toca y no se picotea**; si tiene montoncito (`mound`) se dibuja y se puede elegir. Quien busque bichos en `grid.bugs` por la superficie tiene que saltear a los enterrados.
- Cuántas hay: `START` (120) al nacer la isla, un nido por hembra y nada de huevos donde ya hay muchas. `bl.torFew` marca que a una partida vieja ya se le sacó el sobrante.
- **Trampa de la mudanza:** el viaje (`b.mv`, `ai/moving.js`) solo lo sigue quien pide `onwardSpot`. El paseo común lo hace; un trabajo propio de buscar comida (`Grub`, `OpenMound`) tiene que pedirlo también, y no volver a la madriguera vieja mientras `b.mv` esté puesto. Las criaturas chicas llaman a `restless` y `setOff` por su cuenta.
- Los que cavan las huelen con `smellIsoca`. De un pozo solo sale alguien que vivía ahí (`unearth` en `ai/meerkats.js`): no vuelvas a poner comida inventada, tampoco raíces.
- Las frenan la comida (se reparten las raíces de alrededor), el hongo (`moho`, más contagio cuanto más juntas) y los que cavan. No hay tope. Si quedan menos de 3, llegan hembras volando.
- **Lombrices (`world/worms.js`, v478):** `k: 'worm'` en `grid.bugs`, `hx, hy` es su galería. Con `wormIn` está enterrada: no se ve ni se picotea. El topo la siente bajo tierra (`smellWorm` con `under`); los demás, solo si asoma. `MANY` es con cuántas vecinas dejan de poner.
- **Trampa:** `node --check archivo.js` no avisa de un nombre repetido en un módulo. Usá `node --input-type=module --check < archivo.js`.

### Hormigas y abejas sin nido (`world/swarms.js`, v419)

- Las que se sueltan desde Vida comparten `b.sw` (el grupo: dónde esperan y adónde van). Mientras lo tienen, las mueve `swarmStep` y no el paso normal de su especie. Cada exploradora encuentra y valora su lugar (`b.fav`); la mudanza empieza cuando tres coinciden en el mismo sitio. Al fundar, son las mismas las que entran al nido.
- Todo panal y hormiguero tiene reina (`role: 'queen'`, `core: 1`), que no sale (`crown`). **Las de adentro se guardan una por una** en `folk` (`packHives`, `packMounds`, `unfold`); las partidas viejas, que solo traen la cantidad, se completan al abrir.
- **Trampa:** quien esté adentro sin haber salido nunca no tiene carácter hasta que `nature` se lo da. Sin eso, al abrir la partida nacía otro distinto.

### Las libélulas (`world/dragonflies.js`, v418)

- La cría (`k: 'nymph'`, bajo el agua, en la laguna `L`) y la adulta (`k: 'dragonfly'`) son el mismo objeto de `grid.bugs`: al salir del agua cambia de `k` y conserva carácter, memoria y familia. `post` es la orilla del macho y `POST` su radio.
- La cría quieta casi no la notan los peces (`wriggler`, distancia por 4,5), y deja de buscar larvas de mosca cuando en la laguna quedan menos de 20. Si se afloja cualquiera de las dos, en pocos días se extingue una de las dos especies.
- Si no queda ninguna por unos días, llegan tres volando de afuera (`dfCame`).

### Las larvas de mosca (`world/maggots.js`, v412)

- Los huevos (`grid.bugLife.flyEggs`) ya no se vuelven moscas: de cada uno sale una larva (`k: 'maggot'` en `grid.bugs`). `wet` dice si vive en el agua (`L`: qué laguna) o en la carne (`home`: qué cadáver). Al hacerse mosca pasa el mismo carácter, la memoria y la familia.
- **Lo que las frena es la comida.** Las que están juntas se reparten lo que hay (`TILE_ROOM`, `meatRoom`): apretadas, crecen lento y se mueren de hambre. **Trampa (v418):** hasta la v417 no se moría casi ninguna: para seguir viva alcanza con un bocado de cada cuatro turnos (`BURN`), y con 8 lugares por casilla eso daba para más de 30 larvas juntas. Ahora manda `SHARE`: si se cambia el gasto o lo que llena un bocado, hay que rehacer la cuenta. La hembra prueba antes de poner (`roomAt` en `flies.js`) y si ya está lleno se guarda los huevos. Antes solo miraba si había algas, y los huevos de un cadáver que ya no estaba nacían igual: con aldeanos se llegaba a mil moscas en dos semanas.
- Los peces y los renacuajos las reciben por laguna en `P.grubs` (`pond-life.js`). La que cuelga quieta casi no se nota, y los peces grandes no entran al agua más baja. Si se afloja eso, se las comen todas y se quedan sin moscas las ranas, los murciélagos y las golondrinas.
- **Que no se extingan:** cuando en una laguna quedan menos de 24 larvas los peces solo notan las que tienen encima, y cuando quedan menos de 14 moscas (`lone`) pasan casi todo el rato posadas en el pasto (`rest`). Una mosca posada no la buscan ni las ranas (tampoco con la lengua: `prey` en `reactions`, `critters.js`) ni los que cazan volando: quien agregue un cazador tiene que respetarlo.
- **Trampa (v577):** la mosca que sale del agua nace a ras del agua (`z` 0) y `fallIn` la da por caída si no sube antes de moverse. Por eso lleva `rise`: despega derecho para arriba. Con lluvia la pupa espera (`maggotLife`). Entre la v556 y la v573 se caían casi todas al nacer.
- Al guardar, los cadáveres cambian de número: `rehome` vuelve a anotar las larvas y los huevos en la carne que tienen debajo. Sin eso no se contaban, y las moscas ponían otra tanda encima.
- **Al revés, si sobran:** con más de 20 en una laguna los peces miran más lejos y los grandes van a la orilla (`many` en `wriggler`). En tierra, la hormiga exploradora las siente a dos casillas (`antHunt`), y la fila que va a un cadáver se lleva larvas y huevos (`antTakes`).
- Cualquier función que recorra `grid.bugs` buscando comida tiene que saltear las que están bajo el agua (`inWaterBug`).

### Los escarabajos (`world/beetles.js`, v422)

- Es un insecto de `grid.bugs` (`k: 'beetle'`); la cría lleva `young` y `g` (cuánto creció) y al salir de la pupa es el mismo objeto. Los huevos están en `grid.bugLife.beetleEggs`.
- `think()` pesa sus ganas (hambre, descanso, explorar, pareja, poner) cada unos 40 ticks y `arrive()` hace lo que fue a hacer. `b.goal` dice a qué va y `b.why`, sus ganas para la ficha.
- **La comida llega a los saltos:** puede pasar días sin una larva en tierra. Por eso enterrado casi no gasta (`SLOW` en `vitals.js`) y con hambre come algo de carne. Si gasta más, se mueren todos en cuatro días.
- `smells()` arma una sola vez cada 20 ticks la lista de cadáveres con sus larvas, para todos. Cuantas más larvas tiene, de más lejos se huele (`reek`): con un alcance fijo casi nunca encontraban una.
- Quien busque bichos para comer tiene que saltear los enterrados (`buriedBeetle`) y tener en cuenta los que vuelan (`beetleAloft`) y los que se hacen el muerto (`s: 'play'`).

### Las arañas (`world/spiders.js`, v420)

- La araña es un insecto más de `grid.bugs` (`k: 'spider'`), con mente propia (`mindOfC`, `decide`). Las telas están en `grid.webs` y se guardan tal cual, así que **no pueden tener referencias a objetos**: la dueña va por número (`web.own` es el `b.sid` de ella, `b.web` el `id` de la tela). La bolsa de huevos es `web.sac`.
- `siteAt(x, y)` dice si en una casilla entra una tela, de dónde se ata (`at`, `ties`) y nada más: si cortan, queman o tapan la planta, `spiderLife` la vuelve a preguntar cada 50 ticks y la tela se cae.
- `webCatch` corre antes del paso de cada insecto. Si queda pegado (`b.net`), su propio paso no corre hasta que se suelta o ella lo envuelve (`b.wrap`). Solo cae el que vuela o salta: la mosca posada (`rest`) no, para que no se extingan. Al abrir una partida, los pegados quedan libres.
- El territorio sale de tres lados: `chase` (desde su tela corre a la que camina cerca), `prize` y `duel` (la que no tiene tela va por la de otra si es valiente o tiene hambre; decide el peso, y la que cuida huevos pelea más) y `NEAR` (no teje pegada a otra).
- Si quedan menos de cinco y ninguna bolsa, cada tres días el viento trae crías de otro lado (`spiderLife`).
- `tearWebs`: un animal grande que pasa por ahí se lleva la tela por delante; los chicos y las víboras pasan por abajo (`HOLLOW`).
- Comerse entre hermanas mira `vf` (hambre): por debajo de 0,3 en el ovillo y de 0,35 en el suelo. Con hambre no hay ninguna otra condición externa.
- La dibuja su tela (`webItems`, en el orden de los que caminan); suelta, `insects.js`. De lejos (`cam.z < HD_Z`) no hay telas.
- `grid.eth` lleva la cuenta de cada cosa que hacen (`telaRobada`, `aranaComeMacho`, `aranaHermana`...): sirve para medir.

### Los elefantes (`ai/elephants.js`, v377)

- Es un animal grande común (ECS, `data/species.js`): lo suyo son cinco trabajos (`EatBranch`, `TrunkBath`, `Greet`, `Vigil`, `LeaveBees`) y sus ganas (`elephantScores`), enganchados en `ai/utility.js` y `systems/ai.js`.
- La familia inicial la arma `elephants(spot)` en `main.js`. En `ai/herd.js` solo guían las hembras y todos los machos se van al crecer.
- `EatBranch` voltea árboles con `cutTree`, igual que un hacha. La fruta de cualquier árbol y las bayas las come con `EatBerries` (`ai/forage.js`): sacude el árbol, y parte de lo que se cae lo aprovechan otros.
- Los cazadores que comen elefante (jaguar y cocodrilo) solo van por crías: está en `data/prey-age.js` y en `ONLY_YOUNG`.
- El cuerpo es grande para la grilla: el alcance de la trompa y el medio cuerpo están en `ai/reach.js`. La cría se agranda con `kidSize`, en `render/entity-render.js`.
- Un termitero nuevo pide `offTrunk` (`world/insects.js`): sin árboles pegados, porque se confundía con el tronco.

### Lo que dan las plantas (v300)

- `data/harvest.js` es la tabla: qué da cada planta, cuándo madura, qué se hace con eso. Para sumar una especie se empieza por ahí.
- `world/harvest.js` lleva la cuenta en la grilla: `fruit` (lo que cuelga), `fallen` (lo caído), `herb` (matas útiles) y `crop` (qué se sembró en cada casilla de campo). Se guardan. `plantK` y `plantList` se deducen de los árboles y no se guardan. Una partida vieja, sin esos datos, los arma al cargar (`initHarvest`).
- El pueblo decide qué falta (`wantOf`), dónde plantar (`orchardPlan`) y qué sembrar (`cropFor`). Los trabajos son `PickFruit` y `PlantOrchard`, en `ai/jobs/villager-jobs.js`; el aceite es una receta más de `world/workshops.js`.
- `world/harvest.js` y `world/insects.js` se importan entre sí: no uses constantes del otro al cargar el módulo, solo adentro de funciones.

### El desierto (`world/desert.js`)

- No sale de la altura y la humedad. `map.painted` guarda el bioma puesto en cada casilla (con el pincel, o el desierto con que nace la isla) y se guarda con la partida. `classify` lo aplica; `layDesert` va al final porque necesita saber dónde quedó el agua dulce para poner los oasis (`map.oasis`, que se deduce y no se guarda).
- Una partida de antes no tiene desierto: aparece solo si lo pintan. `growCacti` pone y saca las matas del desierto después de pintar.
- El clima: `dryAir` (cuánta más sed da) y `blazing` (el mediodía quema, y los animales buscan sombra) se usan en `systems/needs.js`, `ai/utility.js` y `ai/herd.js`.

### Lo que se saca de la roca (v305)

- Las piedras sueltas y las vetas tienen golpes contados (`grid.oreLeft`, `world/ores.js`). La sierra, 4 cargas por casilla (`grid.quarry`, `world/quarry.js`). Las dos se guardan y no vuelven; el volcán puede dejar piedra y obsidiana nuevas.
- `findResource` (`build.js`) prefiere la piedra suelta; si no, una casilla de sierra con entrada (`canQuarry`: al borde o al lado de una ya vaciada). Si no hay por dónde llegar, la saltea un cuarto de día. `foundNone` anota en la crónica que se acabó, una sola vez.
- El hueco es solo dibujo (`pitAt` en `render/ground.js`): no cambia la altura ni los paredones que frenan.

### Pueblos vacíos, ruinas y refugio (v360)

- **Arreglar y recuperar (v363),** en `src/world/ruins.js`: `savable` y `repairCost` dicen qué se salva y cuánto cuesta; `toMend` elige qué arreglar y `mendWish`, con cuántas ganas. Un edificio arreglado entra por `grid.newHuts`, como una obra recién terminada, para que `housing.js` lo arme y lo anote en el pueblo. Las aldeas vacías están en `grid.ghosts` (se guarda); `ghostTowns` filtra las que valen la pena, `chooseSite` (settlers.js) las prefiere y `reviveGhost` les devuelve el nombre.
- `src/world/orders.js` (v362): lo que pide el líder y qué pasa si le dicen que no. `toCommand` elige a quién y qué; `answer` es la decisión del otro (nunca se fuerza); `react`, la del líder según `temperOf`. Lo que se acuerda: `b.hum.order` en el que contestó, `b.hum.defied` en el líder (se olvida a los 8 días). Una condena es `v.sentence` (una por pueblo) y la cumple la tarea `Punish` (`ai/jobs/order-jobs.js`); termina siempre en `settled`, que reparte las consecuencias: `v.fear` y `v.cruel`, que bajan solos. Al que se va lo saca `banish` (settlers.js) con el mismo `v.trek` de las mudanzas, por eso espera si ya hay un viaje en marcha. Command y Punish puntúan 1.95 porque `Uproot` llega a 1.88 cuando el pueblo está tapado de árboles.
- `src/world/ruins.js`. `ruinSystem` corre cada 100 ticks: un pueblo sin gente por 300 ticks muere (`die`) y **sale de la lista**. `village` en `main.js` es quien lleva la lista (`rivals`) y puede cambiar: si muere ese, la toma otro pueblo, así que **`village.id` no siempre es 0**; si no queda ninguno, `village` vuelve a ser `null`. Los números de pueblo no se repiten (`nextTownId`, `grid.lastTown`).
- Una ruina es **otra entidad**: `leaveRuin(w, grid, e, how, tick)` la crea y el que llama destruye el edificio. Su `kind` es `'ruin'` y `was` dice qué era, así ningún sistema la toma por un edificio en uso. Quien destruya un edificio por otro motivo tiene que llamarla.
- `grid.stubs` son los restos de cercas y murallas; `grid.deserted`, las casillas de un pueblo muerto que se van a ir cayendo.
- `st.char` (0 a 1) es lo chamuscado de una casa con gente; lo arregla la tarea `Mend`, que también repara casas abandonadas con poco desgaste.
- **Cómo avanza el fuego** (`src/world/burn-up.js`, v511): `spent` es cuánto se consumió una casilla, `climb` a qué altura va el frente y `blazes` junta las casillas de un edificio en un solo fuego (también el de sus escombros). Si empezó por un rayo lo dicen `grid.fireTop` (árboles) y `st.fromTop` (edificios): quien prenda algo desde arriba le pasa `true` al final a `ignite`. El dibujo quemado sale de `burningTree` y `burningBush` (`render/plants.js`) y de `sootedFrame` (`render/ruins.js`); las llamas, de `faceOf` y `spanOf`, que dan la silueta. Todos los edificios de `CHARS` (`fire.js`) llevan `st.char` y los arregla `Mend`.
- `src/world/shelter.js`: las ganas de refugiarse (`shelterScore`, desde `humanMindScores`). Adentro es `brain.inside`, igual que al dormir. Nadie entra si la casa se quema, si el peligro está más cerca de la puerta o, si no es de piedra, con un tornado encima.

### Las minas de carbón (v334)

- `world/coal-mine.js` tiene todo: las vetas (`layCoal`, una vez por mundo, también en partidas viejas: `grid.coalLaid`), dónde entra una boca (`mouthFits`, `mineSite`), cuándo la quieren (`mineSystem`, `coalGoal`), las ganas de cada uno (`mineScore`) y la ficha. El trabajo es `MineCoal` (`ai/jobs/coal-jobs.js`).
- Las minas viven en `grid.coalMines` (se guarda) y no son edificios. Ojo: `village.mines` es otra cosa, las vetas con mojón de `claims.js`.
- La mina no lleva cuenta propia: cada carga sale de una veta a la vista a menos de `REACH` casillas (`grid.oreLeft`). Cuando no queda, se clausura.
- El carbón no se pica de afuera: `ORE.COAL` está en `oreList` con los demás minerales, así que **lo que busque mineral para picar tiene que mirar de qué clase es**.
- Usos: `coalForge` (herrería) y `burn` en `winter.js` (fogón; `v.embers` guarda la media carga que sobra).
- La roca alrededor de la boca la levanta `ground.js`, como a las cuevas; `render/mine.js` dibuja la entrada, los rieles y el montón. Al que está adentro (`brain.inside`) no se lo dibuja ni se lo toca: se toca la mina.

### Ballenas: aceite y barco ballenero (v369)

- `world/whaling.js` tiene la varada (quién la vio: `village.whales`; cuánto le queda: `o.blub`, `o.bon`, `o.meat`), qué es un pueblo muy avanzado (`advanced`), cuándo se puede cazar (`spare`, con lo que vieron: `village.seenWhales`) y la salida del barco (`voyage`: sail, chase, tow, flense, home, en `boat.trip`). Corre antes de `boatSystem` y deja en `grid.shipsOut` los barcos que están en el mar.
- Lo que hace la ballena (escaparse, quedar arponeada, cansarse) está en `world/whales.js`: `fleeShip`, `hooked`, `shipScare`.
- Los trabajos son `Flense`, `WhaleHunt` y `UnloadShip` (`ai/jobs/whale-jobs.js`). El que está a bordo no decide otra cosa hasta volver (`think`, en `ai/utility.js`).
- `boat.hands` y `boat.trip` no se guardan: al abrir una partida el barco amanece en el puerto con lo que tenía en la bodega.
- El ballenero no amarra pegado al muelle: fondea donde entra entero (`roads`, en `world/fishing.js`).
- Las lámparas están en `world/lamps.js` (`st.lamp`: hasta cuándo queda prendida).

### Los muertos y la despedida (v343)

- `deathSystem` le saca `Person` al muerto. Antes, `whoWas` (`world/farewell.js`) guarda en `Carcass.who` quién era: nombre, rango, pueblo y qué era para cada uno (`ties`). Todo lo que hable de un muerto sale de ahí.
- **Nadie se entera solo.** `farewellSystem` (cada 10 ticks) mira quién ve un cuerpo (`brain.saw`), quién se lo cuenta a quién y, al día, quién se da cuenta de que no volvió. El duelo (`Grief`) empieza recién ahí (`learn`).
- `feelAt` decide qué siente cada uno; `willOf` y `buryScore`, quién se ocupa; `riteOf`, si entierra o quema.
- El entierro vive en `Carcass.fare` (se guarda): `phase` va de `go` a `wrap`, `carry`, `dig`, `call` y `bye`. Si el que se ocupa lo deja, otro sigue desde ahí. Envuelto, la carne pasa a `fare.meat` y el cuerpo queda en 0,01: así ningún carnívoro lo busca. Si lo abandonan, vuelve.
- Una casilla en diagonal puede quedar a más de 1,9 del cuerpo: al llegar se compara con `NEAR`, no con 1,5.
- El cementerio es `village.graves`. La tumba es una `Structure` de clase `memorial`, con `rite`, `rank` y `went`.

### Peleas y objetos hechos a mano (v345)

- `world/brawl.js`: lo que le hicieron a cada uno (`brain.hum.wrong`: robo, celos, golpe), cuánta bronca le tiene al otro (`rage`) y si lo encara. Las tareas (`Brawl`, `PartFight`, `Filch`) están en `ai/jobs/brawl-jobs.js`. Las peleas en curso, en `grid.brawls`.
- **Nadie contagia una crisis a golpes.** En la prueba de la semilla 11 una sola furia dejó a los 14 con moretones y 12 crisis: pegaba sin parar y cada golpe subía el estrés del otro hasta hacerlo estallar. Ahora la furia se gasta en cinco golpes, los demás pueden ir a agarrarlo (`rampage`, `job.held`) y un golpe no lleva el estrés más allá de 0,8.
- `ai/fisher-mind.js`: lo que cada aldeano sabe de los lagos (`brain.hum.w`: cuántos peces vio, cuántos llegó a ver y cuándo) y si pesca o lo deja descansar (`restBelow`, `sparing`, `willFish`, `catchPlan`). Para que cuiden más o menos se toca `restBelow`. La caña (`Rod`) se consigue con `getTackle` y `gearStep`, en `villager-jobs.js`.
- Trampa: quien mata una criatura y se la lleva entera tiene que tener su causa en `WHOLE` (`world/remains.js`); si no, el cuerpo queda en el mapa.
- `world/bow.js`: cuchillo, cuerda, arco, flechas, caña y red; qué falta fabricar (`wantedGear`, que usa `workshops.js`) y el vuelo de la flecha (`grid.arrows`). `ai/jobs/bow-jobs.js`: defender, cazar patos, juntar plumas y flechas. Se dibujan en `render/arrows.js`.

### El simulador de peleas (`world/arena.js`, v526)

- Se abre desde Mundo nuevo (`ui/arena-menu.js`). `params.arena` guarda lo elegido y `grid.arena` la pelea; con eso puesto, `worldStep` en `main.js` corre `arenaStep` en vez del mundo entero: nadie nace, come ni envejece, no se guarda y los logros quedan apagados (`off` en `core/achievements.js`).
- **Una especie nueva aparece sola** si tiene su herramienta en Vida y está en `SPECIES`, o en `DEFENSE` y `BODY` (`ai/fight.js`) si es criatura chica. A una criatura chica ponele además lo que corre (`RUN`) y su medio largo (`LONG`) en `arena.js`. Si nada o vuela, va en `SWIM` o `FLY` de `arena-free.js`.
- **Los lugares** (`PLACES`, v584): `arenaTerrain` arma cada uno; el que tiene monte o sierra lleva su línea en `CLEAR`, el tamaño del claro, y `can` no deja salir de ahí. El claro tiene que ser redondo y sin huecos: los que pelean van derecho, no buscan camino, y uno metido entre dos árboles dejaba la pelea en empate.
- **Los que nadan o vuelan** (`world/arena-free.js`, v582): `f.how` dice cómo se mueve en ese campo: `swim`, `fly`, `float` (uno de tierra en el mar), `stuck` (varado) o nada. Los dos primeros no usan `near`, `freeSpot` ni el movimiento de `settle`: tienen rumbo (`c.hx`, `c.hy`), doblan de a poco y van en pasadas (`f.mode`: `in` ataca, `off` da la vuelta, `perch` posado). `f.grip`: prendido; `f.stun`: panza arriba. A uno volando (`highUp`) solo lo alcanzan otro que vuela y el arquero. Todo lo que pregunte por dónde se puede ir usa `can`, no `grid.passable`: en el campo «Mar» no hay ninguna casilla que se pise. **Trampa:** ahí hay que llamar a `initLakes`, o la foca, el pingüino y el cocodrilo se dibujan caminando sobre el agua; y el de tierra lleva `Mover.stroke` para que `flood.js` no lo arrastre a la orilla.
- No hay tabla de quién gana: cuentan la vida, el golpe de `DEFENSE` y las armas de `military.js`. Lo único propio es `hide`: cuánto pasa el cuero según el tamaño del que pega (la piña casi nada contra uno enorme).
- **Los bandos** (v530): `SIDES` son los seis que puede haber y el número de un bando es su lugar ahí. En `sides`, `null` o vacío quiere decir que ese bando no juega: no supongas que son dos ni que van seguidos. `homes` da hacia qué lado del campo está cada uno, y también hacia dónde escapa.
- **Trampa:** nada de la pelea puede salir del número de entidad (`f.e`): los de un bando los tienen seguidos y siempre les tocaban los mismos turnos y lugares, así que uno ganaba más. Para repartir se usa `f.luck`. Para comprobarlo, muchas peleas entre bandos iguales.
- **Huir y perseguir** (v546, solo en «Cada uno decide»): nadie sale de la isla y `score` no cierra la pelea mientras haya vivos de dos bandos (`T.live`), salvo que quien juega la corte (`A.stop`, botón «Terminar») o pasen 9 minutos sin un golpe. `f.flee` es que se escapa; `run` prueba 16 rumbos y va al que más lo aleja sin meterse al agua, y a `AWAY` casillas para a descansar (`f.hide`). `rally`, si vuelve. `wants` decide si uno lo corre o lo busca (`URGE`, las ganas de su especie, más coraje, heridas, cansancio y si lo alcanza); `f.after` es a quién, y `f.seek` que está lejos y va al paso. `ctx.idle` sube cuando nadie toca a nadie y empuja a todos a definir: sin eso quedan dando vueltas a la isla. Una especie nueva que cace o cargue lleva su línea en `URGE`; si no, sale de su nivel en `FOODWEB`. **Trampas:** `near` no deja pegar a quien está justo arriba o abajo, pero al que persigue sí, porque si no lo empuja por todo el campo sin tocarlo; y el que empieza a huir tiene que soltar el tiro (`f.shot`), o al volver se corta el paso del mundo.
- **Nombre puesto por quien juega** (`world/own-name.js`, v558): en la gente es `Person.name` con `Person.own`. Mientras se escribe en la ficha (`naming` en `main.js`), `showPanel` no la redibuja. Al abrir una partida, `givenNames` (`core/lang.js`) avisa cuáles son para no traducirlos.
- **Nombres** (v541): cada unidad de `sides` puede llevar un tercer dato, la lista de nombres en orden (`['wolf', 4, ['Luna']]`). `tidyNames` les saca `<>&"` al guardar y al leer, por eso se escriben sin escapar; al mostrarlos van con `ownName` para que no se traduzcan, y adentro de una frase con `asOwn` (dos marcas invisibles que lee `core/lang.js`): si no, un lobo llamado «Oso» salía «Bear» en inglés. En la pelea están en `f.name`.
- Los que pelean se mueven con `settle`, no con `movementSystem`; `Mover.path` se llena solo para el dibujo.
- Para probar sin la pantalla: `__sb.fight({ sides: [[['man', 100]], [['bear', 1]]], place: 'meadow', mode: 'end' })` y `__sb.simulate(n)`; el resultado queda en `__sb.grid.arena.over`.

### Lo que siente cada uno (v344)

- `emotionOf` (`world/feelings.js`) mira a uno y devuelve lo más fuerte que siente y por qué; `feelingsSystem` lo deja en `brain.emo` cada 10 ticks. `critterFelt` hace lo mismo con las criaturas chicas, en el momento de abrir la ficha.
- Un momento nuevo desde otro sistema: `feel(w, e, 'orgullo', 'terminó su casa', tick, cuántoDura)`. Una emoción nueva: `FEELS` y su dibujo en `ART` de `render/status-icons.js`.
- Es para mostrar: hoy ninguna decisión lee `brain.emo`. Lo que mueve a cada uno sigue siendo su carácter, sus necesidades, el estrés y el duelo.

### Ranas y charcos (`world/frog-pool.js`, v409)

- `poolRoom` dice para cuántas alcanza el agua que queda; `crowdedOut`, si esta se va; `scentOfWater`, hacia dónde (lagunas con lugar a 26 casillas o menos). El viaje es el de siempre (`dispU`, en `critters.js`), con `dispFull` puesto. `divePoint` elige un lugar libre del agua que se ve, con el cuerpo entero adentro.
- `openUp` (`world/puddle.js`) agranda el agua de un charco de una casilla. Lo suman igual `syncWater` (el dibujo) y `softAt` de `waterline.js`: si cambia uno solo, los animales se paran donde no es.
- **Trampa:** `spreadStill` corre el dibujo de los que están quietos juntos. A las que están bajo el agua no: las sacaba al barro.

### Nenúfares (v308)

- `world/lilies.js`: cada mata está en `critterState.lily` (lugar, tamaño) y se guarda. Las hojas salen del número de la mata y no se guardan; `lilyPads` da las que hay ahora (agua, época y tamaño de la mata).
- Una rana posada tiene `pad` (el número de su hoja) y está sobre una casilla de agua: quien pregunte si una rana está en el agua tiene que mirar `pad` primero. `hopTo(..., pad)` la lleva; cualquier otro salto la saca. Si la hoja desaparece, `frogStep` la mete al agua.
- `render/lilies.js` corre cada hoja (`sx`, `sy`) con el vaivén y con quien nada; el dibujo de la rana suma lo mismo.

### Lugar en el suelo

- **El castillo crece sobre el campamento** (v346): `drawnBox` pasa de 5x4 a 7x6 y la fogata sale al costado. `onCastle` (`townplan.js`) guarda ese lugar desde el principio; todo lo que elija dónde construir tiene que respetarlo. `fireSpot` esquiva los edificios que `refreshCovered` deja en `grid.roofs`.
`world/ground.js` dice dónde no se puede arar ni construir. `world/dry-land.js` dice si el dibujo entero de un edificio queda en seco (`CASTLE`, `HOUSE`). `world/waterline.js` dice dónde se ve el agua (la orilla dibujada se mete hasta media casilla en la tierra: `grid.passable` no alcanza) y `ai/dry-bed.js` levanta al que se echó mojándose; si un trabajo nuevo deja a alguien echado, elegí el lugar con `dryFor`. Si cambia la curva de `shoreAt` (`render/water.js`), cambiá también `landAt`. `world/duck-nest.js` elige dónde anida la pata (el puntaje está en `nestSpot`) y la devuelve al agua (`backToWater`). `world/spacing.js` separa piedras, vetas y hormigueros: sus dibujos (20 px) son más anchos que la casilla (16), así que dos en casillas pegadas se pisan. `tidyGround` corre una vez por mundo (`grid.tidied`).

**Hasta dónde hace pie** (`world/wading.js`, v376): `waterDepth` da la distancia a la orilla que se ve, en casillas (`grid.lakeRank` va por casilla y no alcanza), `wadeClear` dice si se puede ir caminando derecho y `wadeSpot`, dónde pararse. El dibujo mide lo mismo con `depthAt` de `render/water.js`. Un ave de patas largas nueva usa estas.

### Colisiones

`world/solid.js` da a cada objeto su **huella**: dónde se apoya su dibujo en el suelo (elipse o rectángulo). Se compara con los pies del que pasa (`Position.y + 0.35` en animales grandes y aldeanos; `c.y` en criaturas chicas).

- **Hay dos clases de animales y todo peligro va en las dos.** Los grandes y la gente tienen `Position` y `Mover` (la lava los quema en `burnBeings`, `volcano.js`); las criaturas chicas (`grid.critters`: oso hormiguero, mono, jaguar, aves...) no, y van por `lava-life.js` y `fire-life.js`. Un sistema que recorre `Position` se las saltea.
- **Soltar en un lugar que no se pisa** (`src/world/anywhere.js`): la marca `out` (en `Mover` o en la criatura) y `swim` (en `Mover`) dicen que está saliendo solo. Mientras la tengan no piensa, no choca y nadie lo empuja; no lo teletransportes a tierra (`rescueStranded` ya los saltea).
- `findPath` paga de más por esas casillas (`solidCost`), pero **`grid.passable` no cambia**: ahí impasable quiere decir agua, cerca o lava, y media docena de sistemas lo usan para saber si alguien se ahoga.
- **Trampa** (v600): al redondear una esquina, `movement.js` apunta un poco hacia la casilla que sigue. Si esa quedaba para atrás, los dos tirones se anulaban justo a media casilla y el animal se quedaba clavado caminando en el lugar. Por eso no se suma cuando queda para atrás. Para buscar trabas: `herramientas/susurros/trabados.js`.
- Al andar, `slide` lleva el cuerpo por el borde de la huella. Lo llama `movement.js`, y para las criaturas chicas `critterSystem`, después de que cada una dio su paso.
- Quien lleva mucho rato pegado a algo lo cruza (`sol.ghost`): es la salida de emergencia para que nadie quede trabado. Si una especie la usa seguido, su destino está cayendo adentro de un objeto: corregí el destino.
- Una huella con `soft` (un nido) deja entrar a las especies de esa lista y a quien va justo ahí (`nestOk`). A una casa solo entran la gente, los perros y los gatos. Los cuerpos muertos los rodea `keepApart`, no `solid.js`, porque se mueven cuando alguien los arrastra. Para medir quién pisa qué: `herramientas/encimado/pisadas.js` (cambiá `N` por la cantidad de miradas).
- **Sin colisión a propósito:** el trigo y los demás cultivos, las flores, el pasto, los brotes, los caminos, la plaza, el muelle, las tumbas abiertas, las puertas para la gente, los planos sin terminar, los restos de cercas, las bocas de madriguera, las telas de araña y la manta del comerciante.
- Un objeto nuevo que ocupe lugar necesita su huella en `tileShape` (una casilla) o `bigShapes` (varias). Si cambia el dibujo de algo, revisá que la huella siga a su pie.
- Entre dos cuerpos: `world/bodies-apart.js` (`keepApart`), justo después de `movementSystem`. Empuja menos que un paso, nunca saca a un quieto de su casilla y saltea a los que se nombran en su `job`. Una especie nueva necesita su medio largo en `LONG` (o `SMALL`): lo usa también el dibujo.
- Entre criaturas chicas, tiburones y peces: `smallApart`, en el mismo archivo, después de que cada una dio su paso. Solo se corre la que avanza, y siempre menos de lo que avanzó. Un estado nuevo que se hace pegado a otro (cortejar, mamar, montar) va en `CLOSE`; uno en que el cuerpo no se ve, en `HIDDEN`. Para contar: `herramientas/encimado/cuerpos.js`.
- De cerca, piedras y criaturas de tierra se dibujan dentro de `drawEntities`, ordenadas por los pies con todo lo demás.

### Los poderes (v310)

- **Estar en el aire** es el estado `aloft` (en `Mover`, o en la criatura o el insecto): `{ by, z, … }`, con `by` = `'mano'`, el id de un tornado, `'nido'` (un pichón que vuelve) o `null` (cae). Lo mueve solo `airTick` (`src/world/powers.js`). Mientras dura no piensa ni camina: **todo sistema nuevo que mueva o lastime por estar en el suelo tiene que saltear a los que lo tienen**. `x, y` es su lugar en el suelo, justo debajo.
- Al tocar el suelo, `settle` le da a cada especie el estado con el que sigue. **Una especie nueva necesita su caso ahí** (y su altura en `LOW`, para que la mano no la tape).
- El tornado (`src/world/tornado.js`, `grid.tornados`) y el susto del rayo (`grid.boom`) espantan por `gale`: los animales grandes y la gente con la tarea `FleeFire` (`hazardNear` en `volcano.js`), las criaturas chicas con `galeRun`. Nada de eso se guarda en la partida.
- **La mano y la tortuga patas arriba** (`src/world/turtle-hand.js`): tocarla o levantarla con la Mano la da vuelta. `c.tip` (0 a 1) es cuánto giró: lo avanza `carry` si está en la mano, o el paso de la tortuga si fue un toque.
- La mano sigue al puntero en cada cuadro (`holdStep` en `main.js`), también en pausa. El dibujo del embudo, del rayo y de la mano está en `src/render/powers.js`.

- **El sol fuerte** (v417, `src/world/sun.js`): `grid.sun` es el tick hasta el que dura; no se guarda, como el resto del tiempo. Mientras está, `weatherSystem` no sortea nada y `grid.hot` queda en verdadero. La lluvia de Divinidad lo apaga. El dibujo es `src/render/sun.js`.
- **La balanza** (v332, `src/world/balance.js`): elige a todos al tocar y la onda (`grid.balance`) los va alcanzando. Causa de muerte `balanza`: no deja cuerpo (`death.js`, `remains.js`). Una criatura nueva que viva fuera de `grid.critters`, `grid.bugs`, los nidos o las entidades con `Health` hay que sumarla en `everyone`. No se guarda: `endBalance` la termina antes de guardar.

- **El susurro** (v531, `src/world/whisper.js`): `whisper` deja la idea en `whisp` (en el `Brain` o en la criatura) y `whisperSystem` la hace escuchar y contestar (`heeds`: siempre que sí, con lo que le pesa en `why`; no, solo si es imposible). En «Andá a un lugar», `heeding` le gana a todo en `think` menos al fuego, un parto y desfallecer (`rests`); las demás ideas suman en `heedScores`. El viaje lo arma `src/world/voyage.js`, que mezcla tierra y agua en un mismo camino, y lo siguen la tarea `Heed` (`ai/jobs/heed-jobs.js`: animales grandes y gente) y `src/world/heed-small.js` (las diez criaturas chicas de tierra de su lista `WALK`). `sway` es el carácter prestado por un día: lo suman `mindOf` y `mindOfC`, y quien quiera el heredado pide `born`. `faith` es cuánto cree en la voz. `doubt` es la desconfianza hacia quien manda: `doubtShare` la leen `society.js` (aprobación) y `revolt.js` (lealtad). Una idea nueva va en `IDEAS`, `heeds`, `accept`, `follow` y `DOING`. Trampas: `ctx.village` llega cambiado después de la IA, usá `ctx.root ?? ctx.village`; las ranas ya usan `c.voice` y la gente `b.told`. En el celular la ficha se esconde con una herramienta en la mano, salvo con la clase `talking`.
- **Fuera de sí y en paz** (v570): el estado vive en `mad` y `ease` (en el `Brain` o en la criatura) y se pregunta con `madOf` y `calmOf` de `src/world/mad.js`, que no importa nada: usalo desde cualquier lado. `src/world/frenzy.js` elige a quién se le tira (`pickFoe`), pega (`lash`) y mueve el cuerpo de los chicos (`frenzyStep`); los grandes y la gente usan la tarea `Frenzy` (`src/ai/jobs/frenzy-jobs.js`). Una especie chica nueva se suma a `GO`, con cómo y a qué velocidad se mueve: la que no está ahí no puede enloquecer. `M.o` guarda de dónde salió, para volver al mismo estado; al guardar la partida se guarda desde ahí. Un ataque nuevo tiene que mirar `calmOf` (en los grandes, sumarlo a `FIGHTS` o `KILLS` de `src/ai/utility.js`).

### Bombas, meteoritos y radiación (v325)

- `src/world/bombs.js`: `drop` pone algo en `grid.falling` (va por ticks y no se guarda); al llegar, `explode` lastima, voltea, prende y abre un cráter en `grid.craters` (se guarda). `BOMBS` tiene el tamaño de cada una. `grid.boom` lleva su radio (`r`) y su clase (`k`) para `gale`.
- `src/world/fish-cross.js` (v453): la crecida entre lagos. `grid.soak` es cuánta agua juntó el suelo y `grid.rills` los pasos abiertos (se guardan). El pez que cruza está en `s === 'ford'`: fuera del agua de su lago, así que `pondStep` lo atiende antes de preguntar si está mojado. En el pato, `roeIn` es de qué lago son los huevos que lleva (`gut` ya lo usan otros animales).
- `src/world/brook.js` (v472): qué casillas tapa la crecida. `grid.brook[i]` es 1 donde corre ahora (null sin crecida; no se guarda, se rehace con `grid.rills`). El cauce se dibuja y se simula con la misma cuenta, `bedOf`: si se cambia la forma, cambia en los dos lados. Todo lo nuevo que nazca, se plante o se cave en el suelo tiene que mirar `grid.brook`; `herbFree`, `canFlower`, `plantable` y `antSoil` ya lo hacen.
- `src/world/succor.js` (v451): la ayuda entre pueblos del mismo reino. `village.smoke` es hasta cuándo se ve el humo y `brain.succor` lo que decidió cada guardia. La tarea `Succor` usa por dentro la de `Defend`, con el pueblo atacado como `ctx.village`. Trampa: `Defend` termina apenas el enemigo huye; si `start` vuelve a elegir a uno que ya huye, el guardia empieza y termina en cada tick y no hace nada más.
- `src/world/fox-move.js` (v449): la mudanza de los zorros. `brain.fuss` es la inquietud de la madre, `brain.moving` la madriguera que deja y `brain.held`, en el cachorro, quién lo lleva. Para llegar a un cachorro no esperes a que se vacíe el camino: su casilla está ocupada; alcanza con estar cerca.
- `src/world/pottery.js` (v448): barro cocido. `potterySystem` decide cada 200 ticks qué falta y qué ya se secó (`village.clay`), porque `wantedRecipe` no recibe el tick; `DigClay` está en `ai/jobs/clay-jobs.js` y los pocitos en `grid.clayPits`. Una casa de ladrillo es de nivel 3 con `st.brick`: para dibujarla o nombrarla usá `houseLook` y `upgradeOf`, no `LEVELS[st.level]`.
- `src/world/shield.js` (v445): el escudo. Todo golpe nuevo contra una persona tiene que pasar por `guardHit`, que descuenta lo que para. `nextArm` dice qué le falta hacerse a un soldado.
- `src/world/mine-fall.js` (v443): `mineFall` derrumba una mina de carbón (bomba y terremoto). Baja `m.prog` y `m.wood`, así que la reabre el mismo trabajo `MineCoal`; `m.fell` dice que fue un derrumbe y no una mina nueva.
- **Los nidos los rompe `wreckNests`** (v341, `bombs.js`): cada especie guarda el suyo en otro lado (`c.home`, `c.nx`, `c.nest`, `c.eggs`, `critterState.*Nests`, entidades `Egg`), así que un nido nuevo hay que sumarlo ahí. El cangrejo sin cueva tiene `home` en `null` y `site` es donde va a cavar.
- `grid.craterAt` marca las casillas de cráter: sin pasto, sin carbón encima y sin plantas. Si alguien construye o ara ahí, esa parte queda rellenada (`fill`). El dibujo es la forma `crater` de `diggings.js`.
- `src/world/radiation.js`: `map.rad` son los días que le quedan a cada casilla (se guarda). `classify` pone el bioma `waste` encima y deja el de antes en `map.under`: **para saber qué árbol va, no mires `map.bio` en tierra radiactiva**, usá `wildTreeKind`. Los seres juntan `dose` y se enferman de `radiacion` (`ILLS` y `DISEASES`). `exodus` muda al pueblo con la misma evacuación del volcán (`v.evac.rad`).
- **Irse de un lugar peligroso** (v352, `src/world/safe-place.js`): `brain.place` guarda lo que cada adulto vio (`seen`) y cuánto teme vivir donde vive (`fear`, 0 a 2). Los pesos están en `DREAD`; cuánto tienen que temer para irse, en `rooted`. El viaje es `v.evac.safe` (la tarea `Evacuate`, como el volcán y la radiación) y la mudanza, `settleAt`. `chooseSite` recibe `safe` y descarta lo que alguno recuerda como peligroso. Un peligro nuevo se suma en `DREAD` y en `dangers`. Desde la v592, si no hay lugar seguro a menos de `FAR` casillas **a pie**, si casi nadie encuentra el camino o si ya se mudaron una vez (`MAX_MOVES`), se quedan (`holdOn` anota `v.stay`): por `STAY` no se vuelve a discutir la mudanza y `stand.js` les da más firmeza para hacer frente. El que no encuentra camino lo anota en `brain.noWay` y sigue con su vida (`cutOff`) en vez de quedarse sin tarea.
- **Trampa: `maxNodes` de `findPath`** (v592, `src/ai/pathfinding.js`): es el tope de casillas *distintas* que se miran. Hasta la v585 contaba también las repetidas de la cola, y un viaje largo se quedaba sin cuenta aunque hubiera camino (ni con 90.000 en un mapa de 25.680). Si alguien «no encuentra camino», mirá esto antes de subir el número.
- **Vivir en comunidad** (v358, `src/world/together.js`; las tareas `LendHand`, `Council` y `MakeUp` en `src/ai/jobs/together-jobs.js`): todo pasa por la decisión de cada uno, y ninguna función le pone una tarea a otro. `willLend` (dar una mano, una respuesta por obra y dueño en `hum.asked`), `agree` (comprometerse en la reunión, `hum.vow` por dos días, que solo hace que elija antes esa tarea), `wantsToGo` (ir a la reunión) y `forgives` (perdonar) tienen cada una su umbral. `hum.hands` es quién ayudó a quién. La reunión vive en `v.council` y la llama el que está preocupado, no el líder. Las historias (`tales`) salen solo de lo que esa persona vivió o le contaron (`hum.lore`). De noche, `togetherScores` baja las ganas de trabajar. Fuentes: Canadian Encyclopedia (los "bees" de los pioneros), Wiessner 2014 (charlas junto al fuego), Smith 2017 (narradores y cooperación) y Dunbar 2022 (tensiones de vivir en grupo).
- `src/world/waste-life.js` (v339): cada medio día. `map.radDays` son los días que lleva envenenada cada casilla y `map.wild` lo que le creció (`WILD` en `trees.js`); los dos se guardan. Pintada desde Terreno vale `RAD_PAINTED` (255) y no baja nunca: al usar `rad` como fuerza, ponele tope.
- `src/world/mutants.js` (v339): `genes.mut` (en los bichos chicos, `c.mut`) es la marca de nacimiento y se hereda; `scar` es la secuela del que estuvo muy enfermo (ve menos, puede quedar estéril). La gente no lleva marcas.
- En el dibujo del suelo, un tono NaN deja la casilla transparente: cuidado con elevar un número negativo (así quedó un agujerito en los cráteres de la v325 a la v330).
- `src/render/blasts.js`: lo que cae, la explosión (`grid.blasts`, en tiempo real), el temblor y las motas de noche.

### Si hay varias IA publicando a la vez
- Antes de unir, `git fetch origin main` y que tu commit salga **de ese** `main`. Nunca muevas la rama a un `main` nuevo dejando tus archivos viejos en el disco (`git reset --soft`): el commit borraría lo que publicó el otro. Pasá tu cambio con `git cherry-pick`.

### La gran ola (v550)

- `world/wave.js` es solo el agua: al tocar mide cada casilla desde la orilla (`shoreOf`: positivo tierra adentro, negativo mar adentro) y cuesta más cuanto más sube el suelo. `levelAt(t)` dice hasta dónde llega en cada momento, y de ahí salen la profundidad (`depthOf`) y el empuje (`pushAt`). Dura 790 pasos y vive en `grid.wave`; **no se guarda con la partida**.
- `world/wave-hits.js` es lo que hace: `washed` marca a quien lleva el agua. Mientras lo tiene **y hay ola**, no piensa ni camina (`systems/ai.js`, `critters.js`, `insects.js`, `flood.js` lo saltean). Preguntá siempre por las dos cosas, porque `washed` puede quedar guardado.
- `world/wave-mind.js` es quién se entera y cómo (`V.know`). `brain.wave` es el recuerdo de haber vivido una y sí se guarda. Huyen con `FleeFire`, para arriba y lejos del mar.
- El fondo al aire se hace poniendo `grid.lakeWet` en 0 en casillas de mar; al terminar vuelven todas a 1. Los lagos no se tocan.

### Plantas rotas (v565)

- `world/torn.js`: `grid.torn` guarda cada planta que rompió la ola: quebrada (`cut`, rebrota), tirada (`out`, se seca y se deshace) o por nacer (`seed`). `hold` dice cuánta agua aguanta cada especie. Mientras espera nacer, `growCacti` no la repone (`awaited`).
- Lo que queda de un árbol cortado o quebrado lo dibuja `stumpFrame`; el cactus gigante tiene lo suyo (`brokenCactus`, `stumpLook` en `cactus-fire.js`). Si aparece una planta que no es de madera, dale ahí su propio dibujo.

### Revivir (v544)

- **El alma va con el cuerpo.** `world/soul.js` guarda lo que se pierde al morir en `Carcass.soul` (los grandes y la gente: los componentes tal cual, con su número; las chicas: una copia de la criatura). `makeTomb` lo pasa a la tumba (`Structure.soul`). Si un componente nuevo se saca al morir, sumalo a `LOSES`; si una criatura chica tiene un objeto propio que importa, sumalo a `DEEP`.
- `world/revive.js` trae de vuelta; los números de los seres no se repiten, así que vuelve con el mismo y todos lo reconocen. Lo levanta con `fling`: al apoyarse, `powers.js` (`settle`) le da un estado válido en tierra, en el agua o en la lava.
- `world/risen.js` decide cómo lo toma cada uno: solo reacciona el que sabía que había muerto (`brain.dead`) y lo ve, o se lo cuentan. El que volvió lleva `reborn`; los demás, `risen`. **Ojo:** `back` ya lo usan las criaturas chicas para otra cosa.
- No se puede traer a los insectos, al que tragaron entero ni al tiburón (no dejan cuerpo), al que se pudrió, ni a los de tumbas anteriores a la v544.

### La suerte: bendición y maldición (v536)
- **La muralla y las cuevas** (`clearMouths`, en `src/world/town.js`): `placePlan` no deja levantar nada donde `onCave` da verdadero, así que ninguna casilla del contorno puede caer ahí. Si agregás otro lugar donde no se construye, el contorno lo tiene que esquivar o la muralla queda con un hueco que nadie cierra.
- **Lo que un ser chico lleva encima al guardar** (`src/world/carried.js`): `packCarried(c, o)` copia la suerte, la fe, el susurro, el carácter prestado y las sospechas. La usan los cuatro lugares que guardan criaturas e insectos (`critter-life.js`, `insect-life.js`, `termites.js`, `swarms.js`); un campo nuevo de ese tipo va ahí una sola vez. **Trampa:** las que duermen adentro del nido entran al mundo un rato después de abrir la partida, cuando las listas de marcados ya están armadas; `adopt` las anota y cada sistema las recoge con `arrivals()`.
- `src/world/luck.js` no importa nada, así se usa desde cualquier lado: `luckOf(w, quién)` da 1, -1 o 0, y `good(suerte, p)`, `bad(suerte, p)` y `times(suerte, siBien, siMal)` corren una probabilidad o un número. **Todo azar nuevo que le toque a un ser vivo (enfermarse, acertar, sanar) pasa por ahí.** `escapes()` decide si se salva de milagro; `NEVER` son las causas de las que nadie se salva.
- La marca es `luck` en el `Brain` o en la criatura. `world/bless.js`: `bless` marca, `luckSystem` corre justo antes de `deathSystem` (compara la vida con la del paso anterior y corrige el golpe), y `omen` es lo que cada uno sospecha de otro. Las tareas `FollowLuck` y `ShunLuck`, en `ai/jobs/luck-jobs.js`.

### La nave nodriza (v598)
- `src/world/mothership.js`: `grid.nave` (no se guarda) y `grid.naveLog` (se guarda: pilotos y a quiénes conocen). `shipTick` corre justo antes de `airTick`. El que sube está `aloft` con `by: 'nave'`; adentro lleva `in: true`, que en los grandes pone `inDen` y en las criaturas `away`, y su lugar en el mapa sigue siendo aquel de donde se lo llevaron: por eso guardar en el medio no pierde a nadie.
- `src/world/mothership-mind.js`: quién la ve, corre o mira (`know`), y lo que recuerda el que volvió (`brain.ufo`, `c.ufo`). Los grandes escapan con `FleeFire`; las criaturas, con `shipRun`. La tarea del recién devuelto es `ShipDazed` (`Dazed` ya es del que revive).
- `src/render/mothership.js`: el dibujo y `shipLights`, las luces de noche.

### La enfermedad zombie (v589)
- `src/world/zombie.js`: la infección, la conversión, la mordida, la cura, la ficha y lo que piensa la gente. El infectado lleva `zv` y el inmune `zimm` (en el `Brain` o en la criatura). El zombie es el mismo ser, con `mad.z`: va por el camino de los que están fuera de sí (`mad.js`, `frenzy.js`), así que todo lo que ya sabía no tratar con un loco sirve también para un zombie. `madOf` da los dos: el que solo valga para uno mira `mad.z`.
- La persona que se convierte pierde `Person`, `Home`, `Mood` y los demás componentes de gente, que quedan en `mad.was.has`. `cureZ` se los devuelve, y `soul.js` y `death.js` guardan a la persona de antes, así `revive` la trae sana. **Trampa:** una entidad con especie `human` puede no tener `Person`: quien cuente o liste gente tiene que pedir `Person`, no mirar la especie.
- `undeadStep` mueve a los chicos y a los insectos; `ai/jobs/zombie-jobs.js`, a los grandes y a la gente. `zombieSystem` corre cada 20 pasos y solo si existe `grid.zombies`.
- `hooks` vive en `mad.js` y no en `frenzy.js` porque los dos se importan entre sí: al arrancar, `zombie.js` lo usaba antes de que existiera.
- Una especie nueva entra sola. Si vive pegada o enterrada, mirá `GO` en `frenzy.js`. El dibujo es una mezcla sobre el cuadro terminado (`marks.js`, `blight.js`), y `insects.js` cambia los colores de los que se dibujan a mano.

### La peste (v529)
- `src/world/plague.js`: el contagio, el curso de la enfermedad y lo que piensa la gente. Vive en `Sick` (gente) y `Vital.ill` (animales) con el tipo `peste`; `disease.js` y `vitality.js` la saltean para que no la cuenten dos veces. Corre cada 20 pasos y solo si existe `grid.plague` (la cuenta del brote, se guarda; pasa a null cuando no queda nadie enfermo).
- `src/world/sick-ways.js` (v563): cómo la pasa cada animal. `WAY` dice la manera de cada especie (aparte, mata, cueva, junto, sol, agua, rama): una especie nueva que no esté ahí se aparta. De ahí salen el lugar donde se echa (`restPlace`), las ganas que se apagan (`sickScores`, `sickScoresC`) y la ficha (`plagueRows`). Una tarea alegre nueva va en `LIVELY`.
- `src/render/blight.js` (v569): la peste de los que se dibujan desde arriba. Un nadador nuevo en `from-above.js` devuelve su cuadro con `ailing(...)`, que necesita su columna (`P`) y su medio ancho. En tierra sigue siendo `marks.js`.
- **Trampa:** los animales se curan solos comiendo (`needs.js` y `vitals.js`), y eso tapaba el daño de la peste. Toda enfermedad que gaste salud tiene que frenar esa cura (`illHeal`).
- Los inmunes: `Immune.peste` y `Vital.imm.peste`. `disease.js` también escribe en `Immune`: tiene que sumar, no pisar el componente.
- Un mamífero nuevo va en `FURRY`, y si cae fácil o se salva distinto, en `EASY` y `SAVES`. Las demás especies se contagian solo entre ellas.
- `ShunSick` (`ai/jobs/plague-jobs.js`) es alejarse de un enfermo; el enfermo que se aparta usa `SickBed` con `job.apart`.
- El cuerpo muerto de una persona puede conservar `Sick`: antes de dibujar a un enfermo hay que mirar que no sea un cuerpo.

### Fuego, lava, agua y terremoto de Divinidad (v416)

- `src/world/elements.js`: `pour` pone un chorro en `grid.pours` (va por ticks y no se guarda) y `poursTick` lo hace caer. Al tocar el suelo es el fuego de `fire.js` y la lava de `volcano.js`: no hay un segundo sistema. En el agua sube `map.elev`, y si asoma tierra devuelve `land` para que `main.js` vuelva a clasificar el mapa.
- `src/world/quake.js`: `grid.quakes` dura unos segundos y no se guarda; `grid.cracks` (las grietas) sí. `canCrack` decide dónde se abre el suelo y también cuándo dejar de dibujarla si construyen encima. La causa de muerte es `terremoto`.
- `src/render/pours.js` dibuja los chorros, el suelo mojado y el temblor (`tremor`, quieto en pausa y con movimiento reducido). Las grietas son la forma `crack` de `diggings.js`.
- `evacSystem` (`volcano.js`) también saca a la gente cuando la lava no viene de un volcán (`evac.spill`).

### Cómo llega un sprite a la pantalla

`draw()` en `main.js` le pasa a cada archivo de `render/` un `ctx`. Ese `ctx` puede ser el pincel de la placa de video (`gpu.js`, lo normal) o un lienzo 2D (si no hay placa). Los dos tienen los mismos métodos, así que **el dibujo se escribe una sola vez, como para un lienzo 2D**.

Para agregar un sprite:

1. Pintalo en un lienzo propio (`document.createElement('canvas')`), una sola vez, y guardalo: en un `Map` si depende de pocas cosas (tipo, estación), o en la criatura si es un cuerpo que se mueve (`bake` de `rig-kit.js` ya lo hace).
2. Dibujalo con `ctx.drawImage(...)`. Sirven `globalAlpha`, `translate`, `scale(-1, 1)`, `rotate` y `globalCompositeOperation = 'lighter'`.
3. Si cambia, volvé a pintar **el mismo lienzo**: la placa se entera sola. Si los píxeles ya los tenés en un arreglo (el agua), dejalos en `lienzo.gpuRaw` (con el alfa ya multiplicado) y la placa los copia sin leer el lienzo. No crees un lienzo nuevo por cuadro.
4. Corré `node herramientas/revisar.mjs --comparar`: tiene que dar menos de 3 % de píxeles distintos (lo normal es cerca de 1 %: bordes de medio píxel y la letra).

Lo que conviene saber:

- **Rápido:** `drawImage` de sprites de hasta 200 x 200 (van juntos en una lámina), `fillRect`, líneas rectas, cuadriláteros de lados paralelos, círculos y óvalos llenos, degradés, texto que se repite.
- **Lento:** arcos, curvas, polígonos y `roundRect`: se pintan aparte y se copian en cada cuadro. Para algo elegido está bien; para algo que lleva cada animal, hacelo sprite.
- **No está:** `getImageData` sobre el `ctx` de pantalla, recortes que no sean un rectángulo derecho, otros `filter` que `brightness(0)`, otras mezclas que `source-over` y `lighter`, degradés redondos corridos del centro. Si hace falta algo de eso, hacelo en tu lienzo propio, donde vale todo.
- Los carteles van en `topCtx`, un lienzo 2D de verdad encima de todo.
- `?sprites=2d` y `?sprites=placa` en la dirección fuerzan uno u otro. Sin placa de verdad se usa el 2D, así que en la nube hay que pedir `placa`. `__sb.gpu` dice cuánto costó el último cuadro (`calls`, `quads`, `uploads`).

### Algo nuevo en el suelo

Si alguien cava, amontona o gasta el suelo, no hagas un sprite: sumalo en `gather` de `diggings.js`, con una clave, una firma (cuando cambia, se repinta ese pedazo) y su forma. La forma contesta punto por punto con `say(material, tono)` o con `out.lift`. El borde amarillo sale solo con `drawDigPick`, y el pasto y las flores dejan libre su lugar con `dugAt`. Si tiene que taparle los pies a quien pasa por detrás, `rockSprite` recorta los mismos puntos.

### Leer píxeles de un lienzo

Nunca `getImageData` directo: usá `readPixels` de `render/read-pixels.js`, y `alike` para comparar dos colores. Los navegadores con protección de privacidad devuelven los píxeles apenas cambiados, y un punto vacío llega con transparencia 1: preguntar `if (v)` da que sí en todo el cuadro y el borde sale como un tramado negro (v296). En un navegador común no se nota: para probarlo hay que envolver `CanvasRenderingContext2D.prototype.getImageData` y sumarle ese ruido antes de abrir el juego.

**El dragón** (`world/dragon.js`): criatura `k: 'dragon'`. Estados: `sleep` y `lie` en la guarida, `up`, `soar` (busca), `dive`, `grip` (aprieta a la presa cerca del suelo: es cuando la gente lo alcanza), `haul` (la lleva), `took`, `eat`, `raid` (la venganza), `home`. La presa cuelga con `aloft.by = 'dragon'` (`seize` y `unhand` en `world/powers.js`) y va donde va él mientras `c.hold` sea ella. Golpes y flechas de la gente llegan por `handled` (`ai/temper.js`) a `dragonStruck`. Para volar usa `wingTo`, no `fly3`: con `fly3` no levantaba altura si iba lejos. Su cuerpo está en `render/dragon-body.js` (lienzo de 150 x 150) y la llamarada, en `render/dragon-fire.js`.

## El sonido

No hay archivos de audio: cada sonido se calcula una vez en un hilo aparte (`worker.js`), se guarda en memoria y se toca.

| Tema | Archivo |
|---|---|
| Qué suena, cuándo, a qué distancia y de qué lado | `life.js` (lo único que mira el juego) |
| Voces de cada especie y de la gente | `voices.js` (`who` da la voz de cada individuo según su semilla) |
| Trabajos, pasos, agua, fuego, truenos; y fondos que no paran | `foley.js` (`FOLEY` y `LOOPS`) |
| Las ocho músicas, sus instrumentos y quien las toca | `music.js`, `instruments.js`, `player.js` |
| Salida, volúmenes, límite para que no sature, memoria | `engine.js` |
| Ladrillos: tono, soplido, golpe, garganta, filtros | `dsp.js` |

- **Una especie nueva** necesita su voz en `voices.js` y su renglón en `HABIT` de `life.js` (cada cuántos segundos habla y a cuántas celdas se oye). Un trabajo nuevo con herramienta va en `TOOL`.
- Los carteles (`floatText`) y estallidos (`burst`) de `core/fx.js` dejan un aviso en `heard`; `life.js` lo lee y busca quién lo dijo. La simulación no sabe que hay sonido.
- Para escuchar uno solo: `node herramientas/escuchar.mjs sheep:call human:laugh foley:chop musica:luna`.
- **Trampas:** el navegador no deja sonar nada hasta el primer toque o tecla (`unlock`). `settings.js` tiene que importarse con el mismo `?v=` en `main.js`, `menu.js` y `life.js`, o habría dos copias de las opciones. En un nodo de audio, `stop()` antes de `start()` da error.

**Versiones de los módulos del cuerpo.** Los de `render/` que dibujan animales se importan entre sí con `?v=N`, todos con el mismo número. Si cambiás uno, cambiá el número en todos los que lo importan: con dos números distintos el navegador carga dos copias, y `rig-kit.js` guarda ahí el lienzo donde se está pintando.

## Agregar una especie

1. Buscar cómo vive de verdad.
2. `data/foodweb.js`: qué come y quién la come, y su causa de muerte en `CAUSE`. Si de algo come solo las crías, en `ONLY_YOUNG` (`data/prey-age.js`). En qué bioma vive, en `LIVES` (`world/habitat.js`).
3. Si es grande, `data/species.js`; si es chica, su archivo en `world/`, sumado a `world/critters.js`. La tortuga de tierra (v231, `world/tortoises.js`) es un buen ejemplo.
4. Cuerpo en `render/` con `body.js`: adulto, cría, dormido, muerto (`dead.js`) y elegido.
5. Mente, sed, crías, olor, fuego, inundación y restos: buscá otra especie parecida con `grep -rn "'turtle'" src` y revisá cada lugar donde aparece.
6. Botón en `ui/tools.js`, ícono (los grandes salen solos de su cuerpo; los chicos, sumándolos a `POSE` de `render/portrait.js`; un insecto, a `BUGS` de `render/bug-portraits.js`), grupo en `render/chart.js`, ficha.
7. Simular un año en tres semillas: tiene que comer, criar y ser cazada.

### El cerdolí y las cruzas (v338)

`data/cerdoli.js` tiene la especie entera y las reglas de la cruza, y `main.js` lo importa primero: suma el cerdolí a `SPECIES`, `FOODWEB` y las presas antes de que otro módulo arme sus listas. `genes.blood` va de 0 (cerdo) a 1 (jabalí) y `offspring` dice qué nace. Para preguntar "¿es de los suyos?" (manada, juegos, contagio, peleas) usá `kindred(a, b)`, no `id === id`: el cerdolí anda con cerdos y con jabalíes. `Family.mix` guarda las especies de la madre y del padre, y `grid.eth.cruza` cuenta las cruzas de las que nació un cerdolí.

## Probar

`node herramientas/revisar.mjs` abre el juego entero, simula y saca capturas; las opciones están al principio del archivo. Pide Playwright, que no es parte del juego (el repositorio no tiene `package.json`): `npm i --no-save playwright && npx playwright install chromium`, sin subir `node_modules`.

`node herramientas/medir-reinos.mjs CARPETA SEMILLA DIAS 20,16,16,12 salida.json [separación] [partida.json] [antes.js]` sigue una partida larga con varios pueblos: anota las noticias, las muertes con su causa, cómo va cada muralla y todo lo raro que no tendría que pasar (guerras de un solo lado, minas que no se abren, murallas con huecos, cosas de un pueblo que ya no existe). Guarda la partida cada 4 días (`salida.json.diaN`) para mirarla de cerca o seguir desde ahí. Son unos 70 segundos por día; hasta tres a la vez.

`herramientas/prueba.html` mide el rendimiento en el aparato donde se abre, y `node herramientas/rendimiento.mjs` la corre en PC y celulares simulados. Abre el juego en un cuadro con memoria propia, así que no toca los mundos guardados. Usa `__sb`, `spawnAnimal` y `makeRng`: si cambian de nombre, hay que tocarla. Ningún navegador da la temperatura: el calor se deduce de que el mismo trabajo empiece a tardar más.

**Medir desde el juego** (`ui/meter.js`, v490): `frame()` de `main.js` le avisa en cada cuadro cuánto tardaron el mundo y el dibujo; `begin()` devuelve la función que deja vista, velocidad y calidad como estaban. Mientras mide (`meter.busy`) no se guarda solo, no baja la calidad sola y un suceso grande no frena el mundo. El resumen va siempre en español. «Placa» es lo que falta para que la placa de video termine después del código: se sabe leyendo un píxel, que frena, así que no se usa jugando. El lienzo 2D se copia a otro antes de leerlo: si se lee directo, el navegador lo pasa al procesador y queda lento.

En la consola del navegador, `__sb` da acceso a todo: `world`, `grid`, `village`, `clock`, `cam`, `map`, `stats`, `simulate(ticks)`, `summon(x, y)` (un aldeano), `select(entidad, cosa)` y `paint(x, y, radio, tipo)`. `grid.eth` cuenta cuántas veces pasó cada conducta: sirve para encontrar las que nunca se disparan.

`?jugar` en la dirección entra directo a un mundo, sin el menú.

La pantalla de carga está escrita en `index.html` (no espera a ningún módulo) y se ve mientras `body` tenga la clase `loading`; la saca `menu.js` al mostrar el menú o entrar a un mundo.

**Mundo nuevo** (`ui/menu.js`, pantalla `new`): `draft` es el mundo que se está armando y `preview()` lo dibuja con `ui/island-map.js`. Las lagunas y los volcanes dependen del nivel del mar: mientras se arrastra solo se mueve el agua (`classify`), y al soltar se rehace la isla entera, para que el mapa sea igual al mundo que se crea. **Trampa:** `island-map.js` no se puede importar suelto en una página de prueba, por el ciclo de imports; hay que hacerlo con el juego abierto.

## El historial (v484)

- `world/history.js` anota y no cambia nada del mundo. Vive en `stats.annals`, que se guarda con la partida, y no en un pueblo.
- **Un sistema nuevo no tiene que hacer nada:** cada 10 pasos lee lo nuevo del diario de cada pueblo (`v.log`, con `h: 1` en lo ya leído). Las noticias del mundo pasan por `note` en `main.js`, que las marca con `w: 1`. Si la noticia es grande, sumá su texto a `BIG`; si es de todos los días, a `NOISE`. Al cambiar el texto de una noticia, fijate si alguna de esas dos listas lo busca.
- Mirando el mundo saca lo que nadie anuncia: nacimientos y muertes de personas, especies que se pierden (dos recuentos seguidos sin ninguno) y el cierre de cada año.
- `takeAlert()` da el último suceso grande; `heed()` en `main.js` decide si frena, dentro del mismo cuadro. `godAt` guarda cuándo tocó algo quien juega: lo que pasa en las dos horas siguientes no frena el mundo.
- `ui/annals.js` dibuja la lista y el cartel «Mientras tanto». `ui/news-icon.js` busca en el texto de qué especie habla, para el dibujo.

## Los logros

- `core/achievements.js`: la lista (`LIST`), los que ya no se ganan (`RETIRED`) y lo ganado (`state`, en localStorage, clave `simuladorbox.logros`). No importa nada del mundo. Los `id` no se cambian: con ellos se pierden o se guardan las medallas, y son los que se van a cargar en Steam. Uno que se saca de `LIST` va a `RETIRED` con su medalla y sus traducciones: si no, al que lo ganó se le borra.
- `world/deeds.js`: lo que hace quien juega. `lifted` le saca una foto al que levanta (se quemaba, lo cazaban, se helaba) y `dropped` mira si quedó mejor; `boltAim`/`boltFell`, los rayos; `strokeStart`/`shaped`, la tierra que arma; `deedsTick`, cada 10 ticks, lo que tarda en verse. Las esperas cortas no se guardan; las de días van en `stats.feats.later`. Lo que se cuenta por mundo (`stats.feats.founded`), también con la partida.
- `world/feats.js`: cada 120 ticks, y al hacer algo, pregunta a cada logro si se ganó. Lo que hace quien juega se anota con `did` (suma), `most` (la vez que más) y `freed`, desde `main.js` y `deeds.js`.
- `ui/medals.js`: cada medalla se arma con los sprites del juego.
- **Agregar uno:** su renglón en `LIST`, quién lo anota (`did`), y su escena en `ART`. Tiene que pasar de verdad y por algo que hizo quien juega.
- **Trampa:** las cuentas de `grid.eth` las suma también el mundo solo. Las tortugas se dan vuelta sin ayuda: por eso la que voló cuenta aparte (`tortugaVuela`). Para probarlo, dejá correr el mundo unos días sin tocar nada: no se tiene que ganar ninguno.
- **Trampa:** importar `world/build.js` antes que el resto del juego da error por un ciclo de imports; por eso la lista está separada del mundo.

## El programa de Windows

`escritorio/` envuelve el mismo juego: no hay una versión aparte. `principal.cjs` abre la ventana y sirve los archivos con la dirección propia `juego://simuladorbox/`; `partidas.cjs` escribe las partidas; `puente.cjs` le da al juego `window.escritorio`. En la web eso no existe, y por ahí se bifurca lo poco que cambia (`core/worlds.js`, `main.js`, `ui/menu.js`).

- **Armar:** `cd escritorio && npm install && npm run armar`, desde cualquier sistema. El número sale de `VERSION`. No se sube al repositorio (pesa unos 140 MB). `npm run jugar` lo abre sin armar.
- **Probar:** `npm run armar -- --para linux` y después `xvfb-run node herramientas/revisar-escritorio.mjs` (en Windows, sin `xvfb-run`). Wine 9 no alcanza a mostrar la ventana.
- **Sin internet:** el programa tiene prohibido conectarse afuera. Letras, imágenes y sonidos nuevos van en `assets/`, nunca con un enlace.
- **No cambiar**, aunque el juego ahora se llame Wildmote, el nombre `SimuladorBox` de `principal.cjs`, la dirección `juego://simuladorbox` ni la carpeta `partidas`, y en la web tampoco las claves `simuladorbox.*` ni la base `simuladorbox`: quien ya juega perdería sus opciones o sus mundos.

## Trampas conocidas

- **No apagar la placa de video por una medida entre cuadros distintos** (v495). El mundo cambia entre una medición y la otra y a veces parecía que el lienzo 2D iba mejor: el juego quedaba sin la placa, a la mitad de velocidad. `softwareGl()` compara el mismo momento dibujado de las dos maneras, y solo la suelta si la placa es de mentira.
- **Una criatura «en modo tabla» es lenta en todos lados** (v499). V8 pasa un objeto a tabla si se le ponen `get`/`set` propios distintos en cada uno, si se redefine o borra (`delete`) un campo que no es el último, o si se le agregan muchos con `c[nombre] = ...` u `Object.assign`. Para vaciar un campo de una criatura, `= undefined`. Se mide abriendo Chromium con `--js-flags=--allow-natives-syntax` y `%HasFastProperties(c)`.
- **«Tantas posturas por segundo» se muerde la cola:** si el cuadro sale lento, en el siguiente le tocan a más animales y sale más lento. El límite va por tiempo de cada cuadro, no por cantidad.

- **El lienzo del suelo tiene arena pintada debajo del agua** (v492). Quien recorte un pedazo de `ground` para volver a ponerlo encima (`rockSprite`, `underRock`) tiene que parar en la orilla, o tapa el agua con arena. Las piedras lo hacen con `w.dry` (`dryAt`, en `ground.js`), que usa la misma curva de la orilla; si cambia el terreno, `syncGround` borra sus recortes guardados.
- **El paso puede estar a medias mientras se dibuja** (v489). Para dibujar, la hora es `clock.now`, nunca `clock.tick + clock.alpha`. Lo que toca el mundo fuera del paso (una herramienta, guardar, un gancho de prueba) llama antes a `slices.finish()`; los clics y las teclas ya lo hacen solos. Al cambiar de mundo, `slices.drop()`. Un `yield` nuevo no puede dejar una variable de módulo apuntando a alguien (por eso `asAnyone()` antes del de `ai.js`). Para comprobar que no cambió nada, compará la misma partida con `whole` siempre en verdadero y cortada, con un `Math.random` para el mundo y otro para el dibujo.
- **La lista `MODULOS` de `index.html`** (v585, un `importmap`) hace que los módulos importados sin número también se pidan con el de la versión. Sin eso, una mezcla de viejos y nuevos podía abrir la partida con casi todos los animales chicos perdidos. La rehace `node herramientas/modulos.mjs`. Los navegadores de antes de 2023 no la entienden: para ellos sigue valiendo lo que sigue.
- **Una función nueva en un módulo que se importa sin `?v=`** puede faltar unos 10 minutos en quien tenga el viejo guardado, y el juego no abre. Ponela en un archivo nuevo, o colgala de algo que ya se exportaba.
- **Comprobar que un cambio no altera el mundo:** dos islas nuevas con la misma semilla no salen iguales paso a paso (durante la carga se usa `Math.random`). Cargá la misma partida en las dos versiones, con un `Math.random` con semilla desde antes de abrir la página y sin que corra ningún cuadro (`requestAnimationFrame` anulado), y compará `__sb.snapshot()` cada tanto: ahí sí tienen que dar idénticas. Lo hace `herramientas/igual.cjs`.
- **Quien está adentro de un edificio** (`world/indoors.js`, v430): `Brain.inside` solo no alcanza para esconder a alguien. `roofOver` dice en qué edificio está; si no hay ninguno, se lo dibuja. Una tarea nueva que meta a alguien adentro deja el edificio en el job (`hut`, `bed` o `tav`). El elegido no es una excepción: se marca su techo.
- **Qué se elige al tocar** (`pickAt` en `main.js` y `render/pointed.js`, v444): `paintBeings` vuelve a pasar el dibujo de los seres con un pincel de mentira y cada punto queda a nombre del último que lo pintó. Un ser o edificio nuevo tiene que llamar a `owns(tipo, quién)` antes de pintarse, o no se lo puede tocar; lo que tapa usa `owns(COVER)`. Lo quieto (madrigueras, árboles, piedras) lo busca `thingAt`, donde gana el primero que contesta: el orden es de adelante hacia atrás. Lo que es puro suelo (hielo, campo, montaña, volcán) va último, en `groundAt`. Para algo grande no uses un círculo alrededor del centro: preguntá por su silueta (`coneAt`).
- **Quién come de cada cuerpo.** `ai/spoils.js` arma cada 6 ticks la mesa de cada cadáver mirando la tarea o el estado de cada uno. Una especie nueva que coma de un cuerpo tiene que sumarse a `tables`, a `HEFT` (cuánto impone) y a `WIDE`, y saltear con `blockedFrom` los cuerpos que ya dejó. Las disputas viven en `grid.spoils` y no se guardan; `c.spo` es solo la postura para el dibujo. `grid.eth.comida*` cuenta cuántas veces pasó cada cosa. Los tiburones van aparte (`sharkStep`: se turnan por tamaño).
- **Comer de cerca.** Una tarea nueva que da de comer tiene que pasar por `closeIn` (`ai/reach.js`) y sumar hambre solo cuando devuelve `'there'`; una criatura chica usa `mouthTo` (`world/bite.js`). `path.spot` es el punto exacto de la última casilla donde se para (`systems/movement.js`). Los animales grandes se dibujan con los pies 0,35 casillas más abajo que su posición (`FEET`); las criaturas chicas, justo en ella: sin esa corrección la boca queda al lado de la presa y no encima. Al agregar una especie, sumá su medida a `MUZZLE` y `HALF`, o a `MOUTH`.
- **Tocar un árbol.** `goTo(..., { adjacent: true })` deja a cualquiera de las 8 casillas de al lado: a veces a casi casilla y media del tronco. Para apoyarse, seguí con `closeIn` hacia `trunkAt` (`world/monkeys.js`, el tronco como se dibuja, corrido) y no muestres el gesto hasta que llegue (`Rub` en `ai/jobs/ethology-jobs.js`).
- **La altura** (`world/height.js`, en `grid.height`). Sale de los mismos escalones que pinta `ground.js`: si cambiás la forma de la sierra, hacelo en `mountain.js`, donde la leen los dos. `raiseHeights` va después de `initCaves` y antes de `syncGround`. Para moverse en línea recta no alcanza con mirar `passable`: usá `openWay` (en coordenadas de los pies: los grandes suman `FEET`). Las criaturas chicas que van derecho dan la vuelta solas (`critterWall` en `solid.js`). `who` dice quién busca camino (la cabra trepa): se pone con `asWalker` y se saca con `asAnyone`. No se guarda con la partida, se rehace; `offWalls` corre a un lado al que quedó encima de un paredón. `wall` es lo que frena y `tight`, lo mismo con el ancho de un cuerpo: los lugares para pararse y los pasos salen de `tight`.
- **Qué es roca.** Alrededor de las cuevas y del volcán se dibuja roca sobre casillas que en `map.bio` son pradera. Para saber si algo pisa roca se usa `onRock` o `rockIn` (`world/ground.js`), nunca el bioma solo.
- **`ground.js` se importa siempre con el mismo `?v=`** (`main.js`, `grass.js`, `flowers.js`, `ores.js`, `wheat.js`, `bear-den.js`): con dos números habría dos suelos, y uno no sabría qué está cavado.
- **`PAD` de `ground.js`** es lo que se calcula de más alrededor de cada pedazo. Tiene que cubrir lo más alto que un punto mira hacia el norte (el paredón de una cueva); si no, al pintar terreno queda una costura.
- **El guardado es JSON y no conoce `Infinity`, `NaN`, `Map` ni `Set`** (v331): `Infinity` vuelve como `null`. El tope del almacén (`cap: Infinity`) volvía en `null` y no entraba nada más. Si un dato nuevo puede ser infinito, reponelo en `deserialize`. Y las pruebas largas hacelas también con una partida guardada y vuelta a abrir: el error estuvo desde el principio y no se veía en una partida seguida.
- **La casilla de al lado puede estar a casi dos casillas.** `findPath` con `adjacent` devuelve un camino vacío si ya está en una casilla vecina, y en diagonal los cuerpos quedan a 1,6 o más. El que espera «a menos de 1,5» se queda trabado para siempre: por eso los reclamos entre reinos y las condenas a veces no terminaban (v435).
- **El `?v=` de `src/` es uno solo desde la v323:** todos los módulos que lo llevan tienen el mismo número. Si cambiás uno, cambialos todos juntos con `sed`.
- **Módulos en caché.** Lo mismo pasa con una función nueva en un módulo que se importa sin `?v=`: ponela en un archivo nuevo. Si `main.js` empieza a usar algo nuevo de un módulo viejo sin subirle el `?v=N`, el juego publicado se rompe hasta que vence la caché. Pasó en la v144.
- **Probar piezas sueltas no alcanza.** La v185 dejó el juego sin cargar por un nombre importado dos veces. Siempre abrir el juego entero después de unir con `main`.
- **Varias IA a la vez.** Dos versiones tomaron el mismo número más de una vez. Traé `main` justo antes de numerar.
- **`o.away`** quiere decir que el animal migró (se alimenta solo y no se mueve). No usarlo para otra cosa.
- **Cuerpos de criaturas chicas** (`car.crit`): no tienen `Species`; revisá antes de leerla.
- **Madres que crían** se morían de hambre en la osera y la madriguera. Si cambiás el hambre o la leche, probá un año entero.
- **Esconderse por miedo al olor** hacía morir de hambre a los conejos. El miedo tiene que ceder ante el hambre.
- **Listas de hace un momento.** `temper.js` junta a los que hay alrededor una vez cada 6 ticks para todos: cuando otro la lee, alguno puede haber muerto o desaparecido. Antes de usar una entidad de esa lista, `aliveX`.
- **Ver el genio en números:** `grid.eth` cuenta quién le avisa a quién y quién embiste (`avisa:boar>human`, `carga:`, `amaga:`, `embiste:`, `mata:`, `duelo:`, `seAparta:`; y de la gente: `sePlanta:`, `ayuda:`, `guardia:`, `golpea:`, `loCorren:`, `loMatan:`).
- **Un año simulado cambia mucho** con cualquier cambio de código, aun con la misma semilla.
- **Dibujo:** `cam`, `viewW` y `viewH` están en píxeles de página; `canvas.width`, en píxeles del aparato.
- **Velocidad:** evitá por cuadro miles de `fillRect` chicos, textos como clave dentro de cada casilla, capas enteras tapadas por otras, `clip('evenodd')` y `backdrop-filter`. Guardá el dibujo en un lienzo chico.
- **La placa cuenta los repintados.** `gpu.js` envuelve los métodos de `CanvasRenderingContext2D` para saber qué lienzo cambió. Si algún día se pinta un lienzo por otro camino (WebGL, `transferFromImageBitmap`), sumale uno a `lienzo.gpuV` a mano.
- **Cuántos cuadros se dibujan** (v440, `skipFrame` y `wantFps` en `main.js`): el juego mide el ritmo de la pantalla y saltea cuadros enteros hasta el tope de Opciones (`settings.fps`; 0 es sin tope). En pausa y sin tocar, 30; con el menú abierto, 15. Nada debe suponer 60 dibujos por segundo: usá el tiempo.
- **Lo que está fuera de la pantalla no se calcula** (v440): `inView` en `entity-render.js`, `inSight` en `render/critters.js` y `groundView` en `ground.js` (el suelo de afuera se repinta de a poco). `drawnAt` solo tiene a los que están a la vista. Un dibujo mucho más grande que un elefante o una ballena tiene que agrandar ese margen.
- **Recorrer a todos los animales grandes** desde la mente de cada uno: usá `roll(w)` (`core/roll.js`), no `query('Position', 'Species')`. Si solo interesan algunas especies, `rollOf(w, clave, especie => ...)` (v521) da la lista ya filtrada y en el mismo orden. **Trampa:** si un animal puede asustar por algo nuevo que no sale de su especie, sumalo a `mayScare` o a `learned` (`ai/senses.js`), o nadie lo va a mirar.
- **Los primeros segundos engañan al medir:** los 24 cuadros del oleaje, las nubes y los sprites se hacen una sola vez. Dibujá unos 400 cuadros antes de anotar.
- **Medir velocidad en la nube:** sin placa, WebGL lo imita el procesador y el cuadro entero tarda más con la placa que sin ella. Lo que vale es el tiempo del código del juego (`performance.now()` alrededor de `__sb.draw()`), no los cuadros por segundo.
- **Shaders en pruebas sin placa de video:** se apagan solos por lentos, salvo que `localStorage['simuladorbox.shaders']` sea `'1'`.
- **Partidas viejas:** tienen que seguir abriendo. Si cambia un nombre o un dato guardado, convertilo al cargar (`core/save.js`).

- **Idiomas** (`src/core/lang.js`, `src/idiomas/`): todo se escribe en español y se traduce al mostrarlo. Lo que se dibuja con `fillText` pasa por `tr()`. Trampas: importar `lang.js` siempre con el mismo `?v=N`, y no volver a armar los moldes con expresiones regulares (varios huecos seguidos congelaban el juego). Detalle en [IDIOMAS.md](IDIOMAS.md).
