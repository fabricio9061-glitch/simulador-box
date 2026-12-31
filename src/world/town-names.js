// Cómo se llaman los pueblos. Lo pidió el dueño (31 dic): siempre salían los mismos, en el mismo orden, y quería poder cambiarlos.
// En la vida real un lugar se llama por lo que tiene alrededor (Puerto..., Sierra..., Arenal...): la gente mira dónde se instala y a veces lo nombra por eso.
// Sale de Math.random y no del azar de la isla: el nombre no cambia nada de lo que pasa, y así la misma isla no repite nombres.
import { B, BIOMES } from './biomes.js';
import { RACES } from '../data/races.js?v=831';
import { allVillages, factionOf } from './kingdoms.js';
import { tidyName } from './own-name.js?v=831';

const list = s => s.split(',').map(q => q.trim());
const ANY = list(`Valdoro, Pinoalto, Rocanegra, Brisaclara, Sauceda, Altamira, Robledal, Fuentesol, Lomaverde, Villacorza, Peñaroja, Valleluz, Arroyuelo, Montenegro, Riosanto, Campoalegre, Piedralba, Vallehondo, Aguamansa,
  Trigales, Nogalera, Cerroviejo, Marisma, Dosríos, Espinar, Lunaria, Zarzal, Olmeda, Calderas, Ventisca, Juncal, Buenavista, Tierraclara, Villanueva, Solana, Miralejos, Tresfuegos, Campohondo, Almendral, Cañaveral, Molinares,
  Hornillos, Santaluz, Villaserena, Tierrabuena, Alborada, Casablanda, Horizonte, Manzanares, Romeral, Tomillar, Alameda, Pastoreo, Lindero, Encrucijada, Cuatrovientos, Vallegrande, Villaluna, Bellavista, Hontanar, Labranza,
  Rincón Alegre, Loma del Sol, Paso Viejo, Monte Calmo, Prado Largo, Campo Claro, Fuente Vieja, Los Aromos, Los Tilos, La Esperanza, La Querencia, La Porfía, Las Cenizas, Tres Lomas, Agua Buena, Buen Reparo`);
// Por lo que se ve desde ahí.
const NEAR = {
  sea: list('Puerto Claro, Bahía Mansa, Caletar, Punta Brava, Salinas, Costa Dorada, Marazul, Rompeolas, Puerto Viejo, Arenablanca, Gaviotas, Cabo Sereno, Faro Hondo, Vientomar, Caracolas, Buenamar, Las Redes, Playa Honda'),
  lake: list('Lagunar, Aguaclara, Ribera, Laguna Larga, Totoral, Los Sauces, Orillas, Dos Lagunas, Carrizal, Espejo de Agua, Remanso, Vado Hondo, Las Garzas, Nenúfares'),
  rock: list('Cumbres, Piedra Alta, Sierra Parda, Peñasco, Riscal, Portezuelo, Altos del Cóndor, Quebrada Honda, Cantera, Cerro Pelado, Montealto, Mirador, La Cornisa, Pie de Sierra'),
  desert: list('Arenal, Oasis Viejo, Sequedal, Dunas, Tierra Colorada, Cardonal, Sol Bravo, Médanos, Los Cactus, Vientoseco, Polvaredas, Sombra Larga, Salitral'),
  savanna: list('Pajonal, Acacias, Llano Dorado, Pastizales, Baobab, Llanura Grande, Sabanera, Pajabrava, Sol de Llano, Los Espinillos, Campo Rubio, Horizontes'),
  jungle: list('Verdehondo, Lianas, Monte Cerrado, Palmares, Helechal, Tucanes, Hojarasca, Lluvia Grande, Selvaviva, El Follaje, Orquídeas, Los Monos'),
  cold: list('Nevada, Escarcha, Vientoblanco, Hielo Viejo, Invernada, Tundral, Carámbano, Blancaluz, Abrigo Hondo, Aguanieve, Los Alces, Helada Grande'),
  wood: list('Hayedo, Bosque Viejo, Encinar, Castañar, Pinares, Umbría, Musgoso, Claro del Monte, Abedules, Leñar, Arboleda, Maderal, Los Ciervos, Setal'),
  cherry: list('Cerezal, Rosaleda, Flor de Guindo, Valle Rosado, Pétalos, Los Guindos, Primavera, Guindal'),
};
const MORE = {
  alien: list('Xelune, Ovalia, Miruun, Tessari, Luzaé, Ondoru, Ziralia, Vaelun, Ithoma, Nyxara, Quorim, Solveth, Axuma, Helioru, Pulsara, Orbiane, Umelai, Zenthu, Korúa, Lyrán, Isuvel, Taoneth, Weyru, Astrae, Maelith, Ruvion'),
  dwarf: list('Martillo Viejo, Fraguanegra, Barbaférrea, Salón del Eco, Oro Callado, Tres Yunques, Puertapiedra, Cobrizal, Gran Veta, Roca Dormida, Pilares, Carbonera, Mazahonda, Escudo Roto, Bóveda Alta, Cincel, Gemaluz, Picoduro, Hondonada, Forja del Abuelo, Pozo Dorado, Runaférrea, Muralla Honda, Basalto'),
  orc: list('Diente Partido, Hacha Mellada, Barro Negro, Cuerno Torcido, Rugido, Sangre Seca, Tres Cráneos, Fogata Brava, Espina Larga, Puerta de Huesos, Maza Grande, Lomo de Jabalí, Mandíbula, Grito Largo, Ceniza Roja, Piel de Lobo, Tranco Pesado, Escudo Quemado, Olla Grande, Nudillo, Costilla de Mamut, Trueno Chico, Pelea Vieja, Mordida'),
  elf: list('Bruma Alta, Sendero de Hiedra, Hoja Dormida, Canto del Mirlo, Alba Verde, Corteza Clara, Luna entre Ramas, Estanque Quieto, Semilla Vieja, Sombra Dulce, Mil Hojas, Fronda, Helecho Azul, Voz del Bosque, Viento en Flor, Susurro, Ramaluz, Tejo Antiguo, Aguas de Plata, Polen, Raíz de Estrella, Rama Dormida, Brisa de Abril, Madreselva'),
  neander: list('Humo Largo, Cueva Honda, Mamut Dormido, Piedra Partida, Fuego de Todos, Diente de Oso, Hueso Pintado, Río de Piedras, Sombra de Roca, Lanza Vieja, Piel Caliente, Brasa Honda, Nieve Pisada, Reparo del Oso, Tres Piedras, Mano Roja, Huella Grande, Barranco, Sílex, Lomo de Bisonte, Carbón Frío, Loma del Fuego'),
};
export const townNames = race => (race ? [...RACES[race].towns, ...MORE[race]] : [...new Set([...ANY, ...Object.values(NEAR).flat()])]);
export const ALL_TOWNS = [...townNames(null), ...Object.keys(MORE).flatMap(townNames)];

