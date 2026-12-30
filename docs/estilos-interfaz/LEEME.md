# Estilos de interfaz para que elija Anibal (sin publicar)

La madera (v716) no lo termina de convencer. Hay cuatro estilos con el mismo orden de pantalla: 1. `noche` (oscuro con borde dorado), 2. `pergamino`, 3. `piedra`, 4. `azul` (de juego clásico). Láminas: `estilos-computadora.jpg` y `estilos-celular.jpg`, con la madera primero.

- Cada `.css` se pone encima del estilo de `index.html` (cambia las variables de `:root` y los colores escritos a mano). `gen.py` los genera.
- `shot.cjs` saca las capturas (`N=pc` o `N=cel`); tiene rutas de la máquina donde se hizo: `R` es el juego y `D` la carpeta de los `.css`. `PIN` son los colores de los carteles del mapa (borde, marco, fondo, letra), sobre la rama `claude/iconos-de-los-carteles`: en `drawPins` hay que cambiar `DARK`, `PLANK`, `INSIDE` y el color de la letra.
- Falta, con el que elija: pasarlo a `index.html` y borrar la madera, repasar menú principal, mundo nuevo, logros, opciones, pausa, árbol genealógico, hojas de la tarjeta y fichas de pueblos (solo se miraron el mapa, la tarjeta del alce y el menú Vida), y el celular acostado.
