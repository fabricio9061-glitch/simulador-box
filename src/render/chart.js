import { dayText } from '../core/calendar.js?v=688';
// Gráfico de poblaciones del resumen: una línea por especie a lo largo del tiempo, para
// ver los ciclos (suben los conejos, después los zorros; bajan los conejos, después los zorros). Se elige el grupo con
// las pestañas; tocando o arrastrando sobre el gráfico se leen las cantidades de ese momento. Se adapta al ancho.
// Los mismos grupos que los filtros del menú Vida (por lo que hace cada especie, no por bioma).
import { tr } from '../core/lang.js?v=688';
export const GROUPS = [
  { id: 'tame', label: 'Gente y ganado', series: [['human', 'Aldeanos', '#f2a65a'], ['cow', 'Vacas', '#f4f1ea'], ['sheep', 'Ovejas', '#d8d0f0'], ['goat', 'Cabras', '#9ad0c0'], ['pig', 'Cerdos', '#f0b4a4'], ['chicken', 'Gallinas', '#f2d060']] },
  { id: 'wild', label: 'Salvajes', series: [['rabbit', 'Conejos', '#e8d8b8'], ['mouse', 'Ratones', '#a89880'], ['deer', 'Ciervos', '#c8884a'], ['moose', 'Alces', '#7a5a44'], ['boar', 'Jabalíes', '#8a6a58'], ['cerdoli', 'Cerdolíes', '#c49484'], ['elephant', 'Elefantes', '#a8a4b0'], ['gorilla', 'Gorilas', '#7a7480'], ['bigfoot', 'Pie Grande', '#8a5c3e'], ['coloso', 'Colosos', '#c05a9a'], ['atomo', 'Atomosaurios', '#8a5ab0'], ['sobek', 'Sobek', '#6f8a3a'], ['aracne', 'Aracne', '#8a5232'], ['lobizon', 'Lobizones', '#7a8088'], ['meerkat', 'Suricatas', '#d0b080'], ['otter', 'Nutrias', '#9a7458'], ['aardvark', 'Cerdos hormigueros', '#c8a890'], ['monkey', 'Monos', '#c08a50'], ['sloth', 'Perezosos', '#b0a078'], ['anteater', 'Osos hormigueros', '#c8a070'], ['tortoise', 'Tortugas de tierra', '#d8b04a'], ['scorpion', 'Escorpiones', '#d0a040'], ['mole', 'Topos', '#8a5a64'], ['hedgehog', 'Erizos', '#c7ab84'], ['chameleon', 'Camaleones', '#5cb848'], ['lizard', 'Lagartijas', '#b08a58'], ['bat', 'Murciélagos', '#b08ad0']] },
  { id: 'hunt', label: 'Cazadores', series: [['wolf', 'Lobos', '#9fb4d8'], ['fox', 'Zorros', '#f08a3a'], ['bear', 'Osos', '#b07a50'], ['lion', 'Leones', '#d8a850'], ['snake', 'Culebras', '#8ac060'], ['viper', 'Víboras cornudas', '#e0c080'], ['cobra', 'Cobras', '#c0843a'], ['boa', 'Boas', '#d07a5a'], ['ratel', 'Tejones de la miel', '#d8d0c0'], ['jaguar', 'Jaguares', '#f2d060'], ['polar', 'Osos polares', '#f0ead8'], ['dragon', 'Dragones', '#d0483a']] },
  { id: 'water', label: 'Agua', series: [['fish', 'Peces de lagos', '#6ab0e0'], ['seapez', 'Peces del mar', '#3a70c0'], ['fry', 'Alevines', '#e8d8a0'], ['roe', 'Huevos de peces', '#f0b060'], ['duck', 'Patos', '#5cbf6a'], ['seal', 'Focas', '#a8b0b8'], ['seaotter', 'Nutrias marinas', '#a07850'], ['octopus', 'Pulpos', '#c4603c'], ['urchin', 'Erizos de mar', '#9a68c0'], ['clam', 'Almejas', '#d8c8a0'], ['coral', 'Corales', '#f0806a'], ['frog', 'Ranas', '#a8d84a'], ['turtle', 'Tortugas marinas', '#3a8048'], ['crab', 'Cangrejos', '#d04a3a'], ['caiman', 'Cocodrilos', '#8a9a3a'], ['shark', 'Tiburones', '#6a90c0'], ['whale', 'Ballenas', '#9fb0c4'], ['orca', 'Orcas', '#e8eef2'], ['krill', 'Krill (toneladas)', '#e88a7a'], ['plankton', 'Plancton (%)', '#46a878']] },
  { id: 'birds', label: 'Aves', series: [['owl', 'Búhos', '#d0b088'], ['eagle', 'Águilas', '#f0f0e0'], ['vulture', 'Buitres', '#e07a8a'], ['heron', 'Garzas', '#a8b4c4'], ['penguin', 'Pingüinos', '#f0a040'], ['parrot', 'Loros', '#e8483c'], ['toucan', 'Tucanes', '#f0a030'], ['swallow', 'Golondrinas', '#5a7ae0']] },
  { id: 'small', label: 'Pequeños', series: [['hopper', 'Saltamontes', '#9ad040'], ['cricket', 'Grillos', '#c0a040'], ['butterfly', 'Mariposas', '#f08ad0'], ['caterpillar', 'Orugas', '#70c070'], ['fly', 'Moscas', '#9098a8'], ['dragonfly', 'Libélulas', '#3fa8c8'], ['nymph', 'Crías de libélula', '#8a7a4a'], ['maggot', 'Larvas de mosca', '#e8dcb0'], ['torito', 'Bichos toritos', '#8a5a3a'], ['isoca', 'Isocas', '#d8c49a'], ['worm', 'Lombrices', '#e09a88'], ['beetle', 'Escarabajos', '#8a7ad0'], ['spider', 'Arañas', '#c8783a'], ['hives', 'Panales', '#f2b830'], ['anthills', 'Hormigueros', '#d06a40']] },
];