// Qué hay alrededor: lo que ocupa por lo menos una parte de lo que se ve desde ahí.
const LAND = { [B.mountain]: 'rock', [B.snow]: 'rock', [B.desert]: 'desert', [B.savanna]: 'savanna', [B.jungle]: 'jungle', [B.frost]: 'cold', [B.forest]: 'wood', [B.cherry]: 'cherry' }, ENOUGH = { sea: 0.12, lake: 0.06, rock: 0.12 };
export function sights(grid, [cx, cy]) {
  const n = {}, R = 9; let all = 0;
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (!grid.inside(x, y) || Math.hypot(x - cx, y - cy) > R) continue;
    const i = y * grid.w + x, b = grid.map.bio[i], k = grid.lakeId?.[i] >= 0 ? 'lake' : BIOMES[b].water ? 'sea' : LAND[b]; all++;
    if (k) n[k] = (n[k] ?? 0) + 1;
  }
  return Object.keys(n).filter(k => n[k] / all >= (ENOUGH[k] ?? 0.3));
}
const pick = L => L[Math.floor(Math.random() * L.length)];
// Un nombre que nadie usa en la isla, tampoco un pueblo que se quedó vacío. at: dónde se instalaron.
export function townName(grid, root, race, at) {
  const used = new Set([...allVillages(root).map(v => factionOf(v).name), ...(grid.ghosts ?? []).map(g => g.name)]), free = L => L.filter(n => !used.has(n));
  if (!race && at && Math.random() < 0.6) { const here = sights(grid, at).map(k => free(NEAR[k])).filter(L => L.length); if (here.length) return pick(pick(here)); }
  const L = free(race ? townNames(race) : ANY); if (L.length) return pick(L);
  for (let k = 2; ; k++) { const M = free(townNames(race).map(n => `${n} ${k}`)); if (M.length) return pick(M); }   // se usaron todos
}

// Quien juega le cambia el nombre. Los que se acuerdan de ese pueblo ya lo nombran como se llama ahora; lo escrito en el Historial queda con el nombre de antes.
// Devuelve null si quedó igual, 'taken' si ya hay otro que se llama así, o el nombre anterior.
export function renameTown(w, grid, root, v, text) {
  const name = tidyName(text), old = factionOf(v).name; if (!name || name === old) return null;
  const same = n => n.toLowerCase() === name.toLowerCase();
  if (allVillages(root).some(t => t !== v && same(factionOf(t).name)) || grid.ghosts?.some(g => same(g.name))) return 'taken';
  v.faction = { ...factionOf(v), name };
  const swap = o => {                                                       // en lo que saben y lo que vivieron: el pueblo va en place (o tp), y a veces también en name
    if (!o || typeof o !== 'object') return;
    if (o.place === old) { o.place = name; if (o.name === old) o.name = name; }
    if (o.tp === old) o.tp = name;
    for (const q of Object.values(o)) swap(q);
  };
  for (const e of w.query('Brain')) {
    const b = w.get(e, 'Brain'); swap(b.hum?.life); swap(b.hum?.news); if (b.moved?.from === old) b.moved.from = name;
    const wall = w.get(e, 'Person')?.renown?.t?.wall; if (wall?.of === old) wall.of = name;
  }
  for (const t of allVillages(root)) { swap(t.talk); swap(t.brew); }
  for (const e of w.query('Structure')) { const st = w.get(e, 'Structure'); if (st.town === old) st.town = name; if (st.faction === old && (st.village ?? 0) === (v.id ?? 0)) st.faction = name; }
  return old;
}
