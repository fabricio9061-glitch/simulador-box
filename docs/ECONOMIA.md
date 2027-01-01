# La economía de los pueblos

El dueño la pidió «solidad» (sólida) y con todo investigado (31 dic). Este archivo es la base: cómo encaja cada parte con las demás. Qué falta está en [PENDIENTES](PENDIENTES.md).

## El circuito

Nada aparece de la nada y nada se pierde. Una cosa siempre la juntó alguien; una moneda siempre fue metal picado de una veta.

1. **Alguien produce** y lo guarda a su nombre (`deposit`).
2. **Lo cambia, lo vende o lo regala** según cómo sea su pueblo (`swap`, `buy`, `treat`). El precio sale de cuánto le falta y le gusta a cada uno (`worthTo`).
3. **Las monedas nacen** del metal (`coinage.js`). Si las hace el pueblo, una parte queda en la caja (`mintShare`).
4. **Los impuestos** llevan otra parte a la caja, y a veces a la bolsa de quien manda (`levy`, en `treasury.js`).
5. **La caja paga** a soldados, sanadores y constructores, compra lo que se llevan las obras y ayuda al que no tiene nada (`wages`, `settleTown`, `aid`).
6. **El que junta de más pone una tienda** (`shops.js`): lleva lo suyo al mostrador, le compra al vecino para revender y le pone precio.
7. **Ellos compran** lo que producen los demás, y vuelve a empezar.

## Las etapas (orden aprobado el 31 dic)

Cada pueblo pasa a la siguiente solo si a más de la mitad le conviene, y puede quedarse para siempre en la que está.

| Etapa | Estado |
|---|---|
| Todo compartido, favores, trueque, tributo o mercado, con cuentas entre vecinos | v824 |
| Monedas de metal que hace cualquiera | v838 |
| Las monedas las hace quien gobierna, con impuestos | v839 |
| Tiendas propias, con precios que suben cuando algo falta | v843 |
| Comercio entre pueblos con lo de cada uno | v849 |

**Billetes no.** El dueño lo pensó y lo sacó el 31 dic («Quitaría la idea de los billetes»).

## Lo que cambia según quién gobierna

- **Tirano:** cobra más, le cobra hasta al que tiene poco y se queda con buena parte. Más gente lo esconde.
- **Rey generoso, consejo o votación:** cobran menos, perdonan al que tiene poco y lo juntado va a la caja, que ayuda.
- **Los ricos:** la mitad queda para los que gobiernan.
- **Todo compartido, favores o trueque:** sin monedas ni impuestos.

## Las tiendas

- **Quién abre:** en un pueblo con mercado, el que tiene de sobra y se da con la gente, si hay al menos una choza. Una cada cuatro grandes, y primero se aprovechan los mostradores vacíos (`openScore`).
- **El precio** (`askOf`): mitad cuánto falta en el pueblo (`worth`), y casi la otra mitad cuánto lo necesitan los vecinos (`worthTo`); después, cuántas monedas hay y el carácter del que vende. Si algo se agota, un 12 % más; por cada hora atendida sin vender, un 5 % menos, y lo que quedó al cerrar, un 8 % menos.
- **El que compra** (`offer`) mira todas las abiertas y va a la que más le conviene, contando el camino. Al amigo le hacen precio, y al que odia no le compra. Paga con monedas y el resto queda a cuenta.
- **El que tiene tienda vive de eso** (v860, tarea `keeper` en `tasks.js`, «Tendero»): atiende de 8 a 18, salvo que el pueblo pase hambre. Lleva lo que a los vecinos les falta (`wanted`) y, si no le sobra nada, le compra a un vecino para revender.
- **El lugar es suyo** desde que empieza a armarla: el pueblo no lo elige para otra obra (`staked`, en `build-room.js`).
- **De noche** lo que quedó se tapa en el mostrador; se cambia por otra cosa solo si pasó unas horas atendiendo sin que nadie lo quisiera (`stale`).
- **Cierra del todo** tras unas diez horas atendidas sin vender (`slow`) o seis días sin ventas. No cuentan los días en que no abrió. Con un cliente en el mostrador, espera. Lo que había vuelve a nombre del dueño. Si el dueño muere, sigue alguien de su casa.
- Comprar en el almacén (`buy`, `bite`) sigue existiendo: la tienda es una opción más, no una obligación.

