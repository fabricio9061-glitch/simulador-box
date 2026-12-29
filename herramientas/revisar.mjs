// Prueba rápida antes de subir una versión: abre el juego entero en un navegador sin ventana, avisa de cualquier error,
// simula unos días y saca capturas. Necesita Node y Playwright (npm i playwright, fuera del repositorio si se puede).
//
//   node herramientas/revisar.mjs                              carga, simula medio día y saca una captura
//   node herramientas/revisar.mjs --semilla 777 --dias 8       un año entero (8 días) en otra isla
//   node herramientas/revisar.mjs --aldeanos 8 --zoom 4        con aldeanos y la cámara más cerca
//   node herramientas/revisar.mjs --en 80,55 --zoom 6          mirando una casilla
//   node herramientas/revisar.mjs --celular                    con pantalla de celular
//   node herramientas/revisar.mjs --placa                      los sprites con la placa de video (gpu.js) aunque acá no haya una de verdad
//   node herramientas/revisar.mjs --comparar                   el mismo momento con la placa y con el lienzo 2D: tienen que salir iguales
//   --salida carpeta                                           dónde dejar las capturas (por defecto, la temporal del sistema)
//
// Termina con código 1 si hubo errores. Además de esto hay que MIRAR las capturas: los números solos no muestran lo feo.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, def) => { const i = process.argv.indexOf('--' + n); return i < 0 ? def : process.argv[i + 1]; };
const semilla = arg('semilla', '2026'), dias = +arg('dias', 0.5), aldeanos = +arg('aldeanos', 0), zoom = +arg('zoom', 3);
const celular = process.argv.includes('--celular'), comparar = process.argv.includes('--comparar'), placa = comparar || process.argv.includes('--placa'), en = arg('en', null)?.split(',').map(Number);
const salida = path.resolve(arg('salida', path.join(os.tmpdir(), 'simulador-box')));
const { chromium } = createRequire(import.meta.url)('playwright');

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const servidor = http.createServer(async (req, res) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try {
    if (!f.startsWith(RAIZ + path.sep)) throw 0;
    const datos = await readFile(f);
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' }).end(datos);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}/`;

const nav = await chromium.launch(), errores = [];
// Dos tareas con el mismo nombre: gana la última y la otra deja de andar sin avisar (así se quedó sin comercio el juego, de la v560 a la v588).
{ const de = {}, dir = path.join(RAIZ, 'src/ai/jobs'); for (const f of (await readdir(dir)).filter(f => f.endsWith('.js'))) for (const [, k] of (await readFile(path.join(dir, f), 'utf8')).matchAll(/^  ([A-Z]\w+): \{$/gm)) (de[k] ??= []).push(f);
  for (const k in de) if (de[k].length > 1) errores.push(`La tarea ${k} está en ${de[k].join(' y en ')}: una tapa a la otra`); }
// El largo del día y del año se escriben en un solo lugar (src/core/time.js y calendar.js): un 3600 o un 24 suelto se rompe si mañana cambian.
const aMano = [/\b(tick|age|born|at|days?|Days)\b[^;,'"`]{0,20}[*/%<>] ?\(?(\d ?\* ?)?3600\b/, /\b(TPD|DAY|TICKS_PER_DAY) \* 24\)?[;,)]|\b24 \* (TPD|TICKS_PER_DAY)\b/, /YEAR = \d/, /phase.*\bsd (===|!==|[<>]=?) \d/];
for (const f of await readdir(path.join(RAIZ, 'src'), { recursive: true })) if (f.endsWith('.js') && !/core.(time|calendar)\.js$/.test(f)) {
  (await readFile(path.join(RAIZ, 'src', f), 'utf8')).split('\n').forEach((l, i) => { if (aMano.some(re => re.test(l.replace(/\/\/.*$/, '')))) errores.push(`Tiempo escrito a mano en src/${f}:${i + 1}`); });
}
{ // el número del formato de guardado no es el de la versión: si cambia sin querer, dejan de abrir todas las partidas guardadas (v489 y v535)
  const { SAVE_FORMAT, deserialize } = await import(new URL('../src/core/save.js', import.meta.url));
  if (SAVE_FORMAT !== 489) errores.push(`SAVE_FORMAT cambió a ${SAVE_FORMAT} en src/core/save.js: es el formato de las partidas, no la versión del juego`);
  for (const v of [1, 489, 533, 535]) try { deserialize({ v }); } catch (e) { if (/otra versión/.test(e.message)) errores.push(`Ya no abren las partidas guardadas con el formato ${v} (src/core/save.js)`); }
}
const pag = await nav.newPage(celular ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: comparar ? 1 : 2 });
pag.on('pageerror', e => errores.push(e.stack ?? String(e)));
{ // cada voz tiene que devolver su sonido: una que devuelva otra cosa corta el hilo del audio y no se oye
  const { SPECIES_WITH_VOICE, callsOf, renderVoice } = await import(new URL('../src/audio/voices.js', import.meta.url));
  for (const id of SPECIES_WITH_VOICE) for (const c of callsOf(id)) { let b; try { b = renderVoice(id, c, { seed: 0.4, sex: 'F' }); } catch (e) { b = e; } if (!(b instanceof Float32Array) || !b.length) errores.push(`La voz ${id}:${c} no suena (${b})`); }
}
pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errores.push(`${m.text()} ${m.location().url}`); });
await pag.addInitScript(seed => {
  localStorage.setItem('simuladorbox.shaders', '1');                      // sin placa de video se apagarían solos por lentos
  window.claude = { hot: { data: { seed } } };                            // así start() de main.js entra directo a esa isla
}, +semilla);
try {
  await pag.goto(`${base}?jugar&sprites=${placa ? 'placa' : '2d'}`);
  await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
  const datos = () => pag.evaluate(() => {
    const cuenta = {};
    for (const e of __sb.world.query('Species')) { const id = __sb.world.get(e, 'Species').id ?? __sb.world.get(e, 'Species'); cuenta[id] = (cuenta[id] ?? 0) + 1; }
    for (const c of __sb.grid.critters) cuenta[c.k] = (cuenta[c.k] ?? 0) + 1;
    return { semilla: __sb.params.seed, dia: __sb.clock.day, vivos: cuenta };
  });
  await pag.evaluate(() => { __sb.clock.speed = 0; });
  const lugar = en ?? await pag.evaluate(() => {                         // tierra firme lo más cerca posible del centro
    const m = __sb.map, W = m.w ?? m.W, H = m.h ?? m.H; let mejor = null, d0 = 1e9;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = m.bio[y * W + x], d = Math.hypot(x - W / 2, y - H / 2); if (b === 5 && d < d0) { d0 = d; mejor = [x, y]; } }
    return mejor ?? [W >> 1, H >> 1];
  });
  for (let i = 0; i < aldeanos; i++) await pag.evaluate(([x, y]) => __sb.summon(x, y), [lugar[0] + (i % 3), lugar[1] + (i / 3 | 0)]);
  console.log('Al empezar:', JSON.stringify(await datos()));
  const t0 = Date.now();
  for (let falta = Math.round(dias * 3600); falta > 0; falta -= 300) await pag.evaluate(n => __sb.simulate(n), Math.min(300, falta));
  console.log(`Después de ${dias} días (${((Date.now() - t0) / 1000).toFixed(0)} s):`, JSON.stringify(await datos()));
  console.log('Muertes por causa:', JSON.stringify(await pag.evaluate(() => __sb.stats.deathsOf ?? {})));
  const encimado = await pag.evaluate(() => {                            // lo que recién nació se acomoda en unos pasos: solo cuenta lo que sigue mal un rato después
    const antes = __sb.overlaps(), queda = {}; if (!Object.keys(antes).length) return antes;
    __sb.simulate(120); for (const [k, l] of Object.entries(__sb.overlaps())) { const f = l.filter(d => antes[k]?.some(o => o[0] === d[0] && o[1] === d[1])); if (f.length) queda[k] = f; } return queda;
  });            // la regla «nada encimado» (src/world/no-overlap.js)
  for (const [que, donde] of Object.entries(encimado)) errores.push(`Encimado: ${que}, ${donde.length} (${donde.slice(0, 4).map(d => d.join(',')).join(' · ')})`);
  const medallas = await pag.evaluate(async () => {                       // un logro sin medalla frenaba el juego entero al ganarse (v485)
    const v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0] ?? '', { medal } = await import(`/src/ui/medals.js${v}`), { LIST } = await import(`/src/core/achievements.js${v}`);
    return LIST.map(a => { try { medal(a); medal(a, false); return null; } catch (e) { return `${a.id}: ${e.message}`; } }).filter(Boolean);
  });
  if (medallas.length) errores.push(`Logros sin medalla: ${medallas.join(' · ')}`);
  await mkdir(salida, { recursive: true });
  const foto = async (nombre, z) => {
    await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; if (z) { c.z = z; c.x = s.clientWidth / 2 - (x + 0.5) * 6 * z; c.y = s.clientHeight / 2 - (y + 0.5) * 6 * z; } }, [...lugar, z]);
    await pag.waitForTimeout(1500);
    const f = path.join(salida, `${nombre}-${semilla}.png`); await pag.screenshot({ path: f }); console.log('Captura:', f);
  };
  await foto('isla', 0); await foto('cerca', zoom);
  if (!celular && !comparar) {                                           // el mundo sin vida (src/world/lifeless.js) tiene que seguir vacío pasados los días en que llegan los de afuera
    const p = await nav.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => errores.push(e.stack ?? String(e)));
    await p.goto(base); await p.click('[data-go=new]', { timeout: 60000 }); await p.fill('#mseed', semilla); await p.click('[data-val=empty]'); await p.click('[data-go=create]');
    await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 }); await p.evaluate(() => { __sb.clock.speed = 0; });
    for (let i = 0; i < 100; i++) await p.evaluate(() => __sb.simulate(360));
    const quien = await p.evaluate(() => {
      const { world: w, grid: g } = __sb, n = {}, uno = k => { n[k] = (n[k] ?? 0) + 1; };
      for (const e of w.query('Species')) uno(w.get(e, 'Species').id);
      for (const c of [...(g.critters ?? []), ...(g.bugs ?? [])]) uno(c.k);
      if (g.hives.length) n.panales = g.hives.length; if (g.anthills.length) n.hormigueros = g.anthills.length;
      const b = g.bugLife; for (const k of ['eggs', 'flyEggs', 'beetleEggs', 'dfEggs']) if (b?.[k]?.length) n[k] = b[k].length;
      return n;
    });
    console.log('Mundo sin vida, 10 días después:', JSON.stringify(quien));
    if (Object.keys(quien).length) errores.push(`En el mundo sin vida apareció alguien: ${JSON.stringify(quien)}`);
    await p.close();
  }
  if (placa && !await pag.evaluate(() => !!__sb.gpu)) errores.push('Se pidió la placa y el juego siguió con el lienzo 2D');
  if (comparar) for (const z of [1.2, 2.2, zoom, 6]) {                    // con el reloj quieto, se dibuja dos veces y se restan los píxeles
    const r = await pag.evaluate(([x, y, z]) => {
      const s = document.querySelector('.stage'), c = __sb.cam, now = performance.now(), real = performance.now, azar = Math.random, W = document.getElementById('top2d');
      c.z = z; c.x = s.clientWidth / 2 - (x + 0.5) * 6 * z; c.y = s.clientHeight / 2 - (y + 0.5) * 6 * z;
      performance.now = () => now; Math.random = () => 0.5;
      const cuadro = on => {
        __sb.sprites(on); for (let i = 0; i < (on ? 3 : 160); i++) __sb.draw();   // varios: el terreno de cerca se pinta de a pedazos
        const l = document.createElement('canvas'); l.width = W.width; l.height = W.height;
        const g = l.getContext('2d', { willReadFrequently: true }); g.drawImage(document.getElementById('gl'), 0, 0); return g.getImageData(0, 0, l.width, l.height).data;
      };
      const a = cuadro(false), b = cuadro(true); performance.now = real; Math.random = azar;
      let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 12) n++;
      return n / (a.length / 4) * 100;
    }, [...lugar, z]);
    console.log(`Placa contra lienzo 2D, zoom ${z}: ${r.toFixed(2)} % de los píxeles distintos`);
    if (r > 3) errores.push(`Con zoom ${z} la placa dibuja distinto (${r.toFixed(2)} %)`);
  }
} catch (e) { errores.push(e.stack ?? String(e)); }
await nav.close(); servidor.close();
if (errores.length) { console.error(`\n${errores.length} errores:\n` + [...new Set(errores)].slice(0, 10).join('\n')); process.exit(1); }
console.log('\nSin errores.');
