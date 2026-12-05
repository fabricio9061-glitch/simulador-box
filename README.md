# SimuladorBox

Juego de simulación de mundo 2D en el navegador.

## Estado actual: terreno, animales, reproducción, genética, aldea, agricultura, construcción, ganadería y partidas guardadas

El juego usa módulos de JavaScript, así que hay que abrirlo desde un servidor local (abrir el archivo con doble clic no carga los módulos):

```
python3 -m http.server 8000
# luego abre http://localhost:8000
```

O con Node: `npx serve`.

- Genera islas pixeladas a partir de una **semilla** (misma semilla, mismo mundo).
- Arte nuevo de los edificios (v88): todos con el mismo estilo de tres cuartos que las casas (frente iluminado, costado en sombra, techos con volumen y alero, cimiento de piedra). El almacén es un granero rojo con portón de cruces blancas y altillo con heno; el granero de tablas se apoya en hongos de piedra con escalerita y techo de paja; el cuartel de troncos tiene techo de pizarra, escudos y estandarte con el color de la aldea y un armero con lanzas; la herrería de piedra muestra la fragua encendida, el yunque y la tina, y echa humo por la chimenea; la casa de sanación tiene entramado de madera, techo verde con musgo, hierbas secándose y una huerta; el molino es una torre redonda con capota y aspas de lona que giran; el castillo tiene torre del homenaje, muralla almenada, portón y torres redondas con banderas de la aldea. También se rehicieron el campamento, la carreta del mercader, el muelle, los tocones, los brotes y los arbustos de bayas (con racimos de bayas y el mismo sombreado de hojas que los árboles).
- Criaturas de los lagos y de la noche (v87): patos silvestres en los lagos de agua dulce (machos de cabeza verde, hembras pardas) que nadan con estela, comen con la cola para arriba, duermen flotando o en la orilla (donde un zorro los puede agarrar) y levantan vuelo si se acerca alguien; en primavera nacen patitos que siguen a su madre en fila, en otoño se juntan y se van al sur en bandada en V, y vuelven en primavera. Ranas en las orillas que de noche y con lluvia croan inflando el buche, cazan moscas y saltamontes con la lengua, se tiran al agua si alguien se acerca e hibernan en el barro en invierno. Búhos que de día duermen escondidos en su árbol y de noche se posan en una rama, ululan (y otro les contesta), bajan en picada a cazar ratones y saltamontes, con ojos que brillan en la oscuridad. Murciélagos que salen de las cuevas al anochecer, cazan insectos en vuelo zigzagueante sobre el agua y vuelven antes del alba (en invierno hibernan). Peces que saltan en los lagos, más a la mañana temprano y al atardecer, con ondas en el agua. Nuevas herramientas Patos y Ranas en Vida, y todos se pueden tocar para ver qué están haciendo. Arreglos: el cono del volcán ya no se camina ni le crecen flores (los animales lo rodean en vez de aparecer en la cima), y el fuego quema los arbustos de bayas y las flores: los arbustos quedan en ramitas negras y rebrotan a la semana.
- Necesidades de los aldeanos y casas nuevas (v86): la ficha de cada aldeano suma Sed, Higiene, Diversión y, en invierno, Calor. Cada aldea cava un pozo en un lugar despejado junto al almacén: ahí (o en el almacén, o pescando en un lago) toman agua, y se lavan en el pozo o, en primavera y verano, se bañan en un lago cercano. El trabajo cansa la cabeza: los chicos juegan a la mancha, los grandes charlan con sus amigos o su pareja y al atardecer se juntan junto al fuego a charlar, contar historias o cantar (si falta comida, se trabaja). En invierno, afuera se enfrían y van a calentarse a casa (si el hogar está prendido) o al fuego del almacén. Sed, suciedad, aburrimiento y frío suben el estrés, y estar sucio o con frío enferma más de gripe. Las casas se redibujaron en tres cuartos, con volumen: choza de barro con techo de paja y leña apilada, casa de troncos con tejuelas, postigos y maceta, y casa de piedra con entramado blanco, tejas de barro y puerta en arco; las chimeneas echan humo cuando está prendido el hogar y a la hora de cocinar.
- Vida animal más real (v85): nuevas necesidades en la ficha de cada animal: Sed, Compañía (vacas, ovejas, cabras, ciervos, jabalíes, gallinas y la manada de lobos) y Reservas de grasa. Las manadas pasean juntas y el que queda solo sale a buscar a los suyos. Con lluvia o nieve se refugian bajo los árboles, las matas o en el bosque, y al mediodía de verano descansan a la sombra. En otoño comen de más para engordar y en invierno el frío les quema la grasa; los osos hibernan todo el invierno en su cueva si juntaron reservas. Las crías maman de su madre (que se queda quieta amamantando), juegan a perseguirse con otras crías, y los cachorros de lobo y zorro no cazan hasta destetarse. En otoño los ciervos y los chivos en celo se desafían, chocan astas o se dan cabezazos y el que pierde se retira y no se aparea por un día. Los lobos aúllan de noche y la manada acude al llamado. Las vacas, las jabalinas y las osas defienden a sus crías: embisten al depredador hasta espantarlo.
- Flores e insectos (v84): flores silvestres reales (amapolas, margaritas, dientes de león, lavandas, girasoles, campanillas y brezos) que florecen según la estación y dan néctar. Panales colgados de las ramas de robles, abedules y acacias: de día sus abejas van de flor en flor, polinizan (nacen flores nuevas) y hacen miel; la colonia crece en primavera, enjambra cuando está fuerte y pasa el invierno comiendo lo guardado. Los osos asaltan panales aunque los piquen y los aldeanos los ahúman para sacar la miel que sobra (es comida). Mariposas de cuatro especies, moscas sobre los cadáveres (que se pudren antes) y el ganado, saltamontes que comen pasto y saltan si alguien se acerca (las gallinas se los comen) y hormigueros con filas de hormigas que llevan al nido carne, bayas, néctar o semillas, pican si los pisan y en verano fundan hormigueros nuevos con el vuelo nupcial. Herramientas nuevas en Vida: Flores, Panal, Mariposas, Saltamontes y Hormiguero. Además, ya no llegan aldeanos de afuera: la gente nace o la invocás vos.
- Cuevas de osos (v83): unas 6 por mapa mediano, al pie de las colinas y montañas, con un claro al frente. Los osos caminan hasta la cueva más cercana para dormir la siesta e hibernar; adentro no se ven y de la boca salen "z". Al tocar la casilla se ve el nombre de la cueva y cuántos osos duermen adentro.
- Fauna nueva (v81): ciervos en manada por el bosque (los machos con astas; los cazan lobos, osos y aldeanos), cabras en colinas y montañas (se doman y dan leche) y jabalíes en el bosque (comen bayas; las crías tienen rayas). Cada uno con su dibujo de lejos y de cerca y su ficha en Vida.
- Mundos tipo continente (v80): costas irregulares con penínsulas y bahías, canales de mar que parten la tierra en varias islas grandes (más con Archipiélago), montañas en cordones con poca nieve. El mar sigue más allá del mapa, pasan nubes con su sombra (de lejos) y Ver todo encuadra la tierra.
- Barra de herramientas en el celular vertical (v82): dos filas de casilleros grandes, criaturas con su dibujo de cerca, Pausa y velocidad en su columna, secciones separadas y una flecha cuando hay más fichas para deslizar.
- Barra limpia en celulares (v80): pestañas e iconos grandes sin texto; al elegir una herramienta su nombre aparece un momento. El reloj flota sobre el mapa.
- Biomas según altura y humedad: océano profundo, océano, aguas bajas, playa, sabana, pradera, bosque, colinas, montaña y nieve.
- Controles: nivel del mar, forma (isla, islas, archipiélago) y tamaño del mapa.
- Herramientas para pintar: levantar tierra, hundir, bosque (más humedad) y sequía.
- Zoom con la rueda del ratón o los botones, y arrastre con la herramienta Mover.
- Reloj de juego con día y noche (1 día = 4 minutos a x1) y velocidades Pausa, x1, x3, x10.
- Atajos: Espacio pausa, 1/2/3 cambian la velocidad, F centra el mapa, Esc deselecciona.
- Celulares y tabletas (v77): dos dedos para mover y acercar el mapa (pellizco; sin botones de zoom, Ver todo y Aldea quedan en la pestaña Ver), mantener apretado con Mover abre el menú rápido, tocar una casilla muestra su información unos segundos. En pantallas chicas la interfaz se compacta: una sola fila de fichas, reloj y botones arriba, y las fichas abiertas suben desde abajo en vertical o van a los costados en horizontal; la ficha tiene un botón × para cerrarla. Tocar de nuevo la herramienta activa la suelta y vuelve a Mover (v78), que queda siempre visible a la izquierda de la barra. Los botones de Mundo, interfaz mínima, semilla al azar, lluvia, nieve y candado usan iconos pixel en vez de emojis; Resumen se abre desde la pestaña Ver.
- Animales (fase 2): vacas y lobos con hambre, energía, salud, edad y genes (velocidad, resistencia, tamaño, color).
  - Vacas: pastan (el pasto se agota y vuelve a crecer en 3 días), duermen de noche y huyen de los lobos.
  - Lobos: duermen de día, rastrean y persiguen vacas, las atacan y comen el cadáver.
  - Caminos con A* (8 direcciones, sin cruzar agua ni nieve, más lentos en bosque y montaña).
  - Clic con Mover sobre un animal para ver su estado; herramientas Vaca y Lobo para añadir más.
