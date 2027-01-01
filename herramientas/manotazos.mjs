// La gente contra las moscas y los mosquitos: cada raza espantando, con palmada y con aplauso (fotos), y cuántas mueren así en DIAS días.
//   node herramientas/manotazos.mjs [semilla] [carpeta]          fotos de cada gesto        DIAS=3 GENTE=12 node herramientas/manotazos.mjs 2026      la cuenta
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(process.env.REPO ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), [semilla = '2026', dir = '/tmp/manotazos'] = process.argv.slice(2), DIAS = +(process.env.DIAS ?? 0), GENTE = +(process.env.GENTE ?? 12);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1000, height: 420 }, locale: 'es-UY' }); let mal = 0;
p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(seed => { performance.setResourceTimingBufferSize(5000); localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
await p.evaluate(() => { __sb.clock.speed = 0; window.requestAnimationFrame = () => 0; });
const RAZAS = [null, 'orc', 'elf', 'dwarf', 'alien', 'neander'];
await p.evaluate(async () => {
  const url = performance.getEntriesByType('resource').map(q => q.name).find(n => /world\/swat\.js/.test(n)); window.SW = await import(url); const CB = await import(new URL('/src/world/bug-cold.js', location.href).href);
  const S = __sb, g = S.grid, ok = (x, y) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const k = (y + j) * g.w + x + i; if (CB.coldTile(g, x + i, y + j) || !g.passable(x + i, y + j) || g.lakeWet?.[k] || g.tree?.[k] || g.bush?.[k]) return false; } return true; };
  let best = null, bd = 1e9; for (let y = 8; y < g.h - 8; y++) for (let x = 8; x < g.w - 20; x++) if (ok(x, y)) for (const L of g.lakes) if (!L.sea && L.level > 30) { const t = L.tiles[0], d = Math.hypot(t % g.w - x, (t / g.w | 0) - y); if (d < bd) { bd = d; best = [x, y]; } } window.AT = best;
});
if (DIAS) {
  await p.evaluate(([R, n]) => { const S = __sb; for (let k = 0; k < n; k++) S.summon(AT[0] + k % 6, AT[1] + (k / 6 | 0), R[k % 6]); }, [RAZAS, GENTE]);
  await p.evaluate(() => { const M = window.MU = {}, d = globalThis.__sbDeath; globalThis.__sbDeath = (c, por) => { if (c.k === 'fly' || c.k === 'mosquito') (M[c.k] ??= {})[por] = (M[c.k][por] ?? 0) + 1; return d?.(c, por); }; });
  for (let k = 0; k < DIAS * 4; k++) {
    for (let q = 0; q < 9; q++) await p.evaluate(() => __sb.simulate(100));
    console.log(JSON.stringify(await p.evaluate(() => { const g = __sb.grid, n = { dia: +(__sb.clock.tick / 3600).toFixed(2), gente: [...__sb.world.query('Person')].length }; for (const b of g.bugs) if (!b.gone && ['fly', 'maggot', 'mosquito', 'wriggler'].includes(b.k)) n[b.k] = (n[b.k] ?? 0) + 1; n.ranas = g.critters.filter(c => c.k === 'frog' && !c.gone).length; n.murcielagos = g.critters.filter(c => c.k === 'bat' && !c.gone).length; return { ...n, ...SW.COUNT }; })));
  }
  console.log('muertes', JSON.stringify(await p.evaluate(() => MU)));
  console.log('por raza', JSON.stringify(await p.evaluate(() => { const w = __sb.world, o = {}; for (const e of w.query('Person', 'Brain')) { const S = w.get(e, 'Brain').swat; if (S) { const r = w.get(e, 'Person').race ?? 'humano', q = o[r] ??= [0, 0]; q[0] += S.got; q[1] += S.miss; } } return o; })));
  await p.evaluate(() => { const g = __sb.snapshot(); __sb.load(g); }); await p.waitForFunction(() => __sb.playing && __sb.grid?.bugs); await p.evaluate(() => __sb.simulate(200)); console.log('guardó y abrió');
} else {
  // cada raza en cada momento del gesto: hombre y mujer, con las manos libres y con lanza
  await p.evaluate(R => { const S = __sb; R.forEach((r, k) => S.summon(AT[0] + k, AT[1], r)); S.simulate(2); window.F = [...S.world.query('Person')]; }, RAZAS); console.log('gente', await p.evaluate(() => F.map(e => __sb.world.get(e, 'Person').race ?? 'humano').join(' ')));
  const lam = await p.evaluate(async () => {
    const M = await import(performance.getEntriesByType('resource').map(q => q.name).find(n => /render\/rig-human\.js/.test(n))), w = __sb.world, Z = 4, C = document.createElement('canvas'), casos = [];
    for (const [act, dir, spear] of [['slap', 'side'], ['clap', 'side'], ['shoo', 'side'], ['slap', 'side', true]]) for (const u of [0.25, 0.38, 0.5, 0.85]) casos.push([act, dir, spear, u]);
    C.width = casos.length * 36 * Z; C.height = F.length * 40 * Z; const x = C.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#7fae62'; x.fillRect(0, 0, C.width, C.height);
    F.forEach((e, j) => casos.forEach(([act, dir, spear, u], i) => { const img = M.humanRig({}, { x: 5, y: 5, t: 1, look: { ...w.get(e, 'Genes'), race: w.get(e, 'Person').race }, sex: j % 2 ? 'F' : 'M', dir, act, workAt: u, spear, seed: 0.3, fps: 30 }); x.drawImage(img, i * 36 * Z + (36 - img.width) / 2 * Z, (j * 40 + 38 - img.height) * Z, img.width * Z, img.height * Z); }));
    return C.toDataURL();
  });
  await writeFile(path.join(dir, 'gestos.png'), Buffer.from(lam.split(',')[1], 'base64'));
  // en el juego: se les sueltan mosquitos al atardecer y moscas de mañana, y se saca una foto cuando alguien levanta la mano y cuando pega
  const suelta = k => p.evaluate(async k => { const S = __sb, w = S.world, M = await import(new URL('/src/world/release-more.js', location.href)); for (const e of F) { const q = w.get(e, 'Position'), b = w.get(e, 'Brain'); b.job = null; if (k === 'mosquito') M.releaseSmall(S.grid, k, Math.floor(q.x), Math.floor(q.y), S.clock.tick); else M.releaseSmall(S.grid, k, Math.floor(q.x), Math.floor(q.y), S.clock.tick); } for (const b of S.grid.bugs) if (b.k === 'mosquito' && b.sex === 'F') { b.sp = { e: -1 }; b.born = S.clock.tick - 3000; } }, k);
  await p.evaluate(() => { document.querySelectorAll('.glass, .toolbar, .side, .hint, .toast').forEach(el => { el.style.display = 'none'; }); });
  let n = 0;
  for (const [k, desde] of [['fly', 8], ['mosquito', 18.2]]) {
    await p.evaluate(h => { for (let i = 0; i < 400 && Math.abs(__sb.clock.tick % 3600 / 150 - h) > 0.2 && Math.abs(__sb.clock.hour - h) > 0.2; i++) __sb.simulate(20); }, desde); await suelta(k);
    for (let i = 0, got = 0; i < 300 && got < 3; i++) {
      const r = await p.evaluate(() => { const S = __sb, w = S.world; S.simulate(1); for (const e of F) { const b = w.get(e, 'Brain'), u = S.clock.tick - (b?.swat?.at ?? -99); if (u === 4 && !b.inside) { const q = w.get(e, 'Position'), c = S.cam; c.z = 16; c.x = 500 - q.x * 6 * c.z; c.y = 210 - q.y * 6 * c.z; S.draw(); return `${w.get(e, 'Person').race ?? 'humano'} ${b.swat.how} ${b.job?.type} ${S.clock.hour.toFixed(1)}`; } } return null; });
      if (r) { got++; n++; console.log(n, k, r); await p.screenshot({ path: path.join(dir, `juego-${n}.png`), clip: { x: 300, y: 60, width: 400, height: 260 } }); }
    }
  }
  console.log(JSON.stringify(await p.evaluate(() => SW.COUNT)), 'piensan:', await p.evaluate(() => F.map(e => SW.swatThought(__sb.world, e, __sb.clock.tick)).filter(Boolean).join(' | ')));
}
await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
