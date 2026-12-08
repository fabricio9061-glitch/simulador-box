import { BIOMES } from '../world/biomes.js';

// Herramientas, agrupadas por categoría. brush = pincel de terreno, zone = granja, build = obra, spawn = criatura.
export const TOOLS = [
  { id: 'move',  label: 'Mover',    color: '#9aa6c7', cat: null },
  { id: 'raise', label: 'Levantar', color: '#7d8c4b', cat: 'terrain', brush: 'raise' },
  { id: 'lower', label: 'Hundir',   color: '#2459a0', cat: 'terrain', brush: 'lower' },
  { id: 'wet',   label: 'Bosque',   color: '#3f8a34', cat: 'terrain', brush: 'wet' },
  { id: 'dry',   label: 'Sequía',   color: '#b9c35b', cat: 'terrain', brush: 'dry' },
  { id: 'volcano', label: 'Volcán', color: '#5a4a44', cat: 'terrain', god: 'volcano' },
  { id: 'erupt', label: 'Erupción', color: '#ff8c1a', cat: 'terrain', god: 'erupt' },
  { id: 'farm',  label: 'Granja',   color: '#a0703c', cat: 'build', zone: 'farm' },
  { id: 'fence', label: 'Cerca',    color: '#8a5a2b', cat: 'build', build: 1 },
  { id: 'palisade', label: 'Empalizada', color: '#8a5a2b', cat: 'build', build: 11 },
  { id: 'wall',  label: 'Muro',     color: '#8f939c', cat: 'build', build: 2 },
  { id: 'gate',  label: 'Puerta',   color: '#c58b4a', cat: 'build', build: 3 },
  { id: 'road',  label: 'Camino',   color: '#9a8f80', cat: 'build', build: 10 },
  { id: 'hut',   label: 'Choza',    color: '#d9a441', cat: 'build', build: 4 },
  { id: 'barracks', label: 'Cuartel', color: '#8f939c', cat: 'build', build: 5 },
  { id: 'mill',  label: 'Molino',   color: '#ece6d6', cat: 'build', build: 6 },
  { id: 'smithy', label: 'Herrería', color: '#4a4e57', cat: 'build', build: 7 },
  { id: 'healer', label: 'Sanación', color: '#f4f1ea', cat: 'build', build: 9 },
  { id: 'dock', label: 'Muelle', color: '#7a5230', cat: 'build', build: 8 },
  { id: 'plaza', label: 'Plaza', color: '#b4ab9c', cat: 'build', build: 14 },
  { id: 'apiary', label: 'Colmenar', color: '#e0b452', cat: 'build', build: 13 },
  { id: 'tavern', label: 'Taberna', color: '#b8562e', cat: 'build', build: 15 },
  { id: 'pile', label: 'Acopio', color: '#a0703c', cat: 'build', zone: 'pile' },
  { id: 'erase', label: 'Derribar', color: '#ff6b6b', cat: 'build', erase: true },
  { id: 'cow',   label: 'Vaca',     color: '#f4f1ea', cat: 'life', grp: 'farm', spawn: 'cow' },
  { id: 'sheep',  label: 'Oveja',   color: '#eeeae0', cat: 'life', grp: 'farm', spawn: 'sheep' },
  { id: 'goat',  label: 'Cabra',    color: '#e8e2d6', cat: 'life', grp: 'farm', spawn: 'goat' },
  { id: 'pig',   label: 'Cerdo',    color: '#f0b4a4', cat: 'life', grp: 'farm', spawn: 'pig' },
  { id: 'chicken', label: 'Gallina', color: '#c8783a', cat: 'life', grp: 'farm', spawn: 'chicken' },
  { id: 'human', label: 'Aldeano',  color: '#c0504d', cat: 'life', grp: 'farm', spawn: 'human' },
  { id: 'rabbit', label: 'Conejo',  color: '#b59a7a', cat: 'life', grp: 'meadow', spawn: 'rabbit' },
  { id: 'mouse', label: 'Ratón',    color: '#8a7460', cat: 'life', grp: 'meadow', spawn: 'mouse' },
  { id: 'fox',   label: 'Zorro',    color: '#d9772b', cat: 'life', grp: 'meadow', spawn: 'fox' },
  { id: 'snake', label: 'Serpiente', color: '#7a5a30', cat: 'life', grp: 'meadow', spawn: 'snake' },
  { id: 'deer',  label: 'Ciervo',   color: '#a8703f', cat: 'life', grp: 'forest', spawn: 'deer' },
  { id: 'boar',  label: 'Jabalí',   color: '#5a4434', cat: 'life', grp: 'forest', spawn: 'boar' },
  { id: 'bear',  label: 'Oso',      color: '#6b4a2e', cat: 'life', grp: 'forest', spawn: 'bear' },
  { id: 'wolf',  label: 'Lobo',     color: '#8d9299', cat: 'life', grp: 'forest', spawn: 'wolf' },
  { id: 'monkey', label: 'Monos', color: '#8a5a32', cat: 'life', grp: 'jungle', bug: 'monkey' },
  { id: 'jaguar', label: 'Yaguareté', color: '#e8a83a', cat: 'life', grp: 'jungle', bug: 'jaguar' },
  { id: 'anteater', label: 'Oso hormiguero', color: '#7e6e5c', cat: 'life', grp: 'jungle', bug: 'anteater' },
  { id: 'fish', label: 'Peces', color: '#7c8f86', cat: 'life', grp: 'water', bug: 'fish' },
  { id: 'duck', label: 'Patos', color: '#2f7a46', cat: 'life', grp: 'water', bug: 'duck' },
  { id: 'frog', label: 'Ranas', color: '#5a9e3c', cat: 'life', grp: 'water', bug: 'frog' },
  { id: 'turtle', label: 'Tortugas', color: '#3a8048', cat: 'life', grp: 'water', bug: 'turtle' },
  { id: 'crab', label: 'Cangrejos', color: '#d04a3a', cat: 'life', grp: 'water', bug: 'crab' },
  { id: 'caiman', label: 'Yacaré', color: '#5a6a2a', cat: 'life', grp: 'water', bug: 'caiman' },
  { id: 'shark', label: 'Tiburón', color: '#5f636b', cat: 'life', grp: 'water', bug: 'shark' },
  { id: 'owl', label: 'Búho', color: '#7a5230', cat: 'life', grp: 'birds', bug: 'owl' },
  { id: 'eagle', label: 'Águila', color: '#5a3a1e', cat: 'life', grp: 'birds', bug: 'eagle' },
  { id: 'vulture', label: 'Buitre', color: '#3a3030', cat: 'life', grp: 'birds', bug: 'vulture' },
  { id: 'swallow', label: 'Golondrinas', color: '#2a6fb0', cat: 'life', grp: 'birds', bug: 'swallow' },
  { id: 'flowers', label: 'Flores', color: '#e070b8', cat: 'life', grp: 'bugs', bug: 'flowers' },
  { id: 'hive', label: 'Panal', color: '#d9a03a', cat: 'life', grp: 'bugs', bug: 'hive' },
  { id: 'butterfly', label: 'Mariposas', color: '#f08a24', cat: 'life', grp: 'bugs', bug: 'butterfly' },
  { id: 'hopper', label: 'Saltamontes', color: '#6aa83a', cat: 'life', grp: 'bugs', bug: 'hopper' },
  { id: 'anthill', label: 'Hormiguero', color: '#b08a5a', cat: 'life', grp: 'bugs', bug: 'anthill' },
];
// Grupos de la pestaña Vida: pocas fichas en cada uno, con su nombre, para no tener que deslizar.
export const GROUPS = [
  { id: 'farm', label: 'Granja', icon: 'cow' },
  { id: 'meadow', label: 'Pradera', icon: 'rabbit' },
  { id: 'forest', label: 'Bosque', icon: 'deer' },
  { id: 'jungle', label: 'Selva', icon: 'monkey' },
  { id: 'water', label: 'Agua', icon: 'fish' },
  { id: 'birds', label: 'Aves', icon: 'owl' },
  { id: 'bugs', label: 'Bichos', icon: 'butterfly' },
];
export const CATS = [
  { id: 'terrain', label: 'Terreno', brush: true },
  { id: 'build', label: 'Construir', brush: true },
  { id: 'life', label: 'Vida' },
  { id: 'view', label: 'Ver' },
];
// Las 6 del menú radial (clic derecho).
export const RADIAL = ['move', 'raise', 'lower', 'fence', 'cow', 'human'];

