# Guía de arte

Pixel art propio y detallado, con volumen y luz natural. Las referencias del dueño son WorldBox (el género y la vista), Rain World (cómo se mueven los cuerpos) y Codixel (las técnicas de luz). Se toma la idea, nunca sus dibujos.

![La isla en PC, v230](img/isla-pc.jpg)

## Lo que le gusta y lo que no

| Sí | No |
|---|---|
| Borde del color de cada parte, más oscuro | Borde negro o tinta casi negra |
| Volumen con luz arriba y sombra abajo | Manchas planas de píxeles |
| Manchas irregulares, rosetas, vetas naturales | Rayitas como textura |
| Cosas que salen del terreno y se deshacen en él | Objetos apoyados sobre el pasto |
| Bordes irregulares entre biomas y al pie de rocas | Líneas rectas, cuadrados, manchones |
| Siluetas que se entienden con el zoom normal | Dibujos que solo se entienden ampliados |
| Cada especie a su tamaño, al lado de las otras | Un cangrejo más grande que un pato |

La cueva y el volcán muestran la idea de "salir del terreno": a la izquierda, un dibujo apoyado sobre la sierra (rechazado); a la derecha, como tiene que ser (v241): la montaña misma forma el paredón y el cono, con su grano, sus lajas y sus sombras, y aparte se dibuja solo lo que no es roca, o sea la boca de la cueva y el cráter.

![Cueva antes y después](img/cueva-mal-y-bien.jpg)
![Volcán antes y después](img/volcan-mal-y-bien.jpg)

## Medidas

| Qué | Valor | Dónde |
|---|---|---|
| Casilla en el mapa (medida de la cámara) | 6 px (`TILE`) | `render/terrain-render.js` |
| Casilla de los sprites de cerca | 16 px de dibujo | `render/hd.js` |
| Desde qué zoom se usa el arte de cerca | 2,5 (`HD_Z`) | `render/hd.js` |
| Criaturas respecto de los edificios | 0,5 de cerca y 0,7 de lejos (`BODY`, `BODY_FAR`) | `render/hd.js` |
| Tamaño de cada especie chica | tabla `SIZE` | `render/critters.js` |
| Tamaño de cada especie grande | `scale` | `data/species.js` y los demás de `data/` |
| De metros a puntos | unos 16 puntos por metro (una persona, 27 de alto). De 1 a 3 m, tal cual; más grandes se achican (elefante 69 de largo, ballena 140) y los de menos de 1 m se agrandan: 16 × largo^0,55, hasta una vez y media más | `herramientas/fauna/fila.mjs` los mide a todos |
| Aldeanos | 32x32 | `render/rig-human.js` |
| Animales grandes | 32x24 | `render/beasts.js` |
| Casas y talleres (castillo) | 64x64, pie en la fila 58 (96x96, pie en la 88) | `render/houses.js` |
| Grano del suelo, la sierra y el volcán, con cualquier zoom | 8 puntos por casilla (`GX`) | `render/ground.js`, `render/volcano.js` |
| Paredón de la sierra | 5 a 11 puntos de alto | `tall` en `render/ground.js` |
| Paredón de una cueva | 15 a 20 puntos de alto en la boca, y baja hacia los costados | `caveWalls` en `render/ground.js` |
| Volcán | hasta 5 repisas sobre la sierra; óxido desde 0,3 | `coneShape` en `render/volcano.js` |
| Agua | 8 puntos por casilla | `render/water.js` |
| Árboles | 32x48 (acacia 40x48, ceiba 48x62, baobab 48x56), 5 formas por especie; de lejos, el mismo dibujo a la mitad | `render/plants.js`, `render/plants-far.js` |
| Arbusto de bayas | unos 20x13 (lienzo de 32x24), 3 formas: poco más de una casilla | `render/plants.js` |
| Piedras y minerales | 8 puntos por casilla, unos 14 de ancho, 3 estados de gastado | `cropOf` en `render/diggings.js` |
| Hormiguero / madriguera / osera | 4 / 5 / 11 puntos de alto (el hormiguero, unos 7 de ancho: menos de una casilla) | `gather` en `render/diggings.js` |
| Cuevas de los chicos | la boca, apenas más ancha que el cuerpo: escorpión 0,6 del dibujo; ratón 0,42 de la del conejo (la misma medida va en `world/on-den.js`); nido del erizo 0,5 y montoncito del topo 0,58 | `render/nests.js`, `diggings.js`, `hedgehog-body.js`, `mole-body.js` |

- Todos los píxeles del mismo tamaño en pantalla: no agrandar un dibujo chico para que combine.
![La fila de todos los animales, antes y ahora, v574](img/tamanos-antes-y-ahora.png)

- **Un animal nuevo se mira en la fila** antes de subirlo: `node herramientas/fauna/fila.mjs /tmp/fila` lo mide y `herramientas/fauna/lamina.py` arma la lámina. Tiene que quedar en su orden: el largo cuenta la cola.
- Los animales se dibujan de costado mirando a la **derecha**; el juego los da vuelta.
- Los edificios van en tres cuartos: frente con luz, costado en sombra.
- Las crías tienen cuerpo de bebé (cabeza grande, cuerpo corto), no son el adulto achicado. Se salvan peces, tiburones, cangrejos y víboras, que de verdad nacen parecidos al adulto.

## Luz y color

- **La luz:** en terreno, piedras y edificios viene de arriba a la izquierda. En los animales viene de arriba, porque el dibujo se da vuelta.
- **Sombras frías, luces tibias** (hue shifting): al oscurecer, el color se corre hacia el azul violáceo `rgb(58,62,140)`; al aclarar, hacia el amarillo `rgb(255,246,206)`. No mezclar con negro ni con blanco. Usar `hueShade` y `hueShadeHex` de `render/pixel-light.js`.
- **Contorno:** sale del color de la parte que toca. Luz por 0,5 arriba y por 0,36 abajo; si la parte ya es oscura, por 0,75 y 0,6. Lo hace `lightAndOutline`.
- **Brillo de borde:** un píxel por 1,14 en el lomo y la cabeza, donde da el cielo.
- **Degradés:** pocos tonos planos (5 o 6 por material) con tramado de un píxel donde se juntan. Sin difuminar.
- **Elegido:** el contorno pasa a amarillo (`#f2c94c`) y sigue la silueta, nunca un cuadrado: `rimOf` (`pick-rim.js`) para una planta baja, `drawDigPick` (`diggings.js`) para lo que es parte del suelo, la roca y los campos.
- **Construcciones:** cada punto guarda material y tono (`Art` en `render/build-kit.js`). La luz se suma por capas con `add` (sombra del alero, pie húmedo) y al final cae en uno de los seis tonos del material `M`: no hace falta retocar colores después.

### Colores base de los biomas (`src/world/biomes.js`)

| Bioma | Color | Bioma | Color |
|---|---|---|---|
| Océano profundo | `#1b3a6b` | Pradera | `#6fb04a` |
| Océano | `#2459a0` | Bosque | `#3f8a34` |
| Aguas bajas | `#3a86c8` | Colinas | `#7d8c4b` |
| Playa | `#e8d58a` | Montaña | `#7b7f87` |
| Sabana | `#b9c35b` | Nieve | `#f2f4f7` |
| Desierto | `#dca764` | Tierra radiactiva | `#8d8672` |
| Mar helado, de la orilla a lo hondo | `#cee2ea` a `#1e385e` (`ICE` en `water.js`) | Hielo suelto (`BRASH`) | `#70a0be` `#b0d0e2` `#d8eaf3` `#f2f8fc` |
| Tierra nevada en el mapa | `#dfe9f2` | Tierra nevada en la vista previa (`tag`) | `#b9d2e6` |
| Selva (suelo) | `#2c7348` | Selva en la vista previa (`tag`) | `#1f6a4c` |
| Cerezal (pasto) | `#7fb356` | Cerezal en la vista previa (`tag`) | `#eba6c0` |

### Agua, de la orilla a lo hondo (`src/render/water.js`)

| Agua | Tonos |
|---|---|
| Mar | `#9ed8c4` `#76c9c7` `#52b4c9` `#3a9cc4` `#2e83b8` `#276ca6` `#215892` `#1c477f` `#183b6e` |
| Lago | `#80b8ac` `#5ea4ac` `#4690aa` `#367ca0` `#2c6993` `#245882` `#1e4a72` |

### Suelo (`src/render/ground.js`)

Seis tonos por suelo, sacados del color del bioma con `hueShade`: el cuarto es el color del bioma tal cual, para que combinen el pasto, las cuevas y las oseras.

| Material | Tonos, de la sombra a la luz |
|---|---|
| Sierra | `#2b2935` `#3a3844` `#4e4c57` `#66646c` `#817e82` `#9d9896` `#bab4ac` |
| Nieve | `#8e9ec2` `#b0bfdd` `#cfdaed` `#e6edf7` `#f6f9fd` |
| Tierra húmeda | `#604834` `#7a5e40` `#92734e` `#a8885e` |
| Peladar seco | `#8e804a` `#a08e56` `#b09c62` `#c0ac72` |
| Hojarasca | `#564428` `#7a582c` `#9c7032` `#b88e42` |
| Pétalos en el suelo del cerezal | `#be7e8e` `#d89aac` `#ecb6c6` `#f8d4de` |
| Tierra arada (`TILL`, mezclada con el color del bioma) | `#3e2624` `#543528` `#6c462c` `#845936` `#9c6e44` `#b88a5a` |

![Suelo antes y ahora, v239](img/suelo-antes-y-ahora.jpg)

![Un campo antes y ahora, v244](img/campo-antes-y-ahora.jpg)

- **Sin tramado de puntitos.** Los tonos se cortan en manchas de borde limpio.
- **La roca es de caras planas** con filo de luz arriba a la izquierda y grieta en sombra del otro lado. Con ruido suave parecía camuflaje.
- **El volumen sale del vecino:** paredón oscuro bajo cada repisa, borde claro en el filo, sombra al pie y hacia el este.
- **El ruido va girado** (`vnoise` de `ground.js`): derecho, los manchones se alinean con la pantalla y se nota la cuadrícula.
![El trigo antes y ahora, v250](img/trigo-antes-y-ahora.jpg)

- **Una planta que cubre el suelo no se arma por casilla:** cada mata sale de su lugar en el mundo (`render/wheat.js`), con color, alto y edad que cambian de a manchones. Por casilla se ven las filas y los cortes rectos.
- **El trigo** llega al pecho de un aldeano (7 puntos más la espiga). La **gavilla** (v525, `sheaf` en `rig-human.js`) va cruzada en los dos brazos, con las espigas hacia un lado y un atado en el medio, en los mismos dorados.
- **Los surcos** van cada 4 puntos, apenas torcidos y con terrones: muy lisos parecen tablas de madera.
- **Los pétalos del suelo salen de cada cerezo en pie** (`syncPetals`): amontonados bajo las copas y sueltos en el borde. Los que caen por el aire son de `render/petals.js`.

![Un cerezal, v309](img/cerezal.jpg)

- **Nada de flores ni comida dibujadas en el suelo:** las flores de verdad las pone `drawFlowers`.

![Una oveja rodea el paredón y sube por la cuesta, v290](img/cuesta.jpg)

![La sierra antes (izquierda) y ahora (derecha), de día y de noche, v293](img/altura-antes-y-ahora.jpg)

