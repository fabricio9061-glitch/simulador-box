// Fotos de los que duermen en la misma postura en que descansan: node herramientas/duermen-fotos.mjs carpeta [semilla]. A cada uno le saca el sueño, espera a que se
// duerma solo y guarda el cuerpo en el mapa y la ficha.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [dir = '/tmp/duermen', semilla = '2026'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join('.', decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 900, height: 620 }, deviceScaleFactor: 1, locale: 'es-UY' }); let mal = 0; p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
await p.evaluate(() => { __sb.clock.speed = 0; });
for (const k of ['eagle', 'vulture', 'bat', 'seal', 'polar', 'caiman', 'frog']) {
  const r = await p.evaluate(async k => {
    const S = __sb, { dozing } = await import('/src/world/critter-mind.js'), all = () => S.grid.critters.filter(c => c.k === k && !c.gone && !c.young);
    for (const c of all()) { c.vs = 0.3; c.vf = 0.95; }
    let c = null; for (let i = 0; i < 200 && !(c = all().find(q => dozing(q) && (q.z ?? 0) < 9)); i++) { S.simulate(40); for (const q of all()) q.vf = 0.95; }
    if (!c) return [k, 'ninguno se durmió', all().map(q => [q.s, q.want, q.vs]).slice(0, 4)];
    const cam = S.cam, s = document.querySelector('.stage'); cam.z = 16; cam.x = s.clientWidth * 0.68 - c.x * 6 * cam.z; cam.y = s.clientHeight * 0.55 - (c.y - (c.z ?? 0)) * 6 * cam.z; S.select(null, { k: 'critter', o: c }); S.ficha(); window.C = c;
    return [k, c.s, c.want, +c.vs.toFixed(2)];
  }, k);
  await p.waitForTimeout(1200); await p.screenshot({ path: path.join(dir, k + '.png') });
  console.log(JSON.stringify(r), await p.evaluate(() => document.querySelector('.card,.ficha,.panel')?.innerText?.slice(0, 160).replace(/\n/g, ' | ')));
}
await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