## Por qué aparecen solas (v860)

- **Las ganas propias crecen** (`longing`, en `economy.js`): abrir la tienda, atenderla, ir a comprar, buscar metal y hacer monedas pesan como cualquier trabajo del pueblo, y el que lo viene dejando tiene cada vez más ganas. Se le pasan al hacerlo (`eased`) o si en un día no volvió a pensarlo. Nadie está obligado: el hambre, el sueño y el miedo siguen primero.
- **El metal** (`pickMetal`, `goldFever`): solo una veta a la que se llega caminando; en el hielo, solo el que ya tengan. Sale temprano, y si ya va otro o tiene una tienda que atender, tiene menos apuro.
- **Pueblo grande, más mercado** (`ideaOf`): cuanta más gente, más práctico parece comprar y vender, y menos vivir de regalos. Es un empujón: los pueblos siguen eligiendo distinto.

## El comercio entre pueblos

- **Qué lleva el comerciante** (`lots`, `consign` en `ventures.js`): primero lo suyo que le sobra, después lo que otros le confían y al final lo que es de todos. Confía el que tiene de sobra y le tiene aprecio (`trusts`); el nervioso, menos.
- **Animales vivos** (`drive.js`, v882): `pickHerd` elige entre los que sobran en el corral (queda siempre con qué criar) si allá hay corral con lugar. `beastWorth` dice cuánto lo quieren: más si les falta la pareja o la clase. `payFor` paga con lo que les sobra; el que los trajo acepta si gana contra tenerlos en casa.
- **El trato** (`bargain`): solo entra lo que alguien quiere vender, y si uno de los dos sale perdiendo no hay trato.
- **Allá cobra el dueño de cada cosa** (`closeSide`): lo que quedó a cambio se reparte según lo que puso cada uno.
- **A la vuelta** (`homecoming`): lo que no se vendió vuelve a su dueño. De lo que trajo, cada uno recibe según el valor de lo suyo, y el que viajó se queda con un cuarto de lo ajeno. Si no vuelve, se pierde para todos.
- **Entre pueblos del mismo reino** se siguen regalando las cosas, salvo donde hay mercado o trueque.
- **Las monedas no salen del pueblo:** cada marca vale donde la hicieron. Entre pueblos se cambian cosas, y el oro es una más. Lo decidimos nosotros.

## De dónde sale

- **Deudas entre vecinos antes que monedas:** en los pueblos medievales casi todo el crédito era entre vecinos parecidos, se compraba fiado y se podía esperar años (brewminate.com, «Peasant economic agency, external credit and the 14th-century English village»).
- **Casa de moneda:** los comerciantes llevaban su metal, y casi todos los príncipes se quedaban con una parte. Lo llevaban mientras las monedas les sirvieran más que el metal suelto (economics.utoronto.ca/public/workingPapers/tecipa-355.pdf). Por eso acá cada uno decide si lo deja.
- **Impuestos:** Pisístrato, tirano de Atenas, cobraba entre el 5 y el 10 % de la cosecha y con eso les prestaba a los campesinos pobres (en.wikipedia.org/wiki/Pisistratus).
- **Tiendas:** en Grecia el artesano vendía lo suyo cerca del taller, otros compraban para revender y el precio se regateaba (ancient-history-sites.com, «Markets and shopping in ancient Greece»).
- **Comercio entre pueblos:** en Asiria varios juntaban plata para un viaje, se la daban a un comerciante y repartían la ganancia (ancient-history-sites.com, «Assyrian trade»).
- **Ricos y pobres:** hay más diferencia donde se guarda y se hereda (0,48 en los que cultivan, 0,25 en los que cazan y juntan; pmc.ncbi.nlm.nih.gov/articles/PMC2792081).

- **Pueblos grandes y mercado:** en quince pueblos de todo el mundo, los que más compran y venden y los más grandes tratan distinto al desconocido (Henrich y otros, 2010; pubmed.ncbi.nlm.nih.gov/20299588).

Los números los decidimos nosotros.
