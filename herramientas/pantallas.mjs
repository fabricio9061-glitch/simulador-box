// Todas las pantallas y paneles del juego, para mirar el estilo de la interfaz: menú principal, mundo nuevo, peleas, mis mundos, logros, opciones, pausa, Historial,
// árbol genealógico, pueblos, oficios, pedidos, reinos, avisos, menú rápido y el cartel de una pelea. En computadora y en celular parado y acostado.
//   node herramientas/pantallas.mjs [carpeta] [pc|parado|acostado]     avisa de errores y de lo que se sale a lo ancho. Alrededor de un minuto
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.resolve(process.argv[2] ?? '/tmp/pantallas'), solo = process.argv[3], { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(sale, { recursive: true });
const nav = await chromium.launch(), malo = [], url = `http://127.0.0.1:${srv.address().port}/`;
const CASOS = { pc: { viewport: { width: 1280, height: 720 } }, parado: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, acostado: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } };
const abrir = async (donde, busca) => {
  const p = await nav.newPage({ ...CASOS[donde], deviceScaleFactor: 1.5, locale: 'es' }); p.on('pageerror', e => malo.push(`${donde}: ${e.stack}`));
  await p.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.panelOpen', '1'); if (location.search.includes('jugar')) window.claude = { hot: { data: { seed: 2026 } } }; });
  await p.goto(url + busca, { timeout: 90000 });
  const foto = async n => { await p.waitForTimeout(300); const L = await p.evaluate(() => [...document.querySelectorAll('.glass:not([hidden]), .mbody, .mcard')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && !/auto|scroll/.test(getComputedStyle(e).overflowX + (e.matches('.panel,.mbody') ? '' : 'auto'))).map(e => e.id || e.className)); if (L.length) malo.push(`${donde} ${n}: se sale ${L}`); await p.screenshot({ path: path.join(sale, `${donde}-${n}.png`) }); };
  return [p, foto, s => p.evaluate(s => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, s)];
};
const menus = async donde => {
  const [p, foto, toca] = await abrir(donde, '?sprites=2d'); await p.waitForSelector('[data-go=new]', { timeout: 90000 }); await foto('inicio');
  const ir = async (go, n) => { if (!await toca(`.menu [data-go="${go}"]`)) malo.push(`${donde}: no está ${go}`); await foto(n); };
  await ir('new', 'mundo-nuevo'); await ir('arena', 'peleas'); await ir('back', 'vuelta'); await ir('back', 'inicio'); await ir('feats', 'logros'); await ir('back', 'inicio');
  await ir('options', 'opciones'); for (const t of await p.evaluate(() => [...document.querySelectorAll('.mtabs [data-tab]')].map(b => b.dataset.tab))) { await toca(`.mtabs [data-tab="${t}"]`); await foto('opciones-' + t); }
  await p.close();
};
const juego = async donde => {
  const [p, foto, toca] = await abrir(donde, '?jugar&sprites=2d'); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
  await p.evaluate(() => { const S = __sb, m = S.map; S.clock.speed = 0; let b, d0 = 1e9; for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) { const d = Math.hypot(x - m.W / 2, y - m.H / 2); if (m.bio[y * m.W + x] === 5 && d < d0) { d0 = d; b = [x, y]; } } for (let i = 0; i < 8; i++) S.summon(b[0] + i % 4, b[1] + (i >> 2)); S.simulate(1500); });
  for (const id of ['home', 'jobs', 'asks', 'realms', 'kin', 'annals']) {   // lo que se abre desde Civilizaciones y Ver
    await p.evaluate(c => { if (!document.querySelector('#drawer:not([hidden])') || document.querySelector(`.dk[data-c=${c}]`).getAttribute('aria-selected') !== 'true') document.querySelector(`.dk[data-c=${c}]`).click(); }, id === 'annals' ? 'view' : 'civ'); await p.waitForTimeout(150);
    if (!await toca(`#drawer [data-v="${id}"], #drawer [data-id="${id}"], #drawer [data-view="${id}"]`)) malo.push(`${donde}: no está ${id}`); await p.waitForTimeout(350); await p.evaluate(() => document.querySelector('.dk[aria-selected=true]')?.click()); await foto(id);
    await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('#annals [data-close], #kin [data-close]').forEach(b => b.offsetParent && b.click()); __sb.select(null); });
  }
  await toca('.dk[data-c=life]'); await p.waitForTimeout(400); await toca('.names'); await foto('con-nombres'); await toca('#drawer .tile:nth-child(3)'); await foto('en-la-mano'); await p.keyboard.press('Escape');
  await p.evaluate(() => { const t = document.getElementById('toast'), f = document.getElementById('feat'); t.textContent = 'Empezó a llover: los animales buscan reparo'; t.hidden = false; f.innerHTML = '<img alt=""><span><small>Logro</small><b>De vuelta a casa</b><i>Soltaste tu primer ajolote</i></span>'; f.hidden = false; }); await foto('avisos');
  await p.evaluate(() => { document.getElementById('toast').hidden = document.getElementById('feat').hidden = true; }); const v = CASOS[donde].viewport; if (donde === 'pc') { await p.mouse.click(v.width / 2, v.height / 2, { button: 'right' }); await foto('menu-rapido'); await p.keyboard.press('Escape'); }
  await toca('#worldBtn'); await foto('pausa'); await toca('.menu [data-go=save]'); await p.waitForTimeout(800); await toca('.menu [data-go=exit]'); await p.waitForTimeout(1500); await foto('inicio-con-mundo'); if (await toca('.menu [data-go=worlds]')) { await foto('mis-mundos'); if (await toca('.menu [data-go^=sure]')) await foto('mis-mundos-borrar'); } else malo.push(`${donde}: no está mis mundos`);
  await p.close();
};
const pelea = async donde => {
  const [p, foto, toca] = await abrir(donde, '?sprites=2d'); await p.waitForSelector('[data-go=new]', { timeout: 90000 }); await toca('[data-go=new]'); await toca('[data-go=arena]'); await p.waitForTimeout(200);
  for (const k of ['beasts', 'mutants', 'folk']) { await toca(`[data-ar=pack][data-i=${k}]`); if (k !== 'folk') await foto('peleas-' + k); if (await p.evaluate(() => document.querySelectorAll('.aready button').length) < 6) malo.push(`${donde}: faltan peleas en ${k}`); }
  await toca('.aready button'); await p.waitForTimeout(200); await foto('peleas-lista'); await toca('.menu footer .mbtn'); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 }); await p.waitForTimeout(1500); await foto('pelea');
  await p.evaluate(() => { __sb.clock.speed = 10; }); await p.waitForSelector('#verdict:not([hidden])', { timeout: 20000 }).catch(() => malo.push(`${donde}: no salió el resultado`)); await foto('pelea-fin'); await p.close();
};
const cola = Object.keys(CASOS).filter(d => !solo || d === solo).flatMap(d => [() => menus(d), () => juego(d), () => pelea(d)]);
await Promise.all([1, 2, 3, 4].map(async () => { while (cola.length) await cola.shift()().catch(e => malo.push(e.message)); }));
await nav.close(); srv.close(); console.log(malo.length ? `Para mirar (${malo.length}):\n` + [...new Set(malo)].join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
