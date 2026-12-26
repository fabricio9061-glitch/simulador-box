# Historia por etapas

El detalle de cada versión está en el [README](../README.md) y en los pull requests del repositorio. Acá va el hilo general y por qué se hizo cada cosa. Fechas de 2026.

| Etapa | Versiones | Fecha | Qué se hizo |
|---|---|---|---|
| Base | hasta la 60 | 2 dic | Islas por semilla, módulos en vez de un solo archivo, vacas y lobos, crías con genes, aldea, cultivos, corrales, partidas guardadas. Después familias, líder, soldados, talleres, pesca, murallas, reinos, caravanas, estaciones, incendios, enfermedades y estrés |
| Modo Dios | cerca de la 45 | 2 dic | El mundo empieza sin personas y los aldeanos construyen solos. Se apagaron los pueblos que llegaban por su cuenta y se sacó la pestaña Construir |
| Aldeanos más listos | 61 a 73 | 2 dic | Huyen y apagan el fuego, recuerdan peligros, planean el invierno, se ayudan, aprenden oficios, metas del líder, amistades y sueños |
| Volcanes y montañas | 74 a 76 | 5 dic | Lava, ceniza, obsidiana, evacuación; montañas con relieve; letra Tiny5 |
| Más mundo | 77 a 101 | 5 y 6 dic | Celulares, continentes, fauna nueva, insectos, cuevas, plaza, taberna, días más largos, arte nuevo de edificios, caminos y murallas |
| Fauna de verdad | 102 a 127 | 6 y 7 dic | Todo nace de padres, playa y bosque vivos, todos toman agua, animación por partes, carácter heredado |
| Cada uno con su mente | 128 a 143 | 8 dic | Las criaturas chicas pasan a ser individuos con mente, vida y decisiones propias. Aprenden, se reconocen y el cuerpo muestra lo que piensan |
| Interfaz nueva y cadena alimentaria | 144 a 160 | 8 y 9 dic | Paleta Bosque y dock. Una sola tabla de quién come a quién, gustos propios, algas, caza de los aldeanos. Se sacó toda la comida de mentira |
| Cuerpos físicos | 161 a 175 | 9 dic | Todos los animales, insectos y aldeanos pasan a cuerpos estilo Rain World. Aprender mirando a otros (164) |
| Ambiente con el mismo estilo | 176 a 192 | 9 dic | Sin tinta negra y con volumen: árboles, rocas, casas, talleres, murallas, barcos. Planes y pensamientos (187). El fuego quema a todos (191) |
| Olfato, crías y mar | 193 a 200 | 9 dic | Olores y viento, crías con cuerpo propio, madrigueras cavadas, plancton, krill y ballenas |
| El cuerpo por dentro | 201 a 214 | 10 al 14 dic | Peleas, estrés, heridas, vejez, jerarquías, caza en equipo, presas guardadas, ficha y Resumen nuevos, volumen y luz con técnicas de Codixel |
| Costumbres de cada especie | 215 a 225 | 24 dic | Conductas reales por especie, nombres comunes, jaguares que trepan, muertos con su cuerpo, piedras nuevas, shaders, madriguera del zorro, azadas, oseras |
| Comodidad | 226 a 230 | 24 dic | Interfaz más cómoda, juego más liviano, menú bajo en el celular y después en la PC (v234), volcán integrado al terreno, menú principal y mundos guardados por separado |
| En curso | 231 en adelante | 24 dic | Tortugas de tierra (231), lava como un río con costra (232), música y voces (242). Lo que sigue, en [PENDIENTES.md](PENDIENTES.md) |

## Decisiones que explican el código

- **Dos grupos de animales por historia, no por idea.** Los grandes nacieron como entidades completas; los chicos eran adornos y se fueron convirtiendo en individuos (128 a 138, 207). Por eso hay dos cerebros parecidos (`ai/utility.js` y `ai/critter-brain.js`) y dos sistemas de conductas.
- **Comida falsa.** Las ranas comían larvas invisibles y las moscas eran un número. El dueño pidió sacarlo de inmediato (158).
- **Aldeanos del mismo estilo.** Eran cabezones y con borde negro; se rehicieron para que combinen (175).
- **Cuevas.** Los osos usaban cuevas que ya venían hechas. El dueño las rechazó porque no las hacían ellos y no se veían naturales (225). Después pidió que también puedan elegir una cueva, y pelearla (235).
- **Sin estaciones.** Hubo cuatro desde las primeras versiones, con hibernación, migraciones y nieve en toda la isla. El dueño las sacó cuando pidió el bioma de nieve: ahora el frío es un lugar, no una época (367).
- **Guardado.** Pasó de localStorage a IndexedDB porque dos copias de un mundo grande no entraban en 5 MB (230).
- **Programa de Windows con Electron, sin motor nuevo.** Para llegar a Steam se envolvió el juego de la web en vez de rehacerlo: un solo código para celular, PC y Steam (237).
- **La placa de video sin rehacer el dibujo.** Había más de 300 lugares que dibujaban con un lienzo 2D. En vez de reescribirlos, `gpu.js` imita ese lienzo y junta todo para la placa: la imagen es la misma y el camino viejo queda de repuesto (240).
- **Sonido hecho con código.** En vez de bajar grabaciones: así cada individuo tiene su voz, no pesa nada, anda sin internet y se puede vender sin deberle nada a nadie (242).
- **Trabajo desde otra cuenta.** Entre la 200 y la 202 otra cuenta siguió sin conocer las reglas: krill en nubes de kilos, sin mínimo de parejas, huesos con otro estilo. Este registro existe para que no pase de nuevo.
- **Todos los sprites al nivel de la lava.** El dueño lo pidió después de ver la lava y el agua. Se hizo por grupos: suelo (239), cuevas y volcán (241), plantas (243), campos (244 y 250), animales (246 y 247), aldeanos (248) y construcciones (252).
