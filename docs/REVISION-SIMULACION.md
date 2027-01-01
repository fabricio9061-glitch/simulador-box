# Arreglos de simulación para revisar con Claude

Rama `codex/arreglos-simulacion` sobre la v885 (`761d16f03`). El dueño pidió revisar los cambios antes de integrarlos. La rama conserva el número y las importaciones de la base para que el cambio de versión de cientos de módulos quede fuera de la comparación. Al preparar una publicación, revisar la versión vigente y seguir las instrucciones de caché de [AGENTS.md](../AGENTS.md). El formato de guardado sigue siendo 489.

## Cómo revisarlos por separado

Desde un clon con la rama disponible, `git show 872f24c95` abre el primer arreglo con su prueba. Cada fila identifica un commit que se puede revisar por separado.

| Commit | Caso que fallaba | Cambio y prueba |
| --- | --- | --- |
| `872f24c95` | El ciervo intentaba cruzar agua profunda y después pastaba frente al lobo. | En `animal-jobs.js` y `systems/ai.js`, la huida prueba un camino local con el presupuesto restante. Si el animal está encerrado, reevalúa tras cinco pasos. La prueba cubre campo abierto, río, orilla y una salida que se abre. |
| `814f05a5e` | Al abrir el mundo se perdían el clima, los avisos de peligro, el enojo y sabores ya conocidos. «Isla Yacaré» cambiaba de nombre. | `core/save.js` guarda el tiempo con sus vencimientos y separa la recarga de la limpieza al revivir. `critter-life.js` conserva sabores, olores y señales individuales. La sustitución de nombres regionales queda limitada a partidas antiguas. |
| `5f3b8593c` | Una madre conocía la salud de un hijo lejano. Un susurro fallido consumía la respuesta al rezo. | `prayers.js` usa la vista de `ai/mind.js` o un techo compartido. La muerte se reconoce por el aviso de `farewell.js`. Si vence el pedido sin noticias, la fe y la fama siguen igual. «Espantarlo» queda disponible si falla el intento. |
| `0e873b252` | Se juntaban huevos podridos. Una guardia completa del pez globo contaba como abandono. La ficha de ajolote mostraba un plazo erróneo y se anunciaban nacimientos sin crías. | `CollectEgg` comprueba estado y espacio al recoger. `fish-ways.js` y `pond-life.js` distinguen la guardia terminada del abandono. `main.js` y `egg-fate.js` usan el plazo de `axolotls.js`. La noticia cuenta los nacidos. |
| `139030daa` | La ampliación de una casa frenaba a otro pueblo. Una gavilla grande permitía duplicar provisiones al emigrar. | `housing.js` guarda la espera en cada pueblo. `Farm` revisa el rendimiento real antes de cortar. `settle-jobs.js` descarga también el algodón y descuenta solo lo recibido. `inventory.js` rechaza extracciones negativas. |

## Cómo repetir las pruebas

Desde la raíz del repositorio, con Node 24, las cinco pruebas en memoria se ejecutan juntas.

```sh
node --test herramientas/prueba-*-auditoria.mjs
```

Para las siguientes hace falta Playwright con Chromium. El último comando supone que hay otra copia de la v885 en la carpeta vecina `wild-v885`. Las partidas de prueba se crean en sesiones de navegador aisladas.

```sh
node herramientas/revisar.mjs --semilla 2026 --dias 2 --aldeanos 12 --zoom 5
FLORES=0 node herramientas/guardar-recuerdos.mjs 2026 1
node herramientas/partidas-viejas.mjs ../wild-v885 --semilla 2026 --dias 1 --aldeanos 12
```

## Qué se comprobó

- Pasaron las 16 pruebas de Node. En el caso preparado de seis huevos de globo, nacieron cuatro con guardia completa y uno con abandono. Es un ejemplo reproducible, no una tasa de supervivencia.
- En Chromium, la isla 2026 avanzó dos días con 12 aldeanos. Una partida de la v885 conservó las cantidades por especie al abrirse, avanzar medio día, guardarse y volver a abrirse.
- La comparación de recuerdos ahora pausa antes de entrar. Con cero pasos de diferencia, 166 entidades grandes y 373 chicas conservaron sus identificadores. Los campos de memoria comprobados coincidieron. Las tareas en curso, los caminos y las poses siguen recalculándose.
- Al volver a abrir «Isla Yacaré» siguieron el Sol fuerte, su vencimiento y los cuatro días de sequía. La ficha del ajolote mostró 99 % de incubación a los 1780 de 1800 pasos, tanto en escritorio como en pantalla de celular simulada (390 × 844).

## Alcance

Una partida anterior puede seguir jugándose. Los recuerdos y el clima que nunca se escribieron en su archivo no se pueden reconstruir. La información sobre enfermedad y recuperación depende de lo que percibe quien reza. Queda fuera un sistema nuevo de mensajeros de salud. La prueba de las gavillas fuerza la combinación de cosecha y viaje para verificar que cierren las cantidades. No mide su frecuencia en partidas normales.
