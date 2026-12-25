# Qué se está haciendo y qué falta

Última revisión: 2026-12-25, con la v331 en `main`. Se actualiza con cada versión (ver [AGENTS.md](../AGENTS.md)). Si algo de acá ya aparece en el README, está hecho: borralo.

## Pedidos del dueño sin hacer

**Empezá por acá, en este orden** (25 dic 2026, con la v331 en `main`). Cada uno es una versión: hacelo, probalo, publicalo sin preguntar y borralo de esta lista.

**Para arrancar en una cuenta nueva**, con el repositorio `fabricio9061-glitch/simulador-box` conectado, el dueño pega esto:

> Seguí con este proyecto. Leé AGENTS.md y docs/ (REGLAS, ARTE, PENDIENTES, ARQUITECTURA) y hacé lo que está en "Pedidos del dueño sin hacer", en orden. Publicá cada versión terminada sin preguntarme.

El juego publicado está en https://fabricio9061-glitch.github.io/simulador-box/.

- **Que los aldeanos construyan minas y extraigan carbón** (25 dic: "que los aldeanos construyan minas y extraigan carbon"). Está terminado en la rama `claude/mina-de-carbon`, **sin publicar**, con `main` hasta la v331 y numerado v332.
  - **Hecho:** vetas de carbón en las laderas, la mina (abrirla, trabajarla, agotarse), la ficha al tocarla, el carbón en la herrería y en el fogón de invierno, y los documentos. Cómo está armado: "Las minas de carbón" en `ARQUITECTURA.md` de la rama.
  - **Falta:** 1) traer `main`; si el número 332 ya se usó, tomar el siguiente en `VERSION`, en todos los `?v=` y donde los documentos de la rama dicen v332. 2) correr `node herramientas/revisar.mjs`, también con `--celular`. 3) publicar, mandarle al dueño una captura y borrar esta entrada.
  - **Probado y sin probar:** en la línea "Minas de carbón (v332)" de este archivo, en la rama. Las partidas largas se hicieron con `main` hasta la v327 (semilla 11) y la v329 (2026 y 777); con la v331 solo pruebas cortas.
