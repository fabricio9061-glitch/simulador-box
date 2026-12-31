// Instantáneas de muestra. Estos datos no se leen ni se guardan en una partida.
const animales = [
  {
    nombre: 'Alce', datos: 'Macho · adulto · 70 días · generación 0', imagen: 'macho',
    globo: 'Zzz… con una oreja atenta.', estado: 'estado-Z', accion: 'Durmiendo',
    motivo: 'Se despierta si oye peligro o termina de descansar.',
    valores: [100,84,100,43,100,86,87,38,47,51],
    hojas: [
      ['Qué piensa', 'Descansa al reparo de los pinos. Si algo se acerca, va a intentar reconocer el ruido antes de levantarse.', 'Recuerda el olor de un lobo junto a la orilla.'],
      ['Cómo es', 'Desconfiado. Prefiere andar solo y vigila antes de acercarse al agua.', 'Desde que escapó de un lobo, se arriesga menos.'],
      ['Cuerpo', 'Tiene la cornamenta completa. Puede embestir para defenderse.', 'No tiene heridas.'],
      ['Qué percibe', 'Con los ojos cerrados, se guía por el oído y el olfato.', 'Por ahora solo oye el viento.'],
      ['Los suyos', 'No está en grupo. No conoce a sus padres.', 'Todavía no tuvo crías.'],
      ['Qué come', 'Busca hojas, brotes y plantas acuáticas.', 'La última vez comió a orillas del lago.'],
      ['Su lugar', 'Descansa en un claro del bosque nevado.', 'Conoce un paso entre los pinos para bajar al agua.'],
      ['Su vida', 'Día 62 · Escapó de una manada de lobos.', 'Día 70 · Volvió al claro para descansar.']
    ]
  },
  {
    nombre: 'Alce hembra', datos: 'Hembra · adulta · 48 días · generación 0', imagen: 'hembra',
    globo: 'Ese bramido… voy a ver quién es.', estado: 'estado-alegria', accion: 'Sigue un bramido',
    motivo: 'Oyó a otro alce al norte y va a buscarlo.',
    valores: [100,97,94,89,100,94,82,38,64,79],
    hojas: [
      ['Qué piensa', 'Quiere descubrir qué alce bramó. Se acerca despacio y vuelve a escuchar.', 'Si huele a un depredador, puede cambiar de rumbo.'],
      ['Cómo es', 'Curiosa. Suele acercarse a los sonidos que reconoce.', 'Explora caminos nuevos aunque vaya sola.'],
      ['Cuerpo', 'No tiene astas. Si la acorralan, se defiende a patadas.', 'No tiene heridas.'],
      ['Qué percibe', 'Oyó un bramido al norte del claro.', 'Todavía no ve al otro alce.'],
      ['Los suyos', 'Anda sola. No conoce a sus padres.', 'Todavía no tuvo crías.'],
      ['Qué come', 'Prefiere las hojas y los brotes tiernos.', 'Hoy comió cerca del agua.'],
      ['Su lugar', 'Se mueve entre el lago y los pinos.', 'Suele descansar junto al bosque.'],
      ['Su vida', 'Día 42 · Encontró un paso al lago.', 'Día 48 · Oyó bramar a otro alce.']
    ]
  }
];
const temas = [
  ['Mente','ic-think'], ['Carácter','ic-self'], ['Cuerpo','ic-sword'], ['Sentidos','ic-watch'],
  ['Los suyos','ic-pals'], ['Comida','ic-berry'], ['Lugar','ic-home'], ['Vida','ic-life']
];
// El orden y el significado de livingTiles en src/main.js.
const medidas = [
  ['Salud','hp','#bd5158','Cuánto daño puede soportar. Se recupera al sanar.'],
  ['Comida','food','#c69735','Cuánto le dura lo que comió. Baja si pasa hambre.'],
  ['Energía','nrg','#3e89b7','Se gasta con la actividad y vuelve al descansar.'],
  ['Sueño','sleep','#7366af','Sube al dormir. Cuando se llena, ya descansó.'],
  ['Aliento','wind','#449785','Cuánto puede correr de un tirón antes de aflojar.'],
  ['Agua','water','#337dbb','Sube cuando toma agua. Baja con la sed.'],
  ['Reservas','fat','#b48c55','Grasa que puede gastar si pasa hambre o frío.'],
  ['Temperatura','warm','#659c43','Temperatura del cuerpo. Ahora está dentro de lo normal.'],
  ['Vida','life','#679841','Porcentaje de vida que le quedaría según su edad y salud.'],
  ['Calma','calma','#8068b4','Baja con los sustos. Sube cuando se siente a salvo.']
];
const pueblos = [
  { nombre:'Nenúfares', bandera:'roja', guia:'mia', dias:3,
    avisos:[
      ['estado-gripe','1 persona enferma sin sanador','Bianco tiene gripe y no hay quien lo atienda.'],
      ['ic-home','2 personas duermen afuera','Teo y Bianco todavía no tienen casa.'],
      ['ic-wheat','Queda comida para 3 días','La reserva alcanza para las seis personas del pueblo.'],
      ['ic-log','Falta madera','Luna necesita madera para terminar la casa.']
    ] },
  { nombre:'Pajabrava', bandera:'celeste', guia:'fermin', dias:4,
    avisos:[
      ['ic-home','2 personas sin casa','Clara y Félix duermen al aire libre.'],
      ['ic-log','Falta madera','Abel necesita más madera para construir.']
    ] }
];
const personas = {
  mia:      ['Mía',      0, 42, 'Vocera',       'Duerme en casa',     'ic-crown'],
  teo:      ['Teo',      0, 45, 'Comerciante',  'Duerme afuera',      'ic-sack'],
  bianco:   ['Bianco',   0, 33, 'Granjero',     'Tiene gripe',        'ic-wheat'],
  luna:     ['Luna',     0, 76, 'Constructora', 'Duerme en casa',     'ic-axe'],
  bautista: ['Bautista', 0, 79, 'Leñador',      'Vuelve a casa',      'ic-log'],
  emma:     ['Emma',     0, 19, 'Recolectora',  'Junta bayas',        'ic-berry'],
  fermin:   ['Fermín',   1, 61, 'Rey',          'Duerme en casa',     'ic-crown'],
  valentin: ['Valentín', 1, 35, 'Comerciante',  'Viaja a Nenúfares',  'ic-sack'],
  celia:    ['Celia',    1, 58, 'Granjera',     'Vuelve a casa',      'ic-wheat'],
  abel:     ['Abel',     1, 42, 'Constructor',  'Busca madera',       'ic-axe'],
  felix:    ['Félix',    1, 39, 'Leñador',      'Corta un árbol',     'ic-log'],
  clara:    ['Clara',    1, 38, 'Recolectora',  'Junta manzanas',     'ic-fruit']
};
const viajes = [
  ['teo','Una lanza, una azada y 3 bayas','Lleva una lanza y una azada de madera, además de tres bayas. Paró a dormir al aire libre.'],
  ['valentin','3 bayas y 3 manzanas','Va a vender tres bayas y tres manzanas. Todavía está en camino.']
];
const tratados = [
  ['Habitantes',6,'pals','Seis personas viven en este pueblo.'],
  ['Soldados',0,'sword','Nadie se dedica a defender el pueblo.'],
  ['Aliados',0,'calm','Todavía no firmaron ninguna alianza.'],
  ['Guerras',0,'fire','Están en paz con todos los pueblos.']
];
