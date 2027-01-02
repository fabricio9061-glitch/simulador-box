// node --test herramientas/prueba-huella.mjs   (Playwright con Chromium, como revisar.mjs)
// Cada construcción muestra cuánto ocupa antes de ponerla, y lo que dice la marca del mapa es lo que pasa al tocar: en verde queda puesta ahí, en rojo no.
// FOTOS=carpeta guarda capturas; CELULAR=1 usa pantalla de celular; SOLO=hut,pod prueba esas (todas, unos cinco minutos); MODO=village, donde la obra queda pedida.
import assert from 'node:assert/strict'; import http from 'node:http'; import path from 'node:path'; import test from 'node:test';
import { mkdir, readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { TILE } from '../src/render/terrain-render.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const raiz = fileURLToPath(new URL('../', import.meta.url)), cel = !!process.env.CELULAR, fotos = process.env.FOTOS, modo = process.env.MODO ?? 'god';
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };

test('Cada construcción muestra lo que ocupa, y donde se ve verde entra', async t => {
  const servidor = http.createServer(async (q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(raiz)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': tipos[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok)); t.after(() => servidor.close());
  const nav = await chromium.launch(); t.after(() => nav.close());
  const pag = await nav.newPage({ locale: 'es-AR', viewport: cel ? { width: 390, height: 844 } : { width: 900, height: 620 }, deviceScaleFactor: fotos ? 2 : 1, hasTouch: cel, isMobile: cel }), errores = [];
  pag.on('pageerror', e => errores.push(e.stack));
  await pag.addInitScript(start => { window.claude = { hot: { data: { seed: 2026, start } } }; }, modo);
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  const V = await pag.evaluate(async () => /main\.js\?v=(\d+)/.exec(await (await fetch('/index.html')).text())[1]);
  const foto = async n => { if (!fotos) return; await mkdir(fotos, { recursive: true }); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(fotos, `${n}.png`) }); };
  // Un claro para cada raza, y su gente ahí.
  await pag.evaluate(async ([v, dios]) => {
    const s = __sb, g = s.grid, F = await import(`/src/world/footprint.js?v=${v}`), T = await import(`/src/ui/tools.js?v=${v}`); s.clock.speed = 0;
    const razas = ['human', 'dwarf', 'orc', 'elf', 'alien', 'neander'], claros = [];
    for (let y = 14; y < g.h - 14; y += 3) for (let x = 14; x < g.w - 14; x += 3) { let n = 0; for (let j = -8; j <= 8; j += 2) for (let i = -8; i <= 8; i += 2) if (g.terrainPassable(x + i, y + j)) n++; if (n > 74 && claros.every(([a, b]) => Math.hypot(a - x, b - y) > 26)) claros.push([x, y]); }
    razas.forEach((r, k) => { const [x, y] = claros[k % claros.length]; for (let q = 0; q < 3; q++) s.summon(x + q % 2, y + (q >> 1), ...(r === 'human' ? [] : [r])); });
    const I = await import('/src/world/ice-isle.js'), K = await import(`/src/world/ice-folk.js?v=${v}`), hielo = []; for (let i = 0; i < g.w * g.h; i++) if (I.isleTile(g.map, i) && g.passable(i % g.w, (i / g.w) | 0)) hielo.push([i % g.w, (i / g.w) | 0]);
    if (hielo.length) { const mx = hielo.reduce((a, q) => a + q[0], 0) / hielo.length, my = hielo.reduce((a, q) => a + q[1], 0) / hielo.length, [x, y] = hielo.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0]; for (let q = 0; q < 2; q++) s.summon(x, y); }
    const vistos = new Set(), pueblos = [], ir = q => { if (!q || typeof q !== 'object' || vistos.has(q)) return; vistos.add(q); if (q.center && q.huts) pueblos.push(q); (q.rivals ?? []).forEach(ir); }; ir(s.village);
    window.H = { F, pueblo: r => pueblos.find(p => (r === 'ice' ? K.iceTown(g, p) : (p.race ?? null) === (r ?? null))), tools: T.TOOLS.filter(q => q.cat === 'build' && F.placed(q)).map(q => q.id), de: id => T.TOOLS.find(q => q.id === id),
      cuantas: () => [...s.world.query('Structure')].map(e => (s.world.get(e, 'Structure').qulliq ? 2 : 1)).join('') + '|' + g.planList.length + '|' + pueblos.map(p => p.asks?.length ?? 0), mirar: (id, x, y) => { const q = H.de(id); return F.footprint(s.world, g, q, H.pueblo(q.folk), x, y, dios); },
      // Dos lugares cerca del pueblo: uno donde entra y uno donde no.
      lugares: id => { const [cx, cy] = H.pueblo(H.de(id).folk).center; let si = null, no = null, a = 1e9, b = 1e9; for (let y = cy - 24; y <= cy + 24; y++) for (let x = cx - 24; x <= cx + 24; x++) { if (!g.inside(x, y)) continue; const d = Math.hypot(x - cx, y - cy); if (d >= a && d >= b) continue; const f = H.mirar(id, x, y); if (f.ok && d < a) { a = d; si = [x, y]; } if (!f.ok && d < b) { b = d; no = [x, y]; } } return { si, no }; } };
  }, [V, modo === 'god']);
  const abrir = async () => { const b = pag.locator('.dock [data-c="build"]'); if (await b.getAttribute('aria-selected') !== 'true') await b.click(); };
  const ir = (x, y) => pag.evaluate(([x, y, tile]) => { const s = document.getElementById('stage'), c = __sb.cam, r = s.getBoundingClientRect(); c.z = 3; const l = tile * 3; c.x = s.clientWidth / 2 - (x + 0.5) * l; c.y = s.clientHeight * 0.4 - (y + 0.5) * l; return [r.left + s.clientWidth / 2, r.top + s.clientHeight * 0.4]; }, [x, y, TILE]);
  const textos = () => pag.evaluate(() => { const C = CanvasRenderingContext2D.prototype, d = C.fillText, L = []; C.fillText = function (s, ...r) { if (this.canvas.isConnected) L.push(s); return d.call(this, s, ...r); }; try { __sb.draw(); } finally { C.fillText = d; } return L; });
  const solo = process.env.SOLO?.split(','), ids = (await pag.evaluate(() => H.tools)).filter(id => !solo || solo.includes(id)); let vistas = 0;
  await abrir();
  for (const id of ids) {
    const q = await pag.evaluate(id => ({ libre: !document.querySelector(`[data-t="${id}"]`).classList.contains('locked'), texto: H.F.sizeText(H.de(id)) }), id);
    if (!q.libre) { console.log(id, 'bloqueada'); continue; }
    await pag.evaluate(id => { const b = document.querySelector(`[data-t="${id}"]`); if (b.getAttribute('aria-pressed') !== 'true') b.click(); }, id);
    assert.ok(q.texto && (await pag.locator('.sbox.hand').textContent()).includes(q.texto), `${id}: el costado dice cuánto ocupa`);
    const { si, no } = await pag.evaluate(id => H.lugares(id), id); vistas++;
    for (const [at, ok] of [[no, false], [si, true]]) {
      if (!at) { console.log(id, ok ? 'no entra en ningún lado cerca' : 'entra en todos lados'); continue; }
      const f = await pag.evaluate(([id, x, y]) => H.mirar(id, x, y), [id, ...at]), p = await ir(...at), antes = await pag.evaluate(() => `${H.cuantas()}|${__sb.grid.buildVersion}|${__sb.world.nextId}`);
      assert.equal(f.ok, ok);
      if (!cel) {
        await pag.mouse.move(p[0] + 1, p[1]); await pag.mouse.move(...p); const L = await textos();
        if (f.size) assert.ok(L.some(s => s.startsWith(f.size)), `${id}: la marca dice ${f.size} (${L})`);
        if (!ok) assert.ok(L.some(s => /[a-zé]{2}/.test(s) && (!f.size || s.startsWith(`${f.size} · `))), `${id}: dice por qué no entra (${L})`);
        console.log(id.padEnd(12), ok ? 'verde' : 'rojo ', '|', q.texto, '|', L.filter(s => s.startsWith(f.size || 'V') || s === f.note).join(' ; '));
        if (ok) await foto(`${id}-antes`); else if (fotos && solo) await foto(`${id}-no`);
        await pag.mouse.click(...p);
      } else { await pag.evaluate(() => document.querySelector('[data-shut]')?.click()); const z = await ir(...at); await pag.touchscreen.tap(...z); await pag.waitForTimeout(160); await pag.locator('#place').dispatchEvent('click'); }
      const despues = await pag.evaluate(() => `${H.cuantas()}|${__sb.grid.buildVersion}|${__sb.world.nextId}`);
      if (ok) { assert.notEqual(despues, antes, `${id}: en verde, queda puesta`); const L = await textos(); if (f.size && f.note == null) assert.ok(L.includes(f.size), `${id}: recién puesta, la marca sigue sin decir que estorba (${L})`); await foto(`${id}-puesta`); }
      else assert.equal(despues, antes, `${id}: en rojo, no se pone`);
      if (cel) await abrir();
    }
  }
  assert.ok(vistas > 0); assert.deepEqual(errores, []);
  console.log('milisegundos por consulta', await pag.evaluate(() => { const [x, y] = H.pueblo(null).center, a = performance.now(); for (let k = 0; k < 100; k++) H.mirar('barracks', x + k % 9, y + 5 + (k % 7)); return (performance.now() - a) / 100; }));
});
