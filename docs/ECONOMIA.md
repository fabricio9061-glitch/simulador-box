# La economía de los pueblos

El dueño la pidió «solidad» (sólida) y con todo investigado (31 dic). Este archivo es la base: cómo encaja cada parte con las demás. Qué falta está en [PENDIENTES](PENDIENTES.md).

## El circuito

Nada aparece de la nada y nada se pierde. Una cosa siempre la juntó alguien; una moneda siempre fue metal picado de una veta.

1. **Alguien produce** y lo guarda a su nombre (`deposit`).
2. **Lo cambia, lo vende o lo regala** según cómo sea su pueblo (`swap`, `buy`, `treat`). El precio sale de cuánto le falta y le gusta a cada uno (`worthTo`).
3. **Las monedas nacen** del metal (`coinage.js`). Si las hace el pueblo, una parte queda en la caja (`mintShare`).
4. **Los impuestos** llevan otra parte a la caja, y a veces a la bolsa de quien manda (`levy`, en `treasury.js`).
5. **La caja paga** a soldados, sanadores y constructores, compra lo que se llevan las obras y ayuda al que no tiene nada (`wages`, `settleTown`, `aid`).
6. **Ellos compran** lo que producen los demás, y vuelve a empezar.

## Las etapas (orden aprobado el 31 dic)

Cada pueblo pasa a la siguiente solo si a más de la mitad le conviene, y puede quedarse para siempre en la que está.

| Etapa | Estado |
|---|---|
| Todo compartido, favores, trueque, tributo o mercado, con cuentas entre vecinos | v824 |
| Monedas de metal que hace cualquiera | v838 |
| Las monedas las hace quien gobierna, con impuestos | v839 |
| Tiendas propias, con precios que suben cuando algo falta | falta |
| Comercio entre pueblos con lo de cada uno | falta |

**Billetes no.** El dueño lo pensó y lo sacó el 31 dic («Quitaría la idea de los billetes»).

## Lo que cambia según quién gobierna

- **Tirano:** cobra más, le cobra hasta al que tiene poco y se queda con buena parte. Más gente lo esconde.
- **Rey generoso, consejo o votación:** cobran menos, perdonan al que tiene poco y lo juntado va a la caja, que ayuda.
- **Los ricos:** la mitad queda para los que gobiernan.
- **Todo compartido, favores o trueque:** sin monedas ni impuestos.

## De dónde sale

- **Deudas entre vecinos antes que monedas:** en los pueblos medievales casi todo el crédito era entre vecinos parecidos, se compraba fiado y se podía esperar años (brewminate.com, «Peasant economic agency, external credit and the 14th-century English village»).
- **Casa de moneda:** los comerciantes llevaban su metal, y casi todos los príncipes se quedaban con una parte. Lo llevaban mientras las monedas les sirvieran más que el metal suelto (economics.utoronto.ca/public/workingPapers/tecipa-355.pdf). Por eso acá cada uno decide si lo deja.
- **Impuestos:** Pisístrato, tirano de Atenas, cobraba entre el 5 y el 10 % de la cosecha y con eso les prestaba a los campesinos pobres (en.wikipedia.org/wiki/Pisistratus).
- **Tiendas:** en Grecia el artesano vendía lo suyo cerca del taller, otros compraban para revender y el precio se regateaba (ancient-history-sites.com, «Markets and shopping in ancient Greece»).
- **Comercio entre pueblos:** en Asiria varios juntaban plata para un viaje, se la daban a un comerciante y repartían la ganancia (ancient-history-sites.com, «Assyrian trade»).
- **Ricos y pobres:** hay más diferencia donde se guarda y se hereda (0,48 en los que cultivan, 0,25 en los que cazan y juntan; pmc.ncbi.nlm.nih.gov/articles/PMC2792081).

Los números los decidimos nosotros.
