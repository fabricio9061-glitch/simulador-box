# Qué se está haciendo y qué falta

Última revisión: 2026-12-25, con la v282 en `main`. Se actualiza con cada versión (ver [AGENTS.md](../AGENTS.md)). Si algo de acá ya aparece en el README, está hecho: borralo.

## Pedidos del dueño sin hacer

**Empezá por acá, en este orden** (25 dic 2026, con la v280 en `main`). Cada uno es una versión: hacelo, probalo, publicalo sin preguntar y borralo de esta lista.

**Para arrancar en una cuenta nueva**, con el repositorio `fabricio9061-glitch/simulador-box` conectado, el dueño pega esto:

> Seguí con este proyecto. Leé AGENTS.md y docs/ (REGLAS, ARTE, PENDIENTES, ARQUITECTURA) y hacé lo que está en "Pedidos del dueño sin hacer", en orden. Publicá cada versión terminada sin preguntarme.

El juego publicado está en https://fabricio9061-glitch.github.io/simulador-box/.

1. **Cocodrilo en el agua: volver al visto desde arriba de la v276.** La v279 volvió al de costado porque había dicho que no le gustaba, pero después marcó la captura de abajo y escribió: "Esto me gusta más, deja los cocodrilos así". Vale lo último. El dibujo está entero en `git show a32c9d2` (la v276): `caimanAbove`, `limb` y `jaws` en `src/render/from-above.js`; `drawCaiman`, `crocWet` y `along` en `src/render/critters.js` (se llama con `t`); la presa en las fauces según `hx, hy` en `src/world/caimans.js`; y tocarlo a lo largo del cuerpo en `critterNear` de `src/world/critters.js`. Traer solo eso, sin pisar lo que cambió después. Corregir a la vez lo que se veía mal en su video: giraba en el lugar como una aguja, y las patas abiertas lo hacían parecer una lagartija: que gire solo si avanza, y patas más pegadas al cuerpo. En tierra sigue de costado.

   ![El cocodrilo que quiere: v276, desde arriba](img/cocodrilo-desde-arriba.jpg)
2. **Peces nadando más natural.** La v274 no alcanzó. En su video van duros, casi sin mover la cola, muy lentos, y las manchas titilan. Hace falta un coletazo que se note, envión y deslizamiento, curvas suaves y un dibujo más limpio. Mirarlo en secuencia, no en fotos sueltas.

   **A medias en la rama `claude/project-thread-1hedbv`**, sin publicar. Hecho: envión y deslizamiento, camino un poco curvo (`steer.js`), cola que remata el coletazo, manchas grandes y fijas (`from-above.js`) y más velocidad (`pond-life.js`). Falta: mirarlo cuadro por cuadro, varios días en las semillas 2026, 11 y 777 (nadar más rápido puede cambiar la caza), `revisar.mjs`, número de versión, README y `ARTE.md`.
3. **Muros.** Sobre la primera captura: "Acá hicieron un desastre con los muros". Sobre la segunda: "¿Por qué rodean una cueva con muros? No tiene sentido". Hay un recinto alrededor de una cueva, tramos sueltos y muros dobles. Tiene que quedar un solo contorno limpio que encierre casas, campos y corrales; la cueva queda afuera, o la roca sirve de muro.

   ![Muros enredados, tramos sueltos y dobles](img/muros-mal.jpg)

   ![Muralla que rodea una cueva](img/muros-cueva-mal.jpg)
4. **Hormigueros.** "No se sienten integrados con el suelo, además son más grandes que un árbol". En su captura uno llega casi hasta la copa del pino de al lado. Achicarlos mucho e integrarlos a la tierra (la v259 y la v262 no alcanzaron). Se dibujan en `src/render/diggings.js`.
5. **Zorro durmiendo sobre el agua** de un lago. Ningún animal de tierra tiene que acostarse en el agua: revisar todas las especies, y también la orilla.
6. **Pichones fuera del nido.** En la captura (arriba, el nido de águila), los polluelos se dibujan fuera. Tienen que quedar adentro, tapados en parte por el borde.

   ![Pichones dibujados fuera del nido](img/pichones-fuera-del-nido.jpg)
## Preguntas abiertas para el dueño

- Tutorial corto para Steam: propuesto, sin respuesta.
- Logros y guardado en la nube de Steam, y pasar el repositorio a privado: propuestos, sin respuesta.
- El programa de Windows: falta que diga si abre bien y conserva los mundos.
- Marca registrada de "Wildmote": comprobarla antes de Steam.

## Ya decidido, no volver a preguntar

- Nombre: Wildmote. Ícono: la fogata.
- Peces, tiburones, ballena y tortuga marina se ven desde arriba al nadar; el cocodrilo también (pedido 1).
- Reinos: una capital con rey, varios pueblos del mismo color, y rebeliones que provoca el jugador o salen solas (v267 a v277).

## Sin probar en aparatos de verdad

Todo se probó en la nube, sin placa de video, con pantallas simuladas. Falta la palabra del dueño, que juega también en un iPhone:

