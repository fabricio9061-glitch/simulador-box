// Los logros: qué hay que hacer para ganar cada uno y cuáles ya se ganaron. Son de quien juega, no de un mundo: se guardan aparte
// (localStorage) y no se pierden al borrar un mundo. No regalan nada ni cambian la simulación: solo cuentan lo que pasó.
//
// Regla del juego: nada de mentira. Cada logro mira el mundo de verdad (nacimientos, muertes, casas, oficios) y se escribe con lo mismo
// que muestra el Resumen. Los `id` no se cambian: son los que después se cargan en Steam.
//
// test(f) recibe los hechos del mundo (world/feats.js) y contesta sí o no, o un número si el logro lleva cuenta (`goal`).
import { YEAR_DAYS } from './calendar.js?v=502';
export const GROUPS = [['wild', 'Vida salvaje'], ['lands', 'Cada tierra'], ['people', 'La gente'], ['realm', 'Pueblo y reino'], ['god', 'Tu mano'], ['secret', 'Secretos']];
export const LANDS = ['cherry', 'jungle', 'savanna', 'desert', 'frost', 'icesea'];   // los pinceles que ponen un bioma
// tier: 1 bronce, 2 plata, 3 oro.
export const LIST = [
  { id: 'cria', group: 'wild', tier: 1, name: 'Nueva vida', text: 'Que nazca la primera cría de un animal', test: f => f.born > 0 },
  { id: 'crias', group: 'wild', tier: 2, name: 'Isla llena', text: 'Que nazcan 500 crías en un mismo mundo', goal: 500, test: f => f.born },
  { id: 'caceria', group: 'wild', tier: 1, name: 'Ley de la selva', text: 'Que los animales cacen 300 presas en un mismo mundo', goal: 300, test: f => f.hunted },
  { id: 'viejo', group: 'wild', tier: 1, name: 'Una vida entera', text: 'Que un animal llegue a morir de viejo', test: f => f.oldAge > 0 },
  { id: 'osera', group: 'wild', tier: 1, name: 'Casa propia', text: 'Que un oso termine de cavar su osera', test: f => f.eth.oseraLista > 0 },
  { id: 'nuez', group: 'wild', tier: 2, name: 'El inventor', text: 'Que un mono descubra solo cómo partir una nuez', test: f => f.eth.inventaNuez > 0 },
  { id: 'cerdoli', group: 'wild', tier: 2, name: 'Ni cerdo ni jabalí', text: 'Que un jabalí y un cerdo tengan cría: el cerdolí', test: f => f.eth.cruza > 0 },
  { id: 'ballenita', group: 'wild', tier: 2, name: 'La más grande', text: 'Que nazca una ballena', test: f => f.births.whale > 0 },
  { id: 'duelo', group: 'wild', tier: 3, name: 'Duelo en la orilla', text: 'Que un jaguar cace un cocodrilo', test: f => f.deathsOf.caiman?.jaguar > 0 },
  { id: 'anio', group: 'wild', tier: 1, name: 'Mundo con historia', text: 'Que un mundo cumpla 3 años', goal: 3, test: f => Math.floor(f.days / YEAR_DAYS) },
  { id: 'cinco', group: 'wild', tier: 3, name: 'Paciencia', text: 'Que un mundo cumpla 15 años', goal: 15, test: f => Math.floor(f.days / YEAR_DAYS) },
  { id: 'cronica', group: 'wild', tier: 2, name: 'Para contarlo', text: 'Que el historial de un mundo junte 30 sucesos grandes', goal: 30, test: f => f.bigNews },
  { id: 'todas', group: 'wild', tier: 3, name: 'No falta nadie', text: 'Tener vivas todas las especies después de 3 años', test: f => f.days >= YEAR_DAYS * 3 && f.missing === 0 },
  { id: 'mudanza', group: 'wild', tier: 1, name: 'A otra parte', text: 'Que un animal se vaya lejos porque le faltaba comida o agua, y se quede a vivir allá', test: f => f.eth.seInstala > 0 },
  { id: 'enboca', group: 'wild', tier: 1, name: 'Madre con dientes', text: 'Que un cocodrilo lleve a su cría en la boca hasta el agua', test: f => f.eth.cocodriloLleva > 0 },
  { id: 'panzaarriba', group: 'wild', tier: 2, name: 'Una mano amiga', text: 'Que una tortuga dé vuelta a otra que quedó patas arriba', test: f => f.eth.tortugaAyuda > 0 },
  { id: 'golondrinas', group: 'wild', tier: 2, name: 'Chicas pero bravas', text: 'Que las golondrinas echen a un águila o a un búho', test: f => f.eth.rapazEchada > 0 },
  { id: 'carnada', group: 'wild', tier: 2, name: 'La pescadora', text: 'Que una garza descubra sola cómo pescar con carnada', test: f => f.eth.garzaInventa > 0 },
  { id: 'topo', group: 'wild', tier: 1, name: 'Nariz de estrella', text: 'Que un topo cace una isoca bajo tierra', test: f => f.eth.topoIsoca > 0 },
  { id: 'torito', group: 'wild', tier: 2, name: 'De larva a torito', text: 'Que una isoca termine de crecer y se vuelva un bicho torito', test: f => f.eth.toritoNace > 0 },
  { id: 'libelula', group: 'wild', tier: 1, name: 'Ropa nueva', text: 'Que una libélula joven salga del agua y estrene sus alas', test: f => f.eth.libelulaSale > 0 },
  { id: 'tela', group: 'wild', tier: 1, name: 'Cayó en la red', text: 'Que una araña atrape a alguien en su tela', test: f => f.eth.aranaCaza > 0 },
  { id: 'colores', group: 'wild', tier: 2, name: 'Duelo de colores', text: 'Que dos camaleones se midan a puro color hasta que uno afloje', test: f => f.eth.camaleonDuelo > 0 },
  { id: 'zorritos', group: 'wild', tier: 2, name: 'Mudanza a upa', text: 'Que una zorra mude a todos sus cachorros a otra madriguera', test: f => f.eth.zorraSeMuda > 0 },
  { id: 'crecida', group: 'wild', tier: 2, name: 'El atajo', text: 'Que un pez pase de un lago a otro por la crecida', test: f => f.eth.pezCruza > 0 },
  { id: 'nadadora', group: 'wild', tier: 1, name: 'Primera zambullida', text: 'Que una nutria chica aprenda a nadar', test: f => f.eth.nutriaAprendeANadar > 0 },
  { id: 'martillo', group: 'wild', tier: 1, name: 'Martillo propio', text: 'Que una nutria marina abra su comida a golpes contra la piedra que guarda', test: f => f.eth.marinaConPiedra > 0 },
  { id: 'cunamar', group: 'wild', tier: 2, name: 'Cuna de panza', text: 'Que nazca una nutria marina', test: f => f.eth.marinaNace > 0 },
  { id: 'balsa', group: 'wild', tier: 1, name: 'Que no nos lleve el mar', text: 'Que dos nutrias marinas duerman juntas entre las algas', test: f => f.raft },
  { id: 'pradera', group: 'wild', tier: 2, name: 'Jardineras del mar', text: 'Que las nutrias marinas se coman 40 erizos de mar, los que pelan el fondo de algas', goal: 40, test: f => f.deathsOf.urchin?.['nutria marina'] ?? 0 },
  { id: 'corriente', group: 'wild', tier: 1, name: 'Adonde lleve el agua', text: 'Que una cría de erizo de mar o de almeja viaje con la corriente y se asiente en el fondo', test: f => f.eth.criaSeAsienta > 0 },
  { id: 'hondo', group: 'wild', tier: 1, name: 'Más abajo, más abajo', text: 'Que una almeja se salve de una nutria marina enterrándose más hondo', test: f => f.eth.marinaFalla > 0 },
  { id: 'pulpocangrejo', group: 'wild', tier: 1, name: 'Salto de pulpo', text: 'Que un pulpo salte del agua y atrape un cangrejo en la orilla', test: f => f.eth.pulpoSalto > 0 },
  { id: 'puertapiedra', group: 'wild', tier: 1, name: 'Puerta de piedra', text: 'Que un pulpo termine de tapar la entrada de su cueva con piedras', test: f => f.eth.pulpoPiedras > 0 },
  { id: 'tinta', group: 'wild', tier: 1, name: 'Se hizo de noche', text: 'Que un pulpo largue su nube de tinta para escaparse', test: f => f.eth.pulpoTinta > 0 },
  { id: 'invisible', group: 'wild', tier: 2, name: 'Acá no hay nadie', text: 'Que un cazador pase de largo al lado de un pulpo que se puso del color del fondo', test: f => f.eth.pulpoInvisible > 0 },
  { id: 'ochobrazos', group: 'wild', tier: 2, name: 'Ocho brazos para cuidar', text: 'Que nazcan los pulpitos que una madre cuidó sin comer', test: f => f.eth.pulpoNacen > 0 },
  { id: 'coraje', group: 'wild', tier: 1, name: 'La sed puede más', text: 'Que un animal muerto de sed se anime a tomar agua aunque sepa que ahí hay peligro', test: f => f.eth.tomaConMiedo > 0 },
  { id: 'lombrihoja', group: 'wild', tier: 1, name: 'Jardinera de noche', text: 'Que una lombriz asome de noche y se lleve una hoja a su galería', test: f => f.eth.lombrizHoja > 0 },
  { id: 'lombricitas', group: 'wild', tier: 2, name: 'Las dos son mamá', text: 'Que dos lombrices se encuentren y las dos queden listas para poner capullos', test: f => f.eth.lombrizPareja > 0 },
  { id: 'hocico', group: 'wild', tier: 1, name: 'Arado con hocico', text: 'Que un cerdo o un jabalí saque una lombriz revolviendo la tierra', test: f => f.eth.hozaLombriz > 0 },
  { id: 'rama', group: 'wild', tier: 1, name: 'En puntas de pie', text: 'Que un oso se pare en dos patas y baje una rama para comer la fruta', test: f => f.eth.osoBajaRama > 0 },
  { id: 'limpieza', group: 'wild', tier: 1, name: 'Limpieza a domicilio', text: 'Que un erizo de mar o un pez loro le saque las algas de encima a un coral', test: f => f.eth.erizoLimpiaCoral > 0 || f.eth.loroLimpiaCoral > 0 },
  { id: 'colonia', group: 'wild', tier: 2, name: 'Un lugar para siempre', text: 'Que una cría de coral encuentre dónde pegarse y forme su colonia', test: f => f.eth.coralNace > 0 },
  { id: 'pedazo', group: 'wild', tier: 2, name: 'De una astilla', text: 'Que un pedazo que la tormenta le quebró a un coral forme otra colonia', test: f => f.eth.coralPedazo > 0 },
  { id: 'nochecoral', group: 'wild', tier: 2, name: 'La gran noche', text: 'Que los corales larguen sus huevos, una sola noche por año', test: f => f.eth.coralPone > 0 },
  { id: 'color', group: 'wild', tier: 3, name: 'Vuelve el color', text: 'Que un coral blanqueado por el calor se recupere', test: f => f.eth.coralSana > 0 },

  { id: 'pichon', group: 'lands', tier: 1, name: 'Nido de piedritas', text: 'Que nazca un pingüino', test: f => f.births.penguin > 0 },
  { id: 'hielo', group: 'lands', tier: 1, name: 'A salvo', text: 'Que una foca se salve subiéndose a un iceberg o a una placa de hielo', test: f => f.eth.focaSalvada > 0 },
  { id: 'blanco', group: 'lands', tier: 2, name: 'Ropa de nieve', text: 'Que a un zorro o a un conejo se le ponga todo el pelaje blanco', test: f => f.whiteCoat },
  { id: 'orcas', group: 'lands', tier: 3, name: 'La dueña del mar', text: 'Que una orca cace un tiburón', test: f => f.deathsOf.shark?.orca > 0 },
  { id: 'crac', group: 'lands', tier: 1, name: '¡Crac!', text: 'Que un elefante voltee un árbol', test: f => f.eth.elefanteVoltea > 0 },
  { id: 'velorio', group: 'lands', tier: 2, name: 'No se olvidan', text: 'Que un elefante se quede al lado de uno de los suyos que murió', test: f => f.eth.elefanteVela > 0 },
  { id: 'escuela', group: 'lands', tier: 2, name: 'La escuelita', text: 'Que una suricata le enseñe a una cría a comer escorpiones', test: f => f.eth.suricataEnseña > 0 },
  { id: 'pinzas', group: 'lands', tier: 1, name: 'Baile de pinzas', text: 'Que dos escorpiones bailen agarrados hasta el final', test: f => f.eth.escorpionBaila > 0 },
  { id: 'perezoso', group: 'lands', tier: 2, name: 'Sin apuro', text: 'Que nazca un perezoso', test: f => f.births.sloth > 0 },
  { id: 'boa', group: 'lands', tier: 2, name: 'La rama equivocada', text: 'Que una boa atrape a alguien que se posó en su árbol', test: f => f.eth.boaAtrapaEnArbol > 0 },
  { id: 'rugido', group: 'lands', tier: 1, name: 'Se oye hasta la otra punta', text: 'Que un león ruja para avisar dónde vive su manada', test: f => f.eth.leonRuge > 0 },
  { id: 'leoncito', group: 'lands', tier: 2, name: 'Uno más en la manada', text: 'Que nazca un león', test: f => f.births.lion > 0 },
  { id: 'manadanueva', group: 'lands', tier: 3, name: 'Cambio de rey', text: 'Que un león se quede con una manada que no era suya', test: f => f.eth.leonTomaManada > 0 },
  { id: 'alcecito', group: 'lands', tier: 2, name: 'Patas largas', text: 'Que nazca un alce', test: f => f.births.moose > 0 },
  { id: 'planta', group: 'lands', tier: 1, name: 'De acá no me muevo', text: 'Que un alce se plante y canse a los que lo querían cazar', test: f => f.eth.alceLosCansa > 0 },
  { id: 'cruce', group: 'lands', tier: 1, name: 'La otra costa', text: 'Que una foca, un pingüino o un oso polar cruce nadando entre la costa nevada y la isla de hielo', test: f => f.eth.cruzaElMar > 0 },
  { id: 'vuelvecasa', group: 'lands', tier: 2, name: 'Nadando a casa', text: 'Que un animal de tierra se vaya nadando de la isla de hielo y llegue a la costa', test: f => f.eth.dejaElHielo > 0 },
  { id: 'puas', group: 'lands', tier: 1, name: 'No me toques', text: 'Que un erizo pinche a quien se lo quería comer', test: f => f.eth.erizoPincha > 0 },
  { id: 'torre', group: 'lands', tier: 2, name: 'La primera piedra', text: 'Que una pareja de termitas funde un termitero nuevo', test: f => f.eth.termiteroNuevo > 0 },
  { id: 'baobab', group: 'lands', tier: 1, name: 'Lluvia de fruta', text: 'Que un elefante sacuda un baobab y se coma lo que cae', test: f => f.eth.elefanteBaobab > 0 },
  { id: 'clan', group: 'lands', tier: 2, name: 'Todas juntas', text: 'Que un grupo de suricatas se mude y estrene madriguera', test: f => f.eth.suricataGrupoSeInstala > 0 },

  { id: 'persona', group: 'people', tier: 1, name: 'El primero', text: 'Poné un aldeano en el mundo', test: f => f.did.persona > 0 },
  { id: 'fogata', group: 'people', tier: 1, name: 'Fuego', text: 'Que los aldeanos enciendan su primera fogata', test: f => f.wildStart && f.towns.some(v => f.built(v.storage)?.kind === 'camp') },
  { id: 'techo', group: 'people', tier: 1, name: 'Un techo', text: 'Que los aldeanos levanten su primera choza', test: f => f.wildStart && f.towns.some(v => v.huts?.some(h => f.built(h))) },
  { id: 'hijo', group: 'people', tier: 1, name: 'Nacido acá', text: 'Que nazca el primer hijo de un aldeano', test: f => f.births.human > 0 },
  { id: 'nieto', group: 'people', tier: 2, name: 'Tres generaciones', text: 'Que nazca un nieto', test: f => f.grandchild },
  { id: 'rebano', group: 'people', tier: 1, name: 'Buen pastor', text: 'Que la gente críe 10 animales en sus corrales', goal: 10, test: f => f.livestock },
  { id: 'oficio', group: 'people', tier: 1, name: 'Manos expertas', text: 'Que alguien llegue a ser experto en su oficio', test: f => f.expert },
  { id: 'suenos', group: 'people', tier: 2, name: 'Sueños cumplidos', text: 'Que los aldeanos vivos hayan cumplido 10 sueños', goal: 10, test: f => f.dreams },
  { id: 'invierno', group: 'people', tier: 2, name: 'Gente de la nieve', text: 'Que un pueblo de 5 personas pase 6 días en la tierra nevada sin que nadie muera de hambre ni de frío', test: f => f.goodWinter },
  { id: 'cesta', group: 'people', tier: 1, name: 'Manos llenas', text: 'Que alguien se cuelgue su primera cesta', test: f => f.eth.cestas > 0 || f.has('Basket') },
  { id: 'cana', group: 'people', tier: 1, name: 'Hilo y palo', text: 'Que alguien tenga su caña de pescar', test: f => f.has('Rod') },
  { id: 'entretodos', group: 'people', tier: 1, name: 'Entre todos', text: 'Que varios vecinos levanten juntos una construcción', test: f => f.eth.obraEntreVarios > 0 },
  { id: 'cuento', group: 'people', tier: 1, name: 'Al calor del fuego', text: 'Que alguien cuente una historia entera junto a la fogata', test: f => f.eth.cuentaHistoria > 0 },
  { id: 'paces', group: 'people', tier: 2, name: 'Borrón y cuenta nueva', text: 'Que dos que se pelearon hagan las paces', test: f => f.eth.hacenLasPaces > 0 },
  { id: 'adios', group: 'people', tier: 1, name: 'El último adiós', text: 'Que la gente despida a uno de los suyos y le haga su tumba', test: f => f.eth.tumba_bury > 0 || f.eth.tumba_burn > 0 },
  { id: 'lago', group: 'people', tier: 2, name: 'Que vuelvan los peces', text: 'Que alguien deje descansar un lago porque quedan pocos peces', test: f => f.eth.dejaDescansarLago > 0 },
  { id: 'noquiero', group: 'people', tier: 1, name: 'Libre albedrío', text: 'Que alguien le diga que no a su líder', test: f => f.eth.desobedece > 0 },
  { id: 'mascota', group: 'people', tier: 1, name: 'Uno más en la familia', text: 'Que una familia adopte un perro o un gato', test: f => f.eth.adopta > 0 },
  { id: 'ladrido', group: 'people', tier: 2, name: 'Buen perro', text: 'Que un perro espante a ladridos a un animal peligroso', test: f => f.eth.ladridoEspanta > 0 },
  { id: 'vasijas', group: 'people', tier: 1, name: 'Barro y fuego', text: 'Que un pueblo cocine sus primeras vasijas', test: f => f.towns.some(v => v.clay?.first) },

  { id: 'veinte', group: 'realm', tier: 1, name: 'Pueblo chico', text: 'Llegar a 20 habitantes', goal: 20, test: f => f.people },
  { id: 'sesenta', group: 'realm', tier: 3, name: 'Pueblo grande', text: 'Llegar a 60 habitantes', goal: 60, test: f => f.people },
  { id: 'castillo', group: 'realm', tier: 2, name: 'Del campamento al castillo', text: 'Que un pueblo levante su ayuntamiento', test: f => f.towns.some(v => f.built(v.storage)?.hall) },
  { id: 'muralla', group: 'realm', tier: 3, name: 'De piedra', text: 'Que un pueblo termine su muralla de piedra', test: f => f.towns.some(v => f.walled(v)) },
  { id: 'talleres', group: 'realm', tier: 2, name: 'De todo un poco', text: 'Tener molino, herrería, colmenar, taberna y plaza en un mismo pueblo', goal: 5, test: f => Math.max(0, ...f.towns.map(v => ['mill', 'smithy', 'apiary', 'tavern', 'plaza'].filter(k => f.built(v[k])).length)) },
  { id: 'obsidiana', group: 'realm', tier: 2, name: 'Vidrio de fuego', text: 'Que los aldeanos guarden obsidiana, la roca que deja la lava', test: f => f.towns.some(v => f.stored(v, 'obsidian') > 0) },
  { id: 'puerto', group: 'realm', tier: 2, name: 'A la mar', text: 'Que un pueblo tenga su primer barco', test: f => f.boats > 0 },
  { id: 'corona', group: 'realm', tier: 2, name: 'Nace un reino', text: 'Que la capital corone a su rey o a su reina', test: f => f.kings.length > 0 },
  { id: 'heredero', group: 'realm', tier: 3, name: 'Larga vida', text: 'Que la corona pase a quien hereda', test: f => f.newKing },
  { id: 'pueblos', group: 'realm', tier: 2, name: 'Tierra de tres pueblos', text: 'Que vivan 3 pueblos en el mismo mundo, con 5 personas cada uno', goal: 3, test: f => f.towns.filter(v => f.peopleOf(v) >= 5).length },
  { id: 'mina', group: 'realm', tier: 2, name: 'Bajo la montaña', text: 'Que un pueblo termine de abrir su mina de carbón', test: f => f.mine },
  { id: 'arreglo', group: 'realm', tier: 2, name: 'Como nueva', text: 'Que alguien arregle una construcción en ruinas', test: f => f.eth.arreglaRuina > 0 },
  { id: 'lampara', group: 'realm', tier: 2, name: 'Luz en las ventanas', text: 'Que un pueblo prenda sus lámparas de aceite', test: f => f.towns.some(v => v.lampsAt) },
  { id: 'ballenero', group: 'realm', tier: 3, name: 'Tres palos', text: 'Que un pueblo muy avanzado construya un barco ballenero', test: f => f.whaler },
  { id: 'alianza', group: 'realm', tier: 2, name: 'Mejor juntos', text: 'Que dos reinos firmen una alianza', test: f => f.dealt(r => r.state === 'ally') },
  { id: 'paz', group: 'realm', tier: 2, name: 'Basta de guerra', text: 'Que dos reinos en guerra firmen la paz', test: f => f.dealt(r => r.prev === 'war' && r.state === 'neutral') },
  { id: 'coronas', group: 'realm', tier: 3, name: 'Tres coronas', text: 'Que reinen 3 reyes o reinas a la vez en el mismo mundo', goal: 3, test: f => f.kings.length },
  { id: 'ladrillo', group: 'realm', tier: 2, name: 'Ladrillo a ladrillo', text: 'Que un pueblo levante una casa de ladrillo', test: f => f.towns.some(v => v.huts?.some(h => f.built(h)?.brick)) },
  { id: 'escudo', group: 'realm', tier: 1, name: 'A cubierto', text: 'Que un guerrero se haga su escudo', test: f => f.shield },
  { id: 'guardia', group: 'realm', tier: 1, name: 'Acá no pasás', text: 'Que un guerrero de guardia espante a un animal peligroso', test: f => f.guarded },
  { id: 'hermanos', group: 'realm', tier: 3, name: 'Vienen los nuestros', text: 'Que los guerreros de un pueblo hermano lleguen a defender a otro', test: f => f.eth.guardiaHermano > 0 },
  { id: 'puntales', group: 'realm', tier: 2, name: 'Otra vez adentro', text: 'Que un pueblo vuelva a abrir una mina que se derrumbó', test: f => f.eth.minaApuntalada > 0 },
  { id: 'planes', group: 'realm', tier: 1, name: 'Cambio de planes', text: 'Que un pueblo deje una obra que no lo convence', test: f => f.eth.dejaObra > 0 },

  { id: 'volcan', group: 'god', tier: 1, name: 'Furia', text: 'Hacé entrar en erupción un volcán', test: f => f.did.erupcion > 0 },
  { id: 'tierra', group: 'god', tier: 1, name: 'Tierra nueva', text: 'Sacá del agua 300 casillas de tierra', goal: 300, test: f => f.did.tierra ?? 0 },
  { id: 'arca', group: 'god', tier: 2, name: 'El arca', text: 'Soltá con tu mano 25 seres distintos', goal: 25, test: f => f.freed },
  { id: 'cero', group: 'god', tier: 2, name: 'De la nada', text: 'Llegar a 20 habitantes en un mundo que empezó desde cero', goal: 20, test: f => (f.start === 'zero' ? f.people : 0) },
  { id: 'mano', group: 'god', tier: 1, name: 'Por el aire', text: 'Levantá a una criatura con la mano', test: f => f.did.mano > 0 },
  { id: 'meteoro', group: 'god', tier: 1, name: 'Piedra del cielo', text: 'Hacé caer un meteorito', test: f => f.did.meteoro > 0 },
  { id: 'balanza', group: 'god', tier: 2, name: 'La mitad', text: 'Usá la balanza', test: f => f.did.balanza > 0 },
  { id: 'pinceles', group: 'god', tier: 2, name: 'Pintor de mundos', text: 'Pintá cerezos, selva, sabana, desierto, nieve y mar helado', goal: 6, test: f => LANDS.filter(k => f.did['pinta_' + k] > 0).length },
  { id: 'sana', group: 'god', tier: 3, name: 'La tierra perdona', text: 'Que la tierra radiactiva de una bomba gigante termine de sanar con los días', test: f => f.eth.tierraSana > 0 },
  { id: 'noe', group: 'god', tier: 3, name: 'No falta ninguno', text: 'Soltá con tu mano 50 seres distintos', goal: 50, test: f => f.freed },
  { id: 'tortuga', group: 'god', tier: 2, name: 'Dale, arriba', text: 'Con tu mano, ayudá a girarse a una tortuga que quedó patas arriba', test: f => f.did.tortuga > 0 },
  { id: 'sol', group: 'god', tier: 1, name: 'Que salga el sol', text: 'Usá el poder Sol', test: f => f.did.sol > 0 },
  { id: 'elementos', group: 'god', tier: 2, name: 'Los elementos', text: 'Usá fuego, lava, agua y terremoto', goal: 4, test: f => ['fire', 'lava', 'water', 'quake'].filter(k => f.did['echa_' + k] > 0).length },
  { id: 'enjambre', group: 'god', tier: 2, name: 'Buscan casa', text: 'Soltá hormigas o abejas y que elijan entre todas dónde hacer su nido', test: f => f.eth.enjambreElige > 0 },

  { id: 'varado', group: 'secret', tier: 1, name: 'Fuera del agua', text: 'Un tiburón, una ballena o una orca quedó fuera del agua', test: f => f.beached },
  { id: 'actor', group: 'secret', tier: 1, name: 'Gran actuación', text: 'Una pata se hizo la herida y un zorro le creyó', test: f => f.eth.zorroEnganado > 0 },
  { id: 'panal', group: 'secret', tier: 1, name: 'No se toca', text: 'Las abejas mataron a quien molestó su panal', test: f => f.stung },
  { id: 'nadar', group: 'secret', tier: 2, name: 'Mal día para nadar', text: 'Un tiburón cazó a un animal de tierra', test: f => f.sharkOnLand },
  { id: 'cueva', group: 'secret', tier: 1, name: 'Esta cueva es mía', text: 'Dos osos se desafiaron por la misma cueva', test: f => f.eth.cuevaDesafio > 0 },
  { id: 'rayo', group: 'secret', tier: 1, name: 'Del cielo', text: 'Un rayo prendió fuego el bosque', test: f => f.did.rayo > 0 },
  { id: 'muerta', group: 'secret', tier: 1, name: 'La mejor actriz', text: 'Una culebra se hizo la muerta y el cazador le creyó', test: f => f.eth.culebraEngaña > 0 },
  { id: 'piedrita', group: 'secret', tier: 1, name: 'Ladrón de piedritas', text: 'Un pingüino le robó una piedra del nido al vecino', test: f => f.eth.pinguinoRoba > 0 },
  { id: 'pisada', group: 'secret', tier: 1, name: 'Mirá dónde pisás', text: 'Alguien pisó un escorpión y se llevó un pinchazo', test: f => f.eth.escorpionPica > 0 },
  { id: 'soga', group: 'secret', tier: 2, name: 'La que se escapó', text: 'Una ballena arponeada cortó la soga y se fue', test: f => f.eth.cortaSoga > 0 },
  { id: 'rompehielos', group: 'secret', tier: 1, name: 'Rompehielos', text: 'Una explosión o un terremoto partió el hielo del mar', test: f => f.eth.hieloRoto > 0 },
  { id: 'cena', group: 'secret', tier: 1, name: 'Cena para uno', text: 'Una araña se comió al macho que la vino a ver', test: f => f.eth.aranaComeMacho > 0 },
  { id: 'espuma', group: 'secret', tier: 1, name: 'Perfume raro', text: 'Un erizo probó un sabor nuevo y se untó las púas con espuma', test: f => f.eth.erizoEspuma > 0 },
  { id: 'arrebato', group: 'secret', tier: 1, name: '¡Era mía!', text: 'Un macho de nutria marina le sacó la comida de las manos a una hembra', test: f => f.eth.marinaRoba > 0 },
  { id: 'lentos', group: 'secret', tier: 1, name: 'Guerra en cámara lenta', text: 'Dos corales se pelearon por el lugar a puro tentáculo', test: f => f.eth.coralPelea > 0 },
];
const BY_ID = Object.fromEntries(LIST.map(a => [a.id, a]));

