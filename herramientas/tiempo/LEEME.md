Medir el tiempo del mundo (etapas 3 y 4 de docs/PENDIENTES.md). CARPETA es una copia del juego.

- `SNAP=1 node run.mjs CARPETA SEMILLA DIAS GRUPOS SALIDA.json`: juega solo; GRUPOS es la gente de cada pueblo («8,6», o 0). Con SNAP guarda una partida cada 8 días.
- `node conv.mjs CARPETA DIAS PARTIDA.save ...`: abre partidas viejas y compara la edad de cada especie con la de antes. Para tener partidas del año de 24 días, hacelas con `run.mjs` sobre la v460.
- `node det.mjs CARPETA SEMILLA PASOS CADA PARTIDA.save`: huella del mundo, para saber si un cambio altera el juego.
- `ver.mjs` arma la tabla que compara varias salidas; tiene rutas fijas arriba, cambialas.
