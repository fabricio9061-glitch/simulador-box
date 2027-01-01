// Las fichas de Civilizaciones (ui/town-card.js, ui/realm-card.js) con seis pueblos de distintas razas: lista, un pueblo, sus hojas, oficios, pedidos, reino y un vecino.
//   node herramientas/fichas-civ.mjs [carpeta] [semilla] [pasos]     avisa de errores, de hojas que no abren y de lo que se sale a lo ancho. Medio minuto
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.resolve(process.argv[2] ?? '/tmp/fichas-civ'), seed = +(process.argv[3] ?? 2026), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(sale, { recursive: true });
const nav = await chromium.launch(), malo = [];
async function mirar(donde, vista) {
  const p = await nav.newPage({ ...vista, deviceScaleFactor: 2, locale: 'es' }); p.setDefaultTimeout(6000); p.on('pageerror', e => malo.push(`${donde}: ${e.stack}`));
  await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, seed);
  await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`, { timeout: 60000 }); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
  await p.evaluate(largo => {
    const S = __sb, m = S.grid, W = m.w, H = m.h, at = [], all = []; S.clock.speed = 0;
    const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
    for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 46)) at.push([x, y]);
    [[undefined, 9], [undefined, 7], ['orc', 6], ['elf', 6], ['dwarf', 6], ['alien', 6]].forEach(([r, n], k) => { if (at[k]) for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), r); }); S.simulate(largo);
    const [a, b] = [S.village, ...S.village.rivals], q = v => v.id ?? 0, set = (x, y, o) => Object.assign(((x.relations ??= {})[q(y)] ??= { since: 0 }), o);
    if (b) { set(a, b, { opinion: 0.62, state: 'ally', met: true }); set(b, a, { opinion: 0.62, state: 'ally', met: true }); }
  }, +(process.argv[4] ?? 900));
  const foto = async n => { await p.waitForTimeout(60); if (await p.evaluate(() => { const e = document.getElementById('panel'); return e.scrollWidth > e.clientWidth + 1; })) malo.push(`${donde} ${n}: se sale`); const r = await p.evaluate(() => { const r = document.getElementById('panel').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); if (r.width > 0 && r.height > 0) await p.screenshot({ clip: r, path: path.join(sale, `${donde}-${n}.png`) }); };
  const toca = async (s, n) => { if (!await p.evaluate(s => { const b = document.querySelector(s), o = { bubbles: true, cancelable: true, pointerId: 1, }; if (b) { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); o.clientX = r.x + 12; o.clientY = r.y + r.height / 2; b.dispatchEvent(new PointerEvent('pointerdown', o)); if (b.isConnected) { b.dispatchEvent(new PointerEvent('pointerup', o)); b.click(); } } return !!b; }, s)) malo.push(`${donde}: no está ${s}`); if (n) await foto(n); };
  const abre = async id => { await p.evaluate(() => { __sb.select(null); const d = document.querySelector('.dk[data-c=civ]'); if (document.querySelector('#drawer').hidden || d.getAttribute('aria-selected') !== 'true') d.click(); }); await p.waitForTimeout(150); await toca(`#drawer [data-v="${id}"], #drawer [data-id="${id}"], #drawer [data-view="${id}"]`); await p.waitForTimeout(350); if (id==='gov') await p.screenshot({ path: path.join(sale, `${donde}-menu.png`) }); await p.evaluate(() => document.querySelector('.dk[aria-selected=true]')?.click()); await foto(id); };
  await abre('home'); await p.evaluate(() => __sb.town(__sb.village.id ?? 0)); await foto('pueblo'); await toca('#panel .jar', 'pueblo-cuadro'); if (!await p.locator('#panel .about').count()) malo.push(`${donde}: tocar un cuadro no lo explica`);
  await p.waitForTimeout(700); if (!await p.locator('#panel .about').count()) malo.push(`${donde}: la explicación se borra sola`);
  for (const k of await p.evaluate(() => [...document.querySelectorAll('#panel .cdoors [data-tab]')].map(b => b.dataset.tab))) { await toca(`#panel [data-tab="${k}"]`, `hoja-${k}`); if (!await p.locator('#panel .csheet').count()) malo.push(`${donde}: no abre ${k}`); await toca('#panel .cback'); }
  await toca('#panel .flags button:nth-child(3)', 'pueblo-raza');
  if (!await p.locator('#panel .flags button:nth-child(3)[aria-pressed=true]').count()) malo.push(`${donde}: la bandera no cambia de pueblo`); await toca('#panel [data-jobs]', 'oficios-desde-pueblo'); await toca('#panel .up'); if (!await p.locator('#panel .cdoors').count()) malo.push(`${donde}: de Oficios no se vuelve al pueblo`); const tropa = () => p.evaluate(() => {                                  // un pueblo con soldados y jefe, para ver su ficha
    const S = __sb, w = S.world, v = S.village, L = [...w.query('Person', 'Brain', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && e !== v.leader && w.get(e, 'Age')?.ticks > 0).slice(0, 4);
    for (const e of L) if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { kills: 0 }); v.captain = L[0]; v.capAt = S.clock.tick;
  }); await tropa();
  for (const k of ['gov', 'econ', 'faith', 'news', 'chief']) {
    if (k === 'chief') await tropa(); await abre(k); if (!await p.locator('#panel .ctask').count()) malo.push(`${donde}: ${k} no explica nada`); if (/undefined|NaN|null/.test(await p.locator('#panel').innerText())) malo.push(`${donde}: ${k} dice algo roto`);
    if (k === 'news' && await p.locator('#panel [data-tab^="n-"]').count()) { await toca('#panel [data-tab^="n-"]', 'news-una'); await toca('#panel .cback'); } if (k !== 'news') { await toca('#panel .ideas [data-tab^="o-"]', `${k}-proponer`); await toca('#panel [data-offer]', `${k}-propuesto`); await p.evaluate(() => { __sb.simulate(2540); }); await p.waitForTimeout(400); await foto(`${k}-contestan`); if (!await p.locator('#panel .voice').count()) malo.push(`${donde}: ${k} no muestra lo que contestaron`); }
    await toca('#panel .flags button:nth-child(3)', `${k}-raza`);
  }
  await abre('home'); await toca('#panel [data-town]'); await p.waitForTimeout(200); await toca('#panel .flags button:nth-child(3)'); await toca('#panel [data-rename]', 'nombre-escribir'); if (!await p.locator('#panel input').count()) malo.push(`${donde}: el lápiz no deja escribir`); else { await p.locator('#panel input').fill('Villa Prueba'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); if (!await p.evaluate(() => [__sb.village, ...__sb.village.rivals].some(v => v.faction?.name === 'Villa Prueba'))) malo.push(`${donde}: el nombre no cambió`); }
  await abre('jobs'); await abre('asks'); await toca('#panel [data-ask]', 'pedido-hecho'); await abre('realms'); await toca('#panel .ctie', 'vecino'); await toca('#panel .cback'); await foto('vuelve'); await p.screenshot({ path: path.join(sale, `${donde}-entera.png`) }); await p.close();
}
await Promise.all([mirar('pc', { viewport: { width: 1280, height: 800 } }), mirar('celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), mirar('acostado', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })].map(q => q.catch(e => malo.push(e.message))));
await nav.close(); srv.close(); console.log(malo.length ? 'Para mirar:\n' + [...new Set(malo)].join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
