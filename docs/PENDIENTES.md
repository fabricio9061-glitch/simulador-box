# Qué se está haciendo y qué falta

Última revisión: 2026-12-25, con la v302 en `main`. Se actualiza con cada versión (ver [AGENTS.md](../AGENTS.md)). Si algo de acá ya aparece en el README, está hecho: borralo.

## Pedidos del dueño sin hacer

**Empezá por acá, en este orden** (25 dic 2026, con la v302 en `main`). Cada uno es una versión: hacelo, probalo, publicalo sin preguntar y borralo de esta lista.

**Para arrancar en una cuenta nueva**, con el repositorio `fabricio9061-glitch/simulador-box` conectado, el dueño pega esto:

> Seguí con este proyecto. Leé AGENTS.md y docs/ (REGLAS, ARTE, PENDIENTES, ARQUITECTURA) y hacé lo que está en "Pedidos del dueño sin hacer", en orden. Publicá cada versión terminada sin preguntarme.

El juego publicado está en https://fabricio9061-glitch.github.io/simulador-box/.

El 25 dic el dueño pausó todo para seguirlo desde otra cuenta. Quedaron tres pedidos, cada uno en su rama, sin pull request y sin fusionar. Las tres salen de la v302. Dos ya dicen `VERSION = 303`: al publicar, tomá el número siguiente al de `main`.

### 1. Poder tocar rocas y minerales, y el borde de las plantas nuevas

**Es lo que más le molesta: empezá por acá.** Rama **`claude/tocar-piedras`**, casi lista.

**Pidió:** "no me deja seleccionar minerales piedras etc...", y lo repitió: "sigo sin poder seleccionar los minerales ni rocas". También "se selecciona mal lo nuevo", con una captura del aloe adentro de un cuadrado amarillo más grande que la planta y corrido hacia arriba.

**Hecho en la rama:**
- Fichas de roca, hierro, oro y obsidiana, con cuánto queda y quién la está picando, y borde amarillo que sigue su forma. También la montaña y la ladera del volcán (`thingAt`, `oreNear`, `oreCard` y `sierraCard` en `src/main.js`; `rockPatch` en `src/render/diggings.js`).
- Una criatura chica que pasa cerca ya no le roba el toque a la piedra: gana solo si está más cerca del dedo.
- El borde de las plantas sigue su silueta (`src/render/pick-rim.js`, nuevo) y se tocan justo donde está el dibujo (`herbSeen` en `herbs.js`, `flowerSeen` en `flowers.js`). El girasol no tenía borde y ahora sí. Lo que no se ve en invierno no se puede tocar. La mata de bayas muestra una barra.

**Comprobado:** hasta 8 piedras de cada clase, con tres zooms, tocando en PC (semilla 2026) y en celular simulado (semilla 11): abrieron todas, sin errores. La obsidiana se puso a mano. Se miraron de cerca los bordes de roca, hierro y oro en primavera, y los de las plantas y la prensa en verano e invierno: calzan.

**Falta:**
- `node herramientas/revisar.mjs`, también con `--comparar`.
- Mirar el borde de la montaña y de la obsidiana, y las piedras con nieve y en celular. Las plantas, en otoño y de lejos.
- Ver si el girasol y el algodón **sembrados en un campo** muestran borde al elegirlos.
- `README.md`, `docs/ARTE.md`, sacar esto de acá y publicar.

### 2. Que los recursos se agoten

**Pidió:** "Las rocas y los recursos, minerales y frutas son recursos que se pueden agotar". Rama **`claude/recursos-que-se-agotan`**.

**Ojo:** esa rama tiene también una copia anterior de la selección del punto 1. Publicá primero el 1; después juntá `main` en esta y, si chocan, quedate con lo de `main` en `thingAt`, `oreCard`, `herbs.js`, `flowers.js` y `pick-rim.js`. De acá sirve lo que sigue.

**Qué pasa hoy:** las piedras sueltas y las vetas ya se gastan, pero cualquier casilla de colina o de montaña vuelve a dar piedra a los 4 días, para siempre. La fruta ya baja al juntarla y madura por estación (v300).

