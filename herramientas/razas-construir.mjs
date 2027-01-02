// Prueba las construcciones de las razas en la pestaña Construir: node herramientas/razas-construir.mjs [semilla] [carpeta de las capturas]
// Con RAZA=dwarf (orc, elf, alien) prueba solo esa: las cuatro a la vez, en cuatro consolas, tardan lo que una.
// Con toques de verdad: sin esa raza están bloqueadas; con ella aparecen hechas en Modo Dios (y la que ya levantan se termina), se usan, se derriban y se guardan;
// en los demás modos las levanta su gente. Con CELULAR=1, en pantalla de celular. Con IDIOMA=en (o pt, zh) dice qué quedó sin traducir.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/razas', idioma = process.env.IDIOMA, cel = !!process.env.CELULAR, orden = process.env.RAZA ? [process.env.RAZA] : ['dwarf', 'orc', 'elf', 'alien'];
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 844 } : { width: 1600, height: 900 }, deviceScaleFactor: +(process.env.PUNTOS ?? 1), hasTouch: cel, isMobile: cel, locale: idioma ?? 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d${idioma ? '&faltan' : ''}`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const V = await pag.evaluate(async () => /main\.js\?v=(\d+)/.exec(await (await fetch('/index.html')).text())[1]);
const RAZAS = await pag.evaluate(async ([v, o]) => (await import(`/src/data/race-works.js?v=${v}`)).RACE_WORKS.filter(q => o.includes(q.race)), [V, orden]);
const foto = async n => { await pag.waitForTimeout(700); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const mirar = (x, y, z) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight * 0.4 - y * 6 * z; }, [x, y, z]);
await pag.evaluate(() => {
  __sb.clock.speed = 0; const w = __sb.world;
  window.R = {
    towns: () => { const out = [], s = new Set(), go = v => { if (!v || typeof v !== 'object' || s.has(v)) return; s.add(v); if (v.center && v.huts) out.push(v); (v.rivals ?? []).forEach(go); }; go(__sb.village); return out; },
    town: r => R.towns().find(v => (v.race ?? null) === r),
    all: r => { const w = __sb.world, v = R.town(r); return [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return (r === 'alien' ? s.alien : s.folk === r) && (s.village ?? 0) === (v.id ?? 0); }).map(e => { const s = w.get(e, 'Structure'), p = w.get(e, 'Position'); return { e, kind: s.kind, of: s.of, parts: s.parts, have: s.have, beds: s.beds, x: Math.floor(p.x), y: Math.floor(p.y), owners: s.owners?.length ?? 0 }; }); },
  };
});
const abrir = async t => { const b = pag.locator(`[data-c=${t}]`); if (await b.getAttribute('aria-selected') !== 'true') await b.click(); };
await abrir('build'); await foto('menu-sin-razas');
ver(await pag.evaluate(ids => ids.every(id => document.querySelector(`[data-t=${id}]`)?.classList.contains('locked')), RAZAS.map(q => q.id)), 'sin esa raza, bloqueadas');
// Un lugar despejado para cada raza, lejos de las otras.
const lugares = await pag.evaluate(() => { const g = __sb.grid ?? __sb.map, m = __sb.map, W = m.W ?? m.w, H = m.H ?? m.h, out = []; for (let y = 14; y < H - 14; y += 2) for (let x = 14; x < W - 14; x += 2) { let n = 0; for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const b = m.bio[(y + j) * W + x + i]; if (b === 5 || b === 6 || b === 4) n++; } if (n > 280 && out.every(([a, b]) => Math.hypot(a - x, b - y) > 40)) out.push([x, y]); } return out; });
console.log('lugares', JSON.stringify(lugares));
await pag.evaluate(([L, O]) => O.forEach((r, i) => { const [x, y] = L[i % L.length]; for (let k = 0; k < 4; k++) __sb.summon(x + k % 2, y + (k >> 1), r); }), [lugares, orden]);
await pag.evaluate(() => __sb.simulate(5)); await abrir('life'); await abrir('build'); await foto('menu');
ver(await pag.evaluate(ids => ids.every(id => !document.querySelector(`[data-t=${id}]`).classList.contains('locked')), RAZAS.map(q => q.id)), 'con las cuatro razas, disponibles');
ver(await pag.evaluate(() => document.querySelector('[data-t=hut]').classList.contains('locked')), 'la choza, bloqueada sin gente');
await pag.locator('[data-tall]').click(); await foto('menu-nombres'); await pag.locator('[data-tall]').click();
const tocar = async (x, y) => { await mirar(x + 0.5, y + 0.5, 5); await pag.waitForTimeout(60); const b = await pag.evaluate(() => { const r = document.querySelector('.stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; }); if (cel) { await pag.touchscreen.tap(...b); await pag.waitForTimeout(160); if (await pag.locator('#place').isVisible()) await pag.locator('#place').tap({ force: true }); } else await pag.mouse.click(...b); await pag.waitForTimeout(cel ? 260 : 60); };
// Busca dónde entra, preguntándole al juego, y toca ahí.
const sitio = q => pag.evaluate(async q => { const M = await import(`/src/world/race-works.js?v=${q.v}`), D = await import(`/src/data/race-works.js?v=${q.v}`); const v = R.town(q.race), k = D.RACE_WORKS.find(z => z.id === q.id), [cx, cy] = v.center; let best = null, bd = 99; for (let y = cy - 14; y <= cy + 14; y++) for (let x = cx - 14; x <= cx + 14; x++) { const d = Math.hypot(x - cx, y - cy); if (d > 3 && d < bd && M.raceFits(__sb.world, __sb.grid, k, x, y)) { bd = d; best = [x, y]; } } return best; }, { ...q, v: V });
const elegir = async id => { await abrir('build'); const b = pag.locator(`[data-t=${id}]`); await b.scrollIntoViewIfNeeded(); await b.click(); };
// El puente va sobre agua: se busca el paso angosto más cercano. Si la isla no tiene ninguno, se dice.
const puente = async q => {
  const at = await pag.evaluate(async ([v, r]) => { const M = await import(`/src/world/bridge.js?v=${v}`), g = __sb.grid ?? __sb.map, [cx, cy] = R.town(r).center; let best = null, bd = 1e9; for (let y = 4; y < g.h - 4; y++) for (let x = 4; x < g.w - 4; x++) { const d = Math.hypot(x - cx, y - cy); if (d < bd && !M.bridgeAt(g, x, y) && M.spanThrough(g, x, y)) { bd = d; best = [x, y]; } } return best; }, [V, q.race]);
  if (!at) { console.log('      ', q.id, 'no hay agua angosta en esta isla'); return; }
  await elegir(q.id); await tocar(...at); const b = await pag.evaluate(async ([v, x, y]) => { const M = await import(`/src/world/bridge.js?v=${v}`), g = __sb.grid ?? __sb.map, b = M.bridgeAt(g, x, y); return b && { race: b.race, n: b.n, hechos: M.doneOf(g, b) }; }, [V, ...at]);
  ver(b?.race === q.race && b.hechos === b.n, `${q.id} aparece hecho`, JSON.stringify(b)); await foto(q.id);
};
for (const q of RAZAS) {
  if (q.of === 'bridge') { await puente(q); continue; }
  await elegir(q.id); const at = await sitio(q); if (!at) { ver(false, `hay lugar para ${q.id}`); continue; }
  const antes = await pag.evaluate(r => R.all(r).length, q.race); await tocar(...at);
  const L = await pag.evaluate(r => R.all(r), q.race), n = L.find(s => s.x === at[0] && s.y === at[1]);
  const crece = ['bigforge', 'city', 'sacred', 'skycity', 'horde'].includes(q.of);                      // la versión grande de algo que ya tienen se hace sobre lo que hay
  if (crece) ver(L.length === antes && (await pag.evaluate(n => { const w = __sb.world; return [...w.query('Structure')].some(e => w.get(e, 'Structure').name === n); }, q.label)), `${q.id}: agranda la que ya había`);
  else ver(L.length === antes + 1 && n && !['work', 'melt'].includes(n.kind), `${q.id} aparece hecha`, JSON.stringify(n));
  if (q.one && !crece) { const b = await sitio(q); if (b) { await tocar(...b); ver((await pag.evaluate(r => R.all(r).length, q.race)) === antes + 1, `${q.id}: una sola por pueblo`); } }
}
const enc = await pag.evaluate(() => { __sb.simulate(10); return __sb.overlaps(); }); ver(!Object.keys(enc).length, 'nada encimado', JSON.stringify(enc));
for (const r of orden) { const L = await pag.evaluate(r => R.all(r), r); ver(L.some(s => s.owners > 0), `${r}: ya viven en la casa`); await pag.keyboard.press('Escape'); const c = await pag.evaluate(r => R.town(r).center, r); await mirar(c[0], c[1], 6); await foto(r); }
await pag.evaluate(() => __sb.simulate(1800));                           // medio día: las usan
for (const r of orden) console.log(r, JSON.stringify(await pag.evaluate(r => ({ hacen: [...__sb.world.query('Person', 'Brain')].filter(e => __sb.world.get(e, 'Person').race === r).map(e => __sb.world.get(e, 'Brain').label), hay: R.all(r).map(s => s.kind + (s.of ? ':' + s.of : '')).join(' ') }), r)));
const ab = await pag.evaluate(O => { const f = () => JSON.stringify(O.map(r => R.all(r).map(s => `${s.kind} ${s.x},${s.y}`).sort())), a = f(), s = __sb.snapshot(); __sb.load(s); return [a, f()]; }, orden); ver(ab[0] === ab[1], 'guardar y abrir deja todo igual', ab[0] === ab[1] ? '' : ab.join(' | '));
// Con gente y otra raza a la vez, lo de la gente es para la gente.
{ await pag.evaluate(([x, y]) => { __sb.clock.speed = 0; for (let k = 0; k < 2; k++) __sb.summon(x + k, y); }, lugares.at(-1)); await abrir('life'); await elegir('hut'); const [x, y] = lugares.at(-1); let hizo = null;
  for (const [dx, dy] of [[6, 0], [-6, 0], [0, 6], [6, 6], [-6, 6], [8, -4], [-8, -4], [0, -8], [9, 3]]) { await tocar(x + dx, y + dy); hizo = await pag.evaluate(() => { const w = __sb.world, e = [...w.query('Structure')].find(e => { const s = w.get(e, 'Structure'); return s.kind === 'hut' && !s.folk && !s.alien; }); return e == null ? null : { suya: (w.get(e, 'Structure').village ?? 0) === (R.town(null).id ?? 0) }; }); if (hizo) break; } ver(hizo?.suya, 'la choza es para la gente', JSON.stringify(hizo)); }
// Derribar la cúpula.
if (orden.includes('alien')) { await pag.evaluate(() => { __sb.clock.speed = 0; }); const d = await pag.evaluate(() => R.all('alien').find(s => s.kind === 'dome')); await elegir('erase'); await tocar(d.x, d.y); ver(!(await pag.evaluate(e => R.all('alien').some(s => s.e === e), d.e)), 'la cúpula se derriba'); }
// En los demás modos: queda pedida y la levantan ellos.
await pag.evaluate(() => { for (const v of R.towns()) v.godStart = undefined; __sb.load(__sb.snapshot()); __sb.clock.speed = 0; });
const pedidas = []; for (const q of RAZAS.filter(q => ['dwarfHome', 'orcTent', 'elfHome', 'dome'].includes(q.id))) { await elegir(q.id); const at = await sitio(q); await tocar(...at); pedidas.push([q, at]); const s = await pag.evaluate(([r, x, y]) => ({ obra: R.all(r).find(s => s.x === x && s.y === y)?.kind, pedido: R.town(r).asks }), [q.race, ...at]); ver(s.obra === 'work' || s.obra === 'melt' || s.pedido?.length, `${q.id}: queda pedida`, JSON.stringify(s)); }
await foto('pedida');
for (let k = 0; k < 16; k++) { await pag.evaluate(() => __sb.simulate(300)); }
for (const [q, at] of pedidas) { const s = await pag.evaluate(([r, x, y]) => ({ obra: R.all(r).find(s => s.x === x && s.y === y), pedido: R.town(r)?.asks, vivos: [...__sb.world.query('Person', 'Health')].filter(e => __sb.world.get(e, 'Person').race === r).length }), [q.race, ...at]); console.log(q.id, 'al otro día:', JSON.stringify(s)); }
if (idioma) console.log('sin traducir:', await pag.evaluate(() => [...(window.__faltan ?? [])]));
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 12).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
