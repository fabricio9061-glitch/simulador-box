// Lo que levanta cada raza y que también se puede poner desde Construir. Para sumar una construcción alcanza con una línea acá, su dibujo en
// ui/icons-town.js (con el mismo id) y que la raza la sepa terminar (world/race-works.js). El orden es el de las fichas del menú.
//   of: cómo la llama su raza en world/*-folk.js; one: cada pueblo usa una sola; tip: la ayuda. kind y deep: con cuál de las que ya tienen es la misma.
export const RACE_WORKS = [
  { id: 'dwarfHome', race: 'dwarf', of: 'home', label: 'Casa de piedra', color: '#9aa2ae', tip: 'Casa de los enanos: 3 camas, paredes gordas y techo de losas. No se quema' },
  { id: 'cellar', race: 'dwarf', of: 'cellar', label: 'Sótano de setas', color: '#d8b48a', tip: 'Sótano de los enanos: ahí crecen las setas que comen, a oscuras y sobre troncos' },
  { id: 'forge', race: 'dwarf', of: 'forge', one: true, label: 'Fragua', color: '#e07a3a', tip: 'Fragua de los enanos: hacen picos, hachas y obras con nombre propio, y de noche cantan alrededor' },
  { id: 'stele', race: 'dwarf', of: 'stele', one: true, label: 'Piedra de los agravios', color: '#7f8894', tip: 'Piedra de los enanos: tallan quién les hizo daño y a quién perdieron' },
  { id: 'dwarfCarved', race: 'dwarf', of: 'bighome', label: 'Casa labrada', color: '#b8b0a4', tip: 'Casa grande de los enanos: dos pisos sostenidos por arcos, con 4 camas' },
  { id: 'dwarfForge2', race: 'dwarf', of: 'bigforge', kind: 'forge', one: true, label: 'Gran fragua', color: '#ff8a3a', tip: 'Fragua con dos fuelles: de acá salen las obras más finas. Reemplaza a la fragua común' },
  { id: 'dwarfDeep', race: 'dwarf', of: 'deep1', deep: true, one: true, label: 'Patio hondo', color: '#8a8f9c', tip: 'Patio cavado en la tierra, con casas en las paredes: 4 camas. Los enanos lo siguen cavando cuando aprenden cómo' },
  { id: 'dwarfCity', race: 'dwarf', of: 'city', deep: true, one: true, label: 'Ciudad que alumbra', color: '#e8c45a', tip: 'La ciudad de los enanos entera: cuatro pisos hacia abajo, con agua, un gran salón y runas que dan luz. 16 camas' },
  { id: 'orcTent', race: 'orc', of: 'tent', label: 'Toldo de cueros', color: '#a8764a', tip: 'Toldo de los orcos: 3 camas. Se desarma y se va con ellos cuando se mudan' },
  { id: 'orcPit', race: 'orc', of: 'pit', one: true, label: 'Asador', color: '#d8743a', tip: 'Asador de los orcos: asan lo que cazan, y de noche tocan el tambor y cuentan sus cazas' },
  { id: 'orcRing', race: 'orc', of: 'ring', one: true, label: 'Círculo de lucha', color: '#c9a06a', tip: 'Círculo de los orcos: pelean a mano limpia para decidir quién manda. Nadie muere ahí' },
  { id: 'elfHome', race: 'elf', of: 'home', label: 'Casa viva', color: '#6fa850', tip: 'Casa de los elfos: un árbol vivo con 3 camas adentro' },
  { id: 'elfHerbs', race: 'elf', of: 'herbs', one: true, label: 'Huerto de hierbas', color: '#8fd45f', tip: 'Huerto de los elfos: con esas hierbas curan a la gente y a los animales. Necesita agua' },
  { id: 'elfGlade', race: 'elf', of: 'glade', one: true, label: 'Claro de la danza', color: '#b8d890', tip: 'Claro de los elfos: un círculo de hongos donde bailan y cantan de noche' },
  { id: 'elfHigh', race: 'elf', of: 'bighome', label: 'Casa alta', color: '#a8c878', tip: 'Casa grande de los elfos: un árbol vivo de dos pisos, con balcón y 4 camas' },
  { id: 'elfSpring', race: 'elf', of: 'spring', one: true, label: 'Manantial del rocío', color: '#7cc4ec', tip: 'Manantial de los elfos: una red de ramas junta el agua del aire. Con eso riegan sin ir hasta el lago' },
  { id: 'elfCanopy', race: 'elf', of: 'grove1', grove: true, one: true, label: 'Casas en la copa', color: '#86b86a', tip: 'Un árbol enorme con casas arriba: 4 camas. Los elfos lo unen con otros cuando aprenden cómo' },
  { id: 'elfSacred', race: 'elf', of: 'sacred', grove: true, one: true, label: 'Bosque sagrado', color: '#8ff0c0', tip: 'El bosque de los elfos entero: tres árboles enormes, puentes vivos y savia que alumbra. 14 camas' },
  { id: 'pod', race: 'alien', of: 'pod', label: 'Vaina', color: '#66e0c0', tip: 'Vaina de los aliens: 2 camas, de tierra derretida. Junta el rocío del aire' },
  { id: 'dome', race: 'alien', of: 'dome', label: 'Cúpula de hongos', color: '#7ff0e0', tip: 'Cúpula de los aliens: ahí crecen los hongos de luz que comen. Necesita agua' },
  { id: 'antenna', race: 'alien', of: 'antenna', one: true, label: 'Antena', color: '#d09bff', tip: 'Antena de los aliens: de noche se juntan alrededor y cuentan con luces lo que vieron' },
  { id: 'cradle', race: 'alien', of: 'cradle', label: 'Cuna', color: '#c8ff7a', tip: 'Cuna de los aliens: ahí crecen sus crías, con la luz que les dan los suyos' },
  { id: 'podBig', race: 'alien', of: 'bigpod', label: 'Vaina grande', color: '#8fe0d8', tip: 'Vaina grande de los aliens: con burbujas de vidrio alrededor y 4 camas' },
  { id: 'scope', race: 'alien', of: 'scope', one: true, label: 'Observatorio', color: '#b08ae0', tip: 'Observatorio de los aliens: de día miran lejos sin asustar a nadie, y de noche las estrellas' },
  { id: 'alienSpire', race: 'alien', of: 'spire1', spire: true, one: true, label: 'Torre de luz', color: '#5fd8c6', tip: 'Una torre con vainas arriba: 4 camas. Los aliens le cuelgan jardines y la sueltan del suelo cuando aprenden cómo' },
  { id: 'alienCity', race: 'alien', of: 'skycity', spire: true, one: true, label: 'Ciudad que flota', color: '#a8fff0', tip: 'La ciudad de los aliens entera, en el aire: la torre, los jardines y las vainas de arriba. 14 camas' },
];
export const RACE_ORDER = [...new Set(RACE_WORKS.map(q => q.race))];
