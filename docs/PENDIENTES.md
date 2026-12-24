# Qué se está haciendo y qué falta

Última revisión: 2026-12-24, con la v235 en `main`. Se actualiza con cada versión (ver [AGENTS.md](../AGENTS.md)). Si algo de acá ya aparece en el README, está hecho: borralo.

## En marcha

| Qué | Qué pidió el dueño | Estado |
|---|---|---|
| Cuevas y oseras | Que cada oso decida si le conviene una cueva de piedra o cavar, y que puedan pelear por la misma cueva, quizás a muerte, buscando en internet cómo es de verdad. Cambia lo de la v225, que dejaba las cuevas solo para murciélagos | Decisión escrita; en curso las peleas. Falta probar varios inviernos |
| Tortugas de tierra | Agregarlas | Subidas en la v231. Falta simular el segundo año, para ver que no se llene ni desaparezcan |

## Sin probar en aparatos de verdad

Todo se probó en la nube, sin placa de video, con pantallas simuladas. Falta la palabra del dueño, que juega también en un iPhone:

- Velocidad del juego y de los shaders, de cerca, de lejos y a x10 (v221, v227).
- El menú bajo y el buscador con el teclado del teléfono abierto (v226, v228).
- El volcán, la lava y las oseras en el celular (v225, v229, v232).
- El agua nueva (v235): si le gusta y si anda fluida. En la nube, sin placa de video, una pantalla de PC cuesta algo más que antes; en tamaño celular, casi igual.
- El aspecto de los shaders o los quiere más fuertes o más suaves.

## Falta hacer

- **Actualizar todos los sprites** al nivel de la lava y el agua nuevas (pedido el 2026-12-24, después del agua).
- **Sonido y música.** Lo único que suena es un tono al crear un aldeano. El volumen ya está en Opciones.
- **Hachas y picos:** el aldeano todavía los toma del almacén sin caminar hasta ahí (`src/ai/jobs/villager-jobs.js`). La azada y la lanza sí se van a buscar.
- **Zorros:** que la madre mude a los cachorros en la boca cuando le molestan la madriguera (idea, no pedido).

## Para revisar

- **Mínimo de 2 parejas.** La regla pide que ninguna especie se pierda. La v201 sacó los topes y la protección de las especies casi extintas. Algunas reciben animales de afuera cuando quedan pocos (`arrivals` en `src/world/critter-life.js`), pero en simulaciones de la v202 conejos y búhos quedaron en 2 o 3 en alguna isla. Falta medirlo en la versión actual y, si pasa, resolverlo sin fórmulas que cuenten animales.
- **Conejos, ratones y búhos** suben y bajan mucho de un año a otro según la isla. Con grupos de 2 a 10 animales pesa el azar: comparar tres semillas y las causas de muerte (`stats.deathsOf`), no un solo número.
- **Ballena muerta.** En la v202 casi nadie la comía. Después se sumó que los tiburones coman por turnos (v217) y que los muertos tengan su dibujo (v219). Falta comprobar en una simulación larga que alimente de verdad a los carroñeros.
- **Krill.** Desde la v206 cada punto es un krill con su vida que además vale por miles iguales a él. El dueño había rechazado las "nubes de kilos"; no volver a eso.

## Ideas grandes sin empezar

Ninguna está pedida; sirven para proponer si el dueño pregunta qué sigue:

- Sonidos del ambiente según lugar, hora y clima.
- Que los pueblos que pone el jugador usen el comercio, la diplomacia y las colonias que ya están programados (hoy se hacen con pueblos vecinos, apagados en Modo Dios).