**Hecho en la rama:**
- `src/world/quarry.js` (nuevo): cada casilla de sierra da 4 cargas (8 de piedra) y no vuelve. Se pica desde el borde hacia adentro. `grid.quarry` lleva la cuenta y se guarda. Las colinas de pasto ya no dan piedra: solo lo que se ve como roca.
- `findResource` (`src/world/build.js`) y `gather` (`src/ai/jobs/villager-jobs.js`) usan eso. Si no se puede llegar a una piedra, prueban con otra. Si se acabó cerca, el pueblo lo cuenta una vez en su crónica y deja de buscar por un rato (`noneLeft`).
- El hueco de la cantera se pinta en el suelo (`quarry` y `quarryDig` en `src/render/diggings.js`), y la ficha de la sierra dice cuánto le queda.

**Falta:**
- Mirar de cerca el hueco de la cantera: la única captura cayó al lado de una veta de oro y no se entiende.
- Simular 10 días o más en las semillas 2026, 11 y 777 con unos 12 aldeanos. Se cortó en el día 3, sin nadie picando la sierra todavía. Hay que ver que alcance la piedra para casas, herrería y muralla, y que el aviso de "Se acabó" no moleste.
- Guardar y volver a abrir una partida con canteras, y abrir una de antes.
- El registro: `README.md`, `docs/ARQUITECTURA.md`, `docs/ARTE.md` y sacar esto de acá.

### 3. Los nidos de pato, lejos del agua

**Pidió:** "muy cerca del agua ese nido de patos", con una captura de un nido pegado a la orilla, que toca el agua.

**Por qué pasaba:** la pata solo miraba casillas pegadas al agua, incluso el lecho seco del lago (`nestSpot` en `src/world/critters.js`). Las de verdad anidan en tierra alta, en el pasto más tupido, a veces a más de 1,5 km del agua (Ducks Unlimited, North Dakota Game and Fish).

**Hecho, a medias, en la rama `claude/nidos-de-pato`** (sale de la v302; sin pull request, sin fusionar y sin número de versión):
- `src/world/duck-nest.js` (nuevo): la pata puntúa lugares a los que llega caminando, según reparo, suelo seco, pasto, cuánto van a caminar los patitos, los peligros que recuerda y su carácter. `backToWater` la lleva a ella y a los patitos al agua más cercana.
- Ajustados `critters.js`, el pensamiento en `ai/inner.js` y la ficha en `main.js`.

**Medido** en las semillas 2026, 11 y 777, 10 días, una corrida por isla, sin errores:

| | Rama | `main` |
|---|---|---|
| Nidos | 20, a 2,5-4,4 casillas del agua | 22, a 0,2-0,7 |
| Nidos mojados | 0 | 9 |
| Patitos nacidos | 68 | 74 |
| Nidos que llegaron a nacer | 12 de 20 | 16 de 22 |
| Nidos comidos por cazadores | 6 | 3 |
| Patitos en tierra al terminar | 9 de 51 | 11 de 58 |

No nacen patitos de más, y todo nido que desapareció tuvo su causa (zorro, víbora, cerdo o la muerte de la madre). Que se coman más nidos puede ser azar o que lejos del agua haya más peligro: son pocos casos.

**Falta:**
- Mirar capturas de cerca: nadie las miró.
- Seguir una nidada desde el nido hasta el agua.
- Decidir si `herramientas/nidos.cjs`, la prueba que se usó, queda o se borra: `node herramientas/nidos.cjs <carpeta> <semilla> <días> <prefijo de capturas>`. Dice cómo termina cada nido y cuántos patos hay por día. Tiene fija la ruta de Playwright y Chrome de la nube.
- `revisar.mjs`, traer `main`, versión, `README.md`, la frase del dueño en `REGLAS.md` y el pull request.

Los nidos ya puestos en una partida quedan donde están hasta que nacen.

## Preguntas abiertas para el dueño

- Tutorial corto para Steam: propuesto, sin respuesta.
- Logros y guardado en la nube de Steam, y pasar el repositorio a privado: propuestos, sin respuesta.
- El programa de Windows: falta que diga si abre bien y conserva los mundos.
- Marca registrada de "Wildmote": comprobarla antes de Steam.
- En Modo Dios un reino ya no gana pueblos nuevos, salvo que gane una guerra a un pueblo rebelde: los que pone el jugador son reinos aparte y las colonias están apagadas. Entonces casi no habrá rebeliones en mundos nuevos. ¿Quiere que un reino que crece mande gente a fundar otros pueblos? No está activado porque antes pidió que no aparezcan pueblos que él no puso. (v298, preguntado, sin respuesta)
- ¿Ya se ve bien el lugar de reunión, sin el cuadrado negro? (v296, sin respuesta)
- ¿Saca también el límite por estación al soltar ranas, insectos y golondrinas? (v284, sin respuesta)
- ¿Las mariposas y los demás bichos también se tienen que ahogar en el agua, como las moscas? (v292, sin respuesta)