- Cómo se ven quemarse (v282): si le gusta el tamaño de las llamas y que el que se salva quede chamuscado un día y medio. Las llamas de un animal no dan luz de noche.
- Soltar donde quieras (v282): si le parece bien cuánto aguantan en la lava (en un charco ancho mueren todos los que caminan; de un hilo angosto pueden salir quemados). Se probó cada opción de Vida en lava, mar adentro, orilla, lago, cumbre y cono, y 3 días en las semillas 2026, 11 y 777. Siguen sin poder soltarse por la estación: insectos y ranas en invierno, golondrinas en otoño e invierno. Falta que diga si también quiere eso.
- La lava quema a todos (v281): si le parece bien cuánto aguantan. Se probó poniendo cada especie en la punta, al lado y adentro de la lava, y un día de juego en las semillas 2026, 11 y 777; falta verlo en erupciones que salgan solas en una partida larga. Con incendios quedan las cuentas viejas de `fire-life.js`: los monos arriba de un árbol y las casillas con casas se tratan distinto que con la lava.
- Velocidad del juego y de los shaders, de cerca, de lejos y a x10 (v221, v227).
- El menú bajo y el buscador con el teclado del teléfono abierto (v226, v228).
- El volcán, la lava y las oseras en el celular (v225, v229, v232).
- El agua nueva (v236): si le gusta y si anda fluida. En la nube, sin placa de video, una pantalla de PC cuesta algo más que antes; en tamaño celular, casi igual.
- Comer pegado a la comida (v245): si así se ve bien. En la nube se midió la distancia de cada bocado en tres islas y se miró de cerca a casi todas las especies; las aves llevando comida al nido, el jaguar comiendo y las crías mamando se comprobaron en los datos o en el código, no en una captura.
- El trigo que nace del suelo (v250): si le gusta. Con 260 casillas a la vista, el dibujo con placa cuesta lo mismo que antes; sin placa, unos 6 ms más por cuadro en la nube. Falta el celular.
- Todo sale del suelo (v259): si le gustan las madrigueras y los caminos (los hormigueros no: pedido 4). La osera vieja, el camino de piedra y la obsidiana se miraron en escenas armadas.
- Nubes, algas, fuego, banderas e íconos (v265): si le gustan. El incendio, el castillo y los lagos llenos de algas se miraron en escenas armadas.
- La ola en la cueva del cangrejo (v276): si le gusta.
- Nidos de aves, íconos chicos y roca limpia (v270 a v272): si le gustan. Los pichones quedan fuera del nido: ver el pedido 6.
- Minerales en la roca (v262): los de la v259 no le gustaron ("siguen sin verse bien integrados"). Falta su palabra sobre los nuevos. Los nidos de pasto sí le gustaron; el nido feo era el de las aves (v271).
- Defender la comida (v255): si la espera, las amenazas y las peleas le parecen naturales, o quiere más o menos peleas. Todos los encuentros salen solos en las simulaciones; las capturas de cerca son de encuentros armados a propósito.
- Logros (v280): si le gustan la lista, los nombres y las medallas; los eligió la IA, él solo pidió "agregar logros". Falta ver ganarse solos, en una partida larga: 60 habitantes, muralla de piedra terminada, corona que pasa a quien hereda y nieto (se comprobaron armando la situación a mano). El de 3 pueblos no se comprobó de ninguna forma. En 24 a 32 días de juego se ganaron solos unos 17. Si alguno sale muy pronto o nunca, se ajusta el número en `LIST` de `src/core/achievements.js`.
- Los logros se guardan en cada aparato: no pasan solos del celular a la PC ni van en "Descargar una copia".
- El ícono nuevo (v269): verlo en un iPhone de verdad. El atajo viejo no cambia solo, hay que agregarlo de nuevo. El nombre nuevo, Wildmote (v273): antes de Steam hay que buscar si es marca registrada; solo se miró que no hubiera otro juego en la web.
- Castillos en tierra firme (v268): en una partida vieja el castillo mojado se corre al claro más cercano y se mudan las casas que estorban; si no hay lugar a 20 casillas, se queda.
- Las rebeliones (v277): si pasan muy seguido o muy poco, y si las guerras le parecen justas. La rebelión sola se probó con un rey tirano y un pueblo que vivía mal a propósito (tardó unos 5 días); falta ver cuántas salen solas en una partida de años y con tres pueblos o más.
- El reino, la corona, la vincha y la línea entre pueblos (v267): si le gustan. Se probó con dos pueblos; falta mirar tres o más, y una partida de varios años con herencias.
- El pueblo planeado y la frontera nuevos (v261): si le gustan (la muralla no: pedido 3). Un pueblo de una partida vieja conserva sus casas donde están; lo ordenado es lo que se construye desde ahora. Falta sentir en el celular si se nota cuando la frontera cambia. En 14 días de juego la semilla 777 cerró la empalizada, la 11 hizo dos tercios y en la 2026 un incendio la frenó; cerrada la empalizada, en la 777 desarmaron la vieja y empezaron a pasarla a piedra. Con mucha gente enferma o sin techo la muralla casi no avanza: es a propósito.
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
- **Ballena muerta.** En la v202 casi nadie la comía. Después se sumó que los tiburones coman por turnos (v217) y que los muertos tengan su dibujo (v219). Falta comprobar en una simulación larga que alimente de verdad a los carroñeros.
- **Krill.** Desde la v206 cada punto es un krill con su vida que además vale por miles iguales a él. El dueño había rechazado las "nubes de kilos"; no volver a eso.

## Ideas grandes sin empezar

Ninguna está pedida; sirven para proponer si el dueño pregunta qué sigue:

- Que los pueblos que pone el jugador usen el comercio, la diplomacia y las colonias que ya están programados (hoy se hacen con pueblos vecinos, apagados en Modo Dios).
