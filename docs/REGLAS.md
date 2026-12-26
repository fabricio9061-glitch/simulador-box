# Reglas del juego

Las fijó el dueño del proyecto jugando y corrigiendo. Varias las tuvo que repetir, y ya hubo versiones hechas desde otra cuenta que las rompieron por no conocerlas.

## Las que nunca se rompen

1. **Cada criatura es un individuo.** Todas, sin excepción (peces del mar, moscas, abejas, krill): con su vida, su mente, sus padres y su ficha al tocarla. Nada de poblaciones guardadas como un número, enjambres de kilos ni "stock" de animales. Al decirlo, "su propia mente", nunca "la misma mente que la vaca".
2. **No hay comida de mentira.** Cada comida sale de una presa real que muere o de un recurso del mundo que se gasta (pasto, bayas, néctar, algas, plancton, carroña). Los textos solo nombran comida que existe en el juego.
3. **Una sola pirámide trófica**, en `src/data/foodweb.js`. Toda especie tiene quien la coma, salvo las de arriba, y come algo que existe. Las personas armadas están en la cima. Lo que puede matar a un aldeano puede comérselo.
4. **Las cantidades salen de las vidas**, no de fórmulas ("murciélagos según cuántos bichos hay" fue rechazado). Un mundo nuevo arranca con al menos 2 parejas de cada especie; la garza es la excepción, con 1.
5. **Se puede soltar cualquier animal en cualquier lugar.** Nunca decir que no por el terreno: aparece donde se tocó y reacciona solo (el cocodrilo en tierra camina al lago, el de tierra en el agua nada a la orilla). Solo se rechaza si el mapa de verdad no tiene lo que necesita. **Incluso en la lava** (25 dic: "me gustaría que me deje poner cualquier criatura donde yo quiera, incluso en la lava"): no se lo corre a un lugar seguro.
6. **Un animal es siempre el mismo.** El tiburón varado es ese tiburón, no un objeto nuevo.
7. **Los animales se hacen su casa, y se ve cómo la hacen.** Los osos cavan su osera o eligen una cueva de piedra: que decidan ellos lo que les conviene, y que puedan pelear por la misma, hasta a muerte (24 dic). Los zorros y conejos su madriguera. Las madrigueras y oseras no aparecen hechas.
8. **Realismo de causa y efecto.** Buscar en internet cómo vive de verdad la especie antes de programarla. El fuego quema todo lo que toca; las herramientas se fabrican, se gastan y hay que tenerlas para usarlas.

## El mundo