- Reproducción y genética (fase 3):
  - Nombres según sexo y edad: Toro y Vaca, Ternero y Ternera, Lobo y Loba, Lobezno y Lobezna.
  - Etapas de vida: cría (sigue a su madre, más pequeña y lenta), adulto y viejo.
  - El macho busca a una hembra lista (adulta, sana, comida, sin descanso pendiente), la corteja y puede dejarla preñada según la fertilidad de ambos.
  - Gestación: vaca 7 días, loba 12 días. Las crías heredan velocidad, resistencia, tamaño, fertilidad y color, con mutaciones pequeñas.
  - Límites: no crían si hay demasiados de su especie cerca; los lobos solo crían si hay al menos 6 presas cerca.
  - Gráfico de población en la esquina del mapa.
- Aldea (fase 4):
  - Cada mundo empieza con una aldea: un almacén con bayas, tres chozas de dos camas y seis aldeanos (Hombre, Mujer; sus hijos son Niño o Niña).
  - Los aldeanos recolectan bayas de los arbustos (más en el bosque; vuelven a madurar una por día), las llevan al almacén, comen de allí cuando tienen hambre y duermen en su choza.
  - Huyen de los lobos, tienen hijos que viven en la choza de su madre y se ven en el gráfico de población.
  - Clic en el almacén o en una choza para ver las bayas guardadas o quién vive ahí. Botón ⌂ o tecla V para ir a la aldea; herramienta Aldeano para sumar gente.
