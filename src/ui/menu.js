// Menús del juego: el principal (al abrir), el de pausa (engranaje o Esc), mundo nuevo, mis mundos y opciones.
// Este módulo solo dibuja y avisa; lo que pasa con la partida lo hace main.js con lo que recibe en `ui`.
import { iconURL } from './icons.js?v=863';
import { cardIcon } from './icons-card.js?v=863';
import { LANGS, langNow } from '../core/lang.js?v=863';
import { settings, setSetting, DEFAULTS } from '../core/settings.js?v=863';
import { ON_BIG } from './annals.js?v=863';
import { dayText } from '../core/calendar.js?v=863';
import { GROUPS as FEAT_GROUPS, LIST as FEATS, state as feats, has, count, total, progress, old } from '../core/achievements.js?v=863';
import { medal } from './medals.js?v=863';
import { list, get, newest, nameFor } from '../core/worlds.js?v=863';
import { makeIsland, floodIsland, drawIsland } from './island-map.js?v=863';
import { startPic, PIC_W, PIC_H } from './start-pics.js?v=863';
import { arenaScreen } from './arena-menu.js?v=863';

const TOUCH = matchMedia('(pointer:coarse)');
const FULL = matchMedia('(max-width:700px),(max-height:520px)');              // en el celular los menús ocupan la pantalla entera
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);   // el nombre lo escribe quien juega, o viene en un archivo
const SIZE = ['Pequeño', 'Mediano', 'Grande'];
const FAUNA = [[0.4, 'Pocos'], [1, 'Normal'], [2, 'Muchos']];
const START = [['god', 'Modo Dios', 'Un mundo salvaje, sin humanos. Vos creás al primero.'], ['empty', 'Sin vida', 'Solo terreno y plantas. A los seres los ponés vos.'], ['zero', 'Desde cero', 'Una pareja y un campamento.'], ['village', 'Aldea fundada', 'Un pueblo ya en marcha, con reinos vecinos.']];
const startText = id => START.find(s => s[0] === id)?.[2] ?? '';
const startTile = (id, name) => `<img src="${startPic(id)}" width="${PIC_W * 2}" height="${PIC_H * 2}" alt=""><b>${name}</b>`;   // todos los modos iguales: dibujo y nombre
const TABS = [['gfx', 'Gráficos'], ['sound', 'Sonido'], ['game', 'Partida'], ['keys', 'Controles']];
export const shapeName = v => (v < 0.34 ? 'Isla' : v < 0.67 ? 'Islas' : 'Archipiélago');
export function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (!(m >= 1)) return 'recién';
  if (m < 60) return `hace ${m} min`;
  if (m < 60 * 24) return `hace ${Math.round(m / 60)} h`;
  const d = Math.round(m / 1440); return d === 1 ? 'ayer' : `hace ${d} días`;
}
// El dibujo de cada botón grande, por lo que hace. Sin dibujo, el botón queda solo con su texto.
const BIG_ICON = { continue: 'flag', new: 'leaf', worlds: 'book', import: 'chest', feats: 'crown', quit: 'home', resume: 'flag', save: 'chest', 'sure:restore': 'scroll', export: 'sack', exit: 'home', leave: 'home', again: 'sword', edit: 'pals' };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const facts = s => [dayText(s.day), s.people ? plural(s.people, 'aldeano', 'aldeanos') : '', s.animals != null ? plural(s.animals, 'animal', 'animales') : ''].filter(Boolean).join(' · ');