import { iconURL } from './icons.js';
import { iconHD } from './icons-hd.js';

const art = (t, icons) => icons?.[t.spawn] ?? iconHD(t.id) ?? iconURL(t.id);
// Ayuda que aparece al pasar el ratón por cada ficha.
const TIPS = {
  move: 'Mover la cámara y elegir aldeanos, animales o edificios', raise: 'Levanta el terreno: del agua a la playa y de la llanura a la colina',
  lower: 'Hunde el terreno para hacer lagos y mar', wet: 'Más humedad: crecen pasto y bosque', dry: 'Seca el suelo: sabana y desierto',
  volcano: 'Levanta un volcán dormido donde hagas clic. Despierta solo, cada tantos días', erupt: 'Hace entrar en erupción al volcán más cercano al clic: la lava baja por la ladera',
  farm: 'Marca campos: los aldeanos aran, siembran y cosechan trigo', fence: 'Cerca de madera: encierra al ganado',
  wall: 'Muro de piedra: frena a los lobos', gate: 'Puerta: los aldeanos pasan y los animales no', hut: 'Choza con 2 camas. Sin camas libres no nacen hijos',
  barracks: 'Cuartel: entrena soldados contra lobos y osos', mill: 'Molino: hace pan con trigo', smithy: 'Herrería: hachas, picos y espadas',
  palisade: 'Empalizada: troncos con punta (1 de madera). Frena a los lobos antes de tener piedra',
  road: 'Camino de piedra: 1 de piedra por casilla. Por los caminos se camina más rápido',
  healer: 'Casa de sanación: un sanador trata la gripe y las mordidas infectadas',
  dock: 'Muelle en la orilla: arma balsas y botes de pesca',
  plaza: 'Plaza con fogón (8 de piedra, claro de 5x5): al atardecer se juntan a charlar, cantar y bailar; en invierno, a calentarse',
  apiary: 'Colmenar (6 de madera): colmenas de paja con abejas que hacen miel con las flores de alrededor',
  tavern: 'Taberna (14 de madera): de noche se toma hidromiel y cerveza, con música; adentro hace calor', pile: 'Zona de acopio: dejan ahí la carga si les queda más cerca', erase: 'Borra obras, campos y zonas de acopio',
  cow: 'Vacas y toros: se doman, dan leche', wolf: 'Lobos: cazan vacas, ovejas y conejos', sheep: 'Ovejas: dan lana', chicken: 'Gallinas: ponen huevos',
  rabbit: 'Conejos: se reproducen rápido; los cazan zorros, lobos, osos, serpientes y búhos', fox: 'Zorros: buenos cazadores de gallinas, patos, conejos y ratones',
  mouse: 'Ratones de campo: comen semillas, pasto y el trigo de los campos, y crían mucho. Los cazan zorros, serpientes y búhos',
  snake: 'Serpientes: acechan quietas en el pasto y atacan de golpe a ratones, conejos y gallinas. En invierno hibernan bajo tierra', bear: 'Osos: fuertes, hibernan en invierno', human: 'Aldeano: se suma a la aldea',
  deer: 'Ciervos: andan en manada por el bosque, pastan y comen bayas de las matas, y huyen rápido; los cazan lobos, osos y aldeanos', goat: 'Cabras: trepan colinas y montañas; se doman y dan leche',
  boar: 'Jabalíes: hozan en el bosque y comen bayas; las crías tienen rayas',
  pig: 'Cerdos: comen de todo, hozan y se revuelcan en el barro; se doman y viven en el corral',
  flowers: 'Flores silvestres: florecen según la estación y dan néctar a las abejas y las mariposas, que las polinizan',
  hive: 'Panal en un árbol de hoja: sus abejas juntan néctar y hacen miel. Los osos la roban y los aldeanos la cosechan',
  butterfly: 'Mariposas: revolotean de flor en flor tomando néctar',
  hopper: 'Saltamontes: comen pasto y saltan si alguien se acerca. Las gallinas y las ranas se los comen',
  duck: 'Patos: nadan en lagos, estanques y en el mar cerca de la costa; crían en agua dulce y en otoño migran al sur',
  frog: 'Ranas: en la orilla de lagos y estanques; cazan moscas con la lengua y croan de noche',
  owl: 'Búho: vive en un árbol del bosque; de noche caza ratones, conejos y murciélagos',
  eagle: 'Águila: anida en árboles altos, mejor en cerros; caza patos, conejos, ratones, serpientes y gallinas sueltas',
  swallow: 'Golondrinas: en primavera y verano cazan mariposas, moscas y saltamontes al vuelo',
  anteater: 'Oso hormiguero: va de hormiguero en hormiguero comiéndose las hormigas; si se las come todas, el hormiguero se muere',
  vulture: 'Buitre: anida en los riscos de la montaña y planea buscando cadáveres; limpia la carroña antes de que se pudra',
  fish: 'Peces: tocá un lago o el mar y se suman a sus peces. En tierra no pueden respirar y se mueren',
  shark: 'Tiburón: va en el mar, cerca de la costa; come peces y algún pato. Fuera del agua salada se muere',
  turtle: 'Tortugas marinas: viven en el mar; en verano, de noche, las hembras salen a la playa a enterrar sus huevos',
  crab: 'Cangrejos: cavan su cueva en la playa; salen al atardecer y de noche a comer lo que deja el mar',
  caiman: 'Yacaré: el cocodrilo de los bañados; vive en los lagos grandes, flota quieto con los ojos afuera, caza patos, ranas, peces y a los que bajan a tomar agua, y sale a la orilla a tomar sol',
  jaguar: 'Yaguareté: el gran felino del bosque; vive solo, descansa en las ramas y al atardecer caza monos, ciervos, jabalíes y conejos',
  monkey: 'Mono: aparece donde tocás y camina hasta los árboles; se une a la tropa más cercana. Comen frutas, bayas e insectos y dan la alarma si ven un cazador',
  anthill: 'Hormiguero: las hormigas hacen filas hasta la comida (cadáveres, bayas, néctar, semillas) y la llevan al nido. Si lo pisan, pican',
};
const tile = (t, icons, lock) => `<button class="tile${lock ? ' locked' : ''}" data-t="${t.id}" aria-pressed="false" aria-label="${t.label}" data-tip="${lock ? `Se desbloquea con ${lock}` : TIPS[t.id] ?? ''}"><img src="${art(t, icons)}" alt=""><span>${t.label}</span></button>`;
const TAB_ICON = { terrain: 'raise', build: 'fence', life: null, view: 'view' };
const TAB_TITLE = { terrain: 'Terreno: moldear el mundo', build: 'Construir: granjas, chozas, cercas, muros y más', life: 'Vida: animales, aldeanos, flores e insectos', view: 'Ver: mapa y leyenda' };

