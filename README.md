# SimuladorBox

Juego de simulación de mundo 2D en el navegador.

## Estado actual: terreno + vacas y lobos

El juego usa módulos de JavaScript, así que hay que abrirlo desde un servidor local (abrir el archivo con doble clic no carga los módulos):

```
python3 -m http.server 8000
# luego abre http://localhost:8000
```

O con Node: `npx serve`.

- Genera islas pixeladas a partir de una **semilla** (misma semilla, mismo mundo).
- Biomas según altura y humedad: océano profundo, océano, aguas bajas, playa, sabana, pradera, bosque, colinas, montaña y nieve.
- Controles: nivel del mar, forma (isla, islas, archipiélago) y tamaño del mapa.
- Herramientas para pintar: levantar tierra, hundir, bosque (más humedad) y sequía.
- Zoom con la rueda del ratón o los botones, y arrastre con la herramienta Mover.
- Reloj de juego con día y noche (1 día = 4 minutos a x1) y velocidades Pausa, x1, x3, x10.
- Atajos: Espacio pausa, 1/2/3 cambian la velocidad, F centra el mapa, Esc deselecciona.
- Animales (fase 2): vacas y lobos con hambre, energía, salud, edad y genes (velocidad, resistencia, tamaño, color).
  - Vacas: pastan (el pasto se agota y vuelve a crecer en 3 días), duermen de noche y huyen de los lobos.
  - Lobos: duermen de día, rastrean y persiguen vacas, las atacan y comen el cadáver.
  - Caminos con A* (8 direcciones, sin cruzar agua ni nieve, más lentos en bosque y montaña).
  - Clic con Mover sobre un animal para ver su estado; herramientas Vaca y Lobo para añadir más.
  - Aún no se reproducen (fase 3), así que con el tiempo los lobos terminan con las vacas.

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
src/ui/tools.js            barra de herramientas, leyenda y velocidad
src/core/heap.js           cola de prioridad para A*
src/world/grid.js          costo de paso por bioma y pasto por casilla
src/data/species.js        valores base de vaca y lobo
src/entities/spawn.js      crea un animal con sus componentes
src/ai/pathfinding.js      A*
src/ai/senses.js           qué ve cada animal (depredadores, presas, cadáveres)
src/ai/utility.js          elige la tarea por puntaje
src/ai/jobs/animal-jobs.js tareas: pasear, dormir, huir, pastar, cazar
src/systems/               necesidades, edad, pasto, IA, movimiento, muerte
src/render/entity-render.js  sprites de los animales
```

La simulación (`core`, `world`) no toca el canvas; solo `render` y `main.js` dibujan. El diseño completo del sistema de vida está en el documento de diseño del proyecto.

## Cómo funciona

Ruido de valor con semilla y fBm (varias capas de ruido sumadas) para la altura, con una caída hacia los bordes para que el mapa quede rodeado de mar. Un segundo mapa de ruido da la humedad. Cada casilla se dibuja como un bloque de 6×6 píxeles con sombreado de relieve.