- **Las cuevas y el volcán son parte de la montaña** (24 dic): los forma la misma roca del terreno, nunca un dibujo apoyado encima.
- **Los cultivos son parte del suelo** (24 dic): la tierra arada y el trigo salen del terreno, no son un dibujo apoyado encima ni casillas repetidas.
- **Todo lo que está en el suelo sale del suelo** (25 dic): hormigueros, madrigueras, nidos y caminos. Y **las piedras y minerales son parte de la misma roca** que las cuevas y montañas, que le quedaron "hermosas": esas son la referencia, no se cambian. Una piedra manchada de color no alcanza: la veta tiene que correr por adentro de la montaña. Los nidos de pasto (v262) le gustaron: no se cambian.
- Los mundos nuevos empiezan **sin personas**. Aldeanos y pueblos solo aparecen si quien juega los pone (Vida → Aldeano). No llegan pueblos de afuera. **Pero la gente que ya está puede irse y fundar otro pueblo** (25 dic: "si yo coloco aldeanos y algunos en su independencia se quieren ir del pueblo y fundar otro puede hacerlo se supone que tiene mente y libre albedrío"): lo decide cada uno por lo que piensa y cómo le va, no un contador del pueblo, y va siempre activo ("ponlo pero no como opción").
- Los aldeanos construyen todo ellos. No hay pestaña Construir.
- Los lagos son siempre de agua dulce y con peces limitados. El mar es salado y siempre tiene peces.
- **Hay desierto, con cactus, y se pone desde Terreno** (25 dic: "agrega el bioma desierto con captus", y pidió mirar cómo son los de verdad). Por eso no es solo arena: tiene pedregal, barro partido, oasis y plantas que guardan agua.
- **Los cerezos tienen su propio bioma** (25 dic: "los cerezos no deberían tener su propio bioma?"). Se le propuso hacer bosquecitos mezclados, como en la vida real, y contestó "No me gusta lo realista". Lo tomamos solo para este tema: lo demás sigue buscando parecerse a la realidad.
- **Hay nenúfares en los lagos, y las ranas se posan en ellos** (25 dic: "Agrega nenúfares en los lagos para que las ranas puedan posarse también").
- Los lagos no se vacían rápido, y el pasto se ve en el mapa y se nota cuando lo comen.
- **Ningún edificio pisa el agua** (24 dic: "medio castillo está sobre el agua"): cuenta todo el dibujo, no solo el pie. Los muelles sí van en el agua.
- **Nada se construye sobre la montaña** (24 dic): ni casas, molino, corrales, vallas, campos o pozos. Cuenta toda la roca que se ve, también la que rodea las cuevas y el volcán. Las capturas armadas a mano tienen que cumplir lo mismo.
- Nada se siembra ni se construye encima de cuevas, madrigueras, nidos, hormigueros, casas u hogueras. Todo lo nuevo que ocupe lugar pasa por `src/world/ground.js`.
- Las piedras, las vetas y los hormigueros no se enciman entre sí ni con cuevas, matas o árboles (24 dic). Los acomoda `src/world/spacing.js`.
- **Nada se encima con nada** (25 dic, con capturas de un aloe detrás de la carpa y dentro del fuego, y de una flor pegada a un tronco: "haz una regla para evitar super posiciones"). Vale para todo lo que ocupa lugar, contando el dibujo entero, también en las partidas guardadas. La cumple `src/world/no-overlap.js`. Toda construcción, planta o cosa nueva tiene que pasar por ahí. Sí puede pasar que la copa de un árbol tape a otro árbol del bosque.
- **Los árboles no crecen sobre la roca** (24 dic: "Algunos árboles están sobre rocas"): ni en la sierra, ni en el peñasco de una cueva o un volcán, ni pegados a una piedra. Lo decide `treeAt` en `src/world/trees.js`. **Tampoco flores ni pasto** (25 dic: "Hay flores también sobre la roca"), ni al pie de la pared: lo decide `atRock` en `src/world/bare-rock.js`.
- **Cada objeto tiene colisión** (24 dic): nadie camina a través de árboles, piedras, matas, hormigueros, pozo, casas ni paredones; los rodea. Eso nunca deja encerrado a un animal ni le quita la regla de poder soltarlo en cualquier lugar: si cae sobre algo, sale caminando. Tampoco se enciman dos seres (25 dic), salvo que se busquen: cazar, pelear, amamantar, ordeñar.
- La muralla encierra casas, campos y corrales, y tiene forma de pueblo, no de cuadrado. Es un solo contorno limpio, sin tramos sueltos ni dobles, y **no rodea cuevas** (25 dic: "¿Por qué rodean una cueva con muros? No tiene sentido"). La roca sirve de muro, y dos pueblos del mismo reino que se tocan no llevan muralla en el medio (v286).
- **Hay muchas plantas que dan recursos** (25 dic: "la idea es que puedan recolectar recursos"; "otros árboles, etc."; "algodón, algunos medicinales"): frutales, olivos, algodón y plantas medicinales. Los aldeanos las cosechan, las usan (aceite, abrigo, remedios) y las **replantan**. Los que nombró son ejemplos: se pueden sumar otras que tengan sentido en la isla.
- **Nada parado donde no va** (25 dic, sobre una captura: el bananero "está en medio del agua"; "¿la casa está sobre el cultivo?"; "¿la piedra está sobre el cultivo?"): ni árboles en el agua, ni piedras o edificios tapando un cultivo. Tampoco en una escena armada para una captura.
- **Los recursos se agotan** (25 dic: "Las rocas y los recursos, minerales y frutas son recursos que se pueden agotar"): lo que se saca, baja. La roca y el mineral no vuelven; lo vivo, como la fruta, vuelve en su época (esto último es como lo entendimos, no lo dijo él). Y se tienen que poder tocar. Hecho en la v303 (tocarlos) y la v305 (que la montaña se agote).
- **Los aldeanos abren minas y sacan carbón** (25 dic: "que los aldeanos construyan minas y extraigan carbon"). Para qué sirve el carbón (herrería y calor en invierno) y que la veta se termine lo decidimos nosotros. La mina entra en el pie de la montaña: es la única obra que toca la roca.
- **La altura cuenta** (25 dic: "subir a la montaña cuesta y hay zonas por las cuales el animal no podría subir, tendría que rodear"): los paredones que se ven no se cruzan, se suben por las cuestas o se rodean, y subir frena y cansa. Lo que se ve es lo que frena: ni paredes invisibles ni paredones que se atraviesan. Y se tiene que entender a simple vista qué es pared, qué es cuesta y qué está más alto, también de noche (25 dic: "está bajando por lo que se ve que es una pendiente").
- **Nada de textos flotando sobre el mapa** (25 dic: "demasiado texto en pantalla, será mejor quitarlos todos porque ya hay sonidos"). Lo que dice o le pasa a alguien se oye; lo importante va en los avisos y en la ficha. `floatText` sigue existiendo, pero solo suena.
- **Nada de carteles de peligro en el mapa** (26 dic, con una captura de los triángulos rojos: "Esas señales de peligro yo no las quiero ver"): los aldeanos recuerdan los lugares peligrosos, pero no se dibujan (v350).
- **Los estados van en la ficha, no sobre la cabeza** (25 dic: "Que todas las criaturas muestren sus estados en la tarjetas no arriba de su cabeza"). Enfermo, lastimado, nervioso, en crisis, dormido y lo que se sume después (las emociones) salen como etiquetas debajo del nombre, para gente, animales y bichos. Tampoco las zetas del que duerme. Lo mismo las emociones: "agregar estados de felicidad tristeza emociones en general" (v344), siempre por algo que le pasa de verdad.
- **Los arbustos de bayas son chicos** (26 dic, con una captura: "Son muy grandes los arbustos de bayas"): poco más de una casilla, bastante menos que un árbol (v349).
- **Los hormigueros son chicos**, mucho más que un árbol (25 dic: "son más grandes que un árbol").
- **Ningún animal de tierra duerme sobre el agua**, y los pichones están adentro del nido (25 dic).
- **Todo nido y refugio se ve, con lo que tiene adentro** (25 dic: "los buhos no tienen nidos?" y "que se vea todo"): el nido o el hueco, los huevos, los pichones y los padres cuando les llevan comida. Si un animal nuevo tiene dónde criar o esconderse, se dibuja.
- **El nido de la pata va en suelo seco, lejos de la orilla** (25 dic: "muy cerca del agua ese nido de patos"): lo elige ella por lo tapado y lo seco, no por una distancia fija.
- **El pueblo tiene orden** (25 dic: "hay que trabajar en la inteligencia de los aldeanos para colocar sus muros, sus construcciones"). Casas en fila y unidas por caminos con la fogata, un campo compacto y no parches sueltos, muralla de tramos derechos que se apoya en el agua, y nada encimado con ella. Una casa hecha no se muda.
- **Las fronteras siguen el terreno** (25 dic: "hay que trabajar en cómo se delinean las fronteras"): ríos, costa y montaña, con una línea curva, nunca en escalones. Se tienen que ver también sobre el bosque.
- **Lo que no está construido no da territorio** (25 dic, con una captura de un plano rodeado por su frontera: "Esto no deberia dar territorio porque aun no esta construido"). Vale para edificios y murallas (v333).
- **Reinos** (25 dic: "ahí hay un rey y lo demás son pueblos"; "puedo hacer que se revolucione pero al rey no les gusta eso"): un rey con varios pueblos del mismo color, y pueblos que se pueden rebelar. Mandó capturas de WorldBox como referencia: sirven las ideas, nunca su arte, sus diseños ni sus números. **Cada grupo que pone quien juega lejos de los demás funda su propio reino** (25 dic, v298: "agregué dos humanos en dos partes del mapa diferentes, cada uno debió formar su propio reino"), con nombre, color y rey; el que cae cerca de un pueblo se suma a ese pueblo. **Cada aldeano viste el color de su reino** (25 dic: "que cada aldeano vaya vestido con el color de su reino"). La capital nunca se rebela, y al rey no le gusta que lo hagan: reacciona.
- **La lava mata a cualquiera** (25 dic: "esta casi en la punta del volcan y no muere"): todas las especies se queman, y antes intentan huir. Nadie vive sobre el cono. **Y se tiene que ver** (25 dic: "no se ven las criaturas quemandose"): llamas, humo y el cuerpo que se pone negro, en todas las especies.
- Osos y lobos pueden atacar aldeanos; el jaguar, rara vez. La gente armada se defiende y puede ganar.
- Lo que da un animal cazado tiene que servir para algo.

