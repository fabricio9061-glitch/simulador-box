// node herramientas/prueba-trazo.mjs   (Playwright con Chromium, como revisar.mjs)
// Usa las herramientas del juego y comprueba las casillas del mapa, además de lo que muestra el pincel antes de apoyar.
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { TILE } from '../src/render/terrain-render.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const raiz = fileURLToPath(new URL('../', import.meta.url));
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };

test('Cercas sin huecos al soltar, agua protegida y acopio derribado en pausa', async t => {
  const servidor = http.createServer(async (req, res) => {
    try {
      const f = path.join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
      if (!f.startsWith(raiz)) throw new Error();
      const datos = await readFile(f);
      res.writeHead(200, { 'content-type': tipos[path.extname(f)] ?? 'application/octet-stream' }).end(datos);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
  t.after(() => servidor.close());
  const sistema = !existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium');
  const nav = await chromium.launch(sistema ? { executablePath: '/usr/bin/chromium', args: ['--disable-gpu'] } : {});
  t.after(() => nav.close());
  const pag = await nav.newPage({ locale: 'es-AR', viewport: { width: 1280, height: 800 } }), errores = [];
  pag.on('pageerror', e => errores.push(e.message));
  await pag.addInitScript(() => {
    window.claude = { hot: { data: { seed: 2026, size: 0, start: 'god' } } };
  });
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/?jugar&sprites=2d`);
  await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  const { origen, agua, cerca } = await pag.evaluate(async () => {
    const s = __sb, g = s.grid;
    s.clock.speed = 0;
    s.summon(g.w >> 1, g.h >> 1);   // el acopio necesita un pueblo
    if (!s.village?.center) throw new Error('No se formó el pueblo');
    const { canPile } = await import('/src/world/stockpile.js'), { BUILD } = await import('/src/world/build.js');
    const { B } = await import('/src/world/biomes.js');
    const mar = g.map.bio.findIndex(b => b === B.deep);
    const libre = (x, y) => canPile(g, x, y) && !g.drawnOver?.has(y * g.w + x);
    for (let y = 2; y < g.h - 6; y++) for (let x = 2; x < g.w - 10; x++) {
      if (!libre(x, y)) continue;
      if (Array.from({ length: 40 }, (_, i) => libre(x + i % 8, y + Math.floor(i / 8))).every(Boolean)) {
        return { origen: [x, y], agua: [mar % g.w, Math.floor(mar / g.w)], cerca: BUILD.FENCE };
      }
    }
    throw new Error('Falta un claro de prueba');
  });
  assert.ok(agua[0] >= 0, 'hay agua profunda en la isla');
  const [x, y] = origen, acopio = [x + 7, y + 2];
  const elegir = id => pag.locator(`.tiles [data-t="${id}"]`).click();
  const leer = (x, y) => pag.evaluate(([x, y]) => {
    const g = __sb.grid, i = y * g.w + x;
    return [g.built[i], g.plan[i], g.blocked[i]];
  }, [x, y]);
  // La captura del puntero debe ser real. Enviamos solo presión y suelta para simular un arrastre muy rápido.
  const sesion = await pag.context().newCDPSession(pag);
  const apuntar = (desde, hasta = desde) => pag.evaluate(([a, b, tile]) => {
    const el = document.getElementById('stage'), c = __sb.cam, r = el.getBoundingClientRect();
    c.z = 5;
    const lado = tile * c.z;
    c.x = el.clientWidth / 2 - (a[0] + 0.5) * lado; c.y = el.clientHeight * 0.4 - (a[1] + 0.5) * lado;
    return [a, b].map(([x, y]) => ({ x: r.left + c.x + (x + 0.5) * lado, y: r.top + c.y + (y + 0.5) * lado }));
  }, [desde, hasta, TILE]);
  const trazo = async (desde, hasta = desde) => {
    const puntos = await apuntar(desde, hasta);
    for (const [i, type] of ['mousePressed', 'mouseReleased'].entries()) {
      await sesion.send('Input.dispatchMouseEvent', { type, ...puntos[i], button: 'left', buttons: 1 - i, clickCount: 1 });
    }
  };
  await pag.locator('.dock [data-c="build"]').click();
  await elegir('pile');
  await trazo(acopio);
  assert.equal((await leer(...acopio))[2], 1, 'se colocó el acopio');
  assert.equal(await pag.evaluate(([x, y]) => __sb.grid.drawnOver.has(y * __sb.grid.w + x), acopio), true);
  const tick = await pag.evaluate(() => { __sb.simulate(1); return __sb.clock.tick; });
  await elegir('erase');
  // Leer solo las medidas dibujadas por el juego. El puntero todavía no toca el terreno.
  const medida = async () => {
    await pag.mouse.move(640, 320);
    return pag.evaluate(() => {
      const C = CanvasRenderingContext2D.prototype, dibujar = C.fillText, textos = [];
      C.fillText = function (s, x, y, ...rest) {
        if (this.canvas.isConnected && /^(\d+ × \d+|Ø \d+|Radio \d+)$/.test(s)) textos.push([s, y]);
        return dibujar.call(this, s, x, y, ...rest);
      };
      try { __sb.draw(); } finally { C.fillText = dibujar; }
      return textos;
    });
  };
  for (const lado of [1, 3, 9, 17]) {
    const huella = await medida();
    assert.equal(huella.length, 1);
    assert.equal(huella[0][0], lado + ' × ' + lado);
    assert.ok(huella[0][1] > 320, 'la medida queda debajo del puntero');
    await pag.locator('[data-brush]').click();
  }
  assert.equal((await leer(...acopio))[2], 1, 'pasar el pincel y cambiar el tamaño no derriba');
  await trazo(acopio);
  assert.deepEqual(await leer(...acopio), [0, 0, 0], 'quedó libre el acopio');
  await elegir('fence');
  await trazo(acopio);
  assert.equal((await leer(...acopio))[0], cerca, 'en pausa se puede poner una cerca donde estaba el acopio');
  await trazo(agua);
  assert.deepEqual((await leer(...agua)).slice(0, 2), [0, 0], 'no se construye en el agua');
  await trazo(origen, [x + 4, y]);
  for (let i = 0; i <= 4; i++) assert.equal((await leer(x + i, y))[0], cerca, `cerca horizontal en el paso ${i}`);
  await trazo([x, y + 1], [x + 3, y + 4]);
  for (let i = 0; i <= 3; i++) {
    const a = x + i, b = y + i + 1;
    assert.equal((await leer(a, b))[0], cerca, `cerca diagonal en el paso ${i}`);
    if (i) assert.ok((await leer(a - 1, b))[0] === cerca || (await leer(a, b - 1))[0] === cerca, `diagonal sin hueco en el paso ${i}`);
  }
  // Si justo en la esquina hay un campo, puede unir los dos postes por el costado libre.
  await pag.evaluate(([x, y]) => {
    const g = __sb.grid, i = (y + 3) * g.w + x + 6;
    g.farm[i] = 1; g.farmList.push(i);
  }, origen);
  await trazo([x + 5, y + 3], [x + 6, y + 4]);
  assert.equal((await leer(x + 6, y + 3))[0], 0);
  assert.equal((await leer(x + 5, y + 4))[0], cerca);
  // Detrás del techo se ve pasto: la cerca entra en toda esa fila. Donde está dibujada la casa, no, y el cartel dice qué es.
  const casa = await pag.evaluate(async () => {
    const s = __sb, g = s.grid, W = g.w, B = await import('/src/world/build.js'), H = await import('/src/world/housing.js');
    const V = /main\.js\?v=(\d+)/.exec(await (await fetch('/index.html')).text())[1], R = await import(`/src/world/raise-works.js?v=${V}`), N = await import('/src/world/no-overlap.js');
    const [cx, cy] = s.village.center; let at = null, bd = 1e9;
    for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < W - 8; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < bd && H.canHut(g, x, y) && !R.crowded(s.world, g, x, y, B.BUILD.HUT) && [-2, -1, 0, 1, 2].every(a => !B.planObstacle(g, x + a, y - 3, B.BUILD.FENCE) && !g.ore?.[(y - 3) * W + x + a] && !g.built[(y - 3) * W + x + a])) { bd = d; at = [x, y]; }
    }
    const [hx, hy] = at, i = hy * W + hx;
    B.placePlan(g, hx, hy, B.BUILD.HUT, s.village.id ?? 0); R.buildNow(s.world, g, s.village, i, s.clock.tick);
    return { at, nombre: [...s.world.query('Structure', 'Position')].map(e => [s.world.get(e, 'Structure'), s.world.get(e, 'Position')]).find(([, p]) => Math.floor(p.x) === hx && Math.floor(p.y) === hy)[0].name };
  });
  const [hx, hy] = casa.at;
  await trazo([hx - 2, hy - 3], [hx + 2, hy - 3]);
  for (let a = -2; a <= 2; a++) assert.equal((await leer(hx + a, hy - 3))[0], cerca, `cerca detrás del techo, columna ${a}`);
  await trazo([hx, hy - 1]);
  assert.equal((await leer(hx, hy - 1))[0], 0, 'no hay cerca encima de la casa');
  await pag.mouse.move(640, 321); await pag.mouse.move(640, 320);
  const cartel = await pag.evaluate(() => {
    const C = CanvasRenderingContext2D.prototype, dibujar = C.fillText, textos = [];
    C.fillText = function (s, ...r) { textos.push(s); return dibujar.call(this, s, ...r); };
    try { __sb.draw(); } finally { C.fillText = dibujar; }
    return textos;
  });
  assert.ok(casa.nombre && cartel.includes(casa.nombre), `el cartel dice ${casa.nombre}: ${cartel}`);
  const mal = await pag.evaluate(async () => Object.keys((await import('/src/world/no-overlap.js')).overlaps(__sb.grid, __sb.world)).filter(k => k.startsWith('cerca')));
  assert.deepEqual(mal, [], 'ninguna cerca encimada');
  if (process.env.FOTO) await pag.screenshot({ path: process.env.FOTO });
  await elegir('erase');
  // Sobre la casa se muestra su nombre. Apuntar al poste que vamos a borrar para medir el pincel.
  await apuntar([x + 2, y]);
  assert.deepEqual((await medida()).map(([texto]) => texto), ['1 × 1']);
  await trazo([x + 2, y]);
  for (let dx = 0; dx <= 4; dx++) assert.equal((await leer(x + dx, y))[0], dx === 2 ? 0 : cerca, 'por defecto se borra solo el poste señalado');
  await pag.locator('[data-brush]').click();
  await trazo([x + 2, y]);
  for (let dx = 0; dx <= 4; dx++) assert.equal((await leer(x + dx, y))[0], dx === 0 || dx === 4 ? cerca : 0, 'la goma de 3 × 3 solo borra los tres postes centrales');
  const minimo = async () => {
    assert.equal((await medida())[0][0], '1 × 1');
    assert.match(await pag.locator('[data-brush]').getAttribute('aria-label'), /1 de 4/);
  };
  await elegir('farm');
  await minimo();
  await pag.locator('[data-brush]').click();
  assert.equal((await medida())[0][0], 'Ø 5');
  await pag.locator('.dock [data-c="terrain"]').click();
  await elegir('raise');
  await minimo();
  await pag.locator('[data-brush]').click();
  assert.equal((await medida())[0][0], 'Radio 3');
  await elegir('cut_tree');
  await minimo();
  await pag.locator('[data-brush]').click();
  assert.equal((await medida())[0][0], 'Ø 5');
  await elegir('cut_hive');
  await minimo();
  await elegir('wet');
  await minimo();
  await elegir('raise');
  assert.equal((await medida())[0][0], 'Radio 3', 'cada herramienta recuerda únicamente su propio tamaño');
  await pag.locator('[data-drop]').click();
  assert.deepEqual(await medida(), [], 'se va el pincel al soltar la herramienta');
  assert.equal(await pag.evaluate(() => __sb.clock.tick), tick, 'el juego siguió en pausa');
  assert.deepEqual(errores, []);
});


test('El pincel de terreno de 1 × 1 conserva las casillas vecinas', async () => {
  await import('../src/world/vitals.js');
  const { brush } = await import('../src/world/terrain.js'), { B } = await import('../src/world/biomes.js');
  for (const kind of ['raise', 'lower', 'wet', 'dry', 'cherry', 'waste', 'iceisle']) {
    const map = { W: 5, H: 5, bio: new Uint8Array(25).fill(kind === 'iceisle' ? B.ocean : B.meadow),
      elev: new Float32Array(25).fill(kind === 'iceisle' ? 0.1 : 0.5), moist: new Float32Array(25).fill(0.5),
      painted: new Uint8Array(25).fill(B.forest), rad: new Uint8Array(25).fill(kind === 'waste' ? 0 : 255) };
    const estado = () => Array.from(map.bio, (_, i) => [map.elev[i], map.moist[i], map.painted[i], map.rad[i]]);
    const antes = estado();
    brush(map, 2, 2, 1, kind, 0.45);
    const despues = estado();
    assert.notDeepEqual(despues[12], antes[12], kind);
    despues[12] = antes[12];
    assert.deepEqual(despues, antes, kind);
  }
});
