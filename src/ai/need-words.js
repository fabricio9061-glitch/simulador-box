// Cómo se dice lo que le pide el cuerpo. Los cuadros de la ficha («Satisfecho», «Con hambre») y lo que piensa («Tengo hambre») salen de
// las mismas marcas: así nunca se contradicen. v va de 0 (vacío) a 1 (lleno).
export const FULL = 0.7, LOW = 0.4, WORN = 0.3;                          // desde FULL no le falta; por debajo de LOW (o de WORN, la energía) está mal

export const foodWord = (v, ga) => v >= FULL ? ga('Satisfecho', 'Satisfecha') : v >= LOW ? 'Con hambre' : ga('Hambriento', 'Hambrienta');
export const waterWord = (v, ga) => v >= FULL ? 'Sin sed' : v >= LOW ? 'Con sed' : ga('Sediento', 'Sedienta');
export const restWord = (v, ga, low = WORN) => v >= FULL ? ga('Descansado', 'Descansada') : v >= low ? ga('Cansado', 'Cansada') : ga('Agotado', 'Agotada');

// Lo mismo, dicho por él. Sin hambre también se come: un bocado más.
export const hungerSay = v => v >= FULL ? 'Todavía me entra un bocado' : v >= LOW ? 'Tengo hambre' : 'Tengo mucha hambre';
export const thirstSay = v => v >= FULL ? 'No tengo sed, pero me viene bien un trago' : v >= LOW ? 'Tengo sed' : 'Tengo mucha sed';
export const tiredSay = (v, fem, low = WORN) => v >= FULL ? null : v >= low ? `Estoy ${fem ? 'cansada' : 'cansado'}` : `Estoy ${fem ? 'agotada' : 'agotado'}`;

// El sueño, que no es el cansancio (ai/sleep.js).
export const sleepWord = (v, ga) => v >= FULL ? 'Sin sueño' : v >= LOW ? 'Con algo de sueño' : v >= 0.15 ? 'Con sueño' : ga('Muerto de sueño', 'Muerta de sueño');
export const sleepySay = (v, fem) => v >= FULL ? 'Ya es hora' : v >= 0.15 ? 'Tengo sueño' : `Estoy ${fem ? 'muerta' : 'muerto'} de sueño`;
export const windWord = (v, puff) => puff || v < 0.2 ? 'Sin aliento' : v < 0.7 ? 'Agitándose' : 'Con aliento';

// Las mismas ganas, dichas como las hace cada especie: el mono baja a una mata, no a la orilla; el buitre no caza.
export const WANT_OF = {
  Eat: { anteater: 'buscar hormigas' }, Hide: { anteater: 'alejarse del otro' }, Spar: { anteater: 'plantarse frente al otro' }, Den: { heron: 'juntar ramitas para el nido', squirrel: 'armar su nido' }, Brood: { heron: 'cuidar el nido' }, Move: { heron: 'probar en otra laguna' },
  Rest: { spider: 'esperar en el centro de su tela' }, Call: { spider: 'encontrar una hembra' },
  Forage: { penguin: 'juntar piedritas para el nido', monkey: 'bajar por bayas o fruta caída', toucan: 'bajar por bichos y bayas', crab: 'escarbar la arena mojada' },
  Graze: { tortoise: 'comer pasto', turtle: 'comer algas', tadpole: 'comer algas' },
  Hunt: { orca: 'cazar', camazotz: 'sangre', dragon: 'llevarse una oveja o una vaca', scorpion: 'esperar a que pase un bicho', chameleon: 'buscar una mata con bichos', lizard: 'salir a cazar bichos', hedgehog: 'salir a olfatear bichos', mole: 'cavar en busca de isocas', polar: 'cazar focas', vulture: 'buscar un animal muerto', toucan: 'robar un nido sin cuidar' },
};