## Los aldeanos

- Se reparten las tareas según lo que falta; no hay oficios fijos.
- Su inteligencia tiene que subir hasta "un 10": piensan antes de construir, recuerdan peligros, planean el invierno, aprenden, se ayudan.
- Tienen que verse del mismo estilo que los animales (no cabezones).

- **Se tiene que ver cuando juntan algo de un árbol** (26 dic: "Agrega Sprites para cuando cogen cosas de los árboles los aldeanos"): el gesto y lo que se llevan. Lo extendimos a las matas y los panales (v351).
- **Si el lugar es muy peligroso, se van a otro más seguro** (26 dic: "Si los aldeanos ven que es muy peligrosa la zona donde se les coloca deben tener la inteligencia de cambiar de zona o buscar una zona más segura para hacer su pueblo"): lo decide la gente por lo que ve y recuerda, no una regla del mapa, y quien juega los puede seguir poniendo en cualquier lado. Que un pueblo con más de tres casas se quede y se defienda lo decidimos nosotros (v352).
- **Tapan las madrigueras que les traen problemas** (aprobado el 25 dic 2026), y solo esas: las que nadie vio molestar se dejan en paz. Nadie queda enterrado: primero salen todos. Cada aldeano decide, y a algunos les da pena, sobre todo si hay crías (v323).
- Los reinos compiten por los recursos: "Sacar recursos en tierra ajena traería conflictos. que compitan por recursos" (25 dic 2026). El conflicto sale de hechos que se ven (alguien sacó algo y lo vieron), nunca de incidentes inventados.
- **La fauna también se disputa** (25 dic: "que se disputen por la fauna ya que tambien son recursos"; "si un rojo busca un cerdo en el lado azul y un azul lo ve se molestaria"). El animal es del lugar donde está en ese momento, y alcanza con que lo vean buscándolo (v330).
- **El que tiene casa duerme en su casa** (25 dic, con el rey de mañana y con 16 % de energía: "entro en su casa y no descanso durmio en el suelo teniendo casa"): entra, descansa hasta reponerse y recién ahí sale. Lo deciden `bedtime` y `headHome` en `src/ai/bedtime.js` (v337).
- **Cuidan los peces** (26 dic: "que ellos tengan conciencia de no agotar los recursos y dejar que se recupere la población"): cada uno, según lo que ve y recuerda del lago, no por un cupo del pueblo. También ofreció que los peces críen más, y se hizo: las carpas ponen por tandas si sobra lugar (v353).
- **Para pescar primero se hacen la caña** (26 dic: "para pescar necesitan hacer la caña primero hilo y palos"). El hilo es la cuerda que ya existe, o corteza trenzada; eso lo decidimos nosotros (v353).
- **Un muerto no los deja indiferentes** (25 dic, con la captura de un aldeano parado al lado de un cadáver: "que hacen con los cadaveres los queman los entierran"): sienten tristeza, miedo o asco, lo entierran o lo queman, y al rey le hacen una despedida especial (v343).
- **Se pelean a golpes, y hacen sus herramientas** (25 dic: "Entre aldeanos pueden pelear a golpes no necesitan armas tambien podriamos agregar mas objetos que se puedan hacer con los recursos que hay en el mundo"): siempre por un motivo de cada uno, casi nunca grave y sin muertos. El arma queda para la guerra o para el que perdió la cabeza. Cada objeto sirve para algo y sale de lo que ya hay (v345).
- **Construir en la tierra del otro le saca ese pedazo de frontera** (25 dic: "al construir sobre el otro territorio pierda frontera"). También aprobó que perder un campo sembrado ofenda y que un aldeano con hambre pueda robar trigo del otro lado (v321).