// ---- lo ganado ----
const KEY = 'simuladorbox.logros';
// got: { id: { at, world, day } }; best: la mejor cuenta de los que llevan número; did: lo que hizo quien juega; freed: qué soltó.
export const state = { got: {}, best: {}, did: {}, freed: [] };
const plain = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(o) {                                                      // suma, nunca saca: puede haber otra pestaña abierta con lo suyo
  if (!plain(o)) return;
  for (const [id, g] of Object.entries(plain(o.got) ? o.got : {})) if (BY_ID[id] && plain(g)) state.got[id] ??= { at: String(g.at ?? ''), world: String(g.world ?? ''), day: +g.day || 1 };
  for (const k of ['best', 'did']) for (const [id, n] of Object.entries(plain(o[k]) ? o[k] : {})) if (Number.isFinite(n)) state[k][id] = Math.max(state[k][id] ?? 0, n);
  if (Array.isArray(o.freed)) state.freed = [...new Set([...state.freed, ...o.freed.filter(k => typeof k === 'string')])];
}
const read = () => { try { merge(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch {} };
let dirty = false;
export function flush() {
  if (!dirty) return;
  read(); dirty = false;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
read();

export const has = id => !!state.got[id];
export const total = LIST.length;
export const count = () => LIST.filter(a => has(a.id)).length;
export const progress = a => Math.min(a.goal ?? 1, Math.floor(state.best[a.id] ?? 0));
// Lo que hace quien juega: 'persona', 'erupcion', 'mano', 'meteoro', 'balanza', 'sol', 'tortuga', 'echa_' + elemento, 'pinta_' + bioma, 'tierra' (con cuántas casillas). Y 'rayo', que se ve en un instante y no queda anotado en el mundo.
export function did(what, n = 1) { if (n > 0) { state.did[what] = (state.did[what] ?? 0) + n; dirty = true; } }
export function freed(id) { if (!state.freed.includes(id)) { state.freed.push(id); dirty = true; } }

// Una cuenta nueva: guarda la mejor y dice si con esto se gana.
export function win(a, value, world, day) {
  if (a.goal && value > (state.best[a.id] ?? 0)) { state.best[a.id] = value; dirty = true; }
  if (!(a.goal ? value >= a.goal : value)) return false;
  state.got[a.id] = { at: new Date().toISOString(), world, day }; dirty = true;
  return true;
}