## Ya decidido, no volver a preguntar

- Nombre: Wildmote. Ícono: la fogata.
- Peces, tiburones, ballena y tortuga marina se ven desde arriba al nadar; el cocodrilo también (v283).
- Reinos: cada grupo puesto lejos funda el suyo (v298); un reino puede tener varios pueblos, que se rebelan solos o porque los provoca el jugador (v267 a v277).

## Sin probar en aparatos de verdad

Todo se probó en la nube, sin placa de video, con pantallas simuladas. Nada de lo publicado el 25 dic se probó en un celular de verdad. Falta la palabra del dueño, que juega también en un iPhone:

- El bananero nuevo y la orilla sin árboles (v302): si ahora le gusta. Se miró en primavera en la semilla 2026; los campos se contaron 3 días en las semillas 2026, 11 y 777, sin ningún cultivo tapado.
- Frutales, algodón, medicinales y aceite (v300): si le gustan los dibujos y si hay pocas o muchas plantas. Se probó 18 días en las semillas 2026, 11 y 777 (población pareja con la versión anterior en la 2026) y una partida guardada antes. Los olivos silvestres se sumaron después de esa prueba, y se volvió a mirar solo el otoño (6 días). El aceite llega tarde: hacen falta 3 chozas, 6 de piedra y 6 aceitunas o semillas de girasol, y la prensa suele levantarse entrado el primer otoño o más tarde. No se miró un segundo año entero ni cómo anda en un celular de verdad.
- El tramado negro de las construcciones (v296): que en el navegador del dueño ya no aparezca. Se reprodujo igual que en su captura imitando el ruido de privacidad (un punto cada tanto cambiado en 1), no con su navegador. Uno que devuelva colores totalmente al azar al leer un lienzo seguiría viéndose mal.
- Las moscas en el agua (v292): si le gusta cómo patalean y cuántas se salvan. Las capturas de cerca son de moscas puestas a propósito sobre el lago; solas caen pocas, porque la mayoría vuela cerca de la orilla. Las mariposas y otros bichos todavía no se ahogan así.
- Pichones adentro del nido (v291): si ahora le gustan. Se miraron en nidos armados para la prueba, con los padres al lado.
- Sin textos sobre el mapa (v289): si extraña alguno. Los topetazos, empujones y caídas que ahora suenan no se escucharon, solo se comprobó que se piden.
- Nadie se acuesta en el agua (v288): se midió un día entero en las semillas 2026, 11 y 777 (antes, 8, 73 y 75 veces echados con el cuerpo mojado; ahora, 0 o 1, mientras se levantan). No se probó un lago que sube de noche con una manada dormida. Los que ya tenían el nido en la orilla lo conservan.
- Hormigueros chicos (v287): si ahora le gustan. En invierno no se miraron.
- La muralla de un solo contorno (v286): si ahora le gusta. Se probó con dos pueblos en las semillas 2026, 11 y 777, también arreglando murallas viejas. Levantarla lleva días: la gente enferma o sin techo tiene otras urgencias, y mientras tanto se ve a medio hacer. El cierre de la frontera cuando un pueblo se rebela se probó cambiándolo de reino a mano.
- Las ballenas hundidas (v297): vio la captura y le gustó; falta que las vea en el juego.
- Los peces y el tiburón hundidos (v295): si ahora sí parecen bajo el agua y si no se pierden de vista, sobre todo de lejos y de noche. Se miraron en escenas armadas, de día y de noche.
- El salto de los peces (v294): si ahora le gusta. Se miraron las cinco especies cuadro por cuadro, puestas a saltar a propósito.
- La altura (v290, redibujada en la v293): si ahora se entiende qué es pared y qué es cuesta, si hay pocas o muchas y si le gusta que solo la cabra trepe. En 10 días en las semillas 2026, 11 y 777 no se perdió ninguna especie y nadie quedó encerrado; cada tanto alguno cruza un filo como salida de emergencia (`grid.eth.paredonCruzado`). Algún animal chico todavía puede pisar el borde de un paredón. El cono del volcán sigue sin pisarse, como antes. Mientras se pinta terreno, las cuestas se recalculan dos veces por segundo (unos 0,1 s en la nube cada vez): falta sentirlo en el celular.
- Cómo se ven quemarse (v284): si le gusta el tamaño de las llamas y que el que se salva quede chamuscado un día y medio. Las llamas de un animal no dan luz de noche.
- Soltar donde quieras (v284): si le parece bien cuánto aguantan en la lava (en un charco ancho mueren todos los que caminan; de un hilo angosto pueden salir quemados). Se probó cada opción de Vida en lava, mar adentro, orilla, lago, cumbre y cono, y 3 días en las semillas 2026, 11 y 777. Siguen sin poder soltarse por la estación: insectos y ranas en invierno, golondrinas en otoño e invierno. Falta que diga si también quiere eso.
- El cocodrilo desde arriba, otra vez (v283): si así gira y nada bien, con las patas más pegadas. Desde la v299 va a la deriva sin parar.
- La lava quema a todos (v281): si le parece bien cuánto aguantan. Se probó poniendo cada especie en la punta, al lado y adentro de la lava, y un día de juego en las semillas 2026, 11 y 777; falta verlo en erupciones que salgan solas en una partida larga. Con incendios quedan las cuentas viejas de `fire-life.js`: los monos arriba de un árbol y las casillas con casas se tratan distinto que con la lava.
- Velocidad del juego y de los shaders, de cerca, de lejos y a x10 (v221, v227).
- El menú bajo y el buscador con el teclado del teléfono abierto (v226, v228).
- El volcán, la lava y las oseras en el celular (v225, v229, v232).
- El agua nueva (v236): si le gusta y si anda fluida. En la nube, sin placa de video, una pantalla de PC cuesta algo más que antes; en tamaño celular, casi igual.
- Comer pegado a la comida (v245): si así se ve bien. En la nube se midió la distancia de cada bocado en tres islas y se miró de cerca a casi todas las especies; las aves llevando comida al nido, el jaguar comiendo y las crías mamando se comprobaron en los datos o en el código, no en una captura.
- El trigo que nace del suelo (v250): si le gusta. Con 260 casillas a la vista, el dibujo con placa cuesta lo mismo que antes; sin placa, unos 6 ms más por cuadro en la nube. Falta el celular.
- Todo sale del suelo (v259): si le gustan las madrigueras y los caminos (los hormigueros se rehicieron en la v287). La osera vieja, el camino de piedra y la obsidiana se miraron en escenas armadas.
- Nubes, algas, fuego, banderas e íconos (v265): si le gustan. El incendio, el castillo y los lagos llenos de algas se miraron en escenas armadas.
- La ola en la cueva del cangrejo (v276): si le gusta.
- Nidos de aves, íconos chicos y roca limpia (v270 a v272): si le gustan. Los pichones se corrigieron en la v291.
- Minerales en la roca (v262): los de la v259 no le gustaron ("siguen sin verse bien integrados"). Falta su palabra sobre los nuevos. Los nidos de pasto sí le gustaron; el nido feo era el de las aves (v271).
- Defender la comida (v255): si la espera, las amenazas y las peleas le parecen naturales, o quiere más o menos peleas. Todos los encuentros salen solos en las simulaciones; las capturas de cerca son de encuentros armados a propósito.
- Logros (v280): si le gustan la lista, los nombres y las medallas; los eligió la IA, él solo pidió "agregar logros". Falta ver ganarse solos, en una partida larga: 60 habitantes, muralla de piedra terminada, corona que pasa a quien hereda y nieto (se comprobaron armando la situación a mano). El de 3 pueblos no se comprobó de ninguna forma. En 24 a 32 días de juego se ganaron solos unos 17. Si alguno sale muy pronto o nunca, se ajusta el número en `LIST` de `src/core/achievements.js`.
- Los logros se guardan en cada aparato: no pasan solos del celular a la PC ni van en "Descargar una copia".
- El ícono nuevo (v269): verlo en un iPhone de verdad. El atajo viejo no cambia solo, hay que agregarlo de nuevo. El nombre nuevo, Wildmote (v273): antes de Steam hay que buscar si es marca registrada; solo se miró que no hubiera otro juego en la web.
- Castillos en tierra firme (v268): en una partida vieja el castillo mojado se corre al claro más cercano y se mudan las casas que estorban; si no hay lugar a 20 casillas, se queda.
- Las rebeliones (v277): si pasan muy seguido o muy poco, y si las guerras le parecen justas. La rebelión sola se probó con un rey tirano y un pueblo que vivía mal a propósito (tardó unos 5 días); falta ver cuántas salen solas en una partida de años y con tres pueblos o más.
- La ropa del reino (v301): si le gusta. Se miró con 22 reinos en un mapa grande (3 grupos contra 22: simular cuesta cerca de 50 % más en la nube); falta el celular y una partida larga.
- Un reino por grupo (v298): si le gusta. Se probó con tres grupos en las semillas 2026, 11 y 777 durante 10 días, y abriendo una partida de la v295. Falta ver guerras y alianzas entre reinos grandes en una partida larga.
- El reino, la corona, la vincha y la línea entre pueblos (v267): si le gustan. Se probó con dos pueblos; falta mirar tres o más, y una partida de varios años con herencias.
- El pueblo planeado y la frontera nuevos (v261): si le gustan (la muralla se rehízo en la v286). Un pueblo de una partida vieja conserva sus casas donde están; lo ordenado es lo que se construye desde ahora. Falta sentir en el celular si se nota cuando la frontera cambia. En 14 días de juego la semilla 777 cerró la empalizada, la 11 hizo dos tercios y en la 2026 un incendio la frenó; cerrada la empalizada, en la 777 desarmaron la vieja y empezaron a pasarla a piedra. Con mucha gente enferma o sin techo la muralla casi no avanza: es a propósito.
- Nada sobre la montaña (v256): el campamento o castillo de una partida vieja que ya estaba sobre roca se queda donde está; todo lo demás se muda.
- Los campos integrados al suelo (v244): si le gustan. Arar una casilla repinta un pedacito (unos 5 ms en la nube); falta sentirlo en el celular.
- Las cuevas y el volcán integrados a la montaña (v241): si ahora sí le gustan.
- El suelo, la arena y las montañas nuevos (v239): si le gustan y si el celular los arma rápido al abrir un mundo (en la nube, medio segundo).
- Los árboles y las plantas nuevos (v243): si le gustan, y si está de acuerdo con que ya no haya árboles naranjas en primavera y verano.
- La cueva del cangrejo (v264): la anterior la marcó el dueño como "pixel cuadrado". Falta que diga si esta le gusta.
- Las tortugas (v263): si le gustan. La marina se dibujó nadando desde arriba para que haga juego con los peces; el dueño pidió actualizarlas, no dijo cómo.
- Los peces, el tiburón (v258) y la ballena (v260) desde arriba: si le gustan. La ballena fue idea nuestra, no la pidió: si no le gusta, `ABOVE` en `false` en `render/whale.js` la vuelve de costado.
- Los animales nuevos (de tierra v246; aves, agua e insectos v247): si le gustan.
- Los aldeanos y el espantapájaros nuevos (v248): si le gustan. El fardo, el pasto y la caza se miraron en una lámina, no en pleno viaje.
- Las construcciones nuevas (v252): si le gustan, con la nieve en los techos. La nieve, los planos de obra, los barcos y el memorial se miraron en escenas armadas, no en una partida larga.
- El aspecto de los shaders o los quiere más fuertes o más suaves.