- **La altura (2.5D) se lee por el valor, no por el detalle** (v293). Tapa: tonos 3 a 6 de la roca, un poco más clara por escalón. Paredón: tonos 0 a 2, con vetas paradas. Filo: el tono más claro, una línea seguida. Al pie, sombra corta y pareja. Si las vetas del paredón llegan al tono de la tapa, o le crece pasto en el medio, parece una pendiente que se puede bajar. Referencias: [Slynyrd 43](https://slynyrd.com/blog/2023/3/26/pixelblog-43-top-down-tiles-part-2) (sombra corta e igual para todo, contraste para que se lea), [Tiny Swords](https://pixelfrog-assets.itch.io/tiny-swords/devlog/1138989/tilemap-guide) (cada nivel con su color y sombra debajo) y [desniveles en un mundo de casillas](https://blakecrosley.com/pt-BR/blog/pixel-art-elevation-ledges-bridges) (pared que frena y escalera que la corta).
- **Cuestas** (v290, `ramp` en `ground.js`): escalones bajos de roca gastada con tierra pisada (`P.scree`, roca mezclada con tierra), abiertos en abanico abajo y deshechos en las puntas. Un parche marrón parejo parecía un cajón apoyado sobre la roca.

### Árboles y plantas (`src/render/plants.js`, `flowers.js`, `grass.js`, `farms.js`)

Seis tonos por follaje, de la sombra a la luz. Los demás (abedul, arce, acacia, palmera, rojo, amarillo...) están en `LEAF`.

| Follaje | Tonos |
|---|---|
| Roble | `#1d3f38` `#28583a` `#377839` `#50963f` `#76b54b` `#a9d267` |
| Pino | `#142e34` `#1b433c` `#265a42` `#36734a` `#53905a` `#82b276` |
| Corteza | `#33242c` `#50352f` `#745038` `#987048` `#bc9462` |

![Árboles antes y ahora, v243](img/arboles-antes-y-ahora.jpg)

- **El desierto** (`desertAt` en `ground.js`): arena con dunas de lomo claro y caída en sombra, pedregal y barro partido, en siete tonos sacados del color del bioma. No cuaja la nieve, tampoco en el oasis (`warmAt`).
- **El cactus gigante** (`drawSaguaro`) es un cilindro con costillas y espinas salteadas, apenas más claras que el verde: en filas parejas y blancas parecían una trama. Se arruga cuando hace días que no llueve y no se mueve con el viento. La flor de la punta va suelta; una franja blanca corrida se leía como nieve.
- **Cactus quemados** (v487): mientras arde pasa a verde tostado (`TOASTED`) y se ennegrece desde el pie; después queda en gris ceniza (`CINDER`) con manchas tostadas arriba y brasas las primeras horas. Es más claro que la corteza quemada de los árboles a propósito: con ese negro se perdía sobre el suelo quemado. Caído asoman las varas de madera claras. El nopal, la biznaga y las demás matas usan `SOOT` y `SINGED` en `herbs.js`: palitos negros sobre ceniza, y lo verde sale de abajo (en el aloe, del corazón).

![El desierto](img/desierto.jpg)

- **La selva** (v361): el verde más oscuro y azulado del mapa. Se lee por pisos: la ceiba, más clara y más alta, asoma sobre la caoba oscura; debajo, helechos gigantes y bananeros. Las lianas (`lianas`) nacen del borde de abajo de la copa. En el piso van helechos y hojas anchas en vez de pasto (`tile` en `grass.js`).

![La selva](img/selva.jpg)
- **La sabana** (v374): el ocre dorado, entre el verde de la pradera y el naranja del desierto. El pasto es el más alto de todos (11 píxeles) y se lee como un solo manto; los árboles van sueltos, de copa oscura y chata. El baobab es liso y grisáceo, más ancho abajo que arriba; el termitero (28x36), del marrón de la tierra, nunca naranja: si no, compite con los animales.
- **Lo que sale de la tierra se integra al suelo** (v383, pedido del dueño por los termiteros): el pie no lleva borde ni línea recta (`p.sink` en `plants.js`), toma el color de la tierra de ahí, se deshace en terrones sobre una falda pintada por el suelo (`termitary` en `diggings.js`) y la sombra también la pinta el suelo. Las bocas, chicas y desparejas: dos grandes parecían la puerta y la ventana de una casita.
- **La tierra nevada** (v368): el manto usa los cinco tonos de la nieve, con sombras lilas, y deja ver algún claro de tierra helada y briznas secas. Pinos nevados (`pine*`) en manchones, separados por llanos blancos, y pocos abedules pelados (`bare`) para que no sea todo igual. Los cortes bajitos del terreno se pintan de nieve en sombra: en negro parecían basura tirada. Los copos son de 3 o 4 píxeles y caen solo sobre la nieve.

![La tierra nevada](img/nieve.jpg)

![La costa nevada con sus animales, v370](img/costa-nevada.jpg)

- **La copa son bochas de penachos**, no una mancha con ruido: cada penacho tiene lomo claro y base oscura, y se dibujan de arriba hacia abajo (`crown`). La bocha de adelante le hace sombra a la de atrás.
- **El color sigue al bioma** (`foliage` con `lookOf`), no a la época: verde en casi todos, en flor los cerezos del cerezal, y con nieve o pelados en la tierra nevada. No hay árboles naranjas.
- **Las ramitas de un píxel no llevan borde** (`p.fine`): con borde se empastan.
- **Cada árbol deja su propio tocón** (`stumps.js`, v624; el dueño, 29 dic). Tres tablas: `W` (albura y duramen), `FORM` (ancho, alto, anillos, raíces, contrafuertes) y `SKIN` (corteza). **El corte mide lo mismo que el tronco del árbol**: por eso va con el punto fino (`stumpSize` en `plants.js`, v658), que deja leer los anillos; con el punto común quedaba al doble y el dueño los vio gigantes (29 dic). Cada uno lleva una seña que se reconoce de lejos: color del centro, resina, corteza que se despega, hueco, contrafuertes, rebrotes. Las palmeras, el helecho y el bananero no llevan anillos. Las astillas son del color de su madera. Con nieve lleva solo un montoncito en una punta del corte: tapado del todo se confunde con el suelo nevado.
- **La fruta cuelga y se cuenta** (`hang`, v300): el dibujo muestra cuánta tiene de verdad ese árbol (`fruitLevel`, de 0 a 3) y cambia cuando la juntan. Va repartida por la copa, de 2x2 (una sola las olivas y las cerezas) con una luz arriba a la izquierda. Los colores de cada fruta están en `src/data/harvest.js`.
- **Cada frutal se reconoce sin fruta:** el olivo es gris verdoso y de tronco torcido, el bananero es un tallo de vainas pardas con hojas anchas, rajadas, que se arquean (`drawBanana`; al dueño no le gustó el primero, verde claro y sin sombra: "no concuerda con los sprites de otros árboles"), el naranjo tiene la copa redonda y oscura.
- **Los girasoles** (v322) van sueltos, con aire entre uno y otro, en el claro: nunca detrás de una mata ni sobre una casa.

![Girasoles, v322](img/girasoles.jpg)

- **Las matas útiles** (`src/render/herbs.js`) son bajas, del alto del pasto: motas blancas el algodón, flor blanca con centro amarillo la manzanilla, hojas en espiga la menta, roseta de puntas el aloe. En el campo, girasoles y algodón van en hileras y se ordenan con quien camina, como el trigo. Las verduras (v875, `VEGGIE` y `ROWS`) también, y se distinguen por la forma además del color: arvejas y habas trepan en una vara, la zanahoria es un penacho fino con el hombro naranja cuando está lista, el repollo una bola de hojas y el zapallo una guía baja con flor amarilla y fruto naranja.
- **No estirar un cuadro:** si algo es más ancho, el cuadro es más ancho.

### Piedras y minerales (`cropOf` y `seamAt` en `src/render/diggings.js`)

![Piedras y minerales, v259 y v262](img/minerales-en-la-roca.jpg)

- **Son un pedazo de sierra que asoma, no una piedra dibujada:** `cropOf` solo dice qué forma tiene y `ground.js` la levanta y la pinta como a los paredones y las cuevas (grietas, lajas, filo de luz, sombra). El pasto crece contra el pie y hay cascotes alrededor.
- **La veta corre por la roca** (`seamAt`): pinta igual el corte, la tapa y la sierra de alrededor, y se pierde de a poco. El oro es un hilo de un punto con cuarzo al costado; el hierro, capas de óxido de bordes limpios. Lo que no funcionó: una piedra entera manchada de naranja o de amarillo (v259), y las vetas con puntitos al azar, que parecen ruido.
- **La cantera** (v305, `pit` en `ground.js`): un solo hueco aunque piquen varias casillas. Atrás, un corte bajo de 3 puntos en tonos 0 a 2 con filo de luz encima; el piso, parejo, mezcla la roca con polvo de tierra (`P.scree`). La primera versión solo subía y bajaba la luz de la roca: se perdía entre las grietas.

![Una cantera al borde de la sierra, v305](img/cantera.jpg)

- **El carbón** (v334) es un manto ancho y casi negro con otro más fino al lado, y unos pocos puntos claros que brillan. Con tonos parecidos a los de la sombra de la sierra no se distinguía de una grieta: por eso es más oscuro que toda la roca.
- **La boca de la mina** (`mine.js`): dos postes y un travesaño de madera contra la roca oscura, rieles de madera y un montón de carbón al costado que crece. Con gente adentro, un farol prendido; agotada, tablas cruzadas.
- La obsidiana son lascas de vidrio paradas (`shards`).
- Siete tonos por mineral, para que caigan en los mismos escalones que la roca:

| Material | Tonos, de la sombra a la luz |
|---|---|
| Óxido | `#33262f` `#4a3238` `#654042` `#7f4f45` `#98624f` `#b07c62` `#c69a7e` |
| Cuarzo | `#4a4859` `#65636f` `#84818a` `#a29ea3` `#bcb7b5` `#d2ccc4` `#e8e2d6` |
| Oro | `#54402f` `#7a5a30` `#a27a34` `#c89a3a` `#e2b94c` `#f2d676` `#fdf0b4` |
| Carbón | `#08080c` `#0c0b11` `#121118` `#191922` `#23242e` `#3a3d4a` `#9aa2b6` |
| Obsidiana | `#15111f` `#211b31` `#31284b` `#493d6c` `#6f629c` `#a196cc` `#d3cbf2` |

### Nubes, algas, fuego e íconos (v265)

![Antes y desde la v265](img/nubes-fuego-iconos.jpg)

- **Nubes** (`clouds.js`): muchos copos redondos; la altura y la luz de cada punto son las del copo más alto. Seis tonos, de `#8a9ac2` a `#fffdf6`, con el grano del suelo y el borde medio transparente. Todas las sombras van debajo de todas las nubes.
- **Algas** (`algae.js`): crecen en manchones por ruido, no por casilla. Apagadas y a medio transparentar: opacas parecían arbolitos parados en el mar. En el mar no van donde rompe la ola. Cada mata entra entera en el agua pintada (`placeIn`, con `inWater`), con un punto libre hasta la tierra (v313).
- **Nenúfares** (`lilies.js`, v308): 32 puntos por casilla, como la rana que se les para encima. Hoja ovalada (alto 0,66 del ancho) con su tajo, nervios, canto claro arriba y sombra corta en el agua. Seis tonos, de `#1d4a40` a `#a4ca6a`. Tres de cada cuatro brotan pegadas a otra: repartidas parejo parecían puntitos.

![Nenúfares con una rana, v308](img/nenufares.jpg)

- **Fuego** (`fire.js`): lenguas finas, seis tonos, lo de afuera rojo y transparente, y el pie desparejo. La luz naranja sobre el pasto da verde flúo: por eso lleva poco verde.
- **Íconos de Terreno y Ver** (`ui/icons-land.js`): 40x40, un terrón cortado de la isla con los tonos del suelo, y los árboles y la casa de verdad a la mitad. El de «Oficios» (v586) es un hacha y un pico cruzados sobre el mismo terrón, y el de «Rutas» (v593) un saco con el camino de pasos.
- **Rutas de comercio** (`render/trade-routes.js`, v593; puntitos desde la v844): puntitos redondos con borde oscuro, alternando el color de los dos pueblos; de 3 a 4 píxeles de arte según cuántos cambios hicieron (nunca menos de 4 de pantalla), más separados en el mar, grises en guerra y apagados si hace 20 días que nadie va. De lejos, quien va a comerciar lleva un saco arriba, sin texto; de cerca no (parecía flotar): se le ve el fardo a la espalda (v846).
- **Estandarte del enviado** (`render/banner.js`, v846): 40 puntos de alto, para que el paño pase por encima de la cabeza. Va siempre en la mano: el cuerpo (`rig-human.js`) avisa dónde quedó (`canvas.pole`) y la vara se dibuja detrás, así los dedos la tapan. En el barco va clavado en la popa. Cualquier cosa nueva que se lleve en la mano sale de la mano, no se apoya al lado.

- **Íconos chicos** (`ui/icons.js`, v270): 16x16 (engranaje, pantalla y dado, 20x20), luz de arriba a la izquierda y sin contorno negro. Un edificio en su ficha es su propio dibujo a la mitad (`townIcon`), nunca un ícono aparte.

- **Íconos de la ficha y de los carteles** (v744): una sola familia de 16x16, hecha con `render/icon-kit.js` (escalas de seis tonos, formas que se repiten y el borde, que se pone solo: el color que toca, por 0,4). Los del mapa en `render/mind-icons.js`, los estados en `render/status-icons.js` y los de las hojas en `ui/icons-card.js`; cada uno es una función que dice qué color lleva cada punto. **Se muestran a 16 o a 32 puntos, nunca a un tamaño del medio** (se deforman los píxeles). Los estados van solo en la ficha, nunca sobre la cabeza (v342). Ánimo, una nube o el remolino; salud, un objeto; nada de caritas. Un estado nuevo va en `ART`, y la ficha lo muestra con `stateURL` desde `stateTags` (`main.js`). Los cuadritos de necesidades (`picture` en `ui/card.js`) son otra cosa: dibujo de línea, y al dueño le gustan así.

- **Cosas que se guardan** (v880): cada una con su forma en `ui/icons-card.js`, y en `THINGS` (`ui/card-bits.js`) cuál le toca. Teñir un dibujo ajeno solo sirve cuando de verdad es la misma forma (hierro y piedra, leche y aceite): una seta con forma de manzana marrón no se entiende.

- **Carteles del animal elegido** (`drawPins` en `render/mind-overlay.js`, v744): 22 px de alto, letra de 11, ícono a un punto por píxel y marco de 1 px. Los colores salen de `:root` (`--w1`, `--w5`, `--glass`, `--ink`): si cambia el material de la pantalla, cambian solos. Primero los palitos y después los carteles.

![Íconos de la ficha y de los carteles, v744](img/iconos-ficha.png)

- **Secciones de la ficha** (`ui/icons-card.js` y `ui/card-bits.js`, v342): cada sección lleva su dibujo de 16x16, en un cuadro de 30x30, con el nombre y debajo el resumen entero (nunca cortado con puntos suspensivos). Los dibujos son la misma familia que las marcas del mapa. Adentro no van párrafos: fichitas con dibujo (`chips`), cuadros de dato (`facts`), barras (`wantBars`, `gene`, `ageBar`), una marca entre dos puntas (`pole`), pasos (`planSteps`) o renglones de una oración (`row`, `rows`). Lo que se repite va una sola vez: la comida favorita es una fichita dorada, no otra oración.

![Fichas con todas las secciones abiertas, v342](img/fichas-secciones.png)

- **Medallas de los logros** (`ui/medals.js`, v280): 48x48, aro redondeado de bronce, plata u oro con seis tonos, y adentro un cielo de tres franjas, una lomita y los sprites del juego. Las que pasan en una tierra (nieve, sabana, desierto, selva, mar) llevan los colores de esa tierra (`LAND`, v398). Cada grupo tiene su fondo en `SCENE`: los poderes y la mano, de noche; el rescate y hacer mundo, de día. **Un animal oscuro no se ve en el fondo de noche:** ponele otro en `LAND` (v506). Las de abajo del mar van en `deep`: agua y arena (v466). Sin ganar, la misma medalla en los verdes grises del panel.

- **Mapa de «Mundo nuevo»** (`ui/island-map.js`, v470): se pinta por punto y no por casilla. Un punto es 1 píxel de pantalla (2 en pantallas de mucha densidad), así que el lienzo se hace a la medida del cuadro. La costa sale de la altura interpolada, los biomas van con el borde torcido, seis tonos por suelo con la luz arriba a la izquierda, y cada bosque con sus copas. Un bioma nuevo que nazca con la isla necesita su color en `SOIL` y, si tiene árboles, su renglón en `TREES`.
- **Dibujos de «Cómo empieza»** (`ui/start-pics.js`, v470; uno por modo, con el Simulador de peleas): 52x42, estirados al ancho del botón y recortados a 2 de ancho por 1 de alto (lo importante, en la mitad de abajo), armados con los sprites del juego a la mitad.

![Mundo nuevo, v527](img/mundo-nuevo.jpg)

### Nidos de aves (`src/render/bird-nests.js`, v271)

![Águila y golondrina, antes y desde la v271; garza y buitre](img/nidos-de-aves.jpg)

- 32 puntos por casilla, como el cuerpo de las aves. Ramita por ramita (la golondrina, bolita de barro por bolita), sin contorno negro: con pocas líneas largas parecía una tabla.
- **Animales dormidos** (v320, `sleep` en `poses` de `beasts.js`): el anca más alta que los hombros, la cabeza apoyada en el suelo adelante del pecho, una sombra que la separa del lomo y el ojo cerrado en una raya oscura. Nunca un bulto liso sin cara.
- **Nido del búho** (v318): los búhos no arman nido, usan uno viejo de otra ave. Es de ramas grises, chato y despeinado, con musgo. Siempre se ve en el árbol de los búhos que tienen territorio, y ellos duermen al lado, enteros.
- **Huevos** (v318): blancos y redondos los del búho; crema con pintas los del águila; manchados de marrón los del buitre; celestes los de la garza; chiquitos con pintas los de la golondrina. Van en un huequito oscuro: sobre el pasto seco del forro no se distinguían.
- **La presa que llevan al nido** (`drawCatch`, v318) cuelga floja de las garras y es la que cazaron (`o.ate`). La garza y el buitre la traen en el buche: no se ve.

![Nido de búho, huevos, pichones, buitre, golondrina y el pozo de la serpiente](img/nidos-y-huevos.jpg)

- Dos capas: el fondo y el hueco van detrás del ave, y la pared de adelante la tapa hasta el pecho. Así está adentro y no parada encima.

### Lo que está en un árbol (`src/render/in-trees.js`, v366)

![Nidos y perezosos, antes y desde la v366](img/en-los-arboles.jpg)

- Tres capas, todas con los puntos del mismo árbol (`pixelsOf`): el **hueco** (sus hojas, a 0,6 o 0,72 de luz), el nido o el animal, y las **hojas de adelante**, en penachos con luz arriba y sombra abajo. Como son sus propios puntos en su lugar, siempre combinan, también con nieve.
- Las hojas no van sobre la cara ni el cuerpo del que está quieto, ni sobre los huevos: se tiene que ver qué hay.
- La rama del perezoso (`boughIn`, v367) va en los puntos del árbol: sale del tronco, se curva, se afina y la tapan las hojas. Un palo derecho, aunque tuviera la corteza y las puntas tapadas, no le gustó ("no está bien integrada a los árboles").
- **La rama de los demás** (`limbIn`, v455): nace en el medio del tronco, sube torcida hasta los pies, pasa de largo, se afina y termina en un gajo de hojas con los colores de ese árbol (ninguna si está pelado). `LIMB` dice, de cada especie, el grosor, cuánto pasa de largo y de cuánto más abajo sale. La boa, el jaguar y el camaleón la llevan siempre; las aves y los monos, solo si no tienen hojas abajo. Ningún cuerpo lleva un palo pintado.

![La boa, el jaguar, el camaleón y el mono, antes y desde la v455](img/ramas-antes-y-ahora.jpg)

### Lo que cavan, juntan y pisan (`src/render/diggings.js`)

![Hormigueros, madrigueras, oseras y nidos, antes y desde la v259](img/suelo-vivo-antes-y-ahora.jpg)

- **No hay sprite:** cada obra dice qué queda a la vista en cada punto y `ground.js` lo pinta. El lomo de una madriguera es el pasto de ahí, con una rampa más ancha de sombra a luz (`P.turf`).
![Nido de pasto, v259 y v262](img/nido-antes-y-ahora.jpg)

**Cueva del cangrejo** (v264, `paintCrabHole` en `render/nests.js`): el suelo tiene 8 puntos por casilla y un hoyo de dos puntos es un cuadrado. Lo que mida menos de media casilla se dibuja aparte, a 24 puntos, y todo menos el hoyo es luz y sombra transparente sobre la arena de ahí, así combina con la seca y con la mojada. Desde la v571 la boca mide unos 6 puntos de ancho y 4 de alto, dos tercios de lo que abre el cangrejo con las patas (`crabK`; la de una cría, menos): el dibujo, el agua de adentro y los ojitos que asoman se achican juntos.

- **Un nido de pasto** se hace brizna por brizna, con el grano del pasto y no el del suelo (`nests.js`): curvas que siguen la vuelta, la ronda con luz de un lado y el hueco en sombra. El suelo solo pone el lugar pisado (`bed`). Con el grano del suelo quedaba una mancha marrón y amarilla (v259).
- El pasto del borde cuelga sobre la tierra llana, pero no sobre lo que está levantado (`UP`): si no, le come la punta.
- Tierra en manchas suaves, con poco grano suelto: con mucho parece ruido.
- **Una boca que están tapando** (v323) se achica por cuartos mientras le echan tierra; tapada, es un lomo bajo de tierra removida que el pasto cubre en 5 días.

![La pelea con el oso y una boca antes y después de taparla, v323](img/madrigueras.jpg)

- En la nieve quedan a la vista el hueco y la tierra más pisada.

- **El cráter (v325)** es un tazón visto un poco de costado, no un círculo pintado: la pared de arriba a la izquierda queda en sombra, la de enfrente agarra luz, el borde se levanta y la tierra sale en lenguas. Con los días se achica y se suaviza.

### Explosiones y tierra radiactiva (v325, `src/render/blasts.js`)

- Una explosión son bolas que se inflan, se enfrían (blanco, amarillo, naranja, rojo) y terminan en humo tibio, nunca gris puro. El punto es el del suelo (8 por casilla) y va a 16 cuadros por segundo. El polvo corre al ras en una franja despareja, no en bolas sueltas.
- La tierra radiactiva es ceniza `#8d8672` partida en placas, con musgo `#949c3e`. Los árboles son los que había, secos y color óxido. Nada de verde flúor: lo que brilla son pocas motas, de noche.
- Lo que le crece (v339, `src/render/waste-life.js`): costra negra fina y cortada (si es maciza parece un animal echado), setas, hojarasca óxido y ajenjo gris verdoso de 2 a 5 tallos de distinto alto, corridos de la grilla (parejos parecen una cerca). Las hojas `sickly` son ralas y amarillentas; el pino `forked` no tiene punta. La peste (v529) usa lo mismo: el cuerpo se pone pálido y verdoso y le salen manchas moradas. Desde la v563 se nota de a poco desde que empieza la fiebre (18 %) y crece en cuatro pasos; además el enfermo tiembla de a ratos, baja la cabeza y entrecierra los ojos (`feverish` en `critters.js` para los chicos). Los que se dibujan de frente no se inclinan. Bajo el agua (v569) las manchas van pegadas al cuerpo, no al cuadro (`blight.js`): un cuerpo que gira las haría resbalar. En una piel oscura son claras con el borde oscuro, porque lo morado no se ve.
- Las marcas de los animales (v339, `src/render/marks.js`) son una mezcla sobre el dibujo terminado: manchas blancas, oscuro, blanco entero, pelado. No hay que dibujar cada especie de nuevo.
- `snag` es el árbol pelado sin nieve; `bare` lleva nieve y es solo para la tierra nevada.

### Fuego, lava, agua y grietas (v416, `src/render/pours.js`)

- El chorro de lava es una columna que ondula: borde naranja, medio amarillo y gotas casi blancas que bajan por adentro. El punto es el del suelo.
- El chaparrón sale de una nube con volumen, en rayitas de tres celestes, y oscurece el suelo donde moja; se seca de a poco.
- La grieta es un hueco del terreno (`crack` en `diggings.js`), no una raya negra: ancha en el medio y fina en las puntas, hueco negro, un borde con luz y terrones afuera. Con los días se angosta y se tapa.

### La gran ola (v550, `src/render/wave.js`)

- El agua que entra se pinta en un lienzo aparte, en tercios (uno por cuadro), para que no pese. Es turbia y verdosa en lo bajo y azul en lo hondo, sin contorno; la espuma es una línea fina de un punto en el borde y pedacitos sueltos, nunca bloques.
- El fondo que queda al aire es arena mojada marrón con charcos y manchas de algas; el frente de la ola, una franja azul oscuro con espuma detrás. Donde pasó el agua el suelo queda más oscuro y se seca de a poco.
- Los lagos no se pintan: conservan su dibujo.
- La gente arrastrada se dibuja nadando, con la cabeza y los hombros afuera.

### El ícono del juego (v269)

![Ícono](../assets/icono/icono-192.png)

Se dibuja en `herramientas/icono/dibujo.js` con el aldeano, el lobo, los pinos y la llama del juego, y `node herramientas/icono/generar.mjs` guarda todos los tamaños. Pocas cosas y grandes: con la escena entera, en el celular el fuego quedaba diminuto. Hasta 32 puntos va solo el fuego. Para el celular se guarda cuadrado y sin transparencia: el teléfono redondea las esquinas.

## Movimiento

- **No hay cuadros dibujados: hay cuerpos físicos** (`render/body.js`). La mente pide una postura y el cuerpo la resuelve.
- El pie se clava en el suelo y queda ahí mientras el cuerpo avanza (nunca patina, tampoco a x3 ni a x10: ver «Los pies no patinan»). Las patas se doblan solas para alcanzarlo, también en una cuesta.
- La cola y el pelo largo tienen inercia y peso. La cabeza va con resorte hacia lo que mira.
- **Recién nacidos** (v548, `render/birth-art.js`): salen de atrás de la madre, dibujados detrás de ella, así nunca se ven encimados; el del elefante cae desde arriba. Mojados: el mismo cuadro oscurecido con `#4a2622` al 34 % y unos brillos, que se secan en un minuto (`wetCoat`). Nada de sangre. La madre con cada dolor baja la cabeza y se encoge (`birthPose`). El bebé de la gente va envuelto en una manta de 9x8 puntos contra el pecho.
- **El bebé en el agua** (`drawSwaddled` en `birth-art.js`): baja con la madre mientras ella vadea (`WADE`, en `entity-render.js`); cuando ya no hace pie va en su espalda, al costado de la cara y arriba del agua. Con altura fija quedaba flotando sobre la cabeza. Con bebé, `unburden` saca armas, casco y cesta, y deja una bolsita.
- **Huevos que se abren** (v556, `render/hatch-art.js`; medidas y colores en `EGG`): del tamaño justo para que la cría entre, con la rajadura en la punta ancha, en zigzag y del color del contorno (con puntos sueltos parecía una calavera). La cría se dibuja recortada en el borde de la cáscara, y la mitad de abajo va por delante de ella. Mojada, igual que los que nacen vivos. Los que salen de la tierra se recortan a la altura del suelo.
- **Los más chicos al nacer** (v560, `render/tiny-art.js`): con el mismo punto que su especie, nunca achicados. El insecto se destapa de a poco (recorte) del lado de la cabeza; la mariposa muestra primero el cuerpo y las alas se abren desde el medio; el pulpito baja casi transparente y toma color al llegar.
- Rengos, viejos, enfermos y con frío se mueven distinto.
- Cada especie anda a su manera: el conejo a saltos, la hormiga de a tres patas, la serpiente ondulando.
- Pasto y árboles se mecen con el viento, corridos de a píxeles enteros.
- Si algo tapa a una criatura o a un aldeano (la copa de un árbol, una mata de bayas), se vuelve transparente (0,42) de a poco. Si el animal está adelante, no. Tampoco si está en su nido o en una rama, ni por una mata detrás de la copa (v278).
- **Las piedras y vetas** hacen lo mismo (0,5; v306). La piedra está pintada en el suelo: aclarar solo su recorte deja al animal como parado encima. Por eso va debajo un pedazo de suelo liso de al lado con la forma de la piedra (`underRock` en `ground.js`).

![Animales en el juego, v217](img/animales.jpg)

## El cuerpo de los animales (v246)

![Animales antes y ahora, v246](img/animales-antes-y-ahora.jpg)

- El tronco es una cadena de círculos (`flesh` de `render/flesh.js`); cráneo y ancas, óvalos con volumen (`voval`); cada pata, dos tramos que se afinan (`limb`). Nada de cápsulas de color parejo.
- **Seis tonos planos por color** (`tones` de `pixel-light.js`: 0,46 · 0,62 · 0,81 · 1 · 1,15 · 1,32), sombra hacia el azul y luz hacia el amarillo. La luz viene de arriba. Sin tramado, sin filas de puntos.
- **Tres zonas:** lomo más oscuro, costado del color de la especie, panza clara. El límite no es una raya: lo tuerce un ruido suave (`tuft`).
- **Pelaje:** mechones que cambian de tono y asoman del contorno (`fur: { n, e, s }`: fuerza, cuánto asoma, tamaño); `wool` para los rulos de la oveja.
- **Manchas** en coordenadas del cuerpo (`spots`: a lo largo, a lo alto, radio), así se doblan con él. Salen de `s.q`, propio de cada animal: son las mismas de cerca, de lejos y muerto.
- **Contorno:** el color de la parte de al lado, oscurecido (`edgeOf`), más suave que en las piedras. Nunca negro.
- **Cabeza:** se diseña en píxeles finales y no se achica con la especie, para que ojo, hocico y oreja se lean siempre. Rasgo propio de cada una: antifaz del lobo, colmillo del jabalí, cuernos, astas, cresta.
- **Cerdolí** (v338): entre el jabalí y el cerdo en todo. Cuerpo panzón con crin corta solo en la cruz, oreja caída chica, jeta rosada apagada, pezuña oscura, colmillo chico el macho. Pelo `#7a5d4c`, `#66503f`, `#8c6c5a` o `#58463c`; algo más de la mitad tiene manchas `#c8a08c` mezcladas con su color.
- **De lejos y en los íconos,** el mismo cuerpo: `beastFrame` y `portrait`, a la mitad (`half`). No dibujar aparte un ícono de una especie que ya tiene cuerpo.
- **En el agua** (`render/wade.js`, v567; el dueño: "pasan flotando el agua ???"): el cuerpo baja tantos puntos como se hunde, de la superficie para abajo se ve apagado (`fadeRows`, `putSunk`), sin sombra, y alrededor van ondas cortadas (`ripples`), nunca un anillo entero. Vadeando, hasta 8 puntos según la distancia a la orilla (`wadeRows`); si el agua le llega a la cadera ya no hace pie y nada: afuera quedan la cabeza, el cuello y la línea del lomo (`swimCut`; en los chicos, `FLOAT`). Entra y sale de a poco (`ease`).
- **Pegar nadando** (`render/wade.js`, v595): `lift(u)` dice cuánto asoma de más el que pega y `dart(u)` cuánto se tira para adelante (u: ticks, 0 cuando el golpe llega). La gente sube hasta 5 puntos y avanza 4. En `beasts.js`, con un golpe en curso (`WET_HIT`) la postura es la de pelea con el anca al 66 %; las amenazas se quedan en la de nadar, con la boca abierta. `strikeWash` dibuja la salpicadura al ras del agua: si las gotas arrancan juntas o muy arriba, tapan la cara.

![Cruzando la crecida, antes y desde la v567; abajo, nadando](img/cruzar-el-agua.jpg)

### Aves, agua e insectos (v247)

- **Foca leopardo** (v915, `leopardBody` en `cold-bodies.js`, `leopardAbove` en `from-above.js`): 58 puntos de largo por 13 de alto, contra 33 por 11 de la foca; en el juego va a 0,88. Cabeza larga y chata, de reptil, con la boca marcada; lomo gris azulado, panza clara y manchas oscuras sueltas. En el agua se la ve desde arriba, y acechando va a 0,62 de opacidad: se confunde con el fondo.
![Aves y animales de agua antes y ahora, v247](img/aves-y-agua-antes-y-ahora.jpg)

- **Alas** (`render/feathers.js`): cobertoras claras arriba, remeras largas y oscuras abajo, la punta más oscura. Plegada (`wingFold`), abierta (`wingOpen`: las puntas se separan como dedos en águila y buitre), de piel con dedos (`wingSkin`, murciélago) y la cola en abanico (`tailFan`).
- **Pichones:** cuerpo de plumón (`flesh` con pelaje suave), cabeza grande, pico corto.
- **Loro, tucán y perezoso** (`render/jungle-birds-body.js`, `sloth-body.js`, v364): el loro, rojo con franja amarilla y azul en el ala, cara blanca y cola larga que cuelga bajo la rama; el tucán, negro con garganta crema, aro celeste en el ojo y pico naranja de punta negra; el perezoso, pardo con pintas verdes de algas y antifaz oscuro, colgado de una rama que se dibuja con él. La piraña es ancha, oscura y de panza colorada.
- **La orca** (v386): `orcaAbove` en `from-above.js` (nadando, 60 puntos) y `orcaDraw` en `rig-water.js` (de costado: saltando, asomada, varada). Negro azulado, nunca negro puro; la mancha del ojo y la montura gris se tiñen menos que el lomo para que se reconozca bajo el agua. La aleta del lomo sale para arriba de la pantalla cuando asoma: el doble de alta en el macho grande.
- **El iceberg** (`render/icebergs.js`, v386): se pinta una vez, a 32 puntos por casilla, y se vuelve a pintar cuando se achicó. La tapa nevada va en su lugar exacto del mapa (ahí pisan los animales); abajo, la pared de hielo azul que mira al sur, la línea de espuma y un borde verde azulado de lo que sigue hundido. El pico va siempre atrás, para no tapar a nadie. Orden: los que nadan, el hielo, la ola y arriba los que están parados.
- **El mar helado** (v393; desde la v847, solo en partidas viejas): el agua es más gris y casi sin olas, con pedacitos de hielo en manchones y agua abierta en el medio (`water.js`, 8 puntos por casilla; parejos y chiquitos parecían papel picado). Encima flotan las **placas** (`b.flat` en `render/icebergs.js`): chatas, con lados rectos y esquinas, una pared de solo 3 puntos, cordones de hielo y charcos celestes. El pico de los icebergs es alto (hasta 84 puntos) para que no se confundan con ellas.

![El mar helado](img/mar-helado.jpg)

- **La isla de hielo** (`render/ice-isle.js`, v410): los mismos colores que los icebergs (`SNOW`, `WALL`, `DEEP`), a 32 puntos por casilla, pintada entera una sola vez. Nieve con ondas de viento, grietas finas y charcos celestes; pared azul de 15 puntos hacia el sur; en el borde norte, picos de varias agujas con la cara del sol blanca y la otra celeste. Alrededor, pocas placas y pegadas a ella: lo grande es la isla.
- **El iglú** (`render/ice-camp.js`, v496): cúpula de bloques en espiral con los tonos de `SNOW` y `WALL`, luz arriba a la izquierda, túnel de entrada al sur y una ventanita de hielo; en obra se ven los bloques que ya puso cada uno. A 32 puntos por casilla. La luz amarilla de adentro solo aparece si la lámpara está prendida de verdad (`st.lit`), y el resplandor es suave: sobre la nieve blanca quema enseguida.
- **Lo de los enanos** (`render/dwarf-camp.js`, v617): a 32 puntos por casilla, con los materiales de `build-kit.js`. Todo bajo, ancho y pesado: piedra gorda, sillares en las esquinas, losas en el techo con pasto en la cumbrera. Los signos tallados son palitos y diagonales color brasa (`RUNE`), nunca letras de verdad. A medio hacer se ven las hileras puestas y las piedras que esperan. El cuerpo (`build` en `rig-human.js`) es la cabeza de siempre sobre un tronco de 10 de ancho y piernas de 3; barbas en `LONGBEARD`, capucha del color de la ropa o casquete de hierro.
- **La ciudad de abajo de los enanos** (`deepArt`, v626): un pozo rectangular visto desde arriba, con las casas en la pared del fondo. Cada piso va más oscuro que el de arriba y tira sombra sobre el siguiente; el agua entra en el segundo, el salón en el tercero y las runas de oro, que alumbran, en el cuarto. Afuera solo asoman los respiraderos.
- **El refugio provisional** (`render/lean-to.js`, v930): 3 casillas de ancho y 2 de alto en el piso, más bajo que cualquier casa (31 a 42 puntos). La gente, a dos aguas con las varas cruzadas arriba; los elfos, ramas vivas redondeadas y con flores; los enanos, pared de piedra y techo bajo; los orcos, cueros, varas y un cráneo; los neandertales, ramas y cueros con piedras al pie; los aliens, tierra lila con el borde turquesa. Las hojas van en manojos que cuelgan, no en fila: en fila parecían ladrillos. Se secan y dejan huecos a medida que pasan los días, y por la boca se ve acostado al que duerme.
- **Los neandertales** (`render/neander-camp.js`, v714): cuerpo de 24 filas (la gente, 26), ancho 10 y piernas cortas, un poco inclinados; la ceja es una línea entera sobre los ojos y la nariz sobresale 2 píxeles. Visten cueros color canela con apenas un dejo del color de su grupo. El refugio es una cúpula baja de ramas y cueros con piedras y huesos al pie; el hogar, una ronda de piedras con la leña, los cueros y la carne al lado. El hijo de neandertal y persona (`look.nea`, v902) tiene el cuerpo del que más le toca y la cara a medio camino: la ceja cortada en dos y la nariz apenas más grande. La tumba (`tombFrame` con `nea`, v898) es un montículo bajo con piedras y una laja, sin lápida ni flores.
- **Las marcas en las cuevas** (`render/cave-art.js`, v905): seis lugares fijos, tres a cada lado de la boca, de hasta 14 puntos, sin encimarse. La mano es el hueco claro que queda entre el color soplado. Rojo tierra (`#963422`), carbón (`#18151a`, sobre la pared frotada más clara para que se lea) o surcos sin color. En la ficha se les pone un pedazo de paredón detrás. Nunca animales.
- **Lo de los orcos** (`render/orc-camp.js`, v621): varas, cueros cosidos, hueso y soga, sin cimientos ni piedra tallada. Los cueros son de distinto color y se ven las costuras; el rojo de tierra marca lo importante. A medio hacer se ven primero las varas. Los cuerpos: cabeza dos filas más arriba que la gente, 10 de ancho, piel oliva, ceniza o cuero (nunca verde brillante), colmillos claros de dos puntos sobre la boca, orejas en punta, una piel en los hombros y pintura con el color del campamento.
- **La torre de los aliens** (`render/alien-city.js`, v639): mismo material que las vainas (`render/alien-shell.js`: tierra derretida lila, vidrio y luz turquesa), **toda apoyada en la tierra**. Abajo una casa redonda con la puerta al ras del suelo; de su techo salen tres raíces trenzadas con aros de luz. Los jardines son canteros redondos de pared baja, las casas de vidrio van atrás y las estrellas, al ras del piso. Lo que cambia con el uso: la puerta abierta, las ventanas prendidas (`Structure.lit`) y las siluetas de los que duermen. Las sombras se pintan en un solo trazo: por separado se oscurecen donde se cruzan. A quien los guía le flota una luz entre las antenas.
- **Lo de los elfos** (`render/elf-grove.js`, v622): nada cortado ni clavado. Troncos trenzados de madera clara, raíces a la vista y copas de tres verdes, con la luz arriba a la izquierda; las flores alumbran en vez de lámparas. Lo que crece se ve crecer: varas sueltas, después trenzadas, y al final la copa cerrada con flores. El árbol madre va de 0,42 a 1 de su altura. El claro se dibuja con las plazas: pasto corto, la huella de los que bailan y un círculo de hongos. Los cuerpos: igual de altos que la gente pero más finos, cabeza de 8 y torso de 5 o 6, orejas largas que salen del pelo, y vincha de hojas, de flores o de plata.
- **Lo de los aliens** (`render/alien-camp.js`, v606): a 32 puntos por casilla, tierra derretida gris lila lisa (`SHELL`) que sale de un reborde de tierra (`EARTH`), con vetas y bordes que brillan en turquesa (`GLOW`). A medio hacer se ve la pared hasta donde llegó, con el borde encendido. El cuerpo es el de la gente (`rig-human.js`) con otra cabeza: ojos negros almendrados, sin pelo y dos antenas con la luz en la punta.
- **La lámpara de grasa** (`lampArt` en `render/ice-camp.js`, v935): solo es un ícono, un cuenco de piedra en media luna con una hilera de llamitas. En el mapa se ve por la luz del iglú.
- **El bote de cuero** (`umiakPic` y `drawUmiak` en `render/ice-camp.js`, v503): un dibujo por cada pieza puesta: quilla, bordas y costillas de madera clara, y después los cueros crudos cosidos con hilo oscuro. En el agua va hundido y el que rema se ve de la cintura para arriba, con el remo por delante del casco; la foca cazada va atrás, atada con una soga. La ficha usa el mismo dibujo.
- **Gente en el hielo** (`proneView` en `render/rig-human.js`, v496): el que acecha a una foca va cuerpo a tierra, y el que carga nieve lleva el bloque en brazos. La soga de la foca (`drawTow`) sale de las manos, no de los pies.
- **Uno en brazos de otro** (`render/in-arms.js`, v699): lo dibuja el cuerpo del que lo lleva, con la ropa, la piel, el pelo y la cara del que va cargado. `lay`: cruzado, con las rodillas dobladas y un brazo colgando. `hug`: a upa, derecho contra el pecho (los chicos). De perfil va corrido hacia adelante, para que no le tape la cabeza al que camina. La hoja con todos: `node herramientas/cargar.mjs`.
- **Un prisionero** (`render/bonds.js`, `o.tied` en `rig-human.js`, v707): manos juntas adelante con dos vueltas de soga (`ROPE`), sin armas. La soga cuelga por su peso, de sus manos a las del que lo lleva. El poste mide 4 por 22 puntos, con la tierra removida al pie; el preso va delante y a un costado, para que se vean los dos, y nunca detrás de una casa o un árbol si hay otro lugar.
- **Lava sobre el hielo** (`POOL` en `render/lava.js`, v483): no lleva el borde chamuscado del suelo sino agua derretida, en tres tonos de `WALL`, del más oscuro junto a la lava al más claro.
- **Hielo rajado** (`b.crk` en `render/icebergs.js`, v401): grietas torcidas que cruzan la tapa, del azul más oscuro de la pared con un canto celeste al lado. Al romperse saltan astillas blancas y celestes (`ice` en `core/fx.js`).

- **El pelaje de invierno** (`hue` en `render/beasts.js`, v380): blanco apenas frío con sombras gris azuladas y borde gris, para que se despegue de la nieve. Cambia por partes: patas, hocico, orejas, flancos y al final el lomo, con manchas blancas a medio mudar.
- **Alce** (`B.moose` en `render/beasts.js`, v407): el más alto de los de cuatro patas. Pardo oscuro con las patas claras, joroba en los hombros, hocico largo que cuelga y barba. El macho, astas en pala color hueso (`palm`, un dibujo de 10 por 7). La cría, rojiza y sin pintas.
- **León** (`B.lion` en `render/beasts.js`, v477): largo y bajo, patas gruesas, oreja redonda y cola larga con un mechón oscuro. La melena es solo del macho grande: dos óvalos en `over` (pecho y cuello) y dos en `behind` (el marco de la cara), más oscura para afuera. La cría, sin melena y con manchas. Ruge con la cabeza en alto (`crow`).
- **Coloso** (`render/coloso-body.js`, v652): el gorila mutado, unas 5 veces su tamaño. Melena rojiza en los hombros, placas de hueso en el lomo, cresta y colmillos, bultos violetas en el costado, puños grandes. Lleva `giant: true`: brazos y patas con volumen y pintados sobre la melena. Dibujo propio: nada de King Kong.
- **Atomosaurio** (`render/atomo-body.js`, v657 y v666): la lagartija mutada, **siempre en dos patas** (lo pidió el dueño): cuerpo inclinado, muslos enormes, talón levantado, tres garras por pie, brazos cortos y la cola más larga que el cuerpo apoyada atrás. Mide unas cuatro casillas de alto. Se inclina para correr, morder, comer y beber; echado, la panza en el suelo. Nadando va estirado, con patas y brazos pegados, y asoman la cabeza, el lomo y las esquirlas; para rugir y largar el aliento se endereza con el agua a la cintura (`ATOMO_RISES`). Conserva su color (los tres de `COATS`), la franja oscura del costado y, el macho, las pintas azules. Lo del Mutágeno: esquirlas violetas en el lomo, cuernitos y quijada pesada. `B.glow` (0 a 1) enciende las esquirlas de la cola a la nuca. El aliento es un rayo derecho, blanco adentro y violeta afuera, nunca una llamarada. De Godzilla, solo la postura: nada de placas de hoja. Todas las posturas juntas: `node herramientas/atomo-laminas.mjs`.
- **El Kraken fuera del agua** (`limb` y `LIMBS` en `render/kraken-body.js`, v687): los brazos se dibujan en la misma imagen que el busto y nacen adentro de la membrana, que termina en ondas. Nunca pegar el busto (de frente) sobre la forma vista desde arriba: se nota el corte.
- **El Lobizón** (`render/lobizon-body.js`, v686): el lobo mutado, con los grises del lobo. Parado: pecho ancho, cintura fina, crin oscura en el lomo, brazos largos con garras claras, patas de lobo con el talón en alto y venas violetas en el pecho. Corre en cuatro. Los gestos están en `render/lobizon-acts.js`.
- **Camazotz** (`render/camazotz-body.js`, v694): siempre de frente. Orejas enormes, hoja de la nariz en punta, colmillos, collar de pelo claro, alas de piel violácea sostenidas por cuatro dedos y el pulgar con uña, venas del Mutágeno. Tres maneras de estar: volando, colgado (el punto de apoyo es el suelo; la rama queda 100 puntos más arriba) y en el suelo, apoyado en las muñecas. La mano que golpea es la del lado de `c.face`.
- **El Kraken, de frente** (v706): el pico se ve siempre, también cerrado (30 dic, el dueño: «Le falta el pico»), y todo brazo nace debajo de la cabeza y dentro de la silueta (30 dic: «los tentaculos no estan saliendo del cuerpo»). Vale para cualquier cuerpo: **el arranque de un brazo o una pata tiene que quedar adentro del cuerpo**, nunca un borde cortado al costado.
- **El Socavón** (`render/socavon-body.js`, v705): piedra gris con musgo, hecha con las losas y los cristales de `render/stone-art.js`; la cara y las orejas conservan la piel del enano, y le quedan el cinturón y el pantalón. Brazos hasta el suelo, con garras claras. Las heridas se dibujan como grietas rosadas. El surco va en dos pasadas, primero la sombra de todos los pedazos y después la tierra: de a uno se veían escalones.
- **El Encono** (`render/encono-body.js`, v713): un toro parado en dos patas. Lomo levantado y peludo, sin cuello, cuernos de hueso pegados en la frente y colmillos hasta los ojos. Del orco quedan el cuero verde, la pintura de guerra, el taparrabo con trofeos y el rodete; del Mutágeno, los bultos rosados y las chorreaduras de la sien. Con la furia (`B.glow`, 0 a 3) el cuero tira a rojo y se le encienden las venas. Al que levanta le cierra la mano alrededor (`held`, en `encono-acts.js`): cuelga del puño, no flota al lado.
- **El Raigón** (`render/raigon-body.js`, v721): mitad elfo, mitad árbol. Tronco con la corteza rajada, copa que le sale de la espalda, cuernos que son ramas, manos y pies de raíz con dedos separados, musgo en el hombro y pollera de hojas. Del elfo quedan la piel del pecho, media cara, la oreja y el otro brazo; del Mutágeno, un hueco en el pecho con savia rosada (`B.glow`, 0 a 3) que se enciende cuando chupa. Un elfo mide 21 puntos y él, con la copa, unos 70. Las raíces (`render/roots.js`) van en los mismos tonos de la corteza y suben en vueltas por el agarrado, que asoma en el medio.
- **El Amasijo** (`render/amasijo-body.js`, v725): una sola masa, sin huesos ni codos; el pie se le derrama. Un alien mide 21 puntos y él, unos 45. Toma el color del alien, tirado a violeta; lo de adentro (núcleo, venas, burbujas) va en verde agua, y los bultos del Mutágeno en rosa. `B.glow` lleva tres cosas: de 1 a 4, cuánto se le enciende la mente; +10, la costra (gris y cuarteado); +20, el hueso de lo que se está comiendo. Lo que tiene en el aire se dibuja en `render/floats.js`, a la medida de la gente y con los bordes de cada píxel redondeados al punto de la pantalla: sin eso quedaban rayitas.
- **El Engendro** (`render/engendro-body.js`, v695): de costado, la piel del color de la persona que era y un trapo con el color de su camisa. Cadera a 19 puntos y hombro a 35: llega al techo de una casa. Todo desparejo a propósito: un brazo enorme que casi toca el suelo, el otro flaco, joroba, mandíbula corrida, un ojo más grande y bultos rosados del Mutágeno en el lomo. Renguea de la pierna corta. El garrote es un árbol sin hojas y va siempre en la mano grande. El pelo se dibuja después del cráneo.
- **Aracne** (`render/aracne-body.js`, v685): la araña mutada, parda con pelos claros en la panza, siempre de costado y baja. Lo que la hace araña y no hormiga: patas muy largas que suben por encima del cuerpo y bajan, las de atrás de este lado por delante de la panza, y dos partes (no tres). Muerta queda con las patas encogidas para arriba. Las telas (`render/snares.js`) son hilos claros de un punto, casi transparentes, atados a los troncos; el envuelto es un capullo con la forma del que está adentro.
- **Sobek** (`render/sobek-body.js`, v673): el cocodrilo mutado, verde oliva apagado con la panza crema, **siempre de costado y pegado al suelo** (el cocodrilo común se ve de arriba). Lo que lo hace propio: el hocico de 12 puntos con la punta abultada y los dientes cruzados por afuera, el ojo amarillo en una torrecita, dos hileras de espolones de hueso que siguen por la cola, y el pantano encima (musgo `#4d8a35`, juncos y totoras de `REEDS`, que se hamacan). Hundido (`eth.dive`, en `entity-render.js`) queda afuera nada más que eso y el ojo. El giro de la muerte es el mismo cuadro aplastado y dado vuelta (`job.roll`). La cola se levanta enroscada antes del golpe y cae: `lash` en `sobek-acts.js`.
- **Kraken** (`render/kraken-body.js`, v671): el pulpo mutado, rojo oscuro con verrugas claras y ventosas crema. Tres dibujos que se combinan: `low`, desde arriba, cuando está hundido (el agua lo tiñe según lo hondo que está); `bust`, la bolsa y la cara de frente, que sube del agua; y los brazos que trabajan (abrazan, tiran, revolean), que van **encima de todo** para rodear al barco sin taparle la cara a él. Ojos amarillos con la pupila acostada; en furia se achican. En tierra el busto va sin corte de agua, apoyado en los brazos. Muerto queda pálido, aplastado y con los brazos abiertos; necesita un lienzo más grande que el del dragón (`room` en `render/dead.js`).
- **El enfermo por el Mutágeno** (v670): manchones rosados `#d8489c` que siguen el dibujo de abajo (`marks.js`, y `blight.js` en los que se ven de arriba) y la piel apenas rosada. La marca para siempre: pocas manchas y una en el medio del cuerpo, para que se vea en cualquier tamaño. En la gente, la piel y el pelo rosados (`stains`, en `realm-cloth.js`). El ataque (`render/writhe.js`): cae, queda panza arriba, patalea y se arquea a los tirones; las serpientes se enroscan panza arriba, los que nadan se sacuden de costado y la gente tiene su propia pose.
- **Heridas de los gigantes:** las costillas miden según el tamaño (`cage` en `zombie-hurt.js` y `wounds` en `dead.js`); con la medida común quedan rayas.
- **El cuerpo muerto de un gigante** (`fallen` en `dead.js`, v658; el dueño, 29 dic): desplomado de panza, con la quijada en el suelo, un brazo por delante y las patas estiradas, no de costado como los demás. Lleva sus placas o esquirlas y su melena. Quemado se pinta con su propia paleta negra y grietas de carne viva: la capa de `charred` lo dejaba hecho una mancha. Un gigante nuevo lo hereda solo si su especie dice `mutant`.
- **Pie Grande** (`render/bigfoot-body.js`, v661): anda en dos patas y mide unos 32 píxeles, contra 21 de una persona. Pelo pardo rojizo, sin cuello, hombros anchos, brazos hasta la rodilla y cara de piel más clara. Camina con las rodillas dobladas. Las huellas (`bigStep` en `render/diggings.js`) son de barro oscuro, de 4 por 2 píxeles de suelo: se marca una de cada dos pisadas, porque todas juntas parecían un camino de tierra.
- **Gorila** (`render/gorilla-acts.js`, v528): el cuerpo es el de los demás animales de cuatro patas, con los brazos más largos que las piernas, la cresta en la cabeza y, en el macho grande, el lomo plateado (al joven se lo quita el color con `~b`). Sentado y parado usa `legs: 'rear'`. En los golpes las manos van con `palm()`, que da el ángulo del brazo: sin ese ángulo la muñeca siempre cuelga y la mano levantada no se ve. El golpe se prepara 10 ticks antes de `job.next` y llega en `job.hitAt`, como en el león. El nido es una rosca de ramas y hojas pintada en el suelo (`paintLeafNest` en `nests.js`), verde la primera noche y marrón después.
- **León que pelea y caza** (`render/lion-acts.js`, v502): el golpe se ve venir (levanta la mano unos 5 ticks antes), llega justo en `job.hitAt` y baja. Para que el brazo se lea, la cabeza se echa para atrás, la mano pasa por delante de la cara (`B.strike`) con su propio borde oscuro y las uñas claras. Enojado o al acecho, las orejas van aplastadas (`B.flat`). Peleando se paran a 1,4 casillas, para que las melenas no se tapen, y a 1 cuando se agarran. La presa con un león encima usa `sink`: el anca hundida y la cabeza arriba.
- **Los demás que pelean** (`render/fight-acts.js`, v537): cada golpe tiene tres tiempos que se leen de lejos: junta fuerza hacia atrás, llega de golpe, y rebota. Al embestir la cabeza baja y **los cuernos giran con ella** (`B.tilt`, `pivot` en `beasts.js`): si quedaran para arriba, chocarían las narices. Enojados, el lobo y los de colmillos erizan el lomo (`B.bris`). Parados en dos patas las patas de atrás se corren abajo del cuerpo (`fx`), si no quedan inclinados como una escalera. Pezuñas y cascos no llevan mano abierta: el punto de `reach` va sin ángulo. **Los que se agarran se acercan de verdad** (v547): los osos abrazados quedan a 0,34 casillas del medio cada uno, con el cuerpo casi derecho; más lejos quedaban inclinados como una carpa y con las caras tapadas. Los de colmillos se traban uno un poco adelante del otro, con la cabeza contra la paleta ajena. Para mirar un golpe, filmá la escena con `herramientas/filmar/`. **El jaguar** (`render/jaguar-acts.js`) pelea bajo, con el pecho cerca del suelo y las orejas aplastadas; mata mordiendo la nuca, encima de la presa, y no la garganta como el león. **El oso polar** usa los golpes del oso con el cuello más largo, carga con la cabeza gacha y cae con las dos manos juntas; la presa le queda por delante de las patas, no de la cara.
- **Perro y gato** (`B.dog` y `B.cat` en `render/beasts.js`, v421): el perro, sin raza, orejas caídas, cola en alto, hocico, pecho y patas más claros, a veces con manchas. El gato, más chico, cabeza redonda, orejas en punta, ojos verdes, cola larga que para derecha cuando saluda, casi siempre a rayas. Posturas propias: `sit` (pide sentado), `glad` (recibe: el perro mueve la cola), `bark` y `arch` (el gato erizado). El que tiene familia lleva un collar de color (`Brain.collar`). La gente se agacha y le pasa la mano por el lomo (`pat` en `render/rig-human.js`). Las sobras se ven en el suelo: un hueso, un pescado o un pan.
- **Nutria** (`B.otter` en `render/beasts.js` y `otterAbove` en `render/from-above.js`, v397): en tierra, larga y baja, lomo pardo, garganta y panza crema, cola gruesa que se afina. En el agua se la ve desde arriba y más oscura, casi negra; sumergida va teñida y con burbujas detrás, asomada tiene la cabeza seca, remos cortos y una estela en V (`render/otter-art.js`).
- **Serpientes** (`render/snake-body.js`, v425; al dueño no le gustaban las de costado): **vistas desde arriba** y con el punto fino (`K = 2`, la mitad del píxel de los demás animales). `FORM` da el largo, el grosor, las curvas y la cabeza de cada una; `skin` pinta el lomo según a qué altura del cuerpo está (`u`, medido en grosores) y a qué distancia del medio (`v`). Culebra: oliva, collar amarillo con media luna negra. Víbora: ver abajo. Cobra: anillos claros, banda oscura en el cuello, capuchón. Boa: sillas de montar con el medio claro y cola roja. Donde el cuerpo pasa por arriba de sí mismo, sombra. La sombra del suelo tiene su misma forma (`snakeShadow`).
- **Víbora cornuda** (v594; el dueño, por la enterrada: "esta horrible"): cabeza en triángulo recortada con su propia sombra (`headOn`), dos cuernos claros que siempre apuntan al cielo (`horn`), sillas pardas parejas y la punta de la cola oscura. Quieta va en rosca chata; al amenazar, las vueltas se frotan (`rasp`). **Enterrada** (`inSand`): nunca se pinta arena de un color fijo, porque sobre otro suelo se ve como un bloque; el relieve son luces y sombras transparentes, y el borde no lleva contorno.

![La víbora cornuda antes y ahora, v594](img/vibora-antes-y-ahora.png)

- **Cabeza de las serpientes** (`HEAD`, v427): al dueño no le gustaron la de la cobra (se perdía en el capuchón) ni la de la víbora (una bola). No es la punta del cuerpo: se pinta aparte con su contorno (`at`: medio ancho del hocico a la nuca), sale derecha del cuello y es más ancha que él. La víbora, punta de flecha; la cobra, ancha y chata. La cobra parada usa `headSide`: la cabeza de costado, acostada arriba del capuchón, con la sombra de la quijada en la garganta.
- **Lagartija** (`render/lizard-body.js`, v649): larga y chata, patas abiertas a los costados y cola más larga que el cuerpo. Mide 0,31. Tres colores (parda, gris, verde) según cada una; el macho, con panza y garganta naranjas y pintas azules. La cola nueva es más corta y más gris. La grieta es una ranura oscura al pie de lo que la tapa (`drawCracks`), y toma sol a la altura que tenga la piedra según lo gastada que esté (`perchOf`).
- **Camaleón** (`render/chameleon-body.js`, v438 y v439): cuerpo alto y chato, casco bajo en la nuca, ojos en torrecita que miran cada uno por su lado, patas de pinza y cola enroscada. Mide 0,38 (era 0,6 y al dueño le pareció muy grande). Lleva el color de donde está (`GROUND`: el del bioma, la mata, la corteza, la ceniza) en cinco tonos (`cover`), y el borde sale de ese mismo color, no negro, para que se confunda. `MOOD` dice cuánto se aclara, se oscurece o deja ver de su ánimo; solo el duelo y el cortejo usan `SKIN` entero. El cambio corre de la cabeza a la cola (`turned`). La lengua (`drawTongue`) va aparte y la rama la pone su árbol (`limbIn`). **Trepando** (v572; el dueño: "no tiene animaciones de escalar realistas"): el cuerpo gira hasta quedar parado contra la corteza (`tilt`, de a poco), pegado a ella, las patas dan pasos más largos según lo que subió y la cola va derecha con la punta enroscada, que es su ancla. Sale por la rama inclinado como ella, y baja de cabeza. En una mata sube inclinado.

![El camaleón trepa, sale por la rama y baja, v572](img/camaleon-trepa.jpg)

- **Un animal chico nadando de costado** (el topo, `moleWater` en `render/mole-body.js`, v436; el dueño: "no aprece nadar igual parece estar por encima del agua"): el agua corta el cuerpo por la mitad (`SOAK`), lo de abajo se ve apagado (`putSunk`), la cabeza va más alta que el lomo y alrededor hay espuma y estela. Las patas nunca se ven enteras sobre el agua.
- **Erizo africano** (`render/hedgehog-body.js`, v433): las púas se pintan una por una (`quill`: base oscura, medio marrón, punta crema), en filas de atrás para adelante; peinadas al caminar y paradas si se enoja. Cara, panza y patas claras. Cerrado es una bola con púas para todos lados, y antes de abrirse asoma la nariz. El colchón de hojas (`drawBeds`) se ve aunque haya salido.
- **Topo de nariz estrellada** (`render/mole-body.js`, v432): pelo casi negro, manos rosadas como palas vueltas para afuera, cola gruesa con anillos y la estrella de once dedos de cada lado, que tiemblan cada uno por su cuenta. Bajo tierra no se dibuja: se ve el lomo de tierra que levanta (`tunnelled`) y los montoncitos (`drawHills`), que con los días se secan, se achatan y se cubren de pasto.
- **Serpientes muertas** (`snakeDead` y `bones` en `render/dead.js`, v429): el cuerpo se baja hasta que su punto más bajo toca el suelo (si no, flota sobre la sombra). Comida del todo no se le pinta nada de piel: espinazo, una costilla de cada lado por tramo y la calavera.
- **Huevos de serpiente** (`eggSprite(…, true)`): alargados, sin nido de paja, uno al lado del otro.
- **Cerdo hormiguero** (`B.aardvark` en `render/beasts.js`, v390): lomo arqueado y ancas pesadas, cola gruesa que se afina, hocico largo de punta chata, orejas de conejo rosadas por dentro, piel entre gris y rosada con las patas más oscuras y uñas claras. Al comer, la lengua rosada entra y sale (`food: 'tongue'`).
- **Escorpión** (`render/scorpion-body.js`, v385): color miel sobre la arena, ocho patas finas que pisan de a una, pinzas largas y la cola de cinco anillos curvada sobre el lomo con el aguijón oscuro. Las crías, más claras; de recién nacidas van en el lomo de la madre. De noche se pinta con otra paleta, verde azulada (`glow`): los de verdad brillan así con la luna, y con los colores de día se perdían en la arena oscura. Si se lo hace más gordo o con patas gruesas parece un oso. La cueva es una boca en medialuna con un montoncito de arena clara adelante (`paintScorpionHole` en `render/nests.js`).
- **Elefante** (`render/beasts.js`, v377): el doble de grande que los demás, gris con sombra azulada, patas de columna con uñas claras (`pillar` en `render/body.js`, v381: el anca tiene el mismo tono que el flanco y no lleva borde ni sombra arriba; al dueño le parecieron feas las primeras, despegadas del cuerpo), oreja en abanico y colmillos crema. La trompa es una cadena que cambia de pose (cuelga, pasta, sube a la rama, se ducha, saluda). La cría va de 0,42 a 0,78 del tamaño, sin colmillos. El adulto duerme parado; la cría, echada.
- **Ardilla** (`render/squirrel-body.js`, v864): lienzo de 66×56 con el origen en (32, 46). La cola es tan larga como el cuerpo y manda la silueta: en S sobre el lomo sentada, recta y plana en el salto, caída a lo largo del tronco. Tres pelajes (rojo, marrón, negro), siempre con la panza clara, y pinceles en las orejas con frío. Trepa pegada al tronco (`putRig` con −1,42 subiendo y +1,42 bajando de cabeza). `squirrelPeek` es solo la cabeza, en el agujero del nido, de a una. **El nido** es `ball` en `render/bird-nests.js`: bola de 17 puntos con palitos que siguen la vuelta, hojas secas, musgo y un agujero de 7; a medio armar se ve solo la parte de abajo.
- **Unicornio** (`B.unicorn` y `spire` en `render/beasts.js`, v867): cuerpo de caballo liviano, blanco frío con sombra lila, barba de chivo, pezuña partida y cola de león (fina, con mechón). El cuerno es marfil con la espiral más oscura, siempre hacia adelante: al galope no baja de −0,12, para que no apunte al cielo. La cría lo tiene apenas asomado. El de la India (`INDIAN`) lleva la cabeza roja oscura, los ojos azules y el cuerno blanco, negro y carmesí. Una pose propia: `inlap` (echado, con la cabeza en la falda). Ella se sienta en el suelo con las piernas estiradas: `rideOf` devuelve `lap: true`.
- **La media vida y la mano manchada** (`cursed` en `render/realm-cloth.js`, `look.wan` y `look.stain` en `rig-human.js`, v903): la piel se va a un gris claro propio (74 %), los ojos hundidos con sombra violácea debajo, sin heridas ni ropa rota. El que mató a un unicornio lleva una sola mano casi negra. La tumba del unicornio es una piedra clara con la espiral tallada, flores, y el cuerno clavado al lado si nadie se lo llevó.
- **Hada** (`render/fairy-body.js`, v869): persona de la mitad del alto de un aldeano, descalza, con vestido de hojas o pétalos (cinco colores) y el varón con gorro rojo y túnica. Paradas, bailando o dormidas no llevan alas; al volar se abren cuatro, claras y transparentes. Invisible se dibuja casi transparente, sin sombra ni luz. El brillo de noche (`fairyLights`) va a 0,24 en los shaders: con más, el pasto y la nieve se queman.
- **Lo que pescan la nutria y el oso** (`render/mouthful.js`, v870): se pinta con el cuerpo, entre el tronco y la cabeza, así el hocico lo muerde de verdad; nunca apoyado encima. En la boca va agarrado cerca de la cabeza, con la cola colgando adelante. Comiendo, la nutria se sienta y lo tiene en las manos; se acorta desde la cabeza y la punta comida es rojiza. Hasta 12 puntos de largo, o 1,6 veces el tronco de quien lo lleva.
- **Nutria marina, erizo y almeja** (`render/sea-otter-body.js`, v464): la nutria se dibuja de costado y panza arriba; la fila `W0` es la línea del agua, lo de abajo va con `putSunk`. Cuerpo marrón oscuro, cabeza crema de frente, pies como aletas afuera. La cría es el mismo cuerpo en color arena y la dibuja la madre sobre su panza. Buceando usa `otterAbove`. De viaje va panza abajo (`prone` en `world/sea-otters.js`, v644): se la ve desde arriba con `drawOtter`, como a la de laguna, pero más ancha (`fat`), con el lomo pardo y la cabeza crema (`face`). El erizo y la almeja, en el fondo, se pintan a puntos y teñidos por el agua (`drawShells`); en la mano o en seco, con su cuerpo.
- **Lo que come la nutria marina** (`crabMeal`, `fishMeal` en `render/sea-otter-body.js`, v539): el dibujo sale de `o.left` (1 a 0, lo que falta). El cangrejo pierde primero las pinzas y después las patas, de a una; el lenguado va con la cola en alto, porque acostado sobre la panza se confundía con el pelo, y se acorta desde la cabeza.
- **Cangrejo en el agua** (`render/critters.js`, v539): se hunde 3 puntos, con las patas apagadas por debajo y unas motas de espuma alrededor.
- **Ajolote** (`render/axolotl-body.js`, v709): visto desde arriba, en un lienzo de 57 puntos: cabeza ancha, tres branquias rosadas con flecos de cada lado, cuatro patas cortas y cola con aleta. La espalda ondula entera al nadar y apenas al caminar. Lo que perdió se ve cortado y crece más pálido. En el lago va por el fondo: teñido (0,35 a 0,52) y transparente (0,64 a 0,74), más que los peces, con rayitas de agua que le pasan por arriba (v718). Al tragar aire se aclara, porque sube. En tierra la piel se le agrisa a medida que se seca. El del menú es el rosado.
- **Renacuajo** (v750; `tadAbove` en `render/from-above.js`, y la ficha en `render/tadpole-art.js`): un cuerpo por etapa. Recién salido, negro, chiquito y con las branquias rojizas afuera; cabezón, de cola larga con el borde transparente; con patas de atrás, pardo con pintas doradas; con las cuatro, verde, con los pliegues claros de la rana y la cola que se acorta. En el agua va desde arriba y con el punto fino de los peces (de 8 a 20 puntos de largo), hundido como ellos: el agua lo tiñe de 26 a 40 % según lo hondo (`tint`), los costados, la cola y las branquias dejan ver el fondo, y solo se aclara cuando sube a tomar aire; en la ficha, de costado y flotando. La ficha pide `tadpole0` a `tadpole3`.
- **Pulpo** (`render/octopus-body.js`, v475): visto desde arriba, dibujado por código en un lienzo de 69 puntos, con ocho brazos que ondulan cada uno por su cuenta. Abiertos al gatear, juntos atrás a chorro, recogidos quieto. El color es el ánimo: marrón rojizo tranquilo, pálido asustado, rojo oscuro excitado y el del fondo al esconderse. Bajo el agua va sin contorno; afuera, con contorno. La cueva, las piedras, los restos y los huevos se dibujan en el fondo y son los de verdad. Van teñidos 0,4 y con opacidad 0,5 a 0,8; la arena removida, 0,2 y de borde cortado (v829): un óvalo claro y entero parecía una balsa.
- **Corales** (`render/coral-body.js`, v467): 32 puntos por casilla. Cada forma llena un lienzo de tonos (0 a 5, luz arriba a la izquierda) y recién al final `color` les pone el color: tres por forma, siempre algo mezclados con el azul del agua. Sin sus algas se van al blanco azulado (`WHITE`); tapados, matas verdes (`GREEN`); mordidos, manchas de piedra clara. Con los tentáculos afuera, una pelusa clara en el borde que se mece; peleando, hilos largos hacia el vecino; la noche de huevos, puntitos rosados que suben. El cerebro lleva surcos, el estrella un pólipo claro en cada bultito, la mesa platos encimados con el filo claro, y el cuerno ramas con la punta clara. El esqueleto es el mismo cuerpo en gris con algas. Cada colonia guarda su lienzo y se repinta solo si cambió. En la ficha, cada uno sale con su forma y su color (`coral<forma><color>` en `portrait.js`).
- **Foca, pingüino y oso polar** (`render/cold-bodies.js`, v370): la foca, gris con manchas y panza clara, echada como una almohada con la cola levantada, y la cría blanca y peluda; el pingüino, negro y blanco con pico y patas naranjas, chico (0,62), y el pichón gris de plumón; el oso polar, el más grande (1,15), marfil con sombras lilas para que no se pierda en la nieve. En el agua se ven desde arriba y teñidos (`sealAbove`, `penguinAbove`). Los nidos son un anillo de piedritas (`drawPebbles`).
- **Peces saltando o en la orilla** (`render/fish-leap.js`, v294): los colores de `TOPS` sin teñir, la panza de `FISHES`, sin contorno, al píxel fino de los que nadan. La columna se apoya en la curva del vuelo (`LEAP` en `pond-life.js`), así que el cuerpo se dobla solo; lo que está bajo la superficie se pinta teñido.
- **Pez de costado con contorno** (`render/fish.js`): cada especie en `FISHES` (lomo, costado, panza, aletas, dibujo). La misma pintura queda varada, flota muerta y es el ícono.
- **Peces y tiburón nadando** (`render/from-above.js`, v258), **desde arriba**: lomo oscuro al medio, costados claros, un ojo a cada lado, aletas a los costados y cola que ondula; el cuerpo gira hacia el rumbo. Colores en `TOPS`, más vivos que de costado porque el agua los apaga, y otros más claros de noche (`NIGHT`). Nada de sombras finas abajo: parecían patas.
- **Cómo se dobla el que nada** (`spine`, v274; desde la v299 solo la tortuga, los demás van con `follow`): el rumbo gira con un resorte; el cuerpo hace una sola curva hacia ese lado, de 0,95 radianes como mucho; encima, la onda, casi nula en la cabeza y grande en la cola, que se agranda y apura con el esfuerzo. `glide` reparte cada paso del mundo entre los cuadros, sin tironcitos.
- **Una cría a cuestas la dibuja la madre** (`rider` en `critters.js`, v315): el cuerpo de ella deja en `c.carry` el punto y el ángulo de su lomo y la cría se pinta ahí, despierta, con una mano y una pata abrazando. Con posición propia queda flotando y parece arrastrada. Más clara y más chica que la madre, sobre el anca, para que se lean las dos.
- **A toda velocidad, saltitos en vez de patinar** (v324, `stepBody` en `body.js`; los aldeanos desde la v482, `physics` en `rig-human.js`, con 4,5 ciclos): las patas dan como mucho 6,5 ciclos por segundo. Cuando el cuerpo avanza más que eso (x3, x10), cada pata toca menos tiempo y vuela más, como al galope, y el cuerpo rebota un poco. Mientras un pie se ve en el suelo, está quieto. La garza hace lo mismo con 3 por segundo. No vuelvas a ponerle un tope a lo que avanzan los pies: eso era lo que los hacía patinar.
- **Los pies no patinan** (`s.step` en `critter-rig.js`, v315): los pasos se cuentan en puntos del dibujo, así que un animal dibujado más chico (`SIZE`, `KID`) da más pasos para el mismo camino. Si lo que se achica son las medidas del cuerpo (`scaled`, `babyScaled`) y no el dibujo, el paso va sin dividir: los puntos miden lo mismo (v317). Y la panza lejos del suelo: con patas muy cortas parece que se arrastra.
- **Dónde se dibuja el que nada** (`glide` y `worldTime`, v314; desde la v315, todas las criaturas de `grid.critters`): un paso del mundo atrás, entre los dos últimos pasos, según la hora del mundo y nunca según el reloj real. El resorte del rumbo también usa el tiempo del mundo; la cola, el reloj real, para que a x10 no vibre.
- **Huevos y nidos de peces** (`render/fish-nests.js`): un huevo dibujado por cada huevo que hay, de 4 × 4 píxeles con su brillo. Los de mar, transparentes con borde claro y una gotita de aceite, sueltos y meciéndose; los de lago, ámbar, naranjas o amarillos, juntos en el fondo. El último día se les ven los ojos. Los nidos, del color de la arena y apagados por el agua, con el borde y los surcos torcidos: parejos parecían un tiro al blanco.
- **Alevines:** el mismo pez, más fino, mezclado al 62 % con crema y con los ojos grandes.
- **El que nada va parejo** (`follow`, v299): peces, tiburón, ballena y cocodrilo avanzan siempre a la misma velocidad, sin envión ni paradas, y cada vértebra pasa por donde pasó la cabeza, así el cuerpo se curva sobre el camino de verdad. La onda no se corta nunca. Los impulsos de la v285 no gustaron. Marcas pocas y grandes, fijas al cuerpo: las chiquitas titilan.
- **Bajo el agua no hay contorno** (`s.soft` en `bake`) y el color se mezcla 22 a 38 % con el del agua (`wet`), más cuanto más hondo (el tiburón, 42 a 46 %). Peces y tiburón, además (v295, `s.soft = 'deep'`), dejan pasar el agua de verdad: `wet(color, tinte, opacidad)`, con el lomo casi entero (0,84 a 0,94), los costados menos (0,6 a 0,76) y las aletas y la cola a la mitad; tampoco llevan luz de borde. Nada de espuma en puntitos alrededor: parecen píxeles sueltos. De noche se usan los colores vivos. Elegido, siempre borde amarillo.
- **El que vadea** (`drawHeron`, v376): el cuerpo baja tantos puntos como se hunden las patas (hasta 8 de los 10 que miden), así pisa el fondo y no la superficie. Bajo el agua, las patas apagadas de a dos filas, de 0,46 a 0,16 (`putSunk`); en la superficie, un anillito cortado en cada pata. Sin sombra: una sombra sobre el agua es lo que la hacía parecer parada encima.

![La garza, antes y desde la v376](img/garza-vadea.jpg)

- **Cocodrilo en el agua** (`caimanAbove`, v283): desde arriba, el cuerpo teñido y, secos, los ojos, la nariz y el lomo; acechando, solo ojos y nariz. Las patas van echadas hacia atrás, pegadas al cuerpo: abiertas parecía una lagartija. Dobla solo mientras avanza (`logTo` en `world/steer.js`). La boca se abre de arriba abajo: la mandíbula de arriba se ve más corta y la de abajo asoma; dos mitades en V parecen una cabeza partida.

![El cocodrilo en el agua](img/cocodrilo-desde-arriba.jpg)
- **La ola pasa por encima de lo que está en la arena** (v276): lo que se dibuja después del mar usa `washAt` (¿llegó la ola hasta acá?) y `washOver` (pinta esa agua encima). La cueva del cangrejo se llena en 0,3 s, se vacía en 2,6 y la arena se seca en 11.

![Los peces antes y desde la v274](img/nadar-desde-arriba.jpg)

![Peces y tiburón, antes y desde arriba, v258](img/peces-desde-arriba.jpg)

- **Ballena nadando** (`whaleAbove`, v260), también desde arriba. No colea de costado como un pez: la cola, acostada, se acorta y se alarga. Cuanto más hondo, más teñida de agua. Desde la v297, costados, aletas y cola dejan pasar el agua (0,68 y 0,52) y no lleva contorno; al respirar asoma de a poco (`surf`, de 0 a 1) solo el medio del lomo, seco, de la cabeza a la mitad del cuerpo.

![Ballena, antes y desde arriba, v260](img/ballena-desde-arriba.jpg)

- **Tortugas** (v263). El cuerpo se mueve con las medidas de siempre pero se pinta con el píxel 1,5 veces más fino (`K` en `render/carapace.js`; el cuadro lo avisa con `k` y `putRig` lo compensa). De costado, el caparazón se calcula píxel por píxel: borde, placas del costado y del lomo, cada una con el centro claro, el anillo oscuro y la juntura honda. **Pocas placas y grandes**: con cuatro por costado y el borde muy dividido, en el juego se veían rayas. Nadando, la marina es `turtleAbove`: rígida, gira entera, y las aletas baten juntas. **Nunca de punta** (v583, el dueño: "las tortugas caminan raro"): la cuesta la pisan solo los pies (`shellSlope` en `render/critters.js`, 6 grados como mucho) y el cuadro no se gira; quien ya usa `slope` en `stepBody` no lleva además `tilt` en `putRig`, porque se suma dos veces. Al andar, la de tierra lleva la panza levantada (`walk.h` 1,3), apoya cada pata el 78 % del paso, como *Testudo graeca* medida en una cinta, y se hamaca hasta 3 grados.

![Tortugas, antes y ahora, v263](img/tortugas-antes-y-ahora.jpg)

- **Ballena de costado** (salto, asomada, varada, ícono): el borde entre lomo, costado y panza lo tuerce `tuft`; vientre con manchas claras; hocico redondo.
- **Insectos** (`render/bug-frames.js`): cuadros hechos píxel por píxel, porque miden de 5 a 12. Cabeza, tórax y abdomen de tonos distintos y un píxel de luz arriba. Eso es solo para el mapa.
- **Retratos de bichos** (`render/bug-portraits.js`, v415): para el menú y la ficha se dibujan de cerca, hasta 38 puntos de ancho, con `flesh`, `voval` y patas con rodilla. Nunca agrandar el cuadro del mapa: al triple parecía otro juego. Los colores son los del mapa.
- **Punto fino** (v415): un animal cuyo ícono mide 20 puntos o menos no se agranda; `fitIcon` le pide el mismo cuerpo con `zoom` 2 y las formas se vuelven a calcular a ese tamaño (`fine` en `rig-kit.js`).
- **Plantas chicas, nidos y casas cavadas** (`ui/icons-nature.js`, v415 y v768): 40x40 sobre un terrón, como los demás de Terreno. El termitero, las flores, las matas y los nenúfares son los del mapa, a su tamaño, de a dos o tres por terrón; el terrón lleva el color de su tierra (arena, pasto seco, agua). La madriguera y la osera se dibujan aparte (`dug`). «Quitar» es el mismo dibujo con la cruz roja.

![Menú antes y desde la v415](img/menu-antes-y-ahora.png)

- **La crecida entre dos lagos** (v763; el dueño, 30 dic: "las aguas no parecen iguales"): es la misma agua que los lagos y la pinta `water.js` con los tonos de `LAKE`, no el suelo. Como es angosta, el medio se oscurece según cuánto adentro del cauce está (`run` en `paintBody`); solo con la distancia a la orilla quedaba toda celeste. Lleva las ondas y la orilla del lago y sus plantas (`ford` en `algae.js`). El suelo (`brook` en `diggings.js`) pone solo el barro.
- **Las termitas** (v414, `termiteBody` en `render/termites.js`): la obrera pálida, de panza gorda y cabeza ámbar; el soldado más largo, con la cabeza grande color óxido y las mandíbulas afuera; las que fundan, marrones, con alas mientras vuelan. Se ve lo que llevan: una brizna o una bolita de barro. En la pared se dibujan de espaldas.
- **Las arañas y sus telas** (v420, `render/spiders.js`; cuadros en `bug-frames.js`): vista de atrás, cabeza abajo, panza redonda con la cruz clara y patas con anillos, en cuatro colores (naranja, marrón, amarilla, rosada); el macho, flaco y de patas largas; la recién nacida, un puntito amarillo. La tela se dibuja sola con `q.ties`, siempre atada a un tronco o a una mata, nunca al aire: hilos claros y transparentes, espiral pareja, agujeros donde se rompió y rocío al amanecer. Las presas, bultitos de seda blanca; los huevos, una bolsita amarilla contra el tronco.
- **Las libélulas** (v418, `dragonFrame` y `nymphFrame` en `bug-frames.js`): el macho azul y la hembra verdosa, con cuatro alas de vidrio que titilan al volar y quedan abiertas al posarse. La cría es barro oliva, con tres puntas en la cola, y crece de tamaño. La piel vacía queda pegada al tallo. En el menú, el retrato de `bug-portraits.js`.
- **Las larvas de mosca** (v412, `grubFrame` y `grubPupaFrame` en `bug-frames.js`): blancas y gorditas, con la onda que les corre por el lomo; en la carne se dibujan encima del cuerpo, no antes. Crecen de tamaño según lo que comieron. La pupa es un barrilito marrón con anillos.
- **Las crías que viven en el agua van hundidas** (v751, larva y pupa de mosquito y cría de libélula): nunca con sus colores de tierra encima del agua. `deepFrame(img, hondo)` en `bug-frames.js` las tiñe hacia `[38,104,138]` entre 0,5 y 0,7 y las deja con opacidad de 0,68 a 0,5; `ripple` en `insects.js` les pasa rayitas de agua por arriba. `offBank` corre el dibujo hacia el agua si el barro de la orilla le entra a su casilla. En tierra, o trepando al tallo, van con su color de siempre.
- **Los manotazos** (v874, `swatting` en `rig-human.js`): `slap`, `clap` y `shoo` duran 10 ticks y la mano llega en la mitad. Van siempre de costado. Con un arma en la mano, pega con la otra.
- **Los mosquitos** (v749, `mosquitoFrame`, `wrigglerFrame`, `wrigglerPupaFrame` y `mosquitoRaftFrame`): jorobados, de trompa larga y patas finitas con puntas claras, separadas para que no se hagan una mancha; posados levantan las de atrás; la que picó lleva la panza roja. La larva cuelga cabeza abajo del tubito, color barro y algo transparente; la pupa, una coma gorda con dos trompetitas; los huevos, una balsita oscura. En la ficha cada etapa tiene su retrato, también las dos pupas (`wrigglerPupa` y `maggotPupa` en `bug-portraits.js`).
- **La bosta** (v749, `dungFrame`): una torta con pliegues la de los grandes, bolitas la de oveja, cabra o ciervo; al secarse se aclara, se achica y se deshace en el suelo.

## Aldeanos (v248)

![Aldeanos antes y ahora, v248](img/aldeanos-antes-y-ahora.jpg)

- **La cabeza** se dibuja píxel por píxel (`FACE` de `render/rig-human.js`): 9x9 de costado, 8x9 de frente, 8x8 los chicos. Los ojos, de 1x2, sin blanco. Barba en `BEARD`.
- **Cada uno es distinto** (`styleOf`): peinado, barba, pantalón y delantal salen de su semilla, `(e * 0.6180339) % 1`. Quien dibuje a un aldeano en otro lado (ficha, ícono, de lejos) usa `humanFrame` con esa semilla, así es el mismo.
- **El color de la túnica o el vestido es el del reino** (v301): lo da `dressed` (`realm-cloth.js`). Quien dibuje a un aldeano le pasa sus genes por ahí. Los 24 colores están en `COLORS` de `world/realm.js`: uno nuevo tiene que distinguirse de todos en la ropa y en la frontera.
- **Ropa:** túnica corta con cinturón, pantalón de lana y botas; ellas, vestido hasta la bota que sigue a las piernas (`skirt`). Seis tonos por tela, hombros con luz.
- **Lo que lleva puesto o cargado** se pinta dentro del cuerpo (`outfit` en `entity-render.js`), nunca como rectángulos encima.
- **Los viejos** encanecen.
- **Golpe con arma** (v435, `entity-render.js`): lanza, espada y hacha se mueven con la simulación (`brain.strike`, 10 ticks; la lanza llega en el 6 y el filo en el 7), y entre golpe y golpe quedan listas. La punta tiene que tocar el cuerpo del otro: de medio a medio, 0,68 casillas con lanza, 0,42 con filo y 0,5 con el puño, más el 80 % de medio cuerpo del rival. El animal muestra los dientes entre golpes, y el mordisco o el topetazo se ve en el tick en que lastima (`job.hitAt`); el oso se para en dos patas justo antes. El golpeado abre la boca o echa la cabeza atrás 4 o 5 ticks (`brain.reel`).
- **Barro cocido** (v448, `pots.js`): vasijas de 6x9 y 6x6 puntos, coloradas (`M.brick`) con guarda blanca; las crudas, en `M.soil`. La casa de ladrillo es `HOUSE['3b']`: `ashlar(3, 5)` sobre `M.brick`, esquinas de piedra trabadas y techo de tejuelas. Gestos: `mold`, `moldbrick` y `kiln` en `rig-human.js`. El pocito es `clayPit` en `diggings.js`.
- **Escudo y espada** (v445, `rig-human.js`): redondo, de 10 píxeles, tablas con borde de cuero y umbo de hierro. De costado se ve de canto (`shieldEdge`), de espaldas entero (`shieldFace`). Colgado a la espalda; adelante en `thrust`, `slash` y `guard`, y 3 píxeles más arriba los 8 ticks en que para un golpe (`brain.guard`). La espada pega con `slash`, a una mano; `chop` es solo del hacha.
- **Pelea y arco** (v345, `rig-human.js`): la piña es un gesto de 9 ticks que marca la simulación (`brain.swing`), no el reloj; con la guardia alta entre golpe y golpe. El moretón es un ojo morado y la mejilla hinchada, y dura día y medio. El arco va cruzado en la espalda con las plumas a la vista; tensado, la cuerda hace una V. La postura de tirar es `bow`; la de cabeza baja, `head`.
- **Hablarle al grupo** (v358): `speak` en `rig-human.js`, para el que cuenta una historia o habla en la reunión (una mano que sube y baja). Sin globos ni textos.
- **Hacerse la caña** (v357): `hack` para cortar la rama y `twine` en `rig-human.js` para trenzar el hilo (las dos manos adelante, que se juntan y se separan).
- **Juntar** (v351, `harvest` en `rig-human.js`): seis gestos, `reach` (en puntas de pie, a la rama), `pluck` (a la altura de las manos), `stoop` (agachado), `pole` (vara con gancho, lienzo de 48x72), `hack` (corta el tallo) y `smoke` (ahúma el panal). Qué gesto lleva cada cosa está en `HOW` (`entity-render.js`); una planta nueva sin gesto usa `reach`. El gesto dura lo que tarda en salir cada fruta (`job.per`) y la de la mano es la que se acaba de descontar; a más de x3 va con el reloj. La bolsa (`bag`) muestra lo que hay en el inventario, y el cacho de bananas va al hombro (`bunch`). El que junta se ordena delante de su árbol (`front`): detrás de la copa transparente el gesto no se leía.

![Los gestos de juntar, v351](img/juntar.jpg)

- **Cesta** (v353, `basket`, `heap` y `weaving` en `rig-human.js`): 8x6, mimbre `#c08a4a` en damero de dos tonos con borde claro. A la cadera, con correa; en el suelo y con el asa a la vista mientras usa una herramienta. Lo que asoma toma el color de lo que más lleva (`STUFF`, o el de la fruta); la madera va en leños parados. Tejer es la postura `weave`: arrodillado, con las varas paradas y la cesta que crece.

![Cestas y cómo se tejen, v353](img/cestas.jpg)

- **El espantapájaros** (`render/scarecrow.js`) usa el grano de la gente, medio punto de los edificios.

## Gestos generales (v635, `src/render/gestures.js`)

- Morder, empujar y agarrar tienen los mismos tres tiempos en todos: junta fuerza hacia atrás, llega a quien tiene enfrente, y afloja.
- La boca o las manos **van a donde está el otro**, no a un punto fijo: contra uno alto el cuerpo se levanta, contra uno bajo se agacha.
- Quien tiene patas finas se puede parar en dos; la pata de columna (elefante) casi no se dobla: baja la cabeza y empuja con el peso.
- En la gente, las manos van a la altura del pecho del otro. Un vivo no lleva garras ni harapos: eso es solo del zombie.
- **Al lado de uno enorme** (v708): el que pelea queda parado debajo de su cuerpo y la distancia (`gap`) da negativa. `folkGesture` le pone un piso, así las manos van siempre adelante, y las corta a 1,15 veces el brazo; lo que no da se le saca a la altura, no al largo.
- **El golpe propio también se acomoda** (v636): el zarpazo del oso o la cornada del alce bajan hasta el cuerpo del que es más bajo. La trompa del elefante se levanta al tomar envión y cae sobre el lomo del otro.
- **El que no tiene dientes no muerde** (v636): el oso hormiguero y el cerdo hormiguero se paran apoyados en la cola y bajan las uñas, una mano y después la otra. El cocodrilo, de patas cortas y boca larga, no usa las manos: todo con las fauces.
- **Los que nadan pegan con la columna** (v640, `swim-gestures.js`): vistos desde arriba no se corre el dibujo entero, se dobla el cuerpo hacia donde está el otro. Se arquean como una ese, se estiran, sacuden la cabeza y la cola hace fuerza para el otro lado. Sale de sus medidas (`SWIMMERS`): con dientes muerden y agarran; con la cola acostada (orca, ballena) dan coletazos al que tienen atrás o al costado; el cocodrilo prende y gira sobre sí mismo, y se le ve la panza clara.
- **La boca abierta desde arriba** (v640, `maw`): el hocico se levanta hacia quien mira y se ve más corto; por delante asoma la mandíbula, rosada y con dientes en el borde. Nunca se abre hacia los costados.
- **Recibir un golpe** (v688): se suma a lo que el cuerpo esté haciendo, y manda la fuerza (el tamaño del que pegó contra el propio). Flojo, sacude la cabeza; parecido, retrocede y dobla las patas; enorme, cae y se levanta. Siempre se aleja del lado de donde vino. Orejas bajas y ojos cerrados un instante.
- **Los que no son de cuatro patas** (v697, `render/tall-gestures.js`): el parado no se estira para empujar, dobla la cintura; patea de frente, y al que le llega abajo de la rodilla lo pisa. De brazos cortos, empuja con la frente. El de cola larga y gruesa se da vuelta y pega con ella. El de ocho patas usa las cuatro de adelante. Si se cae, el parado queda de rodillas.
- **Una mano sujeta y la otra pega** (v698, `clinch` y `caught`): la mano de atrás queda en el pecho del otro, quieta, y la de adelante se arma atrás y sale a la cara o a la panza; así se leen las dos aunque los cuerpos estén pegados. El que anda en cuatro patas se para. El sujetado tira con las piernas para atrás, a tirones, con una mano en la muñeca del otro. Nadie se encima: el que sujeta lo tiene a la distancia de su brazo.
- **El agarrado, entre los dos brazos** (v703): primero el que agarra entero, encima el agarrado y al final el brazo de este lado y la cabeza. El brazo de atrás se ve hasta el borde del otro y, si es angosto, asoman los dedos del otro lado, a la altura del hombro; el de adelante va más abajo, en la cintura. Al ancho (una vaca, un elefante) el brazo de atrás le pasa por encima del lomo.
- **El agarrado con la boca** (v704): el hocico y los dientes de arriba van por delante del cuerpo, y el cuerpo por delante de la mandíbula. Cuelga del último tercio del hocico; el de dos patas a 2,55 radianes (cabeza abajo), el de cuatro casi derecho, y se hamaca con la sacudida. Solo si le entra: en un hocico largo, medio cuerpo de hasta 1,25 veces el hocico; en los demás, uno de menos de la mitad de su alto.
- **Agarrar con las manos** (v700, `grabOf` y `stubOf`): una mano de este lado del otro y la otra lo rodea por atrás; la cabeza queda arriba, para que las manos se vean. El de brazos cortos se agacha. El ángulo de la cabeza (`look[2]`) no se multiplica por el tamaño: por eso a los gigantes se les daba vuelta. Mientras hace un gesto, la mirada no mueve la cabeza.
- La pata de columna no cae: el elefante baja la cabeza. La gente cae sentada si le dan de frente, y en cuatro patas si le dan de atrás. El que está pegando a su vez lo acusa menos.
- El que nada se dobla como una ce para el otro lado y suelta un colazo. El que se dibuja entero se corre y se inclina, y además se defiende como el de verdad (v691): caparazón, bola, pinzas arriba, alas abiertas. El que vuela pierde altura con un ala caída; el que cuelga, se hamaca.

## Zombies (v632, `src/render/zombie-acts.js`)

- La mordida tiene cinco tiempos: envión hacia atrás, caída encima, agarre con sacudón, tirón y masticar con un pedazo en la boca. La boca toca a la víctima; sin eso parece que no hace nada.
- La gente zombie camina torcida, con los brazos adelante y la ropa rota. Cada raza conserva lo suyo, arruinado: alien gris con antenas caídas y luz verdosa, orco pálido con un colmillo roto, enano con la barba rala y sucia, elfo con la vincha marchita y hongos en la piel.
- Los animales usan la mezcla verde sobre su propio cuerpo (al dueño le gusta así, 29 dic) y, encima y sin teñir, los daños de `zombie-hurt.js` (v645): hueso `#eadfc2`, carne `#8e2a2c`, hondo `#4a161b`. Las costillas van de a dos o tres puntos de distancia para que se lean con el zoom de siempre. Los insectos no llevan daños: no se notarían. El dragón es aparte: tiene escamas apagadas, costillas a la vista, un ojo blanco y las alas rotas.

## Muertos, fuego y noche

- El muerto se dibuja con su propio cuerpo, tumbado y con las patas tiesas hacia arriba (con las patas abajo parecía echado). Sangre solo si lo mataron o lo comieron. Después costillas y huesos (`render/dead.js`). La cría muerta va con su tamaño de cría (`Carcass.small`; en los chicos, `deadFrame.size` y `deadFrame.shrink`), nunca con el del adulto (v519).
- **Despedir a los muertos** (v343, `render/tombs.js` y `sorrow` en `rig-human.js`): el cuerpo envuelto va en tela cruda atada, sobre una camilla de ramas. Las lápidas son de piedra con musgo y flores al pie; las cenizas, una urna de madera bajo un techito; la de quien manda, 40x40, con gradas, paño rojo y corona. En el mundo van con el punto fino de la gente (medio punto de los edificios, v428): la común le llega por la cintura a una persona y la de quien manda queda a su altura. Los que lo despiden tienen postura propia: de rodillas (`grieve`), cabeza baja (`head`), mano en la nariz (`cover`). Alrededor de una tumba queda una casilla libre, dos si es la grande.
- El que muere por un rayo o quemado queda negro, con alguna brasa, sin sangre.
- La llama depende de lo que arde: baja en el pasto y las matas. En árboles, cactus y edificios sube desde el pie (v511): muchas llamas chicas desparramadas, cada una prende cuando le llega el frente, crece y se va gastando. **Nunca en hileras a la misma altura** (quedaban franjas) ni una llamarada por casilla (tapaba el techo). Lo quemado queda negro, con el borde tostado y brasas; lo de arriba sigue igual hasta que le toca. Los escombros arden bajito, sobre su propio dibujo.
- **Un ser que se quema** (`render/burning.js`, v284): lenguas sueltas con el punto del animal, las altas detrás y las bajas adelante, más rojas que las del incendio y con el borde bordó (`#70161e`), porque sobre la lava amarilla la llama amarilla se pierde. Lo que más se nota es el cuerpo, que se pone negro por manchones (`charred`). Achicar los cuadros del incendio no sirvió: quedaban bolas.
- La lava es un río, no una mancha: el centro corre rápido y claro, los costados se enfrían en rojo, la costra flota y al final queda roca oscura con grietas encendidas (`render/lava.js`).
- El agua tiene cuerpo, igual que la lava (`render/water.js`). La orilla es redondeada y despareja; cerca se ve el fondo y hacia lo hondo cambia por manchas de color, no por puntitos. La cresta de una ola es una línea finita con la cara en sombra, nunca una mancha. Las olas del mar rompen y mojan la arena; en los lagos el agua solo lame la orilla.
- Humo y vapor son bocanadas redondas, no cuadrados.
- **La luz de la luna** (v845; el dueño, 31 dic: "Agrega luz de la luna para que las noches no sean tan oscuras"): hay todas las noches y alcanza para distinguir todo, sin que parezca de día. El color de la noche cerrada (`night`) y el de la noche con luna (`lunar`) están en `render/shaders.js`; `moonlight` (`render/weather.js`) dice cuánta hay: la lluvia deja la mitad y la tormenta un tercio, de a poco. El relieve usa el mismo cálculo que el sol, a algo más de la mitad de fuerza; el sol y la luna se cruzan a las 20 y a las 6, con fuerza cero, para que las sombras no salten.
- La noche es azul. Casas, fuegos y lava devuelven el color a lo que tienen cerca (`render/shaders.js`). Los efectos van clavados al píxel del dibujo. Una luz nueva se agrega en `#collect` **y** en la versión sin shaders (`drawNightLights`).

## Edificios

![Construcciones](img/construcciones.jpg)

Choza de paja, casa de madera y casa de piedra con techo rojo. Cada taller tiene techo y detalle propios que dicen qué es. El campamento usa esas mismas tres casas después de la carpa, con su fogata al costado (v921). El castillo, que va aparte, es de piedra con torres de techo rojo y banderas del reino que flamean. 

Cómo se dibujan (v252, `render/build-kit.js`):

- Techos, paredes y piedras tienen piezas de ancho desparejo, y la junta se marca donde hace falta. Nada de grillas parejas ni rayas de punta a punta.
- Paja: capas de 6 puntos con el borde de abajo roto y en sombra. Tejas: medias cañas con la punta redonda. Piedra de campo: cantos redondeados sin hileras. Sillar (castillo y murallas): bloques largos con la junta apenas más oscura.
- Frente con luz arriba a la izquierda, costado dos tonos más oscuro, sombra del alero de 3 filas, pie húmedo. El borde (`framed`) es el tono oscuro de la parte que toca, y al pie no lleva: la casa sale del suelo.
- Lo que da al cielo se pinta con `roof` o se marca con `sky`: ahí se junta la nieve si la casilla es de tierra nevada (`coldAt`).
- Las murallas y cercas se unen entre casillas: hiladas, sogas y travesaños caen siempre en las mismas filas, y la piedra que cruza lleva el mismo tono a los dos lados.
- De lejos, el mismo dibujo a la mitad (`half`), nunca otro.

![Construcciones antes y ahora](img/construcciones-antes-y-ahora.jpg)

El pueblo ideal: amurallado, con caminos de tierra, cultivos adentro, plaza redonda con fogón, las casas en hileras de hasta cuatro y aire entre una hilera y otra (v885).

- **La manta del comerciante** (`wareFrame` en `src/render/yard.js`): 40 × 18 puntos, con el tamaño de punto de las personas (`BODY`), no el de los edificios. Tela tejida del color de su reino, con dos franjas y flecos claros, y encima hasta tres montones: madera, herramientas, cueros, lana, piedra, vasijas, pescado, carne o comida. Una cosa nueva que se comercie va en `DISH`, o sale como comida.

### Torre de vigía (v591, `DRAW.lookout` en `src/render/houses.js`)

Cuatro patas con riostras, piso con baranda y techo de paja, en el lienzo de 64x64 de las casas. `LOOKOUT_AT` dice dónde va la gente: `x` el centro de la escalera, `foot` el piso, `rail` la baranda (todo lo que queda debajo no se dibuja, así asoma de la cintura para arriba) y `base` el pie. El paño colgado lleva el color del pueblo. De noche solo hay luz si hay alguien arriba.

### Puesto de mercado (v602, `DRAW.market` en `src/render/houses.js`)

![El puesto, con quien atiende y la que vino a comerciar](img/puesto.png)

Mostrador de tablas con un paño, cuatro postes y un toldo a rayas del color del pueblo, en el lienzo de 64x64 de las casas. `STALL_AT` dice dónde va el que atiende: `x` el centro, `foot` los pies y `rail` el borde de atrás del mostrador (lo de abajo no se dibuja: se lo ve de la cintura para arriba). Encima van hasta cuatro montones (`stallWares`, `src/render/yard.js`), con los mismos dibujos que la manta del comerciante: son lo que hay de verdad en el puesto y, durante un trato, uno de lo que trajo el otro.

### Altar y templo (v837, `src/render/shrine.js`)

Cuadro de 64x72 apoyado en y = 68, sin borde negro. Cuatro momentos: piedras sueltas que se van juntando (se cuentan de a nueve), mesa de piedra, mesa con la figura del dios, y templo abierto adelante para que se vea la figura. Cada raza cambia el material (`KIT`: madera, piedra gris del enano, ramas verdes del elfo, piedra lisa con brillo del alien) y cada dios su color (`GOD_COLOR`) y su figura. Lo que llevan se ve arriba de la mesa. La figura de quien juega es un sol con cara, nunca una cruz ni otro símbolo de verdad. Los gestos nuevos son `pray` (manos juntas, cabeza baja) y `dance`, en `rig-human.js`.

### Puente (v601, `src/render/bridge.js`)

Tablas atravesadas sobre pilotes, con postes y una soga floja de cada lado, dibujado entero una sola vez por largo y dirección. Pisa seis puntos de cada orilla para que no quede un hueco. El piso va corrido hacia el sur porque los pies caen más abajo que el lugar de la persona. Adelante lleva solo un tope bajo, para no tapar al que cruza. Lo que falta hacer se ve transparente. Orden: primero el que nada (pasa por abajo), después el puente, después el que camina. El ícono lleva agua y dos orillas atrás (`brook` en `src/ui/icons-town.js`): sin eso, de costado parecía una cerca.

### Corrales (v382, `bend` en `src/render/walls.js`)

![Un corral, antes y desde la v382](img/corrales.jpg)

- La cerca ocupa casillas en escalera, pero se dibuja como una línea: en cada esquina va de un lado de la casilla al otro por una curva, y en los tramos inclinados el cruce entre casillas se corre (`crossing`) para que quede derecha. Contra una puerta o una muralla cruza por el medio.
- Un poste por casilla y dos travesaños, con los mismos tonos que la cerca derecha.

### Puertas que giran (v927, `swing` en `src/render/walls.js`)

La hoja es un tablero de 9 píxeles de alto que da vueltas sobre su bisagra en cuatro pasos. Cada columna de tablas se apoya en su punto del suelo y las de atrás se pintan primero; casi de canto se le ve el grosor. Usa los mismos colores que la cerrada (`M.wood`, `M.beam`, `M.iron`) y un lienzo más grande, porque se sale de su casilla. En la cerca que va de costado, el hueco lleva dos postes, también con la puerta cerrada. El portón de piedra no gira: sus dos hojas se achican hacia los lados y se ve lo que hay detrás.

### Ruinas (v360, `src/render/ruins.js`)

- No se dibujan una por una: se toma el edificio entero antes de pasarlo a dibujo (`houseArt`, `buildingArt`, `hallArt`, `campArt`, `wellArt`) y se lo rompe. Un edificio nuevo tiene sus ruinas solo.
- Abandonado: agujeros y musgo en el techo; techo hundido con las varas a la vista; sin techo y paredes mordidas, con vigas cruzadas; escombros bajos con yuyos. Quemado: paredes de carbón y marrón quemado (la piedra solo se tizna) y después escombros negros con postes parados. Volteado: escombros con los colores de lo que era.
- La piedra y el ladrillo aguantan más que la madera, y nada queda flotando (`settle`).

### Fronteras (v261)

- Un reino, un solo borde (v267): la línea fuerte rodea todos sus pueblos; entre un pueblo y otro va una línea a rayas, más clara y sin franja.
- Una curva suave entre casillas, nunca en escalones. Donde el límite es agua o roca no hay línea, salvo la costa de una isla que es en más de la mitad del mismo reino: ahí la línea la sigue y lo cierra (v872).
- De cerca: 16 puntos por casilla, línea de 2 puntos del color del pueblo y una franja translúcida hacia adentro (0,36 y después 0,16).
- Mojón de una veta (v319): 12 por 15 puntos, piedras con los tonos de la sierra, un palo y una tira que flamea del color del reino. De lejos es un punto de ese color, encima de los árboles.
- De lejos: 8 puntos por casilla, encima de los árboles, línea entera y un tinte de 0,14 en todo el territorio.

## Interfaz

| Uso | Valor |
|---|---|
| Panel (`--glass`) | `#14161f`, liso, sin desenfoque del fondo |
| Lo que se apoya encima / señalado (`--raise`, `--raise2`) | `#232635` / `#343849` |
| Huecos: cuadritos, casillas (`--well`) | `#0b0c12` |
| Línea dorada / con luz (`--gold`, `--gold-lit`) | `#c79a4c` / `#fbe3ac` |
| Separadores / borde fino (`--split`, `--line`) | `#3a3d4c` / `rgba(226,190,120,.24)` |
| Texto / texto secundario | `#f4efe2` / `#a9a798` |
| Ámbar de lo elegido / texto encima (`--acc`, `--acc-ink`) | `#e6bd6a` / `#1d1606` |
| Fondo de un retrato chico (`--pic`) | `#565c74` |
| Peligro / nacimiento | `#ff6b6b` / `#5fd38d` |
| Esquinas (`--r`, `--r2`, `--r3`) | panel 12, botón 8, lo de adentro de un botón 6 |

- **Oscuro con borde dorado (v747):** todo panel lleva la línea dorada de 1,5 px y una sombra suave (`--frame`), sin tablas ni vetas. Los botones grandes (`.mbtn`) y el nombre de la ficha, un degradé apenas más claro (`--face`); el principal y la pestaña abierta, `--acc-face`. Un dibujo ámbar no va sobre ámbar: el botón de los nombres prendido lleva solo el borde. Los animales oscuros se pierden en el panel: en una lista van sobre `--pic`. Para ver todas las pantallas: `node herramientas/pantallas.mjs carpeta`.

- Están como variables en `:root` de `index.html`: usalas, no repitas el color.
- **Letra:** Inter para todo lo que se lee. Tiny5 (pixel) solo para títulos y reloj; la anterior se cambió porque el 5 parecía un 8.
- **Menú de abajo** (v551, `.toolbar` en `index.html`, `ui/tools.js`): una barra pegada al borde con seis pestañas redondeadas arriba, separadas de la barra (v747; Terreno, Construir, Vida, Civilizaciones, Divinidad, Ver). Cerrada, cada pestaña lleva dibujo y nombre; abierta, solo el dibujo, y la elegida en ámbar con su nombre. La pestaña de lo que tenés en la mano lleva el borde ámbar más grueso. Adentro, a la izquierda, cerrar (rojo ladrillo `#a5412f`) y ver los nombres; después las fichas. Arriba de las fichas, la manija: arrastrando la barra hacia abajo (`setDown`) se baja entera y queda solo la manija con una flecha. `--barh` es su alto real. En PC, reloj y velocidad arriba a la izquierda, censo y engranaje arriba a la derecha, ficha a la izquierda y cartel de lo que señalás abajo a la derecha.
- **Vista previa sobre el mapa** (v917, `ui/brush-preview.js`). Contorno de 2 px sobre otro oscuro de 4 px y relleno translúcido. Rojo al derribar, quitar o encontrar un obstáculo, verde si se puede construir y dorado al pintar. La medida va debajo del puntero en Inter de 13 px y sube si choca con la barra. Derribar usa cuadrados de 1, 3, 9 o 17 casillas de lado. La granja y los cortes por casilla siguen filas escalonadas. Desde la v920 todos los pinceles empiezan con un cuadrado de 1 × 1. En los tamaños mayores, Terreno muestra el radio del pincel, que pierde fuerza hacia el borde. En pantalla táctil la marca dura 600 ms después de soltar. Desde la v949 las construcciones muestran su recuadro entero con las casillas marcadas: verde, rojo con el motivo («5 × 5 · Hay agua») y dorado en la que se acaba de poner. Con el dedo la medida va arriba de la marca, y el botón «Poner» (`.place`, v954) abajo a la derecha, de 52 px de alto: ámbar si entra, apagado si no.
- **El costado** (v551, `.side`): en el borde izquierdo, afuera de la barra y apoyado encima. De arriba a abajo: el pincel (punto blanco), para qué pueblo es la obra y lo que tenés en la mano, con su nombre y una cruz para soltarlo. Con una ficha abierta en PC se corre a su lado. Los FPS (`#fps`, v562) no van sueltos sobre el mapa: son parte del segundo renglón del reloj.
- **Fichas del menú** (v446 y v551): cuadradas, de `--th` (48 px en PC, 46 en el celular, 40 acostado), solo el dibujo, en dos filas por grupos (`.pack`) con una línea de 2 px en el medio. La elegida lleva borde ámbar, no relleno. El nombre sale en el cartel al señalarla, en el costado al elegirla, y en todas con el botón de los nombres (v555): la misma barra, con fichas de `--rw` por `--rh` (80 x 72 px en PC) y el nombre debajo, hasta dos renglones; en Vida suma arriba el buscador y los grupos. Los grupos están en `ROLES` y `PACKS` de `ui/tools.js`, y adentro de cada uno los parecidos van seguidos, porque se acomodan de a dos (arriba y abajo).

- **Cuadritos de Vida** (`ui/menu-scenes.js`, v716): 42x42 a un punto por píxel, con el paisaje donde vive (`PLACE` dice cuál, `LOOK` los colores), borde oscuro de un punto y los pies en el renglón 38; los que vuelan o nadan, al medio. Se hacen una sola vez, al abrir Vida.

![El menú y el costado, desde la v747](img/menu-pestanas.jpg)

- **Celular:** el mismo menú, de lado a lado. Al elegir algo la barra se cierra, queda el costado, y un cartel dice qué es y cómo se usa. Respetar los bordes seguros del teléfono (`--sl`, `--sr`, `--st`, `--sb`).
- **Fichas (v336; «Escena» desde la v738; diseño aprobado en la v855): una sola para todo**, `setPanel` de `ui/card.js`, 398 px de ancho en PC. De arriba a abajo: el paisaje de donde está con la criatura entera a la derecha y, a la izquierda, lo que piensa en un globo del 45 % del ancho y los estados debajo (botón de 32 px, dibujo de 18); el nombre en su franja, con flechas para pasar a otro de su especie; qué hace (ámbar, centrado, en un lugar de alto fijo, donde también se explica el cuadrito tocado); los cuadritos, que se llenan de abajo hacia arriba, con el número abajo; y un botón por tema, que abre su hoja con «Volver». Arriba a la derecha: seguir, plegar (queda un renglón con dibujo, nombre y qué hace) y cerrar. Una cosa (casa, árbol, nido) lleva la misma escena.
- **Nada se corre en la ficha** (`keep` en `ui/card.js`): `--low` es el alto fijo de la escena en cada pantalla. Si el pensamiento no entra, baja la letra en dos pasos (`.long`, `.xl`) y recién después crece la escena, que ya no vuelve a achicarse mientras se mire a ese ser. Si cambiás una letra o un margen del globo o de la actividad, corré `ficha-quieta.mjs` con varios tamaños.
- **Celular acostado** (menos de 520 de alto): escena a la izquierda (42 %) y datos a la derecha; las pestañas y la velocidad pasan a una columna de 86 px a la derecha.
- **Lo de una cosa** (v834, `things` en `ui/card.js`): lo que entra en dos renglones se lee en un cuadro (`.cfeel`); lo largo va en botones de a dos por fila (`.cdoors.wide`): dibujo de 32 px a la izquierda, nombre y dato. Nada de secciones para desplegar. Cada cuadrito con barra lleva su dibujo de `SHAPE`: si falta, sale una estrella, y eso es un error.
- **La ficha de una casa** (v945, `homeCard` en `main.js`), igual en todas las razas: renglón ámbar con el estado o la obra, cuatro cuadritos (Habitantes, En casa, Despensa y Nivel; el iglú cambia Nivel por Grasa y la cápsula con jardines suma Jardín), la fila «Inventario» (`.cbag` con seis casilleros), «Viven» en dos columnas (`.hmates`: cara de 32 px, nombre, y Adentro en verde o Afuera) y el botón «Cómo es la casa». Ahí no va `things`: que algo sea botón o esté abierto no puede depender de cuánto haya.
- **La ficha de las demás construcciones** (v952, `placeOf` en `main.js`), en este orden: renglón ámbar con lo que pasa ahora, de uno a tres cuadritos, la fila de seis casilleros si guarda o vende algo («Guarda», «Ofrece», «Vende», «Bodega»), «Su gente» en dos columnas con qué hace cada uno (en verde si es ahora; hasta seis), un botón por tema y, último, «Para qué sirve» («Cómo se hace» en una obra, «Qué pasó» en una ruina, «Su historia» en una tumba). Nunca un párrafo en la portada.
- **Logros, Historial y árbol** (v836): pestañas de logros `.fgs` (medalla de 36 px, nombre y cuenta), un recuadro por logro y dorado si está ganado. Historial: filtros de a tres por fila con dibujo de 22 px, un título por día, dibujos de 34 px y recuadro dorado en los sucesos grandes; con poca altura los filtros van en una fila que se desliza.
- **Fichas de Civilizaciones** (v831; diseño aprobado en la v855, `civCard` en `ui/card.js`): 398 px, sin escena. Una banda (`--face`) con el retrato de 52 px, el nombre y un renglón; las banderas en una fila que se desliza. **Pueblos:** un recuadro por pueblo (`.ctown`) con el aviso más urgente (`.calert`; rojo si es grave) y dos botones. **Oficios:** un renglón por persona (`.crow`): cara de 38 px, nombre y oficio a la izquierda, lo que hace a la derecha. **Reinos:** cuatro indicadores (`.ctot`), un recuadro por vecino con la escala de enemigos a amigos (`.ctie`) y los viajes de comercio. Los temas, en botones que abren una hoja con «Volver».
- **Casilleros de cosas** (v878, `.ggrid` y `.gcell`, `goodsGrid` en `ui/goods-card.js`): parejos, con el dibujo de 32 px, la cantidad y el nombre debajo. **Fila «Lleva»** (`.cbag`, `bagRow`): 42 px de alto y siempre siete casilleros, aunque estén vacíos, para que nada se corra; lo que no entra se cuenta en el último (`+2`). Una cosa nueva lleva su dibujo en `THINGS` (`ui/card-bits.js`).
- **Botones grandes del menú** (`.mbtn`, v832): dibujo de 32 px a la izquierda (`BIG_ICON` en `ui/menu.js`) y el texto al lado. **Peleas armadas:** una ficha de 136 px con el dibujo de cada bando y el nombre; la pestaña sale sola de quién pelea (`packOf`).
- **La escena** (`ui/card-scene.js`): 240x70 puntos al triple. Lejos, medio y suelo, con los colores del bioma; mar, lago y cielo para el que nada o vuela. El cuerpo entra al triple, al doble o de a uno según su tamaño, siempre en puntos enteros, a la derecha del globo. La postura es la del mapa: echado o sentado con los ojos abiertos, dormido con los ojos cerrados (`restPose`; en las chicas, `Zz` y `Ec` de `render/portrait.js`); muerto, acostado y en grises. Arriba de un témpano, hielo abajo y mar atrás. El que vive en el fondo (erizo, almeja, coral, pulpo, cangrejo) se apoya en la arena.
- **«Qué come» en la ficha** (`ui/diet-groups.js`, `ui/chip-rows.js`, v524): fichitas de 26 puntos de alto y 4 de separación, todas juntas y sin títulos por grupo. `chipRows` mide cada una y las reparte en los renglones justos; lo que sobra lo rellenan ensanchándose, así el borde derecho queda parejo y no hay huecos. La favorita va primera, con borde ámbar. Lo que come solo a veces va al final, con su título ámbar adentro del renglón («Si pasa hambre:»). Los dibujos se recortan al borde (`ui/trim-icon.js`).
- Íconos: 12x12 en `ui/icons.js`, 24x24 en `ui/icons-hd.js`, 32x24 en `ui/icons-life.js` (solo lo que no tiene retrato).
- **Filtro de calor** (`render/heat-layer.js`, v462): los colores por grado están en `STOPS`; va debajo de los animales con 62 % de opacidad.
- **Nombre sobre la cabeza** (`drawNames` en `render/arena.js`, v543; en el mundo, la gente rebautizada, con el color de su reino): Inter 12 px sobre el color del panel, 18 px de alto, rayita del color del bando a la izquierda; el elegido, con borde ámbar. `HEAD` dice a cuántas casillas de su punto le llega la cabeza a cada especie: una nueva que sea alta va ahí.
- **Cartelito «Siguiendo»** (`#chaser`, v553): 36 px de alto (40 en el celular), mismo panel, arriba a la izquierda donde empieza la ficha; si hay una ficha de otro, la baja un escalón. «Siguiendo» en texto secundario, el nombre en claro y una cruz.
- Rechazado: azul marino con violeta y amarillo, carteles en el medio de la pantalla, demasiados íconos.

<img src="img/isla-celular.jpg" width="300" alt="La isla en el celular, v230">

**Árbol genealógico (v627; diseño aprobado en la v855).** Ventana de hasta 855 px: a la izquierda el buscador y las familias; a la derecha el árbol, sus botones en su propia franja y quién es el elegido. El alto del cuadro sale de la familia elegida (`--tree`). En celular, «Familias» reemplaza al árbol mientras se elige. Cada uno es su retrato con el nombre debajo; muertos en gris y con †, elegido y su camino en dorado, parejas unidas en rosa, borde de puntos para el que llegó de otra familia. La corona del retrato alcanza: no se le suma otra. Los avisos le piden lugar con `--toasth` y `--feath`, que `main.js` mide.

## Antes de dar un dibujo por listo

Cómo se agrega un sprite y qué puede hacer la placa de video: "Cómo llega un sprite a la pantalla", en [ARQUITECTURA.md](ARQUITECTURA.md).

1. Miralo en el juego, no suelto: zoom normal, de cerca, de lejos.
2. En tierra y en agua, de día y de noche, en la tierra nevada, con y sin shaders.
3. Al lado de otras especies y edificios: tamaño, estilo y que nada se encime.
4. Elegido (borde amarillo), cría, viejo, dormido y muerto, si es un ser vivo.

- **Lombriz (v478, `render/insects.js`):** un hilo curvo rosado que se estira y se encoge, con un anillo claro si es adulta y la cola metida en su agujero. Al lado quedan montoncitos de tierra.

## La nave nodriza (v598)

La madre mide 180x92 puntos de arte (11 casillas) y cada platillo 48x32. Metal azulado `#8d97b4`, panza `#4b5476`, cúpula `#5fc4c4`, y una franja con el color de cada piloto. La luz es un cono claro verdoso con anillos que suben, o bajan cuando deja a alguien.

Golpeada (v619): el casco se va llenando de quemaduras y agujeros oscuros a medida que pierde vida, y echa humo. Al caer se inclina. Los restos quedan clavados con un borde de tierra levantada, y se van hundiendo hasta deshacerse (14 días la madre, 7 el platillo). Los aliens que saltan bajan despacio soltando chispas.
Los círculos en el pasto (v765, `laidTone` en `render/grass.js`): un disco de 1,3 casillas y un anillo de 2,35 a 3,65, cortados por píxel y no por casilla. Los tallos siguen el círculo, todos para el mismo lado, en cuatro tonos del verde del lugar mezclado con paja, y el borde va en sombra. Ahí no se dibujan matas paradas. Al pararse se llena de huecos, en cuatro pasos.

- **El secadero** (`render/rack.js`): dos caballetes de troncos con dos varas largas, doce lugares (seis en cada vara). La armazón es un dibujo y cada pieza otro, encima, para que se vea cuánto hay: el pescado abierto y atado de la cola, la carne en tiras. Tres pasos de color al secarse: plateado o rojo, intermedio y marrón. El viento les corre la punta.
- **Armas de cada raza** (`render/race-arms.js`, v663): orco, madera oscura con dientes de hueso; enano, acero gris oscuro con aros de oro; elfo, hoja fina verde claro (#bfe3d0) con mango de enredadera; alien, sin arma, un rayo del color de sus antenas. Caminando se llevan adelante del cuerpo y nunca tapan la cara. El ícono es la persona de costado en pose de pelea.

## Aves con frío y con calor (v733)

`birdWeather(c, s, t)` (`render/avian.js`) convierte lo que siente el cuerpo (`c.cal`) en tres grados de esponjado (`puff`) o de calor (`hot`) y en lo abierto del pico (`pant`), de a poco. Un ave nueva hecha con `perched` ya lo tiene; una dibujada aparte lo llama y suma los tres números a su llave de dibujo. `B.tuck` es la pata escondida, `B.droop` lo caída que va el ala. Fuentes: Stanford Birds, «Temperature Regulation and Behavior»; Tattersall y otros, Science 2009 (el pico del tucán); penguinworld.com, «Thermoregulation».

**El bebedero y el comedero (v922).** Una casilla de 16 puntos de ancho, con el pie en la fila 13 (`GROUND` en `walls.js`). Lo de adentro se ve por niveles (cinco, `STEPS`): el agua, en tres filas, y el pasto o el trigo en un montón que asoma arriba de los listones. El agua quieta usa `M.water`, de `build-kit.js`.