// state: { group, hide: Set de especies apagadas, at: índice que se está leyendo (o null) }
export function drawChart(canvas, history, state = {}) {
  const dpr = window.devicePixelRatio || 1, W = Math.max(200, Math.round(canvas.clientWidth || 288)), H = Math.round(canvas.clientHeight || 120);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const g = GROUPS.find(x => x.id === state.group) ?? GROUPS[0], hide = state.hide ?? new Set();
  const on = g.series.filter(([k]) => !hide.has(k) && history.some(h => h[k] != null));
  const n = history.length, R = 26, PW = W - R, top = 6, bot = H - 14;
  const X = i => n < 2 ? 0 : i / (n - 1) * PW;
  ctx.strokeStyle = 'rgba(214,232,196,.18)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, bot + 0.5); ctx.lineTo(PW, bot + 0.5); ctx.stroke();
  ctx.fillStyle = '#a9b79e'; ctx.font = '10px system-ui, sans-serif';
  if (n >= 2 && history[0].d != null) { ctx.fillText(tr(dayText(history[0].d + 1)), 2, H - 2); const t = tr(dayText(history.at(-1).d + 1)); ctx.fillText(t, PW - ctx.measureText(t).width, H - 2); }
  if (!on.length) { ctx.fillText(tr('Todavía no hay ninguno de este grupo'), 8, top + 16); return; }
  const max = Math.max(4, ...on.flatMap(([k]) => history.map(h => h[k] ?? 0)));
  const Y = v => bot - 2 - v / max * (bot - top - 6);
  ctx.fillText(String(max), PW + 3, top + 8); ctx.fillText('0', PW + 3, bot);
  for (const [k, , col] of on) {
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath();
    let pen = false;
    history.forEach((h, i) => { if (h[k] == null) { pen = false; return; } pen ? ctx.lineTo(X(i), Y(h[k])) : ctx.moveTo(X(i), Y(h[k])); pen = true; });
    ctx.stroke();
  }
  if (state.at != null && state.at >= 0 && state.at < n) {                 // la línea de lectura
    const x = X(state.at);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x + 0.5, top); ctx.lineTo(x + 0.5, bot); ctx.stroke(); ctx.setLineDash([]);
    for (const [k, , col] of on) { const v = history[state.at][k]; if (v == null) continue; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, Y(v), 2.6, 0, 6.3); ctx.fill(); }
  }
}
// Qué punto del historial queda bajo el dedo.
export function chartIndex(canvas, history, clientX) {
  const r = canvas.getBoundingClientRect(), PW = r.width - 26;
  if (history.length < 2) return null;
  return Math.max(0, Math.min(history.length - 1, Math.round((clientX - r.left) / PW * (history.length - 1))));
}