## Los animales

- Cada especie, con **conductas propias** de su especie real; no reflejos iguales para todas.
- Cada uno tiene gustos, carácter heredado, memoria, relaciones y aprende de lo que le pasa y de mirar a otros. Las crías aprenden de la madre pero deciden solas.
- **Para comer hay que estar pegado a la comida** (2026-12-24: "los animales comen sin estar cerca de su presa"). Vale para todas las especies, chicas y grandes, y para los aldeanos: primero llega, la toca con la boca y recién ahí come. Lo que se lleva a las crías viaja con el padre.
- **Los monos comen bananas y otras frutas** (25 dic: "el mono tambien puede comer bananas y otros frutos pero no lo hace"): van a buscarlas, no las comen de casualidad, y se ve qué tienen en la mano (v348).
- **El cocodrilo come en el agua** (2026-12-25, con una captura de una cabra tirada lejos del lago: "¿no se supone que llevan sus alimentos al agua?"): arrastra hasta el lago lo que caza en la orilla, y nunca la deja tirada en tierra si puede llevarla (v316).
- **La comida se defiende** (2026-12-25: "¿Los carnívoros no son territoriales con la comida?"). Dos cazadores que no son de los suyos no comen juntos del mismo cuerpo: primero se amenazan, pelean si el otro insiste, y el más débil espera lejos las sobras. Solo comparten la familia, la manada, la piara y la colonia.
- **Los jabalíes son muy agresivos** (25 dic: "Si entiendo que los jabalis son muy agresivos"): avisan y embisten a quien se les mete encima, los machos adultos andan solos y se pelean a colmillazos, y se mueven más de noche. Las camadas quedan como estaban.
- **Toda madre que cuida a su cría se pone más brava**, con las personas y con los otros animales (25 dic: "incluso un oso cuando las hembras tienen crias son mas agresivas con humanos y otros animales", "hasta las gallinas con sus pollitos etc"). Una especie nueva que cuide a sus crías va en `TEMPER` (`src/ai/temper.js`).
- **Todo eso sale de la mente de cada uno, no de reglas escritas** (25 dic: "todo esto tiene que ser de la mente del jabali no reglas escritas"): lo que ve, su carácter, lo que siente y lo que recuerda. Por eso dos madres pueden hacer cosas distintas.
- **Los guardias defienden a su pueblo de todo** (25 dic: "Los guardias deben defender a su pueblo de todo es general"): de cualquier animal que ataque a la gente o a su ganado. Si un animal bravo mata a muchos, **lo que se arregla es la defensa, no se ablanda al animal** ("eso es lo que tienes que arreglar no nerfear a los jabalis").
- **Los girasoles tampoco** (25 dic, otra captura con "superposicion"): ni con un tronco, una mata, una piedra, una casa u otro girasol. Lo decide `flowerClash` en `src/world/flower-room.js`; toda planta alta nueva tiene que pasar por ahí. Lo que le importa es que no se encimen, no que haya muchos (25 dic: "No es necesario agregar más girasoles, solo que no se encimen"; los de la v322 ya estaban hechos y dijo que quedaran).
- **Los árboles y los arbustos no nacen encimados** (25 dic, con una captura de un olivo clavado en una mata: "Sobre posición"). Tampoco en las partidas guardadas. Lo decide `bushClash` en `src/world/plant-room.js`.
- **Las algas van enteras adentro del agua** (25 dic, con una captura: "algas fuera del agua ?"). Lo mismo para cualquier planta de agua nueva: la orilla que se ve es una curva, no la cuadrícula (`inWater` en `src/render/water.js`).
- **Lo que tapa a un animal se aclara** (2026-12-25: "¿No se debería difuminar el árbol de bayas si algún animal pasa por detrás?"). Copas, matas de bayas, **piedras y minerales** (25 dic: "Si un animal pasa por detrás de alguna roca o mineral se debería transparentar"), también con los aldeanos. **Y solo por eso** (25 dic: "si hay aves en su nido pone el árbol traslúcido"): un ave en su nido no está detrás, y el árbol queda entero.
- El cuerpo muestra lo que piensa (duda, se pone alerta, olfatea).
- Se mueven con cuerpo físico, como en Rain World. Un trepador va siempre por el tronco, nunca en diagonal por el aire.
- Las golondrinas anidan bajo el alero de una casa, en un peñasco o en un árbol; nunca en el volcán.
- **El jabalí y el cerdo se cruzan, y nace el cerdolí** (25 dic: "Estaria bueno agregar un cruce y que sea como un logro"; "Sin tiempos tan exagerados como esos", por los 115 días de preñez de la realidad). La preñez y la cría van al ritmo de los demás animales del juego.
- **Nombres que conoce cualquiera:** jaguar, cocodrilo, trucha, carpa, caballa, garza (no yaguareté, yacaré ni tararira). El macho de la vaca es el toro. Crías: ternero, lobito, osito, conejito, cervatillo, jabalí bebé.
- **Los peces, vistos desde arriba** cuando nadan (2026-12-25), con los colores de su especie.
- **Una mosca no se para en el agua** (2026-12-25: "Moscas sobre el agua mientras llueven deberían morir ahogadas o ser comidas para peces"; "No es una regla. Es algo lógico natural. Busca el comportamiento lógico de una mosca en google y agrégalo a su mente"). Vale para todos: la conducta sale de la mente del animal y de lo que le pasa al cuerpo, no de una prohibición.
- **Al saltar siguen siendo el mismo pez** (2026-12-25: "No me gustan como se ven los peces cuando saltan", sobre el dibujo de costado con borde negro): mismos colores, mismo tamaño de píxel y sin contorno, y el cuerpo sigue la curva del salto.
- **El agua moja lo que toca** (2026-12-25, por el nido del cangrejo): si una ola llega a algo, se lo ve cubrirse, llenarse y escurrir.
- **Nadie parece arrastrado** (2026-12-25: "El movimiento del oso ormiguero y su cria no es muy natural pareciera que lo arrastra"): la cría que va a cuestas se ve prendida de la madre y las patas acompañan el avance (v315).
- **Nadan con naturalidad** (2026-12-25: "Los peces tienen un movimiento extraño nada natural"): como en las primeras versiones, **parejo y sin parar, sin tirones ni paradas**, en curvas suaves y con el cuerpo siguiendo a la cabeza. Vale para los cocodrilos, todos los peces, el tiburón y las ballenas, que "estan con el mismo problema": los grandes doblan en curvas largas, nunca en el lugar (2026-12-25, sobre los impulsos de la v285 y el cocodrilo quieto de la v283: "no es natural no parece a las primeras versiones que se movian de manera natural por al agua"). Tiene que verse así **a cualquier velocidad**, también a x10 (25 dic: "Tedos los animales de agua tienen un movimiento raro incluso cuando lo pongo x10 pareciera que se teletransportaran"; arreglado en la v314). Así quedó en la v299 y le encantó (25 dic: "Me encanta el ahora"): no cambies cómo nadan sin que lo pida. Se ven **metidos en el agua, como el cocodrilo**: teñidos y sin contorno duro. Lo repitió el 25 dic, también por el tiburón ("no parece que esté bajo el agua y los peces tampoco"; "deberían verse como el cocodrilo se ve cuando una parte del cuerpo está abajo del agua"): el agua les pasa por encima, y sin puntitos blancos alrededor. El **cocodrilo, desde arriba cuando está en el agua** y de costado en tierra (2026-12-25, sobre el dibujo de la v275: "Esto me gusta mas deja los cocodrilos asi"). Así está desde la v283. Es largo: **dobla solo si avanza**, nunca gira en el lugar.

