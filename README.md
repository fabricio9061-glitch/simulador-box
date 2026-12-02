# SimuladorBox

Juego de simulación de mundo 2D en el navegador.

## Estado actual: generador de terreno

Abre `index.html` en el navegador (no necesita instalación).

- Genera islas pixeladas a partir de una **semilla** (misma semilla, mismo mundo).
- Biomas según altura y humedad: océano profundo, océano, aguas bajas, playa, sabana, pradera, bosque, colinas, montaña y nieve.
- Controles: nivel del mar, forma (isla, islas, archipiélago) y tamaño del mapa.
- Herramientas para pintar: levantar tierra, hundir, bosque (más humedad) y sequía.
- Zoom con la rueda del ratón o los botones, y arrastre con la herramienta Mover.

## Cómo funciona

Ruido de valor con semilla y fBm (varias capas de ruido sumadas) para la altura, con una caída hacia los bordes para que el mapa quede rodeado de mar. Un segundo mapa de ruido da la humedad. Cada casilla se dibuja como un bloque de 6×6 píxeles con sombreado de relieve.
