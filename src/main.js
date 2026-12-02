import { World } from './core/ecs.js';
import { GameClock, SPEEDS } from './core/time.js';
import { generateTerrain, classify, brush } from './world/terrain.js';
import { BIOMES } from './world/biomes.js';
import { TerrainRenderer, TILE } from './render/terrain-render.js';
import { Camera } from './render/camera.js';
import { TOOLS, buildToolbar, buildLegend, buildSpeed } from './ui/tools.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');

// Estado del juego. La simulación (world, clock, map) no toca el canvas.
const params = { seed: 2026, sea: 0.45, shape: 0.25, size: 1 };
const world = new World();
const clock = new GameClock();
const renderer = new TerrainRenderer();
const cam = new Camera();
let map = null, tool = TOOLS[0], terrainDirty = false, dpr = 1;

// ---- terreno ----
function regenerate() {
  map = generateTerrain(params);
  renderer.render(map, params.sea);
  showStats();
  fitView();
}
function showStats() {
  const s = map.stats;
  $('stats').textContent = `Tierra ${s.land}% · Bosque ${s.forest}% · Montaña ${s.mountain}%`;
}

// ---- vista ----
function resize() { dpr = window.devicePixelRatio || 1; cv.width = stage.clientWidth * dpr; cv.height = stage.clientHeight * dpr; }
function fitView() { cam.fit(stage.clientWidth, stage.clientHeight, map.W * TILE, map.H * TILE); }
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#1b3a6b';
  ctx.fillRect(0, 0, stage.clientWidth, stage.clientHeight);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(renderer.canvas, cam.x, cam.y, map.W * TILE * cam.z, map.H * TILE * cam.z);
  const dark = clock.darkness();                       // noche: velo azul oscuro
  if (dark > 0) { ctx.fillStyle = `rgba(8,14,40,${dark * 0.45})`; ctx.fillRect(0, 0, stage.clientWidth, stage.clientHeight); }
}
const tileAt = (sx, sy) => cam.toWorld(sx, sy).map(v => Math.floor(v / TILE));

// ---- bucle de juego: ticks fijos de simulación, dibujo a la tasa de la pantalla ----
let last = performance.now();
function frame(now) {
  const ticks = clock.advance(now - last);
  last = now;
  for (let i = 0; i < ticks; i++) simulate();
  if (terrainDirty) { terrainDirty = false; classify(map, params.sea); renderer.render(map, params.sea); showStats(); }
  $('clock').textContent = clock.label();
  draw();
  requestAnimationFrame(frame);
}
function simulate() {
  // Aquí correrán los sistemas en orden (necesidades, edad, IA, movimiento...). Por ahora no hay entes.
  void world;
}

// ---- entrada ----
let dragging = false, lastPt = null;
stage.addEventListener('pointerdown', e => {
  stage.setPointerCapture(e.pointerId);
  dragging = true; lastPt = [e.offsetX, e.offsetY];
  if (tool.brush) paintAt(e.offsetX, e.offsetY);
});
stage.addEventListener('pointermove', e => {
  const [tx, ty] = tileAt(e.offsetX, e.offsetY);
  if (tx >= 0 && ty >= 0 && tx < map.W && ty < map.H) {
    const i = ty * map.W + tx, h = Math.round((map.elev[i] - params.sea) / (1 - params.sea) * 3200);
    $('info').innerHTML = `<strong>${BIOMES[map.bio[i]].name}</strong> · ${h >= 0 ? 'altura ' + h + ' m' : 'profundidad ' + -h + ' m'}`;
  }
  if (!dragging) return;
  if (tool.brush) paintAt(e.offsetX, e.offsetY);
  else cam.pan(e.offsetX - lastPt[0], e.offsetY - lastPt[1]);
  lastPt = [e.offsetX, e.offsetY];
});
const stop = () => { dragging = false; };
stage.addEventListener('pointerup', stop);
stage.addEventListener('pointercancel', stop);
stage.addEventListener('wheel', e => { e.preventDefault(); cam.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, { passive: false });
function paintAt(sx, sy) { const [tx, ty] = tileAt(sx, sy); brush(map, tx, ty, +$('brush').value, tool.brush); terrainDirty = true; }

const center = () => [stage.clientWidth / 2, stage.clientHeight / 2];
$('zin').onclick = () => cam.zoomAt(1.4, ...center());
$('zout').onclick = () => cam.zoomAt(1 / 1.4, ...center());
$('zfit').onclick = fitView;
['zin', 'zout', 'zfit'].forEach(id => $(id).addEventListener('pointerdown', e => e.stopPropagation()));

// Atajos de teclado: espacio pausa, 1-3 velocidades, F centrar.
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const pick = s => $('speed').querySelector(`[data-s="${s}"]`)?.click();
  if (e.code === 'Space') { e.preventDefault(); pick(clock.speed ? 0 : 1); }
  else if (e.key === '1') pick(1); else if (e.key === '2') pick(3); else if (e.key === '3') pick(10);
  else if (e.key === 'f' || e.key === 'F') fitView();
});

// ---- controles ----
const shapeName = v => (v < 0.34 ? 'Isla' : v < 0.67 ? 'Islas' : 'Archipiélago');
function syncUI() {
  $('seed').value = params.seed;
  $('sea').value = Math.round(params.sea * 100); $('seav').textContent = Math.round(params.sea * 100) + '%';
  $('shape').value = Math.round(params.shape * 100); $('shapev').textContent = shapeName(params.shape);
  $('size').value = params.size;
}
buildToolbar($('tools'), t => { tool = t; });
buildLegend($('legend'));
buildSpeed($('speed'), SPEEDS, clock.speed, s => { clock.speed = s; });
$('brush').oninput = e => { $('brushv').textContent = e.target.value; };
$('sea').oninput = e => { params.sea = e.target.value / 100; $('seav').textContent = e.target.value + '%'; terrainDirty = true; };
$('shape').oninput = e => { params.shape = e.target.value / 100; $('shapev').textContent = shapeName(params.shape); };
$('shape').onchange = regenerate;
$('size').onchange = e => { params.size = +e.target.value; regenerate(); };
$('go').onclick = () => { params.seed = parseInt($('seed').value, 10) || 0; regenerate(); };
$('seed').onkeydown = e => { if (e.key === 'Enter') $('go').click(); };
$('rnd').onclick = () => { params.seed = Math.floor(Math.random() * 99999); syncUI(); regenerate(); };
const ro = new ResizeObserver(() => { if (!map) return; resize(); fitView(); });
ro.observe(stage);

// Conserva semilla y ajustes si la página se recarga en caliente.
window.claude?.hot?.snapshot?.(() => ({ ...params }));
function start(saved) {
  Object.assign(params, saved || {});
  syncUI(); resize(); regenerate();
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
