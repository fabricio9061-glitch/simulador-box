# Wildmote: empezá por acá

(Hasta la v272 se llamó SimuladorBox. El repositorio, la dirección de la página y las claves de guardado conservan ese nombre a propósito.)

Este archivo es para la IA (o la persona) que siga el proyecto sin haber visto las conversaciones anteriores. Todo lo que hace falta saber está en este repositorio.

**Qué es:** un simulador de mundo 2D en el navegador, visto desde arriba y en pixel art propio. Islas generadas por semilla, un ecosistema completo y aldeanos que viven por su cuenta. Quien juega es un dios: cambia el terreno y suelta seres, y ellos hacen el resto. La meta del dueño es que sea **lo más parecido a la vida real** y que cada criatura piense por sí misma.

**Cómo está hecho:** JavaScript sin dependencias ni compilación (módulos ES, canvas 2D y una pasada de shaders WebGL2). Se publica solo con GitHub Pages desde `main`. Todo lo que se sube a este repositorio es público: no pongas claves ni datos personales.

## Qué leer

| Archivo | Para qué |
|---|---|
| [docs/REGLAS.md](docs/REGLAS.md) | Lo que pidió el dueño y no se rompe. **Leelo entero antes de tocar nada.** |
| [docs/ARTE.md](docs/ARTE.md) | Medidas, colores, luz, animación e interfaz. Leelo antes de dibujar. |
| [docs/PENDIENTES.md](docs/PENDIENTES.md) | **Empezá el trabajo por su primera sección, «Pedidos del dueño sin hacer», en orden.** También: qué falta probar y qué está sin decidir. |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Dónde está cada cosa en el código, y las trampas conocidas. |
| [docs/ECONOMIA.md](docs/ECONOMIA.md) | Cómo encaja la economía de los pueblos, por etapas. Leelo antes de tocar monedas, precios o comercio. |
| [docs/IDIOMAS.md](docs/IDIOMAS.md) | Los idiomas. **Por ahora los textos nuevos van solo en español**: el dueño avisa cuándo traducir (29 dic). |
| [docs/HISTORIA.md](docs/HISTORIA.md) | Cómo se llegó hasta acá, por etapas. |
| [README.md](README.md) | El detalle de cada versión, de la más nueva a la más vieja. |

## Cómo trabajar

1. `git fetch origin main` y rama nueva desde `origin/main`. A veces hay varias IA trabajando a la vez: mirá también los pull requests abiertos.
2. Hacé **una cosa por versión**, entera y probada. Un cambio que solo toca documentos no lleva número de versión.
3. Antes de subir, volvé a traer `main` y tomá el número de versión siguiente al que haya ahí. Si `main` ya cambió de número, poné primero en tu rama el mismo que tiene `main` (en todos los `?v=`), subí ese cambio a un commit y recién ahí uní: si no, chocan cientos de archivos por el número. Después pasá todo al siguiente.
4. Cambiá el número en los tres lugares: `VERSION` en `src/main.js`, `src/main.js?v=N` en `index.html` y el `?v=N` de cada módulo que cambió y que `main.js` importa con versión (GitHub Pages guarda los módulos unos 10 minutos y mezcla los viejos con los nuevos).
   En `index.html` hay además un `'?v=N'` junto a la lista `MODULOS`: también va con el número nuevo. Si agregaste o sacaste un archivo de `src`, corré `node herramientas/modulos.mjs`.
   **`SAVE_FORMAT`, en `src/core/save.js`, no se toca nunca al numerar:** es el formato de las partidas guardadas, no la versión. Cambiarlo dejó a todos sin poder abrir sus mundos (v489 y v535). Si cambiaste cómo se guarda, corré `node herramientas/partidas-viejas.mjs` con una versión anterior.
5. Corré `node herramientas/revisar.mjs` (abre el juego entero y avisa de errores) y **mirá las capturas de cerca**. Si tocaste la simulación, medí 2 o 3 días en una sola isla (29 dic).
6. Actualizá el registro (abajo), abrí el pull request y fusionalo. El dueño dejó dicho "siempre subilo": no hace falta preguntarle por cada versión terminada. Preguntá solo antes de algo que no se pueda deshacer o que cambie el rumbo del juego.
7. Contale el resultado en español, corto y sin tecnicismos, con una captura. Decí qué no pudiste probar.

## Cómo se mantiene este registro

Va **en el mismo pull request** que cada versión. Un cambio sin registro no está terminado.

- **Siempre:** una línea nueva arriba de la lista de versiones del `README.md` (`- **vN Título:** qué cambió para quien juega y en qué archivos`), y en `docs/PENDIENTES.md` sacá lo que terminaste y anotá lo que quedó a medias o sin probar.
- **Si el dueño dice algo nuevo sobre cómo quiere las cosas:** a `docs/REGLAS.md`, con la fecha. Si contradice una regla vieja, cambiá la vieja; no dejes las dos.
- **Si cambia una medida, un color o una técnica de dibujo:** a `docs/ARTE.md`.
- **Si aparece un sistema o una carpeta nueva, o una trampa que te hizo perder tiempo:** a `docs/ARQUITECTURA.md`.
- **Si empieza o termina una etapa grande:** a `docs/HISTORIA.md`.
- **Si vas a dejar algo a medias** (por ejemplo, se acaba el límite de uso): subí la rama con lo hecho y anotá en `docs/PENDIENTES.md` el nombre de la rama, qué anda y qué falta.