- Agricultura (fase 5):
  - Cada aldea empieza con una granja de 5x4 casillas y 12 semillas en el almacén.
  - Herramienta Granja: pinta casillas de cultivo con el tamaño del pincel.
  - Los aldeanos aran, siembran (gastan una semilla) y cosechan; cada cosecha da 3 de trigo y 2 semillas. El trigo crece en 8 días (más rápido en pradera, lento en playa) y se pudre si queda 3 días sin cosechar.
  - El trigo alimenta más que las bayas; el almacén muestra bayas, trigo y semillas, y al pasar el cursor se ve el estado de cada casilla.
- Construcción (fase 6):
  - Herramientas Cerca (1 madera), Muro (2 piedras) y Puerta (2 maderas): se dibujan en línea arrastrando y quedan como planos transparentes. Derribar quita planos, obras y granjas.
  - Los aldeanos talan árboles en el bosque y pican piedra en colinas y montañas cuando los planos lo piden (y guardan una pequeña reserva), traen el material y construyen.
  - Cercas y muros bloquean el paso a todos; por las puertas pasan los aldeanos pero no las vacas ni los lobos.
- Ganadería (fase 7):
  - Un espacio cerrado con cercas o muros y al menos una puerta se reconoce solo como corral (una vaca cada 5 casillas).
  - Si hay lugar, los aldeanos doman vacas salvajes cerca de la aldea y las llevan al corral con sus crías; las vacas del corral llevan cencerro y los lobos no las alcanzan.
  - Dan trigo a las vacas con hambre, ordeñan a las vacas adultas (leche una vez al día) y carnean a las viejas y a las sobrantes cuando el corral se llena: carne, cuero y huesos.
  - La leche y la carne son comida; los aldeanos comen primero lo que se echa a perder y dejan el trigo para el ganado.
