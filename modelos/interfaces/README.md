# Wildmote · Modelos de interfaz

**Solo para revisar.** Estos ejemplos viven en la rama `codex/modelos-interfaces`, dentro de `modelos/interfaces/`. Se pueden abrir con [index.html](index.html) en una copia local del repositorio. Para mirar desde GitHub, usá las capturas de esta página.

La base es la **v846**. Las fichas de Civilizaciones ya cambiaron en la v831. La v836 ajustó el alto del árbol según la familia con más generaciones del filtro. En este modelo importa el tamaño de la familia elegida.

## Dos alces

![Alce dormido y hembra que sigue un bramido](capturas/fauna.webp)

- **Comparar** junta los dos ejemplos cuando hay espacio. En vista individual, las flechas cambian de alce. El botón con el signo menos pliega la ficha. Al tocar el resumen vuelve a abrirse.
- Tocá un cuadrito para ver qué mide. La explicación usa el lugar de la actividad. El orden, los colores y el número de abajo se conservan. Los ocho temas abren una hoja con **Volver**.
- El globo y los estados comparten una columna. El alce tiene su propio espacio debajo de los controles. Si el texto crece, también crece la escena.

## Pueblos, oficios y reinos

![Las tres fichas de Civilizaciones juntas](capturas/civilizaciones.webp)

- **Pueblos** muestra la urgencia principal. Tocá el aviso para ver las demás necesidades o entrá directo a Oficios o Reino.
- **Oficios** pone a cada vecino con su tarea y lo que está haciendo. Tocá una persona y pasá de su ficha al árbol. La bandera cambia el pueblo.
- **Reinos** conserva los cuatro indicadores y la relación con el vecino. Debajo se leen el comerciante, el destino y la carga. Tocá un viaje para ver el detalle.

## Árbol genealógico

![Árbol con tres generaciones, Mía y sus padres resaltados](capturas/arbol.webp)

Buscá por nombre o pueblo, con o sin tilde. Elegí un retrato para seguir su ascendencia en dorado. Las parejas se unen en rosa y el borde punteado marca a quien viene de otra familia. Se puede acercar el árbol, arrastrarlo y volver a encuadrarlo con **Ajustar**.

![Familia de una generación con altura reducida](capturas/pareja.webp)

## Celular

El selector **Familias** ocupa el lugar del árbol mientras elegís. Al volver al árbol, los controles de zoom tienen su propio espacio. En horizontal, la barra de revisión pasa al costado.

![Alce, oficios y árbol en 375 por 667](capturas/celular.webp)

![Ficha en horizontal con escena e indicadores en paralelo](capturas/horizontal.webp)

<details><summary>Ver una ficha plegada sobre el mapa</summary>

![Ficha de pueblos plegada](capturas/plegada.webp)

</details>

## Para revisar con Claude

Abrí la rama por separado. El juego no importa nada de esta carpeta. Las rutas directas del modelo son `#fauna`, `#hembra`, `#pueblos`, `#oficios`, `#reinos` y `#arbol`. En PC, `#comparar` y `#civilizaciones` muestran las fichas juntas si entran.

| Tema | Modelo | Referencia del juego |
| --- | --- | --- |
| Escena, estados y necesidades | [fichas.js](fichas.js) y [estilo.css](estilo.css) | [card.js](../../src/ui/card.js), [card-scene.js](../../src/ui/card-scene.js) y `livingTiles` |
| Pueblos y comercio | [fichas.js](fichas.js) | [town-card.js](../../src/ui/town-card.js), [realm-card.js](../../src/ui/realm-card.js) |
| Búsqueda, selección y zoom | [arbol.js](arbol.js) | [kin-tree.js](../../src/ui/kin-tree.js), [lineage.js](../../src/world/lineage.js) |
| Navegación de prueba | [interfaz.js](interfaz.js) | La barra inferior sirve para recorrer estas vistas en la maqueta. |

Los valores de los dos alces parten de las capturas del dueño. Los relatos, parentescos, retratos y datos de los habitantes son ejemplos de [ejemplos.js](ejemplos.js). Se usaron dibujos, mapa y tipografías de Wildmote. El mapa es una captura fija y el seguimiento simula el encuadre. La maqueta no lee ni escribe partidas.

Si más adelante se aprueba alguna vista, conservá los datos, acciones, hojas y renderizado en vivo del juego. El árbol de ejemplo tiene posiciones preparadas a mano. En una integración usaría el trazado real y comprobaría también familias extensas, fallecidos, pueblos con muchos vecinos, textos traducidos y cambios de estado en movimiento.

## Repetir la prueba

Desde la raíz, Node permite crear una copia portátil de un solo archivo. El segundo comando usa Playwright para probar doce tamaños, un pensamiento largo, un nombre compuesto y cinco familias. Comprueba que los controles no se pisen y que no se necesite la red.

```sh
node modelos/interfaces/empaquetar.mjs Wildmote-modelos.html
node modelos/interfaces/verificar.mjs Wildmote-modelos.html
```

Las pruebas se hicieron en Chromium con tamaños simulados. Queda por comprobar en teléfonos físicos.
