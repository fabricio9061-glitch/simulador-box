// La nave nodriza se queda con los que se lleva: node herramientas/nave-lleva.mjs [semilla] [carpeta de las capturas] [partes]
// Partes: seva (se va con ellos y no vuelven; al otro día, el duelo), guardar (se abre una partida guardada con gente adentro), rayo (el rayo a la madre los salva).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/nave-lleva', PARTES = (process.argv[4] ?? 'seva,guardar,rayo').split(',');
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
const abrir = async () => { await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  return pag.evaluate(async () => {
    const S = __sb, v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0] ?? '', imp = p => import(`/src/${p}${v}`); S.clock.speed = 0;
    window.H = await imp('world/ship-harm.js'); window.B = await imp('world/bombs.js'); window.A = await imp('core/achievements.js');
    const m = S.map, W = m.W; let b = null, bn = -1;
    for (let y = 14; y < m.H - 14; y += 2) for (let x = 14; x < W - 14; x += 2) { let n = 0; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (S.grid.passable(x + i, y + j) && !S.grid.tree[(y + j) * W + x + i] && [4, 5, 6].includes(m.bio[(y + j) * W + x + i])) n++; if (n > bn) { bn = n; b = [x, y]; } }
    window.N = () => S.grid.nave; window.madre = () => N()?.crafts.find(c => c.kind === 'madre'); window.platos = () => N()?.crafts.filter(c => c.kind === 'plato' && !['dock', 'fall'].includes(c.s)) ?? [];
    window.hasta = (ok, max) => { for (let i = 0; i < max; i++) { if (ok()) return i; S.simulate(1); } return -1; };
    window.llama = (x, y) => { hasta(() => !N(), 4000); for (const k of S.grid.naveLog?.minds ?? []) k.hp = 1000; S.ship(x, y); hasta(() => madre()?.s === 'seek', 200); };
    return b;
  }); };
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, typeof dato === 'string' ? dato : JSON.stringify(dato)); if (!bien) malo.push(que); };
const mirar = (x, y, z) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam, b = s.getBoundingClientRect(); c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; return [b.left + s.clientWidth / 2, b.top + s.clientHeight / 2]; }, [x, y, z]);
const foto = async (n, x, y, z = 5) => { await mirar(x, y, z); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, n + '.png') }); };
const elige = async id => { if (!await pag.$(`[data-t=${id}]`)) await pag.click('.dk[data-c=god]'); await pag.click(`[data-t=${id}]`); await pag.waitForTimeout(200); };
const [lx, ly] = await abrir();
const llena = n => pag.evaluate(([x, y, n]) => {
  const S = __sb, w = S.world; for (let i = 0; i < 8; i++) S.summon(x + i % 4 * 3 - 5, y + (i >> 2) * 4 - 2); S.simulate(200); const g = [...w.query('Person')]; for (let i = 0; i < 8; i += 2) { w.get(g[i], 'Family').partner = g[i + 1]; w.get(g[i + 1], 'Family').partner = g[i]; }
  llama(x, y); const N0 = N(); hasta(() => N0.aboard.length >= n || !N(), 2600); window.P = N0.aboard.map(q => q.who); window.dentro = () => [...w.query('Mover')].filter(e => w.get(e, 'Mover').aloft?.by === 'nave').length + S.grid.critters.filter(c => c.aloft?.by === 'nave' && !c.gone).length;
  window.quedan = () => P.filter(o => (o.e != null ? w.has(o.e, 'Species') : S.grid.critters.some(c => !c.gone && (c === o.c || c.e === o.c.e)))).length;
  return { n: P.length, gente: P.filter(o => o.e != null && w.has(o.e, 'Person')).length, quienes: P.map(o => o.e != null ? w.get(o.e, 'Species').id : o.c.k), quedan: quedan() };
}, [lx, ly, n]);
if (PARTES.includes('seva')) {
  const a = await llena(3), m = await pag.evaluate(() => { const c = madre(); return [c.x, c.y - c.z]; }); await mirar(...m, 4); await pag.waitForTimeout(400); { const b = await mirar(...m, 4); await pag.mouse.click(...b); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'ficha.png') }); }
  const b = await pag.evaluate(() => { const S = __sb, w = S.world, N0 = N(), libre = [...w.query('Person')].find(e => !w.get(e, 'Mover').aloft), suyo = N0.aboard.find(q => q.who.e != null && w.has(q.who.e, 'Person'))?.who.e; w.get(libre, 'Family').partner = suyo; w.get(suyo, 'Family').partner = libre; window.libre = libre; N0.until = 0; hasta(() => { window.P = N0.aboard.length ? N0.aboard.map(q => q.who) : P; return !N(); }, 5000); S.simulate(2); return { se: P.length, gente: P.filter(o => o.e != null && !w.has(o.e, 'Species')).length, quedan: quedan(), dentro: dentro(), cuerpos: [...w.query('Carcass')].filter(e => w.get(e, 'Carcass').cause === 'nave nodriza').length, espera: w.get(libre, 'Brain')?.loss?.map(l => l.rel), muertes: S.stats.deaths['nave nodriza'], log: S.grid.naveLog.people + S.grid.naveLog.beasts, aboard: S.grid.naveLog.aboard, dice: S.village?.log?.slice(-3).map(l => l.text) }; });
  await foto('se-fue', lx, ly, 4);
  ver(a.n >= 3 && b.se >= 3 && !b.quedan && !b.dentro && !b.cuerpos && b.muertes === b.se && b.log === b.se, 'la nave se fue con ellos y no queda rastro', { a, b });
  const c = await pag.evaluate(() => { __sb.simulate(4000); const w = __sb.world; return { quedan: quedan(), viudo: w.has(libre, 'Person'), espera: w.get(libre, 'Brain')?.loss, duelo: [...w.query('Grief')].map(e => w.get(e, 'Grief')).map(g => [g.rel, g.how]), gente: [...w.query('Person')].length }; }); ver(!c.quedan && (!c.viudo || c.duelo.length), 'un día después no volvieron', c);
}
if (PARTES.includes('guardar')) {
  const antes = await pag.evaluate(() => (__sb.grid.naveLog?.people ?? 0) + (__sb.grid.naveLog?.beasts ?? 0)), a = await llena(2), b = await pag.evaluate(() => { const ids = __sb.grid.naveLog.aboard; __sb.load(__sb.snapshot()); __sb.clock.speed = 0; __sb.simulate(3); const w = __sb.world, g = __sb.grid; return { ids, quedan: ids.filter(e => w.has(e, 'Species') || g.critters.some(c => c.e === e && !c.gone)).length, aboard: g.naveLog.aboard, log: g.naveLog.people + g.naveLog.beasts, muertes: __sb.stats.deaths['nave nodriza'], nave: !!N() }; });
  ver(b.ids.length >= 2 && !b.quedan && !b.aboard && b.log - antes === b.ids.length && !b.nave, 'guardando y abriendo tampoco vuelven', { a, b });
}
if (PARTES.includes('rayo')) {
  const a = await llena(3); await pag.evaluate(() => __sb.simulate(1)); await elige('bolt'); const p = await pag.evaluate(() => { const c = madre(); return [c.x, c.y - c.z]; }), q = await mirar(...p, 4); await pag.mouse.click(...q); await pag.waitForTimeout(200); await pag.screenshot({ path: path.join(salida, 'rayo.png') });
  const b = await pag.evaluate(() => { __sb.simulate(100); const w = __sb.world; return { quedan: quedan(), vivos: P.filter(o => o.e != null ? w.get(o.e, 'Health')?.hp > 0 && !w.get(o.e, 'Mover').aloft && !w.get(o.e, 'Brain').inDen : !o.c.gone && !o.c.away && !o.c.aloft).length, bodega: N()?.aboard.length }; });
  ver(a.n >= 3 && b.vivos === a.n && !b.bodega, 'un rayo a la nave grande los salva a todos', { a, b });
  const L = []; for (let k = 0; k < 9; k++) { const p = await pag.evaluate(() => { const c = madre(); return c && c.s !== 'fall' ? [c.x, c.y - c.z, c.m.hp, c.s] : null; }); if (!p) break; L.push(Math.round(p[2]) + p[3]); const q = await mirar(p[0], p[1], 4); await pag.mouse.click(...q); await pag.waitForTimeout(150); }
  ver(L.length < 9, 'y con unos cuantos rayos más, se cae', L.join(' '));
}
await nav.close(); srv.close(); if (malo.length) { console.error(`\n${malo.length} fallas:\n` + [...new Set(malo)].slice(0, 12).join('\n')); process.exit(1); } console.log('\nSin errores.');