- **Que la tierra radiactiva tenga vida propia y deje secuelas, y poder pintarla desde Terreno.** Está terminada y probada en la rama `claude/tierra-radiactiva-viva` (**sin publicar**). Es lo más corto de esta lista: falta traer `main`, ponerle número y publicarla.
  - **El pedido** (25 dic): a la propuesta de darle vida propia y secuelas en los animales, "Si como chernobyl"; "recuerda agregar el bioma en terreno"; "Busca información en google sobre como la radiación afecta el ambiente como en chernobyl".
  - **Hecho en la rama:** la ficha «Radiactiva» en Terreno (lo pintado no sana solo; se limpia pintando otro bioma encima); con los días crecen hongo negro, setas, hojarasca, ajenjo, abedules ralos y pinos sin punta, y los troncos secos casi no se pudren; el animal que estuvo muy enfermo pierde pelo, ve menos y puede quedar sin cría; las crías pueden nacer con manchas blancas, oscuras, chicas y débiles o blancas, y se hereda. También corrige una mancha de color en el fondo de los cráteres y las ramas con nieve en primavera, que ya están en el juego publicado. README, REGLAS, ARTE, ARQUITECTURA y PENDIENTES ya están escritos en la rama.
  - **Falta:** 1) traer `main`. La rama se numeró v331 y ese número ya lo usó otra versión: tomá el siguiente libre y cambialo en `VERSION`, en todos los `?v=` y donde los documentos de la rama dicen v331. Los choques van a ser casi todos por el `?v=`: igualalos en las tres versiones de cada archivo antes de juntar. 2) correr `node herramientas/revisar.mjs`, también con `--celular`. 3) publicar, mandarle al dueño una captura y borrar esta entrada.
  - **Probado, con `main` hasta la v330:** `revisar.mjs` en PC y celular, sin errores; 3 días en las semillas 2026, 11 y 777 con la tierra envejecida a mano, con crías marcadas que nacieron solas; pintar en PC y celular, y limpiar en PC; guardar y cargar, y una partida sin los datos nuevos; que sane; y un pueblo que se muda. **Sin probar:** una partida larga, varias generaciones, el otoño y el invierno, y un aparato de verdad.
  - **Lo que se averiguó de Chernóbil:** los pinos murieron enseguida y quedaron color óxido, y el abedul aguanta más ([bosques](https://en.wikipedia.org/wiki/Nuclear_fallout_effects_on_an_ecosystem)); los que rebrotan pierden la punta y quedan bajos y tupidos ([pinos](https://journals.nubip.edu.ua/index.php/Biologiya/article/view/11703)); hojas y troncos casi no se pudren ([Smithsonian](https://www.smithsonianmag.com/science-nature/forests-around-chernobyl-arent-decaying-properly-180950075/)); hay menos abejorros, mariposas y arañas ([insectos](https://pmc.ncbi.nlm.nih.gov/articles/PMC2679916)); las golondrinas tienen manchas blancas y sobreviven menos ([golondrinas](https://pmc.ncbi.nlm.nih.gov/articles/PMC1994720)); hay hongo negro y ranas más oscuras, y volvieron lobos, jabalíes y caballos porque no hay gente ([PopSci](https://www.popsci.com/environment/40-years-on-from-the-disaster-why-there-are-foxes-bears-and-bison-again-around-chernobyl/)). Los hongos que brillan no salen de ahí: no van.
- **Que las guerras entre reinos no se junten ni vacíen los pueblos.** Está a medias en la rama `claude/menos-guerras` (sale de la v331, sin número de versión y **sin publicar**): seguí desde ahí.
  - **Por qué:** el dueño pidió comprobar en partidas largas que los reinos compiten bien por los recursos. Compiten, pero se pasan. Medido con cuatro reinos de 12 personas, a unas 30 casillas, en las semillas 2026, 11 y 777 (código de la v323, de 16 a 22 días): hasta tres guerras a la vez en la 2026 y la gente bajó de 48 a 34 o 36 en la 2026 y la 777, y a 44 en la 11. En la 777, 16 muertes fueron por la guerra. Casi todos los reyes viven pendientes del oro y una reina fue a la guerra por eso.
  - **Hecho en la rama** (`src/world/diplomacy.js` y `src/world/royal-needs.js`): un reino en guerra no empieza otra; las bajas apuran la paz, que con más de un 20 % de la gente perdida puede firmarse al día en vez de a los tres; y por oro casi nadie va a la guerra, salvo un tirano.
  - **Falta:** medirlo. La prueba con la v331 (que ya trae la disputa por la fauna, v330) se cortó en los días 8 a 10 y no alcanza para decir si mejora. En la 777, el pueblo de Valdoro bajó de 12 a 3 personas en los días 6 a 8 con el cambio y también sin él: **lo hecho no frena una primera guerra tan dura**. Mirá por qué mueren tantos tan rápido y si conviene que los reyes esperen más para la primera guerra o que manden menos ataques. Después, las tres semillas hasta el día 18, comparadas con `main`, `revisar.mjs`, número de versión y publicar.
  - **Ya se vio andar solo:** robos, dueños que echan a intrusos que se van sin pelear (3 en la 777), campos y tierra que cambian de lado, guerras por oro y por comida, y el permiso para sacar oro en la tierra del vencido (2026, día 15). **No se vio:** que alguien use ese permiso, el mojón en invierno y en el celular, y el rendimiento con muchos pueblos.
  - **Ojo:** las partidas guardadas antes de la v331 pasaban hambre de más al abrirlas (el almacén no aceptaba nada). No compares con mediciones hechas así.

### Que los aldeanos despidan a sus muertos (rama `claude/despedir-a-los-muertos`)

**Lo que pidió** (25 dic, con la captura de un aldeano parado al lado de un cadáver sin reaccionar): "que hacen con los cadaveres los queman los entierran vio el cadaver y lo dejo ahi se lo comen los animales ? no sintio tristesa o algo asco miedo etc sentimientos humanos". El muerto era el rey y lo mató un rayo que tiró él: "queria probar si tenia una sprite special al morir quemado".

**Qué pasa hoy en `main`:** el cuerpo de una persona es carne (`Carcass`, `human: true`): se lo comen los carnívoros y los carroñeros o se pudre en 3 días. Ningún aldeano reacciona a verlo. El duelo (`Grief`, 3 días, en `world/family.js`) le cae a la familia en el acto, aunque no lo sepa. La lápida (`world/memorial.js`) aparece sola y solo si lo mató un lobo, un oso o un zorro.

**Hecho en la rama, sin probar** (un commit, sin número de versión): el aldeano que muere por un rayo se ve quemado (`'rayo'` en `BURNT` de `render/entity-render.js` y en `burntBody` de `world/sear.js`), y el charco de sangre sale solo si hubo herida (`bloody` de `render/dead.js`). Falta mirarlo con `__sb.god('bolt', x, y)` sobre un aldeano, de cerca y de lejos, y con uno muerto de viejo.

**Falta todo lo demás.** Tiene que salir de la mente de cada uno, no de una regla de la aldea:

1. **Sentir.** El que ve el cuerpo (o se entera charlando) siente pena, miedo o asco según quién era para él (familia, amigo, rival, rey), cómo murió, cuánto lleva ahí y su carácter (`mindOf`). La familia hace duelo cuando se entera, no antes. Se tiene que ver en el cuerpo (arrodillarse, taparse la cara, alejarse), en lo que piensa, en la ficha y en el estrés.
2. **Enterrar o quemar.** Alguien se decide, lo lleva y otros ayudan; cada uno se inclina por una cosa o la otra según lo que vio hacer y el caso (enfermedad, invierno, lluvia, madera en el almacén: la madera se gasta de verdad). Mientras lo llevan, ningún animal lo come. Si nadie se anima, sigue como hoy.
3. **La despedida.** Van los que lo querían, y les alivia el duelo. La del rey junta a todo el pueblo y deja una tumba distinta.
4. **El rayo.** Idea nuestra, no de él: a unos les da miedo y otros lo toman como una señal.

**Diseño pensado, sin escribir** (se puede cambiar): un archivo `world/farewell.js` (qué siente y qué quiere cada uno) y otro `ai/jobs/farewell-jobs.js` (reaccionar, llevar y enterrar, despedir), con el mismo esquema que `world/den-trouble.js` y `ai/jobs/fill-jobs.js`. Las ganas entran en `ai/utility.js`, los trabajos en `systems/ai.js` y los pensamientos en `ai/human-mind.js`. La tumba puede ser una `Structure` de tipo `memorial`, que ya esquivan los demás sistemas.

**Trampas que ya vi leyendo el código:**
- `deathSystem` le saca `Person` al muerto: hay que guardar antes en el `Carcass` su nombre, rango, pueblo, familia y quién lo quería. Por eso la ficha del cadáver no dice quién era y «extraña a…» muestra «?».
- La boca o el fuego terminan con el cuerpo (`meat <= 0` o `rotAt`): si desaparece sin entierro, la familia igual se tiene que enterar.
- Los que comen cadáveres se fijan cada uno por su lado (`carcassNear` en `ai/senses.js`, buitres, jaguar, cocodrilo, águila, cangrejo, moscas): protegerlo en un solo lugar no alcanza.
- `memorialSystem` recibe solo el pueblo principal; con varios reinos hay que usar el del muerto.
- Un cuerpo que alguien arrastra se mueve parejo con `car.pull` (ver `world/croc-haul.js`).

**Probar:** muerte de viejo, por un lobo y del rey por un rayo; que lo entierren y que lo quemen; de noche, lejos del pueblo y con un lobo encima del cuerpo; guardar y cargar en el medio; varios días en las semillas 2026, 11 y 777.

- **Peleas a golpes, cuchillo, cuerda y arco con flechas** (25 dic: "Entre aldeanos pueden pelear a golpes no necesitan armas tambien podriamos agregar mas objetos que se puedan hacer con los recursos que hay en el mundo como espadas cuchillos arcos etc"; aprobado con "Arranca"). **A medias en la rama `claude/peleas-y-objetos`**, con `main` hasta la v330 adentro. No está publicada.
  - **Reglas acordadas:** se pelean por enojo, celos, un robo o un reclamo. Casi siempre termina cuando uno afloja, con moretones y rencor, y los amigos los separan. El arma queda para la guerra o para el que perdió la cabeza. Cada objeto nuevo sirve para algo y sale de lo que ya hay. Los motivos salen de la mente de cada uno, y no hay textos flotantes.
  - **Hecho:** peleas (`src/world/brawl.js`, `src/ai/jobs/brawl-jobs.js`): discutir, pegarse, aflojar, separar, moretones en la cara, celos, robar comida con hambre. Cuchillo, cuerda (algodón, cuero o corteza), arco, flechas (piedra, hueso, obsidiana o madera) y red de pesca (`src/world/bow.js`, `src/ai/jobs/bow-jobs.js`, `src/render/arrows.js`, recetas en `src/world/workshops.js`). Con arco cazan, defienden el pueblo del lobo y le tiran a los patos; juntan plumas en la orilla y buscan las flechas erradas. Dibujos en `rig-human.js`; sonido del arco en `foley.js`.
  - **Visto andando:** antes de juntar con la v330, en casos preparados: discutir y pegarse, un amigo que los separa, matar un lobo a flechazos, cazar un pato. Después de juntar, en las semillas 2026, 11 y 777, con materiales y rencores puestos a mano: hacen arcos y flechas, discuten, se pelean y los separan, sin errores.
  - **Falta, en este orden:**
    1. Traer `main` y tomar el número siguiente (la rama dice 331, que ya está usado): `VERSION` y todos los `?v=331`, un solo número para todos los módulos.
    2. Correr 12 días normales en 2026, 11 y 777 (`node herramientas/pruebas-peleas/days.mjs semilla 12 14`). Antes del último ajuste casi no había peleas solas: por eso el roce entre caracteres que chocan pasó de 0,015 a 0,035 (`src/world/social.js`), y eso **no se probó**. Tiene que haber algunas peleas, no todos los días.
    3. En la semilla 11, una crisis de furia (`Breakdown`, `villager-jobs.js`) dejó a 9 de 14 con moretones. Mirar si es demasiado y si las crisis se contagian.
    4. Ver el robo de comida (nunca se lo vio pasar en la prueba `s3.mjs`), ir a buscar la flecha errada, la red, carnear con cuchillo y las piñas de un reclamo entre reinos (`Expel`).
    5. Probar lo que se tocó al juntar y no se corrió en su caso: cazar y tirarle a un pato en tierra de otro reino (`trackAbroad` en `HuntGame` y `ShootBird`). El sonido del arco tampoco se escuchó.
    6. Mirar de cerca el arco en la espalda, abrir una partida guardada vieja, `revisar.mjs`, capturas sin nada encimado, y el registro (README, REGLAS, ARTE, ARQUITECTURA). Sacar `herramientas/pruebas-peleas/` si no se quiere conservar (necesita Playwright).
  - **Para más adelante, en otra versión:** escudo (madera y cuero) y espada de hierro para los soldados; barro cocido de la orilla para vasijas que guardan más comida y para ladrillos.

## Preguntas abiertas para el dueño

- ¿Quiere camellos, escorpiones y lagartijas en el desierto? (25 dic, preguntado, sin respuesta)
- Tutorial corto para Steam: propuesto, sin respuesta.
- Logros y guardado en la nube de Steam, y pasar el repositorio a privado: propuestos, sin respuesta.
- El programa de Windows: falta que diga si abre bien y conserva los mundos.
- Marca registrada de "Wildmote": comprobarla antes de Steam.
- ¿Ya se ve bien el lugar de reunión, sin el cuadrado negro? (v296, sin respuesta)
- ¿Saca también el límite por estación al soltar ranas, insectos y golondrinas? (v284, sin respuesta)
- ¿Las mariposas y los demás bichos también se tienen que ahogar en el agua, como las moscas? (v292, sin respuesta)

## Ya decidido, no volver a preguntar

- Los aldeanos pueden irse por su cuenta a fundar otro pueblo, siempre, sin una opción para apagarlo (v311).
- Nombre: Wildmote. Ícono: la fogata.
- Peces, tiburones, ballena y tortuga marina se ven desde arriba al nadar; el cocodrilo también (v283).
- Reinos: cada grupo puesto lejos funda el suyo (v298); un reino puede tener varios pueblos, que se rebelan solos o porque los provoca el jugador (v267 a v277).

## Sin probar en aparatos de verdad

Todo se probó en la nube, sin placa de video, con pantallas simuladas. Nada de lo publicado el 25 dic se probó en un celular de verdad. Falta la palabra del dueño, que juega también en un iPhone:

- Los reinos se disputan la fauna (v330): si le gusta y si pasa mucho o poco. Preparando el caso en las semillas 777, 2026 y 11 se vio cazar, pescar y llevarse un animal en tierra ajena, que los vean, el reclamo y la pelea, ganada por uno y por otro. Sin preparar nada, en 4 días de la semilla 777 se pelearon y terminaron en guerra por los animales; en la 11 solo se dieron cuenta de que la caza cercana era del vecino, y en la 2026 no pasó nada. Falta ver al rey empezar una guerra por la comida, el permiso del que la gana y la pesca en barco frente a la costa de otro.
- Nada encimado (v328): si ya no ve nada mal. En las semillas 2026, 11 y 777, con pueblos de 2 a 4 días, no quedó nada encimado; una partida guardada de la v323 se acomodó al abrirla. No se mira la copa de un árbol sobre otro árbol, ni la gente y los animales (eso es `bodies-apart.js`). Falta un pueblo grande de muchos días, con murallas y castillo ganado jugando (el castillo se probó puesto a mano).
- Las barras de abajo iguales (v327): si le gusta el modelo de Vida, a todo el ancho, para todas. Se probó en PC y en celular simulado, parado y acostado.
- El almacén después de cargar (v331): con ese arreglo, un pueblo de una partida reabierta junta más comida que antes. Falta que el dueño diga si las suyas repuntan.
- El botón «Planos» (v326): si con eso alcanza. Se probó en PC y en celular simulado, parado y acostado, con planos puestos a mano.
- Bombas, meteoritos y tierra radiactiva (v325): si le gusta cómo se ven, su fuerza, cómo suenan (acá no se pueden escuchar) y cuánto dura la radiación. Se probó cada una en tierra, agua, roca y arena en las semillas 2026, 11 y 777, unos 4 días; un pueblo de 9 con bomba común y otro con la gigante (se mudaron los que quedaron); guardar y cargar, y el celular simulado. Falta una partida larga: ver un cráter y la radiación sanar solos día por día.
- Tapar madrigueras (v323): si le gusta y si pasa mucho o poco. En partidas normales de las semillas 2026, 11 y 777, entre los días 12 y 18, en la 2026 taparon solas dos o tres ratoneras y una osera; en la 11 y la 777 ninguna molestó lo suficiente. Con el daño puesto a mano se vio el zorro, los conejos, los ratones, la osera con el oso adentro y la pelea (el oso herido se fue y un aldeano salió lastimado), y guardar y cargar con una recién tapada. Falta ver que la madre pelee por sus crías, cazar al conejo que sale y el celular de verdad. Cuánto daño hace falta es `ENOUGH`, y cuántas ganas dan de ir, `CALL`, en `src/world/den-trouble.js`.
- Los reinos disputan campos y tierra (v321): si le gusta y si pasa mucho o poco. Se vio en la semilla 777, con dos pueblos a 34 casillas: los dos líderes se animaron solos a construir del otro lado. Con el caso preparado: los echaron y abandonaron la obra, otra casa se terminó y corrió la frontera, el campo sembrado cambió de dueño con su ofensa, y con hambre robaron trigo y los vieron. En 5 días de las semillas 2026 y 11 nadie quiso, porque se llevaban bien. Falta una partida de muchos días y ver una guerra que empiece por esto.
- Los reinos compiten por recursos (v319, rama `claude/project-thread-dxttud`, publicada): si le gusta y si hay pocos o muchos conflictos. Se vio, preparando el caso en la semilla 11: robo visto, reclamo y pelea; veta marcada con mojón; trato por hierro cumplido; pueblo nuevo fundado junto a la veta; guerra por hierro con saqueo; y guerra que termina en paz. Una partida guardada de la v318 abre bien. **Falta comprobar:** que el que gana la guerra quede con permiso para sacar en la tierra del vencido (`settleWars`, está escrito y nunca se vio pasar), que alguien se vaya cuando lo echan sin pelear, partidas de muchos días después de juntarlo con la v318 (antes se jugaron 8 a 10 días en 2026, 11 y 777; después, 2 días en 2026 y 777), el mojón en invierno y en el celular, y el rendimiento con muchos pueblos.
- El desierto (v312): si le gusta cómo se ve, su tamaño y si hay pocos o muchos cactus. Se compararon 14 a 24 días en siete semillas, con y sin desierto: quedan parecidas las poblaciones, salvo los conejos (78 contra 145 en total; hay menos pradera). En las dos versiones algún mundo pierde las gallinas o los búhos dentro del año. Un pueblo adentro se miró 3 días. Todavía no tiene animales propios (camello, escorpión, lagartija): los que hay entran y salen.
- Divinidad (v310): si le gustan los poderes, su fuerza y los dibujos, y si la mano es cómoda con el dedo. Se levantó cada especie y se la soltó en tierra, lago, mar y roca; se probó con ratón, en celular simulado, y 3 días con tornados y rayos en las semillas 2026, 11 y 777. No se escucharon los sonidos (el trueno, el viento del tornado y el grito del que levantan), solo se comprobó que se piden. El krill y las crías que van a cuestas no se agarran sueltos (la cría viene con su madre).
- El bioma de cerezos (v309): si le gusta el tamaño y la cantidad, y si quiere que el rosa dure más que la primavera. Se miró en las cuatro estaciones en la semilla 11, y se contaron 12 días con 6 aldeanos en las semillas 2026, 11 y 777, contra la versión anterior: gente y animales, parecidos. No se jugó un año entero con aldeanos.
- Los nenúfares (v308): si le gustan y si hay pocos o muchos. En 6 días de primavera en las semillas 2026, 11 y 777 las ranas pasaron entre 13 y 26 % del tiempo posadas y quedaron 22 en total (23 sin nenúfares). El otoño y el invierno se miraron adelantando el reloj, no jugando hasta ahí. No se miró un segundo año entero.
- La cantera y la piedra que se agota (v305): si le gusta cómo se ve y si la piedra dura lo justo. En 14 días con 12 aldeanos en las semillas 2026, 11 y 777 les alcanzó con las piedras sueltas y nadie tocó la sierra. Que la piquen se comprobó sacando las piedras sueltas y pidiendo un muro; falta verlo solo, en una partida larga.
- Tocar rocas, minerales, plantas nuevas y campos (v303): si ahora elige bien con el dedo. Se probó tocando en PC y en celular simulado, en primavera, otoño e invierno, en las semillas 2026, 11 y 777. Un animal, un bicho o un árbol que está justo encima gana el toque.
- Los nidos de pato en suelo seco (v304): si le gusta a qué distancia quedan. Se contaron 10 días en las semillas 2026, 11 y 777: nacieron 22, 25 y 27 patitos (antes, 32 y 23 en la 2026 y la 11) y todos llegaron al agua, casi siempre en menos de 2 minutos de juego a x1; alguna nidada tarda hasta 5, y antes también pasaba. Falta el segundo año.
- El bananero nuevo y la orilla sin árboles (v302): si ahora le gusta. Se miró en primavera en la semilla 2026; los campos se contaron 3 días en las semillas 2026, 11 y 777, sin ningún cultivo tapado.
- Frutales, algodón, medicinales y aceite (v300): si le gustan los dibujos y si hay pocas o muchas plantas. Se probó 18 días en las semillas 2026, 11 y 777 (población pareja con la versión anterior en la 2026) y una partida guardada antes. Los olivos silvestres se sumaron después de esa prueba, y se volvió a mirar solo el otoño (6 días). El aceite llega tarde: hacen falta 3 chozas, 6 de piedra y 6 aceitunas o semillas de girasol, y la prensa suele levantarse entrado el primer otoño o más tarde. No se miró un segundo año entero ni cómo anda en un celular de verdad.
- El tramado negro de las construcciones (v296): que en el navegador del dueño ya no aparezca. Se reprodujo igual que en su captura imitando el ruido de privacidad (un punto cada tanto cambiado en 1), no con su navegador. Uno que devuelva colores totalmente al azar al leer un lienzo seguiría viéndose mal.
- Las moscas en el agua (v292): si le gusta cómo patalean y cuántas se salvan. Las capturas de cerca son de moscas puestas a propósito sobre el lago; solas caen pocas, porque la mayoría vuela cerca de la orilla. Las mariposas y otros bichos todavía no se ahogan así.
- Pichones adentro del nido (v291): si ahora le gustan. Se miraron en nidos armados para la prueba, con los padres al lado.
- Sin textos sobre el mapa (v289): si extraña alguno. Los topetazos, empujones y caídas que ahora suenan no se escucharon, solo se comprobó que se piden.
- Nadie se acuesta en el agua (v288): se midió un día entero en las semillas 2026, 11 y 777 (antes, 8, 73 y 75 veces echados con el cuerpo mojado; ahora, 0 o 1, mientras se levantan). No se probó un lago que sube de noche con una manada dormida. Los que ya tenían el nido en la orilla lo conservan.
- Los pasos de las crías y especies chicas (v317): si se ven naturales. Medido a x1: lo que dibujan los pies coincide con lo que avanza el cuerpo en todas. Desde la v324 tampoco patinan a x3 ni a x10 (medido en pollito, ratón, conejo y vaca: 0 %). Falta que el dueño diga si le gusta el paso a saltitos. Los aldeanos (`rig-human.js`) tienen su propio tope y a x10 todavía pueden patinar: no se midió.
- El cocodrilo que arrastra su presa (v316): si le gusta la velocidad y cómo se ve. Con hambre a propósito, 4 días en las semillas 2026, 11 y 777: las 13 presas grandes terminaron en el agua (antes, las 12 que quedaron a la vista se quedaron en tierra). No se miró a una persona ni a un mono arrastrados, ni guardar la partida a mitad de camino.
- El oso hormiguero con su cría a cuestas (v315): si ahora le parece natural. Se miró caminando, escarbando, durmiendo y dando la vuelta, en una escena armada.
- Los que nadan a x10 (v314): si ya no saltan en su teléfono. Se midió cuadro por cuadro a x1, x3 y x10, y a x10 también con 20 y 30 cuadros por segundo, siempre en un navegador de escritorio.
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
- Animales dormidos (v320): si ahora le gustan. El animal medio borrado al lado de una piedra se arregló por lo que se leyó en el código, sin repetir la escena de su captura. No se miraron de cerca los dormidos de las especies chicas (`critters`).
- Girasoles (v322): si le gustan así. Vio la captura antes de publicarse. Se contaron al abrir partidas del día 12 y un día después en las semillas 2026, 11 y 777: 36 a 58, ninguno encimado con troncos, matas, piedras, casas ni entre sí. Falta mirar cuántos quedan después de un año entero.
- Nidos de búho, huevos, capullos y el pozo de la serpiente (v318): si le gustan. Las capturas son escenas armadas; la cría se contó 11 días en las semillas 2026, 11 y 777 (nacen y vuelan pichones de las cuatro aves, con tantas muertes de hambre como antes o menos).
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

- Que los pueblos que pone el jugador usen el comercio y la diplomacia que ya están programados (hoy se hacen con pueblos vecinos, apagados en Modo Dios).
