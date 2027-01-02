// De quién habla una noticia, para ponerle su dibujo en el Historial: la primera especie que se nombra. Los nombres salen de las tablas del
// juego (una especie nueva entra sola); en MORE van las crías y las hembras que se llaman distinto. Uno que no se reconoce: null.
import { FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';

const MORE = { dragon: ['dragona', 'dragones'], bear: ['osa', 'osito', 'osezno'], polar: ['oso polar', 'osito polar', 'ositos polares', 'osos polares'], axolotl: ['ajolotes', 'ajolotito'], octopus: ['pulpa', 'pulpito'], seapez: ['alevines en el mar', 'pez', 'peces', 'alevín', 'alevines'], frog: ['renacuajo', 'ranita'],
  duck: ['pata', 'patito'], bat: ['murcielaguito'], whale: ['ballenita'], seal: ['foquita'], leopard: ['focas leopardo', 'foca leopardo'], turtle: ['tortuga', 'tortuguita'], tortoise: ['tortuga de tierra', 'tortuguita de tierra', 'tortuguitas de tierra', 'tortugas de tierra'], crab: ['cangreja', 'cangrejito'],
  caiman: ['cocodrilito'], monkey: ['monito', 'mona', 'tropa'], eagle: ['aguilucho'], chameleon: ['camaleones'], lizard: ['lagartijas', 'lagartija'], seaotter: ['nutria marina', 'nutrias marinas'], coral: ['corales'], anthills: ['hormiga', 'hormiguero', 'termita', 'termitero'], hives: ['abeja', 'panal', 'enjambre', 'colmena'],
  mole: ['topo'], fairy: ['hada', 'hadas'], squirrel: ['ardilla', 'ardillas'], hedgehog: ['erizo'], urchin: ['erizo de mar', 'erizos de mar'], scorpion: ['escorpión', 'escorpiones'], toucan: ['tucán', 'tucanes'], meerkat: ['suricata'], gorilla: ['gorilas'], kraken: ['kraken'], camazotz: ['camazotz'], coloso: ['colosos'], sobek: ['sobek'], aracne: ['aracne'], socavon: ['socavones'], encono: ['enconos'], raigon: ['raigones'], amasijo: ['amasijos'], engendro: ['engendros'], lobizon: ['lobizón', 'lobizones'], atomo: ['atomosaurios'], bigfoot: ['pie grande'], penguin: ['pingüina', 'pingüinito'], lion: ['leones', 'leona', 'leoncito'] };
let names = null;
function build() {
  const all = new Map(), put = (n, k) => { const t = n?.toLowerCase().replace(/ \(.*\)/, ''); if (t && !all.has(t)) all.set(t, k); };
  for (const [k, l] of Object.entries(MORE)) for (const n of l) put(n, k);
  for (const [k, s] of Object.entries(SPECIES)) if (k !== 'human') { put(s.name, k); for (const n of Object.values(s.names ?? {})) put(n, k); }
  for (const [k, f] of Object.entries(FOODWEB)) if (k !== 'human') put(f.name, k);
  names = [...all].sort((a, b) => b[0].length - a[0].length);              // el más largo primero: «tortuga de tierra» antes que «tortuga»
}
const seen = new Map();
export function speciesIn(text) {
  if (seen.has(text)) return seen.get(text);
  if (!names) build();
  const t = text.toLowerCase(); let who = null, at = 1e9;
  for (const [n, k] of names) {
    const i = t.search(new RegExp(`(?<!\\p{L})${n}(s|es)?(?!\\p{L})`, 'u'));
    if (i >= 0 && i < at) { at = i; who = k; }
  }
  if (seen.size > 600) seen.clear();
  seen.set(text, who); return who;
}
