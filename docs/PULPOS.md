# Pulpos: trabajo a medias

**Rama:** `claude/project-thread-mmdhzs`, salida de `main` en la v474. Nada de esto está publicado y **nada se probó dentro del juego**: solo se comprobó que los archivos no tienen errores de escritura. Al publicar, borrá este archivo y pasá lo que sirva a README, REGLAS, ARTE y ARQUITECTURA.

**Qué pidió el dueño (27 dic 2026):** entre los cazadores nuevos que se le ofrecieron contestó «Leones, Pulpos» (las hienas quedaron afuera). Los leones van en otro hilo, y el equilibrio general de especies, en otro. La idea del pulpo es que cace cangrejos, que hoy sobran, y almejas, que solo comía la nutria marina. Lo demás de acá abajo lo elegimos nosotros.

## Cómo son los de verdad (pulpo común)
- Solitario y territorial. Vive en un hueco o en una cueva que cava en la arena; tapa la entrada con piedras y conchas, y afuera se le juntan los restos de comida. Algunos la usan mucho tiempo, otros cambian a los pocos días.
- Más nocturno: sale al anochecer y vuelve al amanecer, con salidas cortas de día. Gatea de a tramos (quieto cerca de la mitad del tiempo), mete los brazos en los huecos y, apurado, nada para atrás a chorro.
- Come cangrejos y otros crustáceos (70%), almejas y otros bivalvos (17,5%) y caracoles (12,5%). Tironea, rompe o perfora la concha y usa veneno. Lleva la presa a la cueva. Se lo filmó saltando del agua a agarrar un cangrejo de la orilla. Aguanta un par de minutos afuera.
- Cambia de color para no ser visto y larga tinta. Hay canibalismo de los más chicos y al aparearse.
- El macho aparea a un brazo de distancia. La hembra cuelga miles de huevos en la cueva, los cuida y limpia sin comer, y muere poco después de que nacen. Las crías derivan semanas con la corriente. Vive 1 o 2 años.
- Lo cazan focas, delfines, tiburones, meros y morenas. Es de aguas templadas y cálidas, no polares.
- Fuentes: animaldiversity.org/accounts/Octopus_vulgaris · en.wikipedia.org/wiki/Common_octopus · core.ac.uk/download/270044259.pdf · doi 10.1007/s00227-009-1264-4 · doi 10.1007/s00227-023-04333-x

## Qué está hecho
- `src/world/octopus.js` (nuevo, borrador entero): decisiones, cueva con piedras y restos, caza de almejas y salto al cangrejo, camuflaje, tinta, peleas, pareja, huevos y crías que derivan, mudanza por hambre, llegada, soltarlo, ficha y pensamientos. Guarda en `critterState`: `octoDens`, `octoDenId`, `octoLarvae`, `octoIn`, `octoNews`. La tinta va en `grid.inks` y no se guarda.
- `src/world/sea-swim.js` (nuevo): `clear`, `swimTo` y `place`, que estaban adentro de `sea-otters.js`. La nutria marina ahora los importa de ahí; hay que comprobar que sigue igual.

## Qué falta
1. **Conectarlo.** Nadie importa todavía `octopus.js`.
   - `critters.js`: `initOctopus` con su propia marca `octoInit` (también en partidas viejas), `octopusStep`, `octopusDay`, `octopusScare` en `escaped()`, `octopusInfo`, el contador, `releaseOctopus`, y los pulpos en `poke` o `pull` dentro de `env.divers`, para que la almeja los sienta.
   - `critter-life.js`: los cinco nombres de arriba y `octoInit` en `keepCs`.
   - Tiburón (`critters.js`): sumarlo en `pick` (no si está en la cueva o con `c.cam`), en `SHARK_ODDS` y `SHARK_ATE`, y en la lista de los que llaman a `escaped()`.
   - Mero (`pond-life.js`): `pondTick` tiene que juntar los pulpos (llevan `L`), `len()` tiene que entenderlos, y el mero no lo sigue adentro de la cueva.
   - `foodweb.js`: nivel 3, come `crab`, `clam` y `octopus`; sumarlo a lo que comen `shark` y `mero`, y `pulpo: 'octopus'` en `CAUSE`.
   - `vitals.js`: `MODES` (descansa en den, still y brood), `AQUA`, `DRY` y `BURN`; `SLOW` cerca de 0,3 cuidando huevos y 0,6 de cría. Ideas para empezar, sin medir: `BURN` 0,001, `NEED` 0,3, `KG` 3.
   - `critter-mind.js`: `SENSES`, `SLEEP`, `EAT` y `LIFE` (cerca de 1,4 ± 0,5 años). `critter-brain.js`: el nombre de la gana `Den` en `WANTS`. `moving.js`: `WAIT_C`.
   - El resto de las tablas: buscá `seaotter` en `src/` y sumá `octopus` en cada una (diet, fight, inner, larder, learning, mind, reach, smell, temper, vitality, wants, wild-ethology, audio, chart, portrait, dead, tools, anywhere, balance, bodies-apart, feats, fire-life, lava-life, powers, remains, solid, tornado y `main.js`). `wreckOctoDens` se llama desde `wreckNests` (`bombs.js`).
2. **Dibujarlo**, en un `src/render/octopus-body.js` nuevo. Idea: visto desde arriba, ocho brazos que ondulan, abiertos al gatear y juntos atrás al nadar a chorro; color según el fondo, pálido asustado y rojo oscuro excitado; sin contorno bajo el agua (`wet` de `from-above.js`). En el fondo, junto a `drawShells`: la cueva, sus piedras, los restos y un punto por cada huevo de verdad. Aparte, la nube de tinta, el salto y el cuerpo en tierra.
3. **Cueva que se toca**, con «Quiénes viven» (`dwellers.js`, `nest-pick.js`, `NEST_CARD` en `main.js`).
4. **Sonido propio y logros** con su dibujo (`achievements.js`, `medals.js`). El borrador ya cuenta en `grid.eth`: `pulpoSalto`, `pulpoEscapa`, `pulpoJardin`, `pulpoNacen`, `pulpoInvisible`, `pulpoAgujero`, entre otros.
5. **Probar** las semillas 2026, 11 y 777 varios días: que coman, que no acaben con cangrejos ni almejas, que críen sin ser plaga, guardar y cargar, soltarlos en tierra, laguna y lava, y mirar de cerca de día, de noche y en celular.
6. **Publicar** con el número que siga en `main`.

**Trampa:** GitHub Pages guarda unos 10 minutos los módulos que se importan sin `?v=`. Un archivo nuevo no debe pedirles a esos módulos exportaciones nuevas; por eso `sea-swim.js` es un archivo aparte.
