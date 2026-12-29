// Nada se mete en el borde de lo que levantan las razas: node herramientas/borde.mjs [semilla] [carpeta de las capturas]
// Pone cada construcción grande con rocas, matas y árboles pegados alrededor, y mira que se corran y que quien camina no la atraviese.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/borde', T = { '.html': 'text/html', '.js': 'text/javascript' }, malo = [];
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await createRequire(import.meta.url)('playwright').chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
for (const [raza, of] of [['dwarf', 'city'], ['elf', 'sacred'], ['alien', 'skycity'], ['orc', 'horde']]) {
  const r = await pag.evaluate(async ([raza, of]) => {
    const S = __sb, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], g = S.grid, w = S.world, { raceFits, raiseRace } = await import('/src/world/race-works.js' + V), { RACE_WORKS } = await import('/src/data/race-works.js' + V), { drawnBox } = await import('/src/world/drawn-room.js'), { solidOf } = await import('/src/world/solid.js').catch(() => ({}));
    S.clock.speed = 0; const work = RACE_WORKS.find(q => q.race === raza && q.of === of), W = g.w, H = g.h; let at = null, bd = 1e9; const busca = () => { at = null; bd = 1e9;
    for (let y = 12; y < H - 12; y++) for (let x = 12; x < W - 12; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (d < bd && raceFits(w, g, work, x, y)) { let dry = true; for (let b = -7; b < 5; b++) for (let a = -6; a < 7; a++) if (!g.terrainPassable(x + a, y + b)) dry = false; if (dry) { bd = d; at = [x, y]; } } } }; busca(); if (at) { S.summon(at[0], at[1], raza); S.simulate(5); busca(); }   // primero el pueblo, y después un lugar libre al lado
    if (!at) return { malo: 'no hay lugar' }; const [x, y] = at, v = S.village.race === raza ? S.village : S.village.rivals.find(q => q.race === raza);
    for (let b = -6; b <= 3; b++) for (let a = -6; a <= 6; a++) { const i = (y + b) * W + x + a; if (g.blocked[i] || g.ore[i]) continue; g.flower[i] = 0; if (g.herb) g.herb[i] = 0; const k = (a + b * 3 + 60) % 4; if (k === 0) { g.tree[i] = 0; g.bush[i] = 0; g.ore[i] = 1; g.oreLeft[i] = 20; g.oreList.push(i); } }
    g.oreVersion = (g.oreVersion ?? 0) + 1; const e = raiseRace(w, g, v, work, x, y, S.clock.tick); S.simulate(20);
    const B = drawnBox(w.get(e, 'Structure')), dentro = []; for (let b = B[2]; b <= B[3]; b++) for (let a = B[0]; a <= B[1]; a++) { const i = (y + b) * W + x + a; if (g.ore[i] || g.bush[i] || (g.tree[i] && !(raza === 'elf' && b === B[2]))) dentro.push([a, b]); }
    return { at, dentro, encimado: S.overlaps() };
  }, [raza, of]);
  const bien = !r.malo && !r.dentro.length && !Object.keys(r.encimado).some(k => / y |edificio/.test(k)); console.log(bien ? 'bien ' : 'MAL  ', `${raza} ${of}: nada en su borde`, JSON.stringify(r)); if (!bien) malo.push(raza + ' ' + of);
  if (r.at) { await pag.evaluate(([x, y]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = 5; c.x = s.clientWidth / 2 - x * 30; c.y = s.clientHeight / 2 - (y - 1) * 30; }, r.at); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, `${raza}.png`), timeout: 120000 }); }
}
await nav.close(); srv.close(); console.log(malo.length ? malo.join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
