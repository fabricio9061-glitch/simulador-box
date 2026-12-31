# Idiomas

**Desde el 29 dic 2026 los textos nuevos no se traducen hasta que el dueño avise: van solo en español.**

El código y las partidas guardadas están en español. La traducción se hace recién al mostrar.

- `src/core/lang.js`: el motor. Un `MutationObserver` traduce cada texto de la página (y `title`, `aria-label`, `placeholder`, `alt`). Lo que se escribe con `fillText` en el canvas tiene que pasar por `tr()`. En español no corre nada.
- `src/idiomas/en.js`, `pt.js`, `zh.js`: los diccionarios. Cada línea es el texto en español **tal como está en el código**, con `{0}`, `{1}` en lugar de lo que se completa, y su traducción. Si un texto cambia en el código, cambia también su línea.
- `herramientas/idiomas.mjs`: saca los textos del código (`textos()`).
- `node herramientas/idiomas.mjs --faltan en` dice qué textos no tienen traducción y `--sobran` cuáles ya no están en el código (algunos «sobran» solo en apariencia: se arman al vuelo, como `la mató un lobo`).
- Las fichas parten los textos largos: si la traducción tiene las mismas frases que el original, cada frase vale también sola. Una frase que quedaría a medias se deja en español.
- Sin nada elegido va el idioma del navegador, o inglés si no está entre los nuestros. Quien ya había jugado sigue en español.
- El idioma se elige en Opciones → Partida (`settings.lang`).
- Los pueblos y reinos sí se traducen, por su significado (Valdoro: Goldvale, Valdouro, 金谷); los de `src/world/town-names.js` que no tienen línea en los diccionarios quedan en español, igual que los que pone quien juega. Los avisos del programa de Windows tienen su propia tabla en `escritorio/principal.cjs`; los dos textos que pone la hoja de estilos (`--va`, `--ve`) están en `index.html`.
- «el rey Tomás», «Gobernadora Ana» los arma el motor (`titled`), sin línea propia.
- **Trampa:** todos los archivos tienen que importar `lang.js` con el mismo `?v=N`; si no, se carga dos veces y una copia queda sin idioma.

No se traducen: colores, nombres internos de biomas, nombres de personas ni onomatopeyas («¡Cuac!»).

## Palabras ya elegidas (inglés / portugués / chino)

aldeano villager/aldeão/村民 · pueblo village/vila/村庄 · aldea village/aldeia/村子 · almacén storehouse/armazém/仓库 · fogata campfire/fogueira/篝火 · fogón hearth/fogueira/火塘 · choza hut/cabana/小屋 · madriguera burrow/toca/洞 · cuartel barracks/quartel/兵营 · herrería smithy/ferraria/铁匠铺 · ayuntamiento town hall/prefeitura/市政厅 · molino mill/moinho/磨坊 · granero granary/celeiro/粮仓 · casa de sanación healing house/casa de cura/医馆 · taberna tavern/taverna/酒馆 · muelle dock/cais/码头 · corral pen/curral/畜栏 · colmenar apiary/apiário/养蜂场 · panal hive/colmeia/蜂巢 · hormiguero anthill/formigueiro/蚁丘 · termitero termite mound/cupinzeiro/白蚁丘 · isoca grub/coró/蛴螬 · bicho torito rhinoceros beetle/besouro-rinoceronte/独角仙 · tejón de la miel honey badger/ratel/蜜獾 · cerdo hormiguero aardvark/porco-formigueiro/土豚 · cerdolí boar-pig/javaporco/杂交野猪 · jaguar jaguar/onça/美洲豹 · tortuga de tierra tortoise/jabuti/陆龟 · tortuga marina sea turtle/tartaruga-marinha/海龟 · nutria marina sea otter/lontra-marinha/海獭 · suricata meerkat/suricato/狐獴 · león lion/leão/狮子 · leona lioness/leoa/母狮 · manada de leones pride/bando/狮群 · lombriz earthworm/minhoca/蚯蚓 · garza heron/garça/苍鹭 · bayas berries/frutinhas/浆果 · pasto grass/pasto/草 · casilla tile/casa/格 · azada hoe/enxada/锄 · pico pick/picareta/镐 · selva jungle/selva/雨林 · cerezal cherry grove/cerejal/樱花林.

El motor junta solo «a» + vocal en inglés («an elephant») y «de/em/por» + artículo en portugués («dos leões»). Un nombre propio (`src/world/family.js`, `src/data/pets.js`) nunca se traduce: no le pongas a una persona el nombre de un animal.

El portugués es de Brasil y trata de «você»; el chino usa 你 y puntuación ancha; en inglés, los animales son «it» y las personas «they».