export function buildMenu(el, ui) {
  let screen = null, base = null, tab = 'gfx', feat = null, draft = null, sure = null, drawT = 0;
  const seg = (key, val, opts) => `<div class="mseg" role="group">${opts.map(([v, l]) => `<button data-set="${key}" data-val="${v}" aria-pressed="${String(v) === String(val)}">${l}</button>`).join('')}</div>`;
  const sw = (key, on) => `<button class="msw" role="switch" data-sw="${key}" aria-checked="${!!on}"><i></i></button>`;
  const line = (title, note, ctl, wide) => `<div class="mline${wide ? ' wide' : ''}"><span><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span>${ctl}</div>`;
  const card = (title, body, foot = '', cls = '') => `<section class="mcard ${cls}" role="dialog" aria-label="${title}"><header><button class="mback" data-go="back" aria-label="Volver" title="Volver (Esc)">‹</button><h2>${title}</h2></header><div class="mbody">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</section>`;
  const big = (go, label, sub = '', main = false) => `<button class="mbtn${main ? ' main' : ''}" data-go="${go}">${go === 'options' || BIG_ICON[go] ? `<img class="bi" src="${go === 'options' ? iconURL('gear') : cardIcon(BIG_ICON[go])}" alt="">` : ''}<b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;

  const arena = arenaScreen({ img: ui.unitImg }, { card, seg });
  const SCREENS = {
    arena: () => arena.html(),
    home() {
      const all = list(), last = all[0];
      return `<div class="mhome"><div class="mtitle"><h1>Wild<em>mote</em></h1></div><nav>
        ${last ? big('continue', 'Continuar', `${esc(last.name)} · ${dayText(last[newest(last)].day).toLowerCase()}`, true) : ''}
        ${big('new', 'Mundo nuevo', '', !last)}
        ${all.length ? big('worlds', 'Mis mundos', plural(all.length, 'guardado', 'guardados')) : big('import', 'Abrir archivo')}
        ${big('feats', 'Logros', `${count()} de ${total}`)}
        ${big('options', 'Opciones')}
        ${ui.desk ? big('quit', 'Salir del juego') : ''}</nav><span class="mver">v${ui.version}</span></div>`;
    },
    pause() {
      const w = ui.current(), back = get(w.id)?.manual;
      if (w.arena) return `<section class="mcard small" role="dialog" aria-label="Pausa"><header><h2>Pelea</h2></header><div class="mbody mlist">
        ${big('resume', 'Seguir mirando', '', true)}
        ${big('again', 'Empezar de nuevo', 'La misma pelea, desde el principio')}
        ${big('edit', 'Cambiar los bandos')}
        ${big('options', 'Opciones')}
        ${big('leave', 'Salir al menú principal', 'Las peleas no se guardan')}</div></section>`;
      return `<section class="mcard small" role="dialog" aria-label="Pausa"><header><h2>${esc(w.name)}</h2><small>${ui.clockText()}</small></header><div class="mbody mlist">
        ${big('resume', 'Seguir jugando', '', true)}
        ${big('save', 'Guardar', back ? `Último: ${dayText(back.day).toLowerCase()}, ${ago(back.savedAt)}` : 'Deja un punto al que podés volver')}
        ${back ? (sure === 'restore' ? ask('restore', `¿Volver al ${dayText(back.day).toLowerCase()}? Se pierde lo que pasó después.`, 'Volver') : big('sure:restore', 'Volver a lo guardado', dayText(back.day))) : ''}
        ${big('feats', 'Logros', `${count()} de ${total}`)}
        ${big('options', 'Opciones')}
        ${big('export', 'Descargar una copia', 'Un archivo para llevar a otro equipo')}
        ${big('exit', 'Salir al menú principal', 'Se guarda solo')}</div></section>`;
    },
    new() {
      const d = draft;
      return card('Mundo nuevo', `<div class="mnew">
        <div class="mmap"><canvas id="mmap" role="img" aria-label="Mapa de la isla"></canvas><span id="mland">Dibujando la isla…</span><div class="mroll"><button data-go="prev" title="Volver a la isla anterior" aria-label="Volver a la isla anterior"${d.past.length ? '' : ' hidden'}>‹</button><button data-go="dice"><img src="${iconURL('dice')}" alt="">Otra isla</button></div></div>
        <div class="mwho"><label class="mfield"><span>Nombre</span><input id="mname" maxlength="28" value="${esc(d.name || nameFor(d.seed))}" placeholder="${nameFor(d.seed)}" autocomplete="off"></label>
        <label class="mfield" title="El mismo número da siempre la misma isla"><span>Semilla</span><input id="mseed" inputmode="numeric" maxlength="9" value="${d.seed}" autocomplete="off"></label></div>
        <div class="mform"><div class="mfield"><span>Tamaño</span>${seg('d.size', d.size, SIZE.map((l, i) => [i, l]))}</div>
        <label class="mfield"><span>Forma <b id="mshape">${shapeName(d.shape)}</b></span><input type="range" data-d="shape" min="0" max="100" value="${Math.round(d.shape * 100)}"><small class="mends"><i>Una sola</i><i>Muchas chicas</i></small></label>
        <label class="mfield"><span>Nivel del mar <b id="msea">${Math.round(d.sea * 100)}%</b></span><input type="range" data-d="sea" min="30" max="65" value="${Math.round(d.sea * 100)}"><small class="mends"><i>Más tierra</i><i>Más agua</i></small></label>
        <div class="mfield" id="mfauna"${d.start === 'empty' ? ' inert' : ''}><span>Animales al empezar</span>${seg('d.fauna', d.fauna, FAUNA)}</div></div>
        <div class="mfield mstart"><span>Cómo empieza</span><div class="mpick">${START.map(([v, l, t]) => `<button data-set="d.start" data-val="${v}" aria-pressed="${v === d.start}" title="${t}">${startTile(v, l)}</button>`).join('')}<button data-go="arena" title="Elegís de dos a seis bandos y los ponés a pelear, como 100 hombres contra un animal enorme">${startTile('fight', 'Simulador de peleas')}</button></div>
        <p id="mabout">${startText(d.start)}</p></div></div>`,
      `<button class="mbtn main" data-go="create"><b>Crear mundo</b></button>`, 'new');
    },
    worlds() {
      const all = list();
      return card('Mis mundos', all.length ? `<div class="mworlds">${all.map(w => {
        const s = w[newest(w)];
        return `<article>${s.thumb ? `<img src="${esc(s.thumb)}" alt="">` : '<span class="mnopic"></span>'}<div><h3>${esc(w.name)}</h3><p>${facts(s)}</p><p>${SIZE[w.size] ?? ''} · guardado ${ago(s.savedAt)}</p></div>
          ${sure === w.id ? ask('delete:' + w.id, '¿Borrarlo para siempre?', 'Borrar') : `<div class="mact"><button class="mb main" data-go="open:${w.id}">Jugar</button><button class="mb" data-go="sure:${w.id}">Borrar</button></div>`}</article>`;
      }).join('')}</div>` : '<p class="mempty">Todavía no hay mundos guardados.</p>', '<button class="mbtn" data-go="import"><b>Abrir archivo</b></button>');
    },
    feats() {
      const bar = (n, of) => `<span class="mbar"><i style="width:${Math.round(n / of * 100)}%"></i></span>`;
      const was = old();                                               // los que ganó y ya no están en la lista (RETIRED)
      const one = a => {
        const g = feats.got[a.id], hidden = a.group === 'secret' && !g, n = progress(a);
        const foot = g ? `<em>${esc(g.world)}${g.world ? ' · ' : ''}${dayText(g.day).toLowerCase()}</em>` : a.goal ? `${bar(n, a.goal)}<em>${n} de ${a.goal}</em>` : '';
        return `<li class="${g ? 'won' : ''}"><img src="${medal(a, !!g)}" alt=""><div><b>${hidden ? 'Secreto' : a.name}</b><p>${hidden ? 'Se descubre cuando lo hacés' : a.text}</p>${foot ? `<div class="mfoot">${foot}</div>` : ''}</div></li>`;
      };
      const T = [...FEAT_GROUPS.map(([id, name]) => { const L = FEATS.filter(a => a.group === id); return { id, name, L, n: L.filter(a => has(a.id)).length }; }), ...(was.length ? [{ id: 'old', name: 'Los de antes', L: was, n: was.length, note: 'Se ganaban solos con el tiempo. Ya no se pueden ganar, pero estos son tuyos' }] : [])];
      const on = T.find(t => t.id === feat) ?? T[0], face = t => medal(t.L.find(a => has(a.id)) ?? t.L[0], t.n > 0);   // una pestaña por grupo, con la primera medalla que se ganó
      return card('Logros', `<div class="mall"><b>${count()} de ${total}</b>${bar(count(), total)}</div><div class="fgs" role="tablist">${T.map(t => `<button role="tab" data-fg="${t.id}" aria-selected="${t === on}"><img src="${face(t)}" alt=""><span><b>${t.name}</b><small>${t.id === 'old' ? t.n : `${t.n} de ${t.L.length}`}</small></span></button>`).join('')}</div>${on.note ? `<p class="mnote">${on.note}</p>` : ''}<ul class="mfeats">${on.L.map(one).join('')}</ul>`, '', 'wide');
    },
    options() {
      const s = settings, inGame = base === 'pause', w = ui.current();
      const body = {
        gfx: () => line('Shaders', ui.shaders.slow ? 'Se apagaron solos porque el juego iba lento. Podés prenderlos igual' : 'Sol y sombras, agua que brilla, bruma y noche con luces', sw('shaders', ui.shaders.on))
          + line('Calidad del dibujo', s.quality === 'auto' ? 'Automática: la baja sola si el juego anda lento' : 'Más baja va más fluido, más alta se ve más nítido', seg('quality', s.quality, [['auto', 'Automática'], ['high', 'Alta'], ['mid', 'Media'], ['low', 'Baja']]), true)
          + line('Cuadros por segundo', s.fps === 30 ? 'Se mueve menos parejo, pero gasta menos batería y calienta menos' : s.fps ? 'Con 30 gasta menos batería y calienta menos' : 'En una pantalla rápida trabaja mucho más y calienta más', seg('fps', s.fps, [[30, '30'], [60, '60'], [0, 'Sin tope']]), true)
          + line('Nubes', 'Las que pasan por encima del mapa', sw('clouds', s.clouds))
          + `<div class="mpc">${line('Tamaño de los menús', '', seg('ui', s.ui, [[100, 'Normal'], [115, 'Grande'], [130, 'Muy grande']]), true)}</div>`
          + (ui.fullscreen.can ? line('Pantalla completa', '', sw('full', ui.fullscreen.on)) : '')
          + '<h3 class="msub">Cómo anda en este aparato</h3>'
          + line('Mostrar los FPS', 'Cuadros por segundo y lo que tarda cada uno, junto al reloj', sw('showFps', s.showFps))
          + line('Medir el rendimiento', inGame ? 'Prueba este mundo a varias distancias y velocidades, y arma un resumen para copiar' : 'Entrá a un mundo para poder medir', `<button class="mb main" data-go="meter:short"${inGame ? '' : ' disabled'}>Medir (1 min)</button>`)
          + line('Prueba de calor', 'Para ver si con el tiempo se frena. Dejá la pantalla prendida', `<button class="mb" data-go="meter:long"${inGame ? '' : ' disabled'}>Medir (10 min)</button>`)
          + (ui.meter.saved ? line('Última medición', '', '<button class="mb" data-go="meter:last">Ver</button>') : ''),
        sound: () => line('Sonido', TOUCH.matches ? 'Si no se oye nada, fijate que el teléfono no esté en silencio' : 'También con la tecla M', sw('sound', !s.mute))
          + [['volume', 'Volumen general', ''], ['volMusic', 'Música', 'Cambia con la hora, la estación y lo que pasa'], ['volNature', 'Ambiente', 'Mar, viento, lluvia, truenos, fuego y volcanes'], ['volLife', 'Animales y gente', 'Cada uno con su propia voz. Se oyen los que tenés cerca']]
            .map(([k, t, note]) => line(`${t} <b class="mval" data-val-of="${k}">${s[k]}%</b>`, note, `<input type="range" data-opt="${k}" min="0" max="100" step="5" value="${s[k]}" aria-label="${t}">`, true)).join(''),
        game: () => line('Idioma', langNow() === 'es' ? '' : 'Language · 语言', `<div class="mseg" role="group" data-nolang>${LANGS.map(([v, l]) => `<button data-set="lang" data-val="${v}" lang="${v}" aria-pressed="${v === langNow()}">${l}</button>`).join('')}</div>`, true)
          + line('Guardado automático', 'También se guarda al salir', seg('autosave', s.autosave, [[1, '1 min'], [2, '2 min'], [5, '5 min'], [0, 'Nunca']]), true)
          + line('Si pasa algo grande', 'Una guerra, una erupción, una especie que se pierde. Lo que provocás vos no lo frena', seg('onBig', s.onBig, ON_BIG), true)
          + (ui.desk ? line('Partidas en la compu', 'Un archivo por copia, para guardarlas donde quieras', '<button class="mb" data-go="folder">Abrir carpeta</button>') : '')
          + (inGame ? `<h3 class="msub">Este mundo</h3>
            <label class="mfield"><span>Nombre</span><input id="mrename" maxlength="28" value="${esc(w.name)}" autocomplete="off"></label>
            ${line(`Nivel del mar <b class="mval" id="msea">${Math.round(w.sea * 100)}%</b>`, 'Inunda o descubre tierra ahora mismo', `<input type="range" data-live="sea" min="30" max="65" value="${Math.round(w.sea * 100)}" aria-label="Nivel del mar">`, true)}
            ${line('Animales salvajes', 'Si bajás la cantidad, una parte se va de la isla. Si la subís, crían solos', seg('w.fauna', w.fauna, FAUNA), true)}
            <p class="mnote">Semilla <b>${Number(w.seed)}</b> · ${SIZE[w.size]} · ${shapeName(w.shape)}<br>${ui.landText()}</p>` : ''),
        keys: () => `<dl class="mkeys">${(TOUCH.matches
          ? [['Arrastrar', 'Mover el mapa'], ['Dos dedos', 'Acercar y alejar'], ['Tocar un animal', 'Ver su ficha'], ['Seguir de cerca, en su ficha', 'La cámara va con él'], ['Mantener apretado', 'Menú rápido'], ['Tocar con algo en la mano', 'Soltarlo ahí']]
          : [['Arrastrar, WASD o flechas', 'Mover el mapa'], ['Rueda, + y −', 'Acercar y alejar'], ['Clic', 'Ver la ficha'], ['Clic derecho', 'Menú rápido'], ['Espacio', 'Pausa'], ['1, 2, 3', 'Velocidad x1, x3 y x10'], ['F', 'Ver todo el mundo'], ['G', 'Seguir al animal que apuntás'], ['V', 'Ir a la aldea'], ['J', 'Historial'], ['O', 'Olores'], ['P', 'Mostrar o esconder los planos'], ['X', 'Transparencia de lo que tapa a alguien'], ['L', 'Shaders'], ['M', 'Prender o apagar el sonido'], ['H', 'Esconder los menús'], ...(ui.desk ? [['F11 o Alt + Enter', 'Pantalla completa']] : []), ['Ctrl + S', 'Guardar'], ['Esc', 'Soltar, cerrar o abrir el menú']]).map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl>`,
      }[tab]();
      return card('Opciones', `<div class="mtabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${l}</button>`).join('')}</div><div class="mopts">${body}</div>`,
        '<button class="mlink" data-go="defaults">Volver a las opciones de fábrica</button>', 'opts');
    },
    wait() { return '<div class="mwait"><b>Preparando el mundo…</b></div>'; },
  };
  const ask = (go, text, yes) => `<div class="mask"><span>${text}</span><div><button class="mb danger" data-go="${go}">${yes}</button><button class="mb" data-go="nosure">No</button></div></div>`;

  function show(id, focus = true) {
    const body = el.querySelector('.mopts, .mbody'), top = id === screen ? body?.scrollTop ?? 0 : 0;
    screen = id; el.hidden = !id; el.dataset.screen = id ?? '';
    document.body.classList.toggle('at-home', base === 'home');
    if (id === 'wait' && document.body.classList.contains('loading')) { el.dataset.screen = 'load'; return; }   // recién abierto: sigue la pantalla de carga que ya trae el HTML
    document.body.classList.remove('loading');
    if (!id) { el.innerHTML = ''; return; }
    el.innerHTML = SCREENS[id]();
    if (top) el.querySelector('.mopts, .mbody').scrollTop = top;
    if (id === 'new') preview();
    if (focus && !TOUCH.matches) (el.querySelector('.mbtn.main') ?? el.querySelector('button'))?.focus({ focusVisible: false, preventScroll: true });
  }
  const back = () => { sure = null; if (screen === 'arena') { arena.settle(); draft ??= freshDraft(); show('new'); return; } if (screen === base) { if (base === 'pause') ui.onResume(); } else show(base); };

  // El mapa de la isla que se va a crear. onlySea: mientras se arrastra el nivel del mar solo sube o baja el agua, que es rápido; al soltar
  // se rehace entera, porque las lagunas y los volcanes también dependen del mar y así el mapa es igual al mundo que se crea.
  let shown = null, whole = false;
  function preview(onlySea) {
    if (onlySea && drawT) return;
    whole ||= !onlySea || !shown;
    clearTimeout(drawT);
    drawT = setTimeout(() => {
      drawT = 0;
      const cv = el.querySelector('#mmap'); if (!cv) return;
      if (whole) shown = makeIsland(draft); else floodIsland(shown, draft.sea);
      whole = false;
      const { W, H } = shown, dpr = devicePixelRatio || 1, dot = Math.max(1, Math.round(dpr));
      cv.style.aspectRatio = `${W} / ${H}`;
      cv.width = Math.max(W, Math.round(cv.clientWidth * dpr / dot)); cv.height = Math.round(cv.width * H / W);
      const f = drawIsland(cv, shown, draft.sea);
      el.querySelector('#mland').textContent = [`${f.land}% tierra`, f.lakes && plural(f.lakes, 'laguna', 'lagunas'), f.volcanoes && plural(f.volcanoes, 'volcán', 'volcanes')].filter(Boolean).join(' · ');
    }, onlySea ? 16 : 60);
  }
  window.addEventListener('resize', () => { if (screen === 'new' && shown) preview(true); });
  // Otra semilla: cambia el mapa y también el nombre, si no lo escribió quien juega.
  function setSeed(n, typed) {
    draft.seed = n;
    const name = el.querySelector('#mname'); name.placeholder = nameFor(n); if (!draft.name) name.value = nameFor(n);
    if (!typed) el.querySelector('#mseed').value = n;
    el.querySelector('[data-go=prev]').hidden = !draft.past.length;
    preview();
  }
  const freshDraft = () => ({ seed: Math.floor(Math.random() * 99999), sea: 0.45, shape: 0.25, size: 1, start: 'god', fauna: 1, name: '', past: [] });   // past: las islas que ya salieron con el dado, para poder volver

  async function go(what) {
    const [act, arg] = what.split(':');
    if (act === 'sure') { sure = arg; show(screen, false); el.querySelector('.mask')?.scrollIntoView({ block: 'nearest' }); return; }
    sure = null;
    if (act === 'nosure') show(screen, false);
    else if (act === 'back') back();
    else if (act === 'new') { draft = freshDraft(); show('new'); }
    else if (act === 'worlds' || act === 'options' || act === 'feats') show(act);
    else if (act === 'dice') { draft.past.push(draft.seed); setSeed(Math.floor(Math.random() * 99999)); }
    else if (act === 'prev') { if (draft.past.length) setSeed(draft.past.pop()); if (!draft.past.length) el.querySelector('[data-go=dice]').focus({ preventScroll: true, focusVisible: false }); }
    else if (act === 'create') { const { past, ...d } = draft; ui.onCreate({ ...d, name: d.name.trim() || nameFor(d.seed) }); }
    else if (act === 'arena') show('arena');
    else if (act === 'fight') { arena.settle(); if (arena.ok) ui.onFight(structuredClone(arena.setup)); }
    else if (act === 'again') ui.onFight(ui.current().arena);
    else if (act === 'edit') ui.onEditFight();
    else if (act === 'leave') ui.onLeaveFight();
    else if (act === 'continue') ui.onOpen(list()[0].id);
    else if (act === 'open') ui.onOpen(arg);
    else if (act === 'delete') { await ui.onDelete(arg); show(list().length ? 'worlds' : 'home'); }
    else if (act === 'resume') ui.onResume();
    else if (act === 'save') { await ui.onSave(); if (screen === 'pause') show('pause', false); }
    else if (act === 'restore') ui.onRestore();
    else if (act === 'export') ui.onExport();
    else if (act === 'import') ui.onImport();
    else if (act === 'exit') ui.onExit();
    else if (act === 'quit') ui.desk.salir();
    else if (act === 'meter') { if (arg === 'last') ui.meter.last(); else ui.meter.run(arg); }
    else if (act === 'folder') ui.desk.abrirCarpeta();
    else if (act === 'defaults') { for (const k in DEFAULTS) if (k !== 'lang') { setSetting(k, DEFAULTS[k]); ui.onSetting(k); } ui.shaders.reset(); show('options', false); }
  }
  const num = v => (v !== '' && !isNaN(v) ? +v : v);
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.go) go(b.dataset.go);
    else if (b.dataset.ar || b.dataset.unit) { if (arena.tap(b)) { const q = b.dataset.unit ? `[data-unit="${b.dataset.unit}"]` : `[data-ar="${b.dataset.ar}"]${b.dataset.s ? `[data-s="${b.dataset.s}"]` : ''}${b.dataset.i ? `[data-i="${b.dataset.i}"]` : ''}`; show('arena', false); el.querySelector(q)?.focus({ preventScroll: true, focusVisible: false }); if (b.dataset.ar === 'names') el.querySelector('.callnames input')?.focus(); } }
    else if (b.dataset.fg) { const x = el.querySelector('.fgs').scrollLeft; feat = b.dataset.fg; show('feats', false); const R = el.querySelector('.fgs'), q = R.querySelector('[aria-selected=true]'); R.scrollLeft = x; if (q.offsetLeft < x || q.offsetLeft + q.offsetWidth > x + R.clientWidth) R.scrollLeft = q.offsetLeft - 20; q.focus({ preventScroll: true }); }
    else if (b.dataset.tab) { tab = b.dataset.tab; show('options', false); el.querySelector('.mopts').scrollTop = 0; }
    else if (b.dataset.sw) {
      const k = b.dataset.sw;
      if (k === 'shaders') ui.shaders.toggle();
      else if (k === 'sound') { setSetting('mute', !settings.mute); ui.onSetting('mute'); }
      else if (k === 'full') { ui.fullscreen.toggle(); return; }        // se redibuja cuando el navegador avisa que cambió
      else { setSetting(k, !settings[k]); ui.onSetting(k); }
      show('options', false); el.querySelector(`[data-sw="${k}"]`)?.focus({ preventScroll: true });
    } else if (b.dataset.set) {
      const k = b.dataset.set, v = num(b.dataset.val);
      if (k.startsWith('d.')) { draft[k.slice(2)] = v; b.parentElement.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); if (k === 'd.size') preview(); if (k === 'd.start') { el.querySelector('#mfauna').inert = v === 'empty'; el.querySelector('#mabout').textContent = startText(v); } return; }
      if (k.startsWith('ar.')) { arena.set(k.slice(3), v); show('arena', false); return; }
      if (k === 'lang') { setSetting(k, v); ui.onLang(v).then(() => { if (screen === 'options') show('options', false); }); return; }
      if (k === 'w.fauna') ui.onFauna(v); else { setSetting(k, v); ui.onSetting(k); }
      show('options', false); el.querySelector(`[data-set="${k}"][data-val="${b.dataset.val}"]`)?.focus({ preventScroll: true });
    }
  });
  el.addEventListener('input', e => {
    const t = e.target, text = (id, v) => { el.querySelector(id).textContent = v; };
    if (t.dataset.n) arena.typed(t, el);
    else if (t.dataset.nm) arena.named(t, el);
    else if (t.id === 'mname') draft.name = t.value;
    else if (t.id === 'mseed') setSeed(parseInt(t.value, 10) || 0, true);
    else if (t.id === 'mrename') { if (t.value.trim()) ui.onRename(t.value.trim()); }
    else if (t.dataset.d) { draft[t.dataset.d] = t.value / 100; t.dataset.d === 'sea' ? text('#msea', t.value + '%') : text('#mshape', shapeName(draft.shape)); preview(t.dataset.d === 'sea'); }
    else if (t.dataset.live) { ui.onSea(t.value / 100); text('#msea', t.value + '%'); el.classList.add('peek'); }   // mientras se mueve, el menú se corre a un lado y se ve la costa
    else if (t.dataset.opt) { setSetting(t.dataset.opt, +t.value); text(`[data-val-of="${t.dataset.opt}"]`, t.value + '%'); ui.onVolume(); }
  });
  el.addEventListener('scroll', e => { if (e.target.dataset?.list) arena.more(e.target); }, { capture: true, passive: true });
  el.addEventListener('change', e => { if (e.target.dataset.n) { if (arena.settle()) show('arena', false); return; } el.classList.remove('peek'); if (e.target.dataset.opt) ui.onSetting(e.target.dataset.opt); if (e.target.dataset.d === 'sea') preview(); });
  document.addEventListener('fullscreenchange', () => { if (screen === 'options') show('options', false); });
  // Con un menú abierto, las teclas son del menú: Esc vuelve y las flechas recorren los botones.
  window.addEventListener('keydown', e => {
    if (!screen) return;
    e.stopImmediatePropagation();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') e.preventDefault();
    if (e.key === 'Escape') { e.preventDefault(); if (screen !== 'wait') back(); return; }
    if (e.key === 'Enter' && e.target.id === 'mseed') { preview(); return; }
    if (e.key === 'Enter' && e.target.dataset.nm) { const next = e.target.nextElementSibling; e.preventDefault(); if (next) next.focus(); else e.target.blur(); return; }   // Enter pasa al nombre que sigue
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && e.target.tagName !== 'INPUT') {
      const all = [...el.querySelectorAll('button')], i = all.indexOf(document.activeElement);
      e.preventDefault(); all[(i + step + all.length) % all.length]?.focus();
    }
  }, true);
  return {
    home() { base = 'home'; sure = null; show('home'); },
    pause() { base = 'pause'; sure = null; show('pause'); },
    fight() { base = 'home'; sure = null; draft = null; show('arena'); },
    feats() { if (base) show('feats'); },
    wait() { show('wait'); },
    close() { base = null; show(null); },
    get isOpen() { return !!screen; }, get atHome() { return base === 'home'; },
    get covers() { return screen === 'new' || screen === 'arena' ? (FULL.matches ? 2 : 1) : 0; },   // 1: armando un mundo nuevo; 2: y además la pantalla tapa todo el fondo
  };
}
