// Prueba lo de la isla de hielo en la pestaña Construir: node herramientas/hielo-construir.mjs [semilla] [carpeta de las capturas]   (CELULAR=1: pantalla de celular)
// PARTE=dios o PARTE=pedir corre solo esa mitad: las dos a la vez, en dos consolas, tardan la mitad.
// Con toques de verdad: sin gente ahí, bloqueado; con gente, iglú, bote y lámpara aparecen hechos en Modo Dios, se usan, se derriban y se guardan; en los demás modos los hace su gente.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/hielo', cel = !!process.env.CELULAR, parte = process.env.PARTE;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 844 } : { width: 1400, height: 800 }, deviceScaleFactor: +(process.env.PUNTOS ?? 1), hasTouch: cel, isMobile: cel, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const V = await pag.evaluate(async () => /main\.js\?v=(\d+)/.exec(await (await fetch('/index.html')).text())[1]);
const foto = async n => { await pag.waitForTimeout(700); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const mirar = (x, y, z) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight * 0.4 - y * 6 * z; }, [x, y, z]);
await pag.evaluate(async v => {
  __sb.clock.speed = 0;
  window.I = await import(`/src/world/ice-folk.js?v=${v}`); window.U = await import(`/src/world/umiak.js?v=${v}`); window.K = await import(`/src/world/kingdoms.js`); window.C = await import('/src/world/cold-shore.js');
  window.R = {
    town: () => { const s = new Set(), out = [], go = v => { if (!v || typeof v !== 'object' || s.has(v)) return; s.add(v); if (v.center && v.huts) out.push(v); [...(v.rivals ?? []), ...(v.colonies ?? [])].forEach(go); }; go(__sb.village); return out.find(v => I.iceTown(__sb.grid, v)); },
    sw: () => K.scoped(__sb.world, R.town().id ?? 0),
    igloos: () => { const w = __sb.world; return [...w.query('Structure', 'Position')].map(e => [e, w.get(e, 'Structure'), w.get(e, 'Position')]).filter(([, s]) => s.igloo || s.kind === 'igloo').map(([e, s, p]) => ({ e, hecho: !!s.igloo, bloques: s.blocks, x: Math.floor(p.x), y: Math.floor(p.y), viven: s.owners.length, grasa: s.fat, luz: s.lit })); },
    boats: () => { const w = __sb.world; return [...w.query('Boat')].map(e => w.get(e, 'Boat')).filter(b => b.kind === 'umiak').map(b => ({ piezas: b.built, land: b.land, arriba: b.ashore })); },
    site: (far = 4) => { const g = __sb.grid, ok = I.iglooRoom(R.sw(), g), [cx, cy] = R.town().center; let b = null, bd = 99; for (let y = cy - 16; y <= cy + 16; y++) for (let x = cx - 16; x <= cx + 16; x++) { const d = Math.hypot(x - cx, y - cy); if (d > far && d < bd && ok(x, y)) { bd = d; b = [x, y]; } } return b; },
    knows: k => [...__sb.world.query('Person', 'Brain')].filter(e => I.knows(__sb.world, e, k)).length,
  };
}, V);
const abrir = async t => { const b = pag.locator(`[data-c=${t}]`); if (await b.getAttribute('aria-selected') !== 'true') await b.click(); };
const elegir = async id => { await abrir('build'); const b = pag.locator(`[data-t=${id}]`); await b.scrollIntoViewIfNeeded(); if (await b.getAttribute('aria-pressed') !== 'true') await b.click(); else if (cel) await pag.locator('[data-shut]').click(); };   // en celular, con el cajón abierto el primer toque solo lo cierra
const tocar = async (x, y) => { await mirar(x + 0.5, y + 0.5, 5); await pag.waitForTimeout(60); const b = await pag.evaluate(() => { const r = document.querySelector('.stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; }); if (cel) { await pag.touchscreen.tap(...b); await pag.waitForTimeout(160); if (await pag.locator('#place').isVisible()) await pag.locator('#place').tap({ force: true }); } else await pag.mouse.click(...b); await pag.waitForTimeout(cel ? 260 : 60); };
const aviso = () => pag.evaluate(() => [...document.querySelectorAll('[class*=toast]')].map(e => e.textContent).join(' | '));
const IDS = ['igloo', 'skinBoat', 'fatLamp'], trabado = () => pag.evaluate(ids => ids.map(id => document.querySelector(`[data-t=${id}]`)?.classList.contains('locked')), IDS);
await abrir('build'); ver((await trabado()).every(q => q === true), 'sin gente en el hielo, bloqueado', JSON.stringify(await trabado()));
const c = await pag.evaluate(() => { const g = __sb.grid, L = C.coldShore(g).isle, W = g.w, mx = L.reduce((a, i) => a + i % W, 0) / L.length, my = L.reduce((a, i) => a + ((i / W) | 0), 0) / L.length; const i = L.filter(i => g.passable(i % W, (i / W) | 0)).sort((a, b) => Math.hypot(a % W - mx, (a / W | 0) - my) - Math.hypot(b % W - mx, (b / W | 0) - my))[0]; return [i % W, (i / W) | 0]; });
await pag.evaluate(([x, y]) => { for (let k = 0; k < 5; k++) __sb.summon(x + k % 3, y + (k / 3 | 0)); __sb.simulate(30); }, c);
ver(!!(await pag.evaluate(() => !!R.town())), 'hay pueblo en el hielo'); await abrir('life'); await abrir('build');
ver((await trabado()).every(q => q === false), 'con gente ahí, disponible', JSON.stringify(await trabado()));
await pag.locator('[data-t=igloo]').scrollIntoViewIfNeeded(); await mirar(...c, 3); await foto('menu'); await pag.locator('[data-tall]').click(); await foto('menu-nombres'); await pag.locator('[data-tall]').click();
const enc = () => pag.evaluate(() => __sb.overlaps()), orilla = await pag.evaluate(() => U.berth(R.sw(), __sb.grid, R.town()).land);
// --- Modo Dios: al instante
if (parte !== 'pedir') {
await elegir('fatLamp'); await tocar(...c); console.log('       aviso:', await aviso());
for (let k = 1; k < 3; k++) { await elegir('igloo'); const at = await pag.evaluate(() => R.site()); await tocar(...at); const L = await pag.evaluate(() => R.igloos()); ver(L.length === k && L.every(q => q.hecho) && L.some(q => q.x === at[0] && q.y === at[1]), `iglú ${k} hecho`, JSON.stringify(L)); }
{ const q = (await pag.evaluate(() => R.igloos()))[0]; await tocar(q.x, q.y); ver((await pag.evaluate(() => R.igloos())).length === 2, 'no se encima con otro'); await elegir('fatLamp'); await tocar(q.x, q.y); ver((await pag.evaluate(() => R.igloos()))[0].luz, 'la lámpara queda prendida'); ver(await pag.evaluate(() => R.knows('lampara')) === 1, 'uno entiende la lámpara'); }
await elegir('skinBoat'); await tocar(...c); console.log('       lejos del borde:', JSON.stringify(await pag.evaluate(() => R.boats())), await aviso());
if (!(await pag.evaluate(() => R.boats())).length) await tocar(...orilla); { const B = await pag.evaluate(() => R.boats()); ver(B.length === 1 && B[0].piezas === 7, 'bote hecho', JSON.stringify(B)); } await tocar(orilla[0] + 1, orilla[1]); ver((await pag.evaluate(() => R.boats())).length === 1, 'uno solo por pueblo');
await pag.keyboard.press('Escape'); await pag.evaluate(() => __sb.simulate(10)); await mirar(...c, 4); await foto('puestos'); { const l = (await pag.evaluate(() => R.boats()))[0].land; await mirar(...l, 6); await foto('bote'); }
ver(!Object.keys(await enc()).length, 'nada encimado', JSON.stringify(await enc())); ver((await pag.evaluate(() => R.igloos())).some(q => q.viven), 'ya viven en los iglús');
const hizo = {}; for (let k = 0; k < 16; k++) for (const t of await pag.evaluate(() => { __sb.simulate(150); return [...__sb.world.query('Person', 'Brain')].map(e => __sb.world.get(e, 'Brain').job?.type).filter(Boolean); })) hizo[t] = (hizo[t] ?? 0) + 1;
console.log('       en un día:', JSON.stringify(hizo), 'saben usar el bote', await pag.evaluate(() => R.knows('bote')));
await pag.evaluate(() => { __sb.clock.speed = 0; }); { const [a, b] = await pag.evaluate(() => { const f = () => JSON.stringify([R.igloos().map(({ e, ...q }) => q), R.boats()]), a = f(); __sb.load(__sb.snapshot()); return [a, f()]; }); ver(a === b, 'guardar y abrir deja todo igual', a === b ? '' : `${a} ${b}`); }
await pag.evaluate(() => { __sb.clock.speed = 0; }); { const L = await pag.evaluate(() => R.igloos()); await elegir('erase'); await tocar(L[1].x, L[1].y); ver((await pag.evaluate(() => R.igloos())).length === L.length - 1, 'el iglú se derriba'); }
}
if (parte !== 'dios') {
// --- en los demás modos: queda pedido y lo hace la gente
await pag.evaluate(() => { __sb.village.godStart = undefined; __sb.load(__sb.snapshot()); __sb.clock.speed = 0; for (const e of [...__sb.world.query('Boat')]) __sb.world.destroy(e); });
const pedidos = []; for (let k = 0; k < 2; k++) { await elegir('igloo'); const at = await pag.evaluate(k => R.site(4 + k * 4), k); await tocar(...at); pedidos.push(at); } console.log('       aviso:', await aviso());
{ const s = await pag.evaluate(() => ({ L: R.igloos(), cola: R.town().iglooAsks })); ver(s.L.some(q => !q.hecho) && s.cola?.length === 1, 'dos iglús pedidos: uno marcado y uno en cola', JSON.stringify(s)); }
await elegir('skinBoat'); await tocar(...orilla); { const B = await pag.evaluate(() => R.boats()); ver(B.length === 1 && B[0].piezas === 0, 'bote pedido', JSON.stringify(B)); }
await foto('pedidos'); for (let k = 0; k < 16; k++) await pag.evaluate(() => __sb.simulate(300));
console.log('       después:', JSON.stringify(await pag.evaluate(() => ({ L: R.igloos(), B: R.boats(), vivos: [...__sb.world.query('Person')].length, saben: R.knows('iglu') }))), JSON.stringify(pedidos));
ver((await pag.evaluate(p => p.filter(([x, y]) => R.igloos().some(q => q.hecho && q.x === x && q.y === y)).length, pedidos)) >= 1, 'levantaron lo pedido'); ver(!Object.keys(await enc()).length, 'nada encimado', JSON.stringify(await enc()));
}
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 12).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
