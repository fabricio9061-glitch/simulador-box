// Los nombres de los pueblos (src/world/town-names.js): que cambien de una partida a otra, que no se repitan en la isla y que se puedan cambiar desde la ficha.
//   node herramientas/nombres-pueblos.mjs [carpeta de las capturas]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/nombres';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
async function abrir(width, height) {
  const pag = await nav.newPage({ viewport: { width, height }, locale: 'es', hasTouch: width < 600 });
  pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(() => { performance.setResourceTimingBufferSize(5000); window.claude = { hot: { data: { seed: 2026 } } }; });
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  return [pag, await pag.evaluate(async () => {
    const S = __sb, m = S.grid, W = m.w, H = m.h, at = []; S.clock.speed = 0;
    for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (m.passable(x, y) && m.passable(x + 4, y) && m.passable(x, y + 4) && !at.some(q => Math.hypot(q[0] - x, q[1] - y) < 34)) at.push([x, y]);
    const razas = [undefined, undefined, undefined, 'orc', 'elf', 'dwarf', 'alien'];
    razas.forEach((r, k) => { if (at[k]) for (let i = 0; i < 4; i++) S.summon(at[k][0] + i % 2, at[k][1] + (i >> 1), r); });
    const { sights } = await import([...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes('/world/town-names.js')));
    window.pueblos = () => [S.village, ...S.village.rivals]; return pueblos().map(v => [v.id, v.race ?? 'gente', v.faction.name, sights(m, v.center).join('+')]);
  })];
}
const [a, A] = await abrir(1280, 800), [b, L] = await abrir(390, 844);
console.log(JSON.stringify(A)); console.log(JSON.stringify(L));
ver(new Set(A.map(q => q[2])).size === A.length, 'ninguno repetido en la isla'); ver(A.filter((q, i) => q[2] === L[i]?.[2]).length <= 1, 'la misma isla, otra partida: otros nombres');
for (const [n, pag] of [['compu', a], ['celular', b]]) {
  const nombres = () => pag.evaluate(() => pueblos().map(v => v.faction.name)), h2 = () => pag.locator('#panel h2').first().innerText(), lapiz = async (t, tecla) => { await pag.locator('#panel [data-rename]').click(); await pag.locator('input.rename').fill(t); await pag.waitForTimeout(700); if (tecla) await pag.keyboard.press(tecla); await pag.waitForTimeout(300); };
  await pag.evaluate(() => {                                              // uno que vino de ahí y otro que se acuerda de un ataque de ese pueblo
    const w = __sb.world, v = pueblos()[1], [p, q] = w.query('Person', 'Brain'), o = v.faction.name; __sb.town(v.id);
    w.get(p, 'Brain').moved = { from: o, at: 0 }; (w.get(q, 'Brain').hum ??= { y: {} }).life = [{ k: 'raid', tie: 'yo', name: o, town: v.id, place: o, w: 0.5, at: 0 }];
    window.mira = () => [w.get(p, 'Brain').moved.from, w.get(q, 'Brain').hum.life[0].place, w.get(q, 'Brain').hum.life[0].name];
  });
  await pag.waitForTimeout(500); const antes = await nombres(); await pag.screenshot({ path: path.join(salida, `ficha-${n}.png`) });
  await pag.locator('#panel [data-rename]').click(); await pag.locator('input.rename').fill('Villa Anibal'); await pag.evaluate(() => { __sb.clock.speed = 1; }); await pag.waitForTimeout(1500); await pag.evaluate(() => { __sb.clock.speed = 0; });
  ver(await pag.locator('input.rename').inputValue().catch(() => '') === 'Villa Anibal', `${n}: no se pierde lo escrito con el juego andando`); await pag.screenshot({ path: path.join(salida, `escribiendo-${n}.png`) });
  await pag.keyboard.press('Enter'); await pag.waitForTimeout(400);
  ver((await nombres())[1] === 'Villa Anibal' && /Villa Anibal/i.test(await h2()), `${n}: quedó el nombre nuevo`, await h2()); ver((await pag.evaluate(() => mira())).every(q => q === 'Villa Anibal'), `${n}: los que se acuerdan lo nombran igual`); await pag.screenshot({ path: path.join(salida, `despues-${n}.png`) });
  await lapiz(antes[0], 'Enter'); ver((await nombres())[1] === 'Villa Anibal', `${n}: no deja repetir el de otro pueblo`); await lapiz('Otro', 'Escape'); ver((await nombres())[1] === 'Villa Anibal', `${n}: Escape no cambia nada`); await lapiz('', 'Enter'); ver((await nombres())[1] === 'Villa Anibal', `${n}: vacío no cambia nada`);
  await pag.locator('#panel [data-rename]').click(); await pag.locator('input.rename').fill('Puerto Nuevo'); await pag.locator('#panel [data-town]').first().click(); await pag.waitForTimeout(400); ver((await nombres())[1] === 'Puerto Nuevo' && (await nombres())[0] === antes[0], `${n}: al pasar a otro pueblo se guarda en el que era`);
}
ver(await a.evaluate(() => { __sb.simulate(3600); return pueblos().some(v => v.faction.name === 'Puerto Nuevo'); }), 'un día después sigue con su nombre');
const e = await a.evaluate(async () => { __sb.select?.([...__sb.world.query('Person', 'Health')][0]); return 1; }); await a.waitForTimeout(500);
if (e && await a.locator('#panel [data-rename]').count()) { await a.locator('#panel [data-rename]').click(); await a.locator('input.rename').fill('Rulo'); await a.keyboard.press('Enter'); await a.waitForTimeout(300); ver(/Rulo/i.test(await a.locator('#panel h2').first().innerText()), 'a una persona también se le sigue cambiando'); }
console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