- Interfaz: el mapa ocupa casi toda la pantalla. Abajo, una barra con pestañas (Terreno, Construir, Vida, Ver) y fichas grandes con iconos pixel art; a la izquierda, Mover, Pausa y Velocidad. Clic derecho en el mapa abre un menú radial con 6 herramientas (teclas 1 a 6). Arriba a la derecha, la población con iconos, el botón Resumen (gráfico, nacimientos y muertes, almacén, aldea) y el engranaje del mundo (semilla, tamaño, forma, nivel del mar).
- Mapa: agua animada con profundidad y espuma en la costa, roca oscura con nieve solo en las cumbres, sombras de árboles y edificios, contorno en los sprites.
- Árboles de verdad: robles, abedules y árboles otoñales en el bosque, pinos en las colinas, acacias en la sabana y palmeras en la playa, más flores y matas secas. Talar para sacar madera derriba el árbol (vuelve a crecer en 8 días); arar o construir despeja la casilla. De cerca (v79), cada árbol tiene copa con grupos de hojas iluminados desde arriba, sombra entre grupos, textura de hojas y corteza con vetas; pinos por pisos (con nieve en invierno), palmeras con hojas de pluma y cocos, y tres variantes por especie.
- Partidas (fase 8): en el engranaje del mundo, Guardar y Cargar (en este navegador), Descargar la partida como archivo .json y Abrir archivo. Se guarda sola cada 2 minutos y al cerrar la pestaña; Ctrl+S guarda.
- Viviendas: cuando faltan camas, la aldea traza el plano de una choza nueva cerca del centro (6 de madera) y los aldeanos la levantan; al terminarla se reparten las camas. También se puede marcar una choza a mano con la herramienta Choza.
- Casas que mejoran: cuando una familia ya no entra en su choza y sobra comida, la aldea la mejora a casa de madera (8 de madera, 3 camas) y, con 8 adultos o más, a casa de piedra (6 de piedra y 2 de madera, 4 camas). Una mejora cada 2 días como mucho; la ficha de la casa muestra el nivel y el avance de la obra.
- Talleres: el Molino (12 de madera; se desbloquea con 3 viviendas y 20 de trigo) muele 3 de trigo en 2 panes, la comida que más llena. La Herrería (10 de piedra; con 8 adultos y 15 de piedra) forja hachas y picos (talar y picar casi el doble de rápido, se gastan tras 15 usos) y las espadas de los soldados. En la aldea fundada el líder los manda construir solo.
- Pesca: los aldeanos pescan con caña desde la orilla ("¡Pez!") y el pescado es comida. El Muelle (8 de madera, en la orilla junto a aguas bajas; se desbloquea con 2 viviendas) arma balsas (6 de madera, solo aguas bajas) y botes de pesca con vela (12 de madera y 2 de lana, también mar abierto). Los barcos navegan solo por agua, dejan estela y traen más pescado; los peces de cada zona se agotan y vuelven de a poco.
- Economía visible: al talar queda un tocón que a los 6 días echa un brote y a los 8 vuelve a ser árbol. Cada golpe de hacha o pico suelta astillas, las obras levantan polvo y la herrería chispas; lo que se junta aparece como texto flotante ("+3 madera", "+3 trigo", "¡Terminado!"). La herramienta Acopio marca zonas donde los aldeanos dejan la carga si les queda más cerca que el almacén (cuentan como parte del almacén y muestran troncos, piedras y bolsas según lo guardado); se quitan con Borrar.
- Memorial: cuando un lobo, un oso o un zorro mata a un aldeano, la aldea levanta una lápida con su nombre donde cayó, y su familia va a llorarlo ahí mientras dura el duelo.
- Interfaz mínima: el botón ◱ junto al reloj (o la tecla H, o Ver → Mínima) deja solo el mundo; se vuelve a la interfaz de gestión con el mismo botón. Se recuerda en este navegador.
- Arte 32x32 de cerca: al acercar la cámara, los aldeanos pasan a sprites de 32x32 que miran en 4 direcciones y animan talar, picar y martillar; los árboles se vuelven grandes (roble, abedul, pino, acacia, palmera) con tocones y brotes, las casas se dibujan a 64x64 (choza, madera, piedra) y la fogata tiene llamas animadas, brasas y humo. Los animales también tienen arte de 32x24 de cerca: vacas con manchas y ubre (el toro con cuernos), ovejas con lana en bollos (el carnero con cuernos), gallinas y gallos de cola verde y azul, lobos, zorros de pecho blanco, conejos de orejas largas y osos con joroba, todos con paso animado, echados y muertos. De lejos se mantiene el arte chico, que es más liviano.
- Panel del aldeano: al elegir un aldeano se ve su retrato, etiquetas (líder, rango, carácter, embarazo, duelo), qué hace, barras de salud, hambre y energía, y su árbol familiar (padres, pareja, hijos); tocando un pariente se pasa a su ficha. Las fichas de la barra brillan al pasar el ratón y muestran una ayuda con lo que hacen.
- Enfermedades: la gripe aparece con hambre o cansancio y se contagia entre vecinos; casi siempre se cura sola si el enfermo descansa y come. Una mordida de lobo, oso o zorro puede infectarse y empeora sin tratamiento. El enfermo camina a la mitad de velocidad, trabaja menos y, si empeora, guarda cama (en la casa de sanación si hay). La Casa de sanación (10 de madera; se desbloquea con 4 viviendas o un enfermo) nombra un sanador (dos si la aldea pasa de 12) que va a tratar al más grave: queda en tratamiento un día y medio y mejora rápido. Sobre la cabeza: burbuja verde si está enfermo, cruz roja si lo están tratando.
- Estrés y crisis nerviosas: el estrés sube si comen siempre lo mismo, duermen en el suelo, pasan hambre, están enfermos, no les gusta el líder o muere alguien de su familia; baja durmiendo en su cama, comiendo variado y con pareja. Muy estresados trabajan con menos ganas y les sale una nube gris con rayo. Al llegar a 100% el adulto tiene una crisis de casi medio día y deja lo que hacía: apatía (no hace nada, nube de lluvia), furia (busca pelea y golpea a otros sin matarlos, calavera) o deambular (vaga sin rumbo, espiral). El panel del aldeano muestra la barra de estrés y qué le estresa; el Resumen, el ánimo de la aldea.
- Caminos: cada vez que un aldeano pisa una casilla la gasta; con mucho paso el pasto queda pisado (sendero) y después se vuelve camino de tierra, que levanta polvo al pasar. Si dejan de usarlo, el pasto vuelve. Con la herramienta Camino se trazan caminos de piedra (1 de piedra por casilla) que los aldeanos construyen y que no se borran solos. Por un camino se camina más rápido y A* los prefiere (sendero 15%, tierra 30%, piedra 50% más barato).
- Pueblo amurallado: con 4 viviendas y 8 habitantes el almacén se convierte en el ayuntamiento, un castillo crema con torres de techo rojo y el estandarte de la aldea. La aldea deja al menos 4 casillas de aire entre edificios. Con 10 habitantes (7 adultos) traza sola una empalizada de madera con atalayas que sigue la forma del pueblo: cada casa reclama unas 4 casillas a su alrededor, los campos un poco, y la empalizada va por el borde de esa mancha (el agua cuenta como defensa). Lleva portones donde la cruzan los caminos de tierra y hacia cada punto cardinal. Una vez por día revisan si construyeron algo afuera: si pasó, amplían la muralla y derriban los tramos viejos que quedaron adentro. Con 16 habitantes y 20 de piedra guardada la cambia por una muralla de piedra (revoque crema, techo rojo y torres en las esquinas y cada 5 casillas); la empalizada sigue en pie hasta que se termina cada tramo. Herramienta Empalizada para trazarla a mano. Las casas de madera y de piedra ahora tienen techo rojo.
- Reinos: además de tu aldea (Valdoro, roja) hay 2 aldeas vecinas que crecen solas: Pinoalto (azul) y Rocanegra (violeta). Cada una tiene su líder, sus casas, su muralla y su estandarte. Cada reino domina un territorio que crece con sus casas: se ve con un tinte suave y una línea de su color en el borde. Los aldeanos llevan un anillo con el color de su reino a los pies, construyen solo los planos de su aldea, cultivan solo los campos de su territorio y se casan dentro de su aldea. El Resumen muestra los reinos con su gente, casas, muralla y líder.
- Diplomacia y guerra: cada par de reinos tiene una opinión (de -1 a 1) y un estado: aliados, neutrales o en guerra. La opinión baja con incidentes de frontera (más seguido si las aldeas están cerca), con territorios que se tocan y con líderes tiranos; sube con líderes generosos y con el cansancio de una guerra larga. Muy baja, declaran la guerra; cuando se calma, firman la paz (mínimo 3 días de guerra); muy alta, se alían. En guerra se alistan más soldados, una vez por día el líder los manda a atacar al enemigo (marchan al almacén enemigo, pelean con sus soldados y vuelven con lo que saquean) y los soldados echan a los enemigos que entran en la aldea. A los civiles los dejan malheridos pero no los matan. En el Resumen ves la relación con cada reino y podés declarar la guerra, pedir la paz o mandar un regalo de 10 de comida.
- Caravanas: una vez por día cada aldea mira qué le sobra y qué le falta. Si un reino que no está en guerra necesita lo que sobra y tiene lo que falta, un aldeano carga 8 unidades en un fardo, camina hasta el almacén del otro reino, las cambia y vuelve. Cada trato mejora la relación entre los dos reinos y de tanto ir y venir se marcan caminos entre las aldeas. Si la aldea tiene un puerto (un muelle sobre el mar, no en un lago) y otro reino también, arma un barco de carga (14 de madera) que lleva el doble: el comerciante carga la bodega, navega hasta el puerto del otro reino, cambia ahí y vuelve. Las aldeas construyen solas su puerto en la costa si su primer muelle quedó en un lago. El trueque es uno por uno: lo que se lleva se cambia por algo que al otro le sobre, mejor si es lo que a la aldea le falta.
- Colonias: cuando una aldea llega a 12 habitantes y 5 casas, una pareja joven (dos si son 16 o más) se va con sus hijos y provisiones a fundar un pueblo nuevo a unas 30-50 casillas. La colonia tiene su propio nombre y un color parecido al de su madre, crece sola y es aliada para siempre de su reino madre (nunca se pelean). Los demás reinos la dejan tranquila sus primeros 8 días. Puede haber hasta 7 aldeas en el mapa.
- Estaciones y clima: un año son 4 estaciones de 6 días (primavera, verano, otoño, invierno) y la estación se ve junto a la hora. El trigo crece más en verano y con lluvia, y no crece en invierno; las bayas no maduran en invierno y el pasto crece lento. En otoño los árboles de hoja se ponen naranjas y dorados; en invierno se cubre la tierra de nieve, los árboles quedan pelados con escarcha y los pinos con nieve. Cada mañana se sortea el tiempo: lluvia (rayas que caen y cielo más oscuro) o nevadas con copos. Dormir a la intemperie en invierno estresa el doble. De noche, las casas, el ayuntamiento, los talleres y las fogatas echan un resplandor cálido que titila.
- Incendios: en verano, un día despejado, puede caer un rayo sobre el bosque. El fuego arde un rato en cada árbol, salta a los árboles cercanos y deja tocones y el suelo negro (se aclara en unos 15 días; los árboles vuelven a crecer). La lluvia y la nieve lo apagan, y si el fuego está a menos de 22 casillas del centro de una aldea, sus adultos corren a apagarlo a baldazos (el árbol que apagan se salva). Las llamas brillan de noche.
- Crónica de los reinos: el Resumen guarda la historia de todos los reinos (guerras, paces, alianzas, colonias, líderes, murallas, incendios, puertos), hasta 200 hechos, con los 12 últimos a la vista.
- Inicio (panel del mundo): "Desde cero" (por defecto) empieza con un campamento (fogata y provisiones: 30 bayas, 10 semillas, 14 de madera) y una sola pareja; vos trazás chozas, granjas, cercas y cuartel, y ellos juntan el material y construyen. Algunas obras se desbloquean: Puerta con una cerca terminada, Muro con 10 de piedra, Cuartel con 8 adultos (las fichas bloqueadas muestran un candado y qué falta). "Aldea fundada" es el modo anterior: chozas y granja listas, seis aldeanos, y la aldea traza sus propias obras. En los dos modos, los aldeanos solo tienen hijos si viven en una choza y en la aldea sobra una cama para cada persona (niños y bebés en camino incluidos); para sumar gente sin esperar, usá Vida → Aldeano.
- Ovejas y gallinas: se doman y se llevan al corral como las vacas (la aldea prefiere la especie que menos tiene). Las ovejas dan lana cada 2 días (Esquilar). Las gallinas ponen un huevo por día en su nido; los huevos fecundados (si hay gallo) eclosionan a los 3 días. La aldea decide: con menos de 8 gallinas deja empollar los fecundados y solo junta los otros; con 8 o más, junta todos para comer. Los zorros cazan gallinas sueltas.
- Fauna salvaje: conejos (comen pasto y crían rápido), zorros (de noche cazan conejos), osos (cazan vacas y conejos; con mucha hambre atacan aldeanos; hibernan en invierno) y lobos (vacas y conejos). Cada especie tiene un tope de población en la isla para que no colapse, y los aldeanos huyen de lobos y osos.
- Soldados: con 5 adultos o más (o lobos rondando) el líder alista soldados, 1 cada 5 adultos y al menos 2 si hubo lobos en los últimos 2 días, y ordena construir un cuartel (10 de madera). Ahí entrenan (suben de Recluta a Soldado y Veterano) y se hacen una lanza (2 de madera) o, con experiencia, una espada (3 de piedra y 1 de madera). Cuando hay lobos despiertos cerca de la aldea los enfrentan en grupo; el lobo muerde de vuelta y, herido, huye. Si no hay peligro, patrullan los muros y cercas. Llevan casco y su arma a la vista.
- Líder y aprobación: la aldea vota a su líder (gana el más respetado: edad, hijos, pareja; cada uno favorece a su familia) y lo marca una corona. Cada aldeano tiene carácter justo, generoso o tirano. La aprobación sube con comida guardada y buenas casas, y baja con hambre, falta de cama y duelos; con poca aprobación se trabaja menos, y si pasa 2 días por debajo del 25 % hay revuelta y se vota otro líder. Si el líder muere, hereda su hijo mayor si el pueblo lo aprueba; si no, se vota. Las noticias salen en el Resumen y como aviso.
- Familias: cada aldeano tiene nombre propio, padre y madre. Los adultos solteros forman pareja y se mudan a la misma choza; solo tienen hijos con su pareja, y los niños duermen con su madre. Cuando muere alguien, su pareja e hijos, padres y hermanos quedan 3 días de duelo: trabajan menos y a ratos se apartan a llorarlo. La ficha del aldeano muestra pareja, padres, hijos y duelo.
- Sprites animados de 16x12: caminan moviendo las patas, parpadean, se acuestan a dormir con los ojos cerrados; el toro tiene cuernos y la vaca ubre.