## A dónde va

- **La meta es publicarlo en Steam** (2026-12-24). La versión web, en celular y PC, sigue andando igual: es el mismo código.

## El sonido

- Música, ambiente, **cada animal con su sonido propio y cada aldeano con el suyo** (2026-12-24).
- Como con la comida, nada de sonidos falsos: si se oye un pájaro, un grillo o un martillo, es porque ese ser está ahí y lo hace.
- En el menú principal y al crear un mundo se oye **solo la música**, no los animales de la isla de atrás (2026-12-25).
- Todo lo que suena tiene que poder venderse con el juego en Steam. Hoy es todo propio, hecho con código. Si algún día entra algo de afuera, se anota de dónde salió y su licencia.

## La interfaz

- Todo en español rioplatense (vos). Textos cortos.
- Tiene que andar cómoda en **celular y en PC**. En los dos los menús son bajos: nada que tape media pantalla (2026-12-24, lo pidió primero para el celular y después para la PC).
- **Todas las fichas tienen el mismo estilo** (25 dic, con capturas de la ficha de un aldeano, de barras largas, y la de una vaca, de cuadros: "hay que actualizar esto con un mismo estilo para todo general"). Se tomó como modelo la de la vaca; eso no lo eligió él. Una ficha nueva usa las mismas piezas (`src/ui/card.js`).
- **La ficha se entiende de un vistazo** (25 dic, con una captura de las secciones plegables: "hay que mejorar todo esto", "que sea mas intuitivo"). Dibujos y datos cortos en vez de párrafos, resúmenes sin cortar y nada dicho dos veces, sin perder información.
- **Todas las barras de abajo son iguales** (25 dic: "Todas las barras de abajo deberian ser iguales no diferentes"): mismo ancho, alto, fichas y forma de deslizarse. Una pestaña nueva usa la misma fila (`strip` en `src/ui/tools.js`). Se tomó como modelo la de Vida; eso no lo eligió él.
- **Sin emojis como íconos:** dibujos pixel art propios. También los estados sobre la cabeza (25 dic, con una captura de la nube y la carita verde viejas: "hay que actualizar esos estados"): todos de la misma familia, en `render/status-icons.js`.
- Paleta Bosque, pocos íconos, sin agrupar animales por bioma. Medidas en [ARTE.md](ARTE.md).
- **Hay una sección de poderes, «Divinidad», en la barra de abajo** (25 dic: "donde yo como god pueda por ejemplo seleccionar tocar agarrar a una criatura y la pueda arrastrar o también lanzar un rayo crear un tornado etc"). Todo poder nuevo va ahí. Se puede agarrar a cualquiera y soltarlo en cualquier lado; sigue siendo el mismo y reacciona solo.
- **Un poder que borra a la mitad de la población** (25 dic: "Agrega algo igual a esto", con una captura de otro juego). Lo entendimos como el efecto, no el dibujo ni el nombre: acá es la balanza (v332).
- **Los planos de construcción se pueden esconder** (25 dic: "algun boton abajo para desactivar o activar planes de construcccion"): botón «Planos» en Ver. Lo entendimos como mostrarlos u ocultarlos en el mapa, sin frenar la construcción.
- **Hay bombas, meteoritos y un bioma radiactivo** (25 dic: "Agrega bombas y meteoritos y también un bioma radiactivo que se active luego de la explosión de una bomba muy grande", con capturas de WorldBox). Sirve la idea, no el arte ni los nombres de ese juego. La tierra radiactiva aparece con la bomba gigante o pintándola desde Terreno, nunca sola.
- **Las explosiones destruyen los nidos** (25 dic, con una captura de la cueva de un cangrejo entera en medio de un cráter: "las explosiones no destruyen el nido de cangrejos"). Vale para todo nido o refugio cavado, no solo ese (v341).
- **La tierra radiactiva es como Chernóbil** (25 dic: "Si como chernobyl", "recuerda agregar el bioma en terreno", "Busca información en google sobre como la radiación afecta el ambiente"). Tiene vida propia y deja secuelas en los animales, basadas en lo que se vio allá: bosque rojo que no se pudre, abedules que vuelven primero, pinos sin punta, hongo negro, manchas blancas en las aves, ranas oscuras, menos crías. Nada de hongos que brillan ni monstruos.
- **El juego se llama Wildmote** (25 dic; lo eligió entre Islario, Lumbre, Islas Vivas y Wildmote).
- **El ícono es la fogata** (25 dic: "Me gusta lo de la fogata"): una persona y un lobo frente al fuego. La eligió entre cinco ideas.
- Todo lo que se puede tocar muestra borde amarillo al elegirlo, con cualquier zoom, y tiene ficha.

## Cómo le gusta que se trabaje

- "Me encantó lo que hiciste con la lava" (2026-12-24, v232): ese es el nivel de dibujo que quiere para el resto del juego.
- "Siempre subilo": cada versión terminada se fusiona sin preguntar, y se sigue con lo próximo (lo confirmó el 25 dic).
- Mira de cerca y encuentra lo que los números no muestran (tocones en el pueblo, campos sobre la hoguera, un árbol tapando un pato). Revisá con capturas de cerca, en tierra y en agua, antes de dar algo por listo.
- Antes de decir "todas las especies", revisalas una por una.
- A veces manda textos largos escritos con otra IA: son pedidos de funciones. Se hacen con el código que ya hay.