- Los sprites en la placa de video (v240): en la nube no hay placa. Se comprobó que la imagen es la misma y que el procesador trabaja mucho menos; falta ver los cuadros por segundo en el iPhone y en una PC, de cerca, de lejos y con muchos animales.
- **El sonido (v242): nadie lo escuchó todavía.** Se midió (volumen, afinación, que no sature) y se comparó la forma de algunas voces con grabaciones reales, pero quien lo hizo no puede oír. Falta que el dueño diga qué voces no convencen, si algo tapa a lo demás y cómo suena en un iPhone.
- El programa de Windows (v237): se probó el mismo código en Linux; el `.exe` nunca se abrió en una Windows de verdad. Mirar que abra, la pantalla completa, la velocidad y que las partidas queden.

## Falta hacer

- **Publicar en Steam** (meta del dueño, 2026-12-24). Hecho: el programa de Windows (v237) y los sprites en la placa de video (v240). Los logros están en el juego desde la v280; falta cargarlos en Steam (mismos `id`) y avisarle cuando se gana uno. Propuesto, sin respuesta: tutorial y guardado en la nube de Steam (la carpeta `partidas` ya está lista para eso). Lo que se paga, la cuenta de Steam y pasar el repositorio a privado los decide él. El `.exe` no está firmado: fuera de Steam, Windows muestra un aviso la primera vez.
- **Hachas y picos:** el aldeano todavía los toma del almacén sin caminar hasta ahí (`src/ai/jobs/villager-jobs.js`). La azada y la lanza sí se van a buscar.
- **Zorros:** que la madre mude a los cachorros en la boca cuando le molestan la madriguera (idea, no pedido).

