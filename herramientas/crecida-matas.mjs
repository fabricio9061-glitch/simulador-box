// Las matas que se lleva la crecida, ¿vuelven?: node herramientas/crecida-matas.mjs SEMILLA CARPETA. Pone matas en el cauce, junta dos lagos a la fuerza,
// adelanta solo el reloj de las plantas y cuenta cuáles nacieron. También saca una lámina con los pichones muertos.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const sem = +(process.argv[2] ?? 2026), dir = process.argv[3] ?? '/tmp/matas', { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join('.', decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true }); const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 800, height: 560 } }); let mal = 0; p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, sem); await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log(await p.evaluate(async () => {
  const S = __sb, g = S.grid, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  const { tornSystem } = await import('/src/world/torn.js'), { setHerb } = await import('/src/world/harvest.js'), { canHerb } = await import('/src/world/no-overlap.js'); void V;
  const flood = lim => { let k = 0; for (; k < lim && !(g.rills ?? []).some(r => r.w > 0.95); k++) { g.weather = 'rain'; g.soak = 1; for (const L of g.lakes) if (!L.sea) L.level = 99; S.simulate(20); } };
  flood(120); const bed = [...(g.brook ?? [])].map((v, i) => v ? i : -1).filter(i => i >= 0);
  const count = () => ({ matas: bed.filter(i => g.bush[i]).length, hierbas: bed.filter(i => g.herb[i]).length }), out = [];
  out.push('la crecida sola: ' + (g.torn ?? []).filter(t => t.mud).length + ' esperan');
  g.rills = []; g.brook = null; let n = 0;                                 // se seca un momento: ahí se ponen matas nuevas y vuelve el agua
  for (const i of bed) if (n < 16 && !g.bush[i] && !g.herb[i] && canHerb(g, i, 1)) { if (n % 2) setHerb(g, i, 1 + n % 4); else { g.bush[i] = 1; g.berries[i] = 0; g.bushList.push(i); } n++; }
  out.push('puestas: ' + JSON.stringify(count())); flood(120); for (let i = 0; i < 10; i++) S.simulate(20);
  out.push('con el agua: ' + JSON.stringify(count()) + ', esperan ' + (g.torn ?? []).filter(t => t.mud).length);
  const foto = JSON.parse(JSON.stringify(g.torn)); out.push('se guarda: ' + (S.snapshot().includes('"mud":1')));
  let t = Math.ceil(S.clock.tick / 50) * 50; for (let k = 0; k < 72 * 3; k++, t += 50) tornSystem(g, t); out.push('3 días todavía con agua: ' + JSON.stringify(count()));
  g.rills = []; g.brook = null; for (let d = 1; d <= 12; d++) { for (let k = 0; k < 72; k++, t += 50) tornSystem(g, t); if (d % 3 === 0) out.push(`día ${d} en seco: ` + JSON.stringify(count())); }
  void foto; return out.join('\n');
}));
const png = await p.evaluate(async () => {
  const V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], { drawDead, deadFrame } = await import('/src/render/dead.js' + V), c = document.createElement('canvas'); c.width = 980; c.height = 260; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#5f8f45'; x.fillRect(0, 0, 980, 260);
  ['owl', 'eagle', 'vulture', 'heron', 'swallow', 'parrot', 'toucan'].forEach((k, i) => [0, 1].forEach(j => { const o = { k, sex: 'M', young: true, sz: 1, sp: 0, seed: 0.4, ...(j && { nest: 1 }), car: { meat: 1, m0: 1, cause: 'hambre', rotAt: 9999 }, tick: 0 }; drawDead(x, o, 70 + i * 140, 110 + j * 120, 5 * deadFrame.size(o), 1, false, 0, (q, a, b, rx, ry) => { q.beginPath(); q.ellipse(a, b, rx, ry, 0, 0, 7); q.fill(); }); }));
  return c.toDataURL();
});
await writeFile(path.join(dir, 'pichones.png'), Buffer.from(png.split(',')[1], 'base64')); await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