// Barra inferior con pestañas: control (mover, pausa, velocidad) a la izquierda y fichas de la pestaña abierta.
// ui = { onPick(tool), icons, brushValue(), onBrush(v), speeds, speed, onSpeed(s), viewButtons }
export function buildPanel(el, ui) {
  let tab = 'terrain', tool = TOOLS[0], speed = ui.speed, lastSpeed = speed || 1, group = 'farm';
  el.innerHTML = `<div class="tabs" role="tablist">${CATS.map(c => `<button class="tab" role="tab" data-c="${c.id}" title="${c.label}"><img src="${
    TAB_ICON[c.id] ? iconURL(TAB_ICON[c.id]) : ui.icons.cow}" alt=""><span>${c.label}</span></button>`).join('')}</div>
    <div class="banner" id="banner"></div>
    <div class="groups" id="groups" role="tablist" hidden></div>
    <div class="body">
      <div class="blk ctl">
        <button class="tile big" data-t="move" aria-pressed="true" title="Mover y seleccionar"><img src="${iconURL('move')}" alt=""><span>Mover</span></button>
        <div class="stack">
          <button class="tile" id="pauseBtn" title="Pausa (espacio)"><img alt=""><span></span></button>
          <button class="tile" id="speedBtn" title="Velocidad (1, 2, 3)"><img src="${iconURL('speed')}" alt=""><span></span></button>
        </div>
      </div>
      <div class="blk tiles" id="tiles"></div>
      <div class="blk extra" id="extra"></div>
    </div>
    <div class="more" id="more" hidden><i></i></div>`;
  const $ = s => el.querySelector(s);
  const syncSpeed = () => {
    $('#pauseBtn img').src = iconURL(speed ? 'pause' : 'play');
    $('#pauseBtn span').textContent = speed ? 'Pausa' : 'Seguir';
    $('#pauseBtn').setAttribute('aria-pressed', speed === 0);
    $('#speedBtn span').textContent = `x${speed || lastSpeed}`;
    $('#speedBtn').dataset.fast = (speed || lastSpeed) > 1;
  };
  const setSpeed = s => { speed = s; if (s) lastSpeed = s; ui.onSpeed(s); syncSpeed(); };
  $('#pauseBtn').onclick = () => setSpeed(speed ? 0 : lastSpeed);
  $('#speedBtn').onclick = () => { const i = ui.speeds.indexOf(speed || lastSpeed), next = ui.speeds.filter(v => v)[i % (ui.speeds.length - 1)]; setSpeed(next); };
  const sync = () => {
    el.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool.id));
    el.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-selected', b.dataset.c === tab));
  };
  let hidden = [];
  let openTab = id => {
    if (hidden.includes(id)) id = 'terrain';                 // pestaña oculta (Construir en Modo Dios)
    tab = id;
    const cat = CATS.find(c => c.id === id);
    if (id === 'view') {
      $('#groups').hidden = true;
      $('#tiles').innerHTML = ui.viewButtons.map(v => `<button class="tile" data-v="${v.id}" title="${v.label}"><img src="${iconURL(v.icon)}" alt=""><span>${v.label}</span></button>`).join('');
      $('#extra').innerHTML = `<div class="legend">${BIOMES.map(b => `<span><i style="background:${b.color}"></i>${b.name}</span>`).join('')}</div>`;
    } else {
      const gs = $('#groups'); gs.hidden = id !== 'life';
      if (id === 'life') gs.innerHTML = GROUPS.map(g => { const t = TOOLS.find(q => q.id === g.icon); return `<button class="grp" data-g="${g.id}" aria-selected="${g.id === group}"><img src="${art(t, ui.icons)}" alt=""><span>${g.label}</span></button>`; }).join('');
      $('#tiles').innerHTML = TOOLS.filter(t => t.cat === id && (id !== 'life' || t.grp === group)).map(t => tile(t, ui.icons, ui.lockOf?.(t.id))).join('');
      $('#extra').innerHTML = cat.brush ? `<label class="slider"><span>Pincel <b id="brushv">${ui.brushValue()}</b></span><input type="range" id="brush" min="1" max="10" value="${ui.brushValue()}"></label>` : '';
      $('#brush')?.addEventListener('input', e => { ui.onBrush(+e.target.value); $('#brushv').textContent = e.target.value; });
    }
    const b = $('#banner');                                  // título de la pestaña, se desvanece
    b.textContent = TAB_TITLE[id]; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    sync();
  };
  const pick = id => {
    if (hidden.includes(TOOLS.find(t => t.id === id)?.cat)) return;   // herramienta de una pestaña oculta
    const lock = ui.lockOf?.(id);
    if (lock) { ui.onLocked?.(TOOLS.find(t => t.id === id), lock); return; }
    tool = TOOLS.find(t => t.id === id); ui.onPick(tool);
    if (tool.grp && tool.grp !== group) { group = tool.grp; openTab('life'); } else if (tool.cat && tool.cat !== tab) openTab(tool.cat);
    sync();
    const b = $('#banner'); b.textContent = tool.label; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); };   // con fichas sin texto, el nombre aparece al elegir
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.t) pick(b.dataset.t === tool.id && tool.id !== 'move' ? 'move' : b.dataset.t);   // tocar de nuevo la herramienta activa la suelta
    else if (b.dataset.c) openTab(b.dataset.c);
    else if (b.dataset.g) { group = b.dataset.g; openTab('life'); }
    else if (b.dataset.v) ui.viewButtons.find(v => v.id === b.dataset.v).onClick();
  });
  const tip = document.getElementById('tooltip');            // ayuda flotante sobre la ficha
  el.addEventListener('pointerover', e => {
    const b = e.target.closest('[data-tip]');
    if (!b || !tip || e.pointerType !== 'mouse') return;       // en táctil la ayuda flotante tapaba la ficha
    const r = b.getBoundingClientRect(), label = b.querySelector('span')?.textContent ?? '';
    tip.innerHTML = `<strong>${label}</strong>${b.dataset.tip}`; tip.hidden = false;
    tip.style.left = `${Math.min(window.innerWidth - 130, Math.max(130, r.left + r.width / 2))}px`; tip.style.top = `${r.top - 8}px`;
  });
  el.addEventListener('pointerout', e => { if (tip && !e.relatedTarget?.closest?.('[data-tip]')) tip.hidden = true; });
  el.addEventListener('pointerdown', () => { if (tip) tip.hidden = true; });
  // Flecha a la derecha mientras queden fichas por deslizar.
  const body = $('.body'), more = $('#more');
  const checkMore = () => { more.hidden = body.scrollLeft + body.clientWidth >= body.scrollWidth - 4; };
  body.addEventListener('scroll', checkMore, { passive: true }); new ResizeObserver(checkMore).observe(body);
  const open0 = openTab; openTab = id => { open0(id); body.scrollLeft = 0; requestAnimationFrame(checkMore); };
  openTab(tab); syncSpeed();
  // Pestañas ocultas (en modo Dios no hay Construir: los aldeanos trazan y levantan todo solos).
  const hideCats = ids => {
    hidden = ids;
    el.querySelectorAll('[data-c]').forEach(b => { b.hidden = ids.includes(b.dataset.c); });
    if (ids.includes(tab)) { openTab('terrain'); if (tool.cat && ids.includes(tool.cat)) pick('move'); }
  };
  return { pick, setSpeed, hideCats, isHidden: cat => hidden.includes(cat), get speed() { return speed; }, refresh() { if (tab !== 'view') openTab(tab); } };
}

// Menú radial alrededor del cursor. Devuelve { open(x, y, target), close(), isOpen }.
export function buildRadial(el, ui) {
  let target = null;
  const close = () => { el.hidden = true; el.innerHTML = ''; };
  const open = (x, y, entityLabel) => {
    target = entityLabel;
    const R = 78, W = el.parentElement.clientWidth, H = el.parentElement.clientHeight, m = R + 40;   // que el menú entre en la pantalla
    x = W > 2 * m ? Math.min(W - m, Math.max(m, x)) : W / 2; y = H > 2 * (R + 28) ? Math.min(H - R - 28, Math.max(R + 28, y)) : H / 2;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const list = RADIAL.filter(id => !ui.hidden?.(TOOLS.find(q => q.id === id)?.cat));   // sin herramientas de pestañas ocultas
    el.innerHTML = `<div class="hub glass">${entityLabel ? `<button class="btn" data-v="inspect" style="padding:2px;font-size:11px;min-height:0">Ver ficha</button>` : (matchMedia('(pointer:coarse)').matches ? 'Tocá afuera para cerrar' : 'Esc<br>cierra')}</div>`
      + list.map((id, k) => {
        const t = TOOLS.find(q => q.id === id), a = -Math.PI / 2 + k * 2 * Math.PI / list.length;
        return `<button class="btn opt" data-t="${id}" style="left:${Math.cos(a) * R}px;top:${Math.sin(a) * R}px;animation-delay:${k * 18}ms"><img src="${art(t, ui.icons)}" alt="">${t.label}<kbd>${k + 1}</kbd></button>`;
      }).join('');
    el.hidden = false;
  };
  el.addEventListener('pointerdown', e => e.stopPropagation());
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.t) ui.onPick(b.dataset.t);
    else if (b.dataset.v === 'inspect') ui.onInspect(target);
    close();
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  return { open, close, get isOpen() { return !el.hidden; }, key(n) { const id = RADIAL.filter(id => !ui.hidden?.(TOOLS.find(q => q.id === id)?.cat))[n - 1]; if (id) { ui.onPick(id); close(); } } };
}