## Para revisar

- **Cuerpos que no se enciman (v254).** Entre grandes y aldeanos está hecho. Las criaturas chicas (patos, jaguares, tortugas) cuentan como algo que se rodea, pero entre ellas solo las acomoda el dibujo cuando están quietas. Varios lobos comiendo del mismo cuerpo todavía se tapan un poco.
- **Colisiones (v251).** En las semillas 2026, 11 y 777, el tiempo que alguien pasa encima de un objeto bajó del 5 o 6 % a menos del 0,4 %; lo que queda es casi todo la tortuga que duerme debajo de su mata, a propósito. Quien queda trabado cruza el objeto como salida de emergencia: si se ve seguido en una especie, hay que corregir su destino.
- **Osos y cuevas (v235).** Cada oso elige cueva o cavar, y puede pelear por la misma (`src/world/bear-cave.js`). En las semillas 2026, 11 y 777, de un otoño al final del segundo invierno, no murió ningún oso: hubo de 0 a 4 desafíos por isla y solo en la 2026 llegaron a los golpes. Las muertes salieron solo en peleas provocadas, y más en invierno. Una madre con cría en la cueva: el macho la olió y se fue; la pelea contra ella no se vio nunca. Si al dueño le parecen pocas peleas, se ajusta con los umbrales de `nerve` en ese archivo.
- **Mínimo de 2 parejas.** La regla pide que ninguna especie se pierda. La v201 sacó los topes y la protección de las especies casi extintas. Algunas reciben animales de afuera cuando quedan pocos (`arrivals` en `src/world/critter-life.js`), pero en simulaciones de la v202 conejos y búhos quedaron en 2 o 3 en alguna isla. Falta medirlo en la versión actual y, si pasa, resolverlo sin fórmulas que cuenten animales.
- **Conejos, ratones y búhos** suben y bajan mucho de un año a otro según la isla. Con grupos de 2 a 10 animales pesa el azar: comparar tres semillas y las causas de muerte (`stats.deathsOf`), no un solo número.
- **Tortugas de tierra (v231).** Después de dos años quedan 12 en la semilla 2026 y 16 en la 11 (empiezan 6). La 777 se probó solo 24 días y falta mirar del tercer año en adelante, cuando las primeras crías ya se reproducen. Que el águila suelte una sobre las piedras se comprobó forzándolo: por su cuenta no pasó en dos años.
- **Orilla y cardumen (probado y no publicado).** Con la v299 aprobada se probó que los peces vean la orilla antes de llegar, se separen y copien el rumbo del vecino. Casi no se notaba (encimados: de 8 % a 7 % del tiempo) y doblaban un 40 % más seguido, así que no se subió. Solo si el dueño lo pide.
- **Ballena muerta.** En la v202 casi nadie la comía. Después se sumó que los tiburones coman por turnos (v217) y que los muertos tengan su dibujo (v219). Falta comprobar en una simulación larga que alimente de verdad a los carroñeros.
- **Krill.** Desde la v206 cada punto es un krill con su vida que además vale por miles iguales a él. El dueño había rechazado las "nubes de kilos"; no volver a eso.

## Ideas grandes sin empezar

Ninguna está pedida; sirven para proponer si el dueño pregunta qué sigue:

- Que los pueblos que pone el jugador usen el comercio, la diplomacia y las colonias que ya están programados (hoy se hacen con pueblos vecinos, apagados en Modo Dios).