## Estructura

```
index.html                 interfaz y estilos; carga src/main.js
src/main.js                arranque, bucle de juego, entrada del ratón y teclado
src/core/ecs.js            ECS ligero (entidades, componentes, consultas)
src/core/rng.js            aleatorio con semilla
src/core/time.js           reloj del juego, ticks y día/noche
src/world/noise.js         ruido de valor y fBm
src/world/biomes.js        lista de biomas y regla altura + humedad
src/world/terrain.js       generación del mapa, clasificación y pincel
src/render/terrain-render.js  dibujo píxel a píxel del terreno
src/render/camera.js       zoom y desplazamiento
src/ui/tools.js            barra inferior con pestañas, menú radial
src/ui/icons.js            iconos pixel art de las herramientas
src/world/housing.js       chozas nuevas: dónde construirlas y reparto de camas
src/world/family.js        nombres, parejas, hijos y duelo
src/world/society.js       líder, votación, herencia, aprobación y revueltas
src/world/military.js      soldados, cuartel, armas, rangos y amenazas
src/world/tech.js          desbloqueos del modo Desde cero
src/world/workshops.js     molino, herrería, recetas y herramientas
src/world/fishing.js       peces, muelle, barcos y navegación por agua
src/core/fx.js             textos flotantes y partículas
src/world/stockpile.js     zonas de acopio
src/world/memorial.js      memoriales de los caídos
src/world/disease.js       gripe, infecciones y sanadores
src/render/hd.js           arte 32x32 (aldeanos, árboles, casas, fuego)
src/core/save.js           guardar y cargar la partida (JSON, arreglos en base64)
src/core/heap.js           cola de prioridad para A*
src/world/grid.js          costo de paso por bioma y pasto por casilla
src/data/species.js        valores base de vaca y lobo
src/entities/spawn.js      crea un animal con sus componentes
src/ai/pathfinding.js      A*
src/ai/senses.js           qué ve cada animal (depredadores, presas, cadáveres)
src/ai/utility.js          elige la tarea por puntaje
src/ai/jobs/animal-jobs.js tareas: pasear, dormir, huir, pastar, cazar
src/systems/               necesidades, edad, pasto, IA, movimiento, muerte
src/render/sprites.js      sprites pixel art y sus cuadros de animación
src/render/entity-render.js  dibuja y anima a los animales
src/render/chart.js        gráfico de población
src/systems/genetics.js    genes al azar y herencia con mutación
src/systems/reproduction.js  apareamiento, embarazo, partos y límites de población
src/world/village.js       fundación de la aldea y asignación de casa
src/entities/inventory.js  inventarios (lo que lleva un aldeano, el almacén)
src/ai/jobs/villager-jobs.js  recolectar, cultivar, llevar al almacén, comer, dormir en casa
src/world/farm.js          casillas de granja: estados, crecimiento y granja inicial
src/world/build.js         cercas, muros, puertas, planos, madera y piedra
src/world/trees.js         qué árbol crece en cada bioma, talar y volver a crecer
src/world/ranch.js         corrales, ganado, leche y qué vacas carnear
```

