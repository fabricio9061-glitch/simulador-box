import { FOODWEB, PRODUCERS } from './foodweb.js';

// De esas presas, las que come solo de chicas: 'cría' (el pichón, el pollito) o 'chica' (todavía no creció del todo). La ficha lo dice así:
// el tucán roba pichones de garza, nunca una garza grande. Si un cazador nuevo no puede con el adulto, va acá.
export const ONLY_YOUNG = {
  toucan: { heron: 'cría', parrot: 'cría' },                             // los pichones de los nidos solos
  snake: { chicken: 'cría', tortoise: 'cría', rabbit: 'cría' }, cobra: { chicken: 'cría', tortoise: 'cría', meerkat: 'cría', rabbit: 'cría' }, viper: { rabbit: 'cría', meerkat: 'cría' },
  cat: { rabbit: 'cría' },
  boa: { pig: 'cría', boar: 'cría', cerdoli: 'cría', monkey: 'cría' },                          // una gallina grande no le entra
  fox: { turtle: 'cría', tortoise: 'cría' },                             // con el caparazón todavía blando
  crab: { turtle: 'cría' }, scorpion: { scorpion: 'chica' },
  eagle: { turtle: 'cría', penguin: 'cría', seaotter: 'cría', caiman: 'cría', tortoise: 'chica' },          // las tortugas grandes pesan demasiado
  shark: { whale: 'cría' }, leopard: { seal: 'cría' },
  jaguar: { elephant: 'cría' },
  ratel: { rabbit: 'cría' },                                          // con uno grande no puede nadie
  caiman: { caiman: 'cría', elephant: 'cría' },                                            // con mucha hambre, las ajenas
  duck: { carpa: 'chica', pezsol: 'chica' }, heron: { trucha: 'chica', piranha: 'chica' }, piranha: { carpa: 'chica', pezsol: 'chica' },
  bagre: { carpa: 'chica', pezsol: 'chica' }, mero: { caballa: 'chica', lisa: 'chica', pezloro: 'chica', lenguado: 'chica' },
  trucha: { trucha: 'chica', duck: 'cría' },
};
const KID = { meerkat: 'Suricatita', rabbit: 'Conejito', elephant: 'Elefantito', penguin: 'Pichón de pingüino', seal: 'Cría de foca', leopard: 'Cría de foca leopardo', seaotter: 'Cría de nutria marina', axolotl: 'Ajolotito', octopus: 'Pulpito', heron: 'Pichón de garza', parrot: 'Pichón de loro', chicken: 'Pollito', duck: 'Patito', turtle: 'Tortuguita marina', tortoise: 'Tortuguita de tierra', caiman: 'Cocodrilito', whale: 'Ballenita' };
// Cómo se llama lo que come esa especie, con la edad si es solo de chico.
export const preyLabel = (hunter, prey) => {
  const how = ONLY_YOUNG[hunter]?.[prey], name = FOODWEB[prey]?.name;
  return !name ? PRODUCERS[prey] ?? null : how === 'cría' ? KID[prey] ?? `Cría de ${name.toLowerCase()}` : how ? `${name} chica` : name;
};