La simulación (`core`, `world`) no toca el canvas; solo `render` y `main.js` dibujan. El diseño completo del sistema de vida está en el documento de diseño del proyecto.

## Cómo funciona

Ruido de valor con semilla y fBm (varias capas de ruido sumadas) para la altura, con una caída hacia los bordes para que el mapa quede rodeado de mar. Un segundo mapa de ruido da la humedad. Cada casilla se dibuja como un bloque de 6×6 píxeles con sombreado de relieve.
- Volcanes (v74): en cada mundo mediano aparece un volcán (a veces ninguno en uno chico, hasta dos en uno grande), un cono de roca en la zona de montaña.
  - Duerme casi siempre (una fumarola de humo). Unos días después retumba un día entero y entra en erupción: la lava sale del cráter por una brecha y baja por la pendiente.
  - La lava arrasa árboles, campos, cercas y casas (el almacén de piedra aguanta), prende fuego lo que tiene al lado y mata a quien la pisa. Nadie camina sobre lava fundida.
  - Al enfriarse queda roca volcánica (sin pasto por mucho tiempo), a veces con rocas sueltas. Si toca agua se templa de golpe con una nube de vapor y se vuelve obsidiana; con lluvia también aparece más.
  - Ceniza: cae alrededor según el viento, tapa el pasto y frena los cultivos y las bayas unos días; cuando se va, la tierra queda fértil (cultivos y pasto crecen un 35% más rápido) por 40 días.
  - Los animales huyen de la erupción y de la lava. Si la aldea está al pie del volcán y retumba, o la erupción la alcanza, el líder ordena evacuar: cada uno se lleva provisiones, se refugian lejos del cráter (duermen al aire libre, comen lo que llevan o salen a buscar) y vuelven cuando la lava se enfrió.
  - Obsidiana: los aldeanos la pican (oficio de minero) y en el almacén tallan hachas y picos de obsidiana, sin necesitar herrería ni hierro. Los mercaderes la pagan bien.
  - Modo Dios, pestaña Terreno: Volcán levanta un volcán dormido donde hagas clic; Erupción despierta al volcán más cercano.
