// Abejas, hormigas, termitas, krill y dragón: suelta un dragón, deja pasar los días y cuenta colonias, comida guardada, y cuántas salen a cada hora.
//   node herramientas/colonias.mjs REPO SEMILLA DIAS
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }), errs = []; pag.on('pageerror', e => errs.push(String(e.stack ?? e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async () => { const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0; const m = await (await fetch('/src/main.js')).text(), u = m.match(/world\/dragon\.js[^']*/)?.[0] ?? 'world/dragon.js', D = await import('/src/' + u); D.releaseDragon(S.grid, S.grid.w >> 1, S.grid.h >> 1, Math.random, S.clock.tick); });
for (let d = 0; d < +dias; d++) console.log(JSON.stringify(await pag.evaluate(d => {
  const S = __sb, g = S.grid, hs = {};
  for (let i = 0; i < 24; i++) { S.simulate(150); const h = Math.floor((S.clock.tick / 150 + 0.01) % 24), B = g.bugs; if (h % 3 === 0) hs[h] = [B.filter(b => b.k === 'bee' && b.s !== 'in').length, B.filter(b => b.k === 'ant').length, B.filter(b => b.k === 'butterfly' && !b.idle).length, +(g.critters.filter(c => c.k === 'krill').reduce((a, c, _, l) => a + c.d / l.length, 0)).toFixed(2)]; }
  const E = g.eth ?? {}, A = g.anthills.filter(a => a.sp !== 'termite'), T = g.anthills.filter(a => a.sp === 'termite'), s = (l, k) => +l.reduce((a, o) => a + (o[k] ?? 0), 0).toFixed(1), n = k => g.bugs.filter(b => b.k === k).length;
  return { d: d + 1, panales: [g.hives.length, s(g.hives, 'bees'), s(g.hives, 'honey')], hormigueros: [A.length, s(A, 'ants'), s(A, 'food')], termiteros: [T.length, s(T, 'ants'), s(T, 'food')], sueltos: ['butterfly', 'caterpillar', 'hopper', 'cricket'].map(k => k + ':' + n(k)), krill: g.critters.filter(c => c.k === 'krill').length, dragon: Object.fromEntries(Object.entries(E).filter(([k]) => /^dragon/.test(k))), hs };
}, d)));
console.log(errs.length ? 'ERRORES\n' + errs.slice(0, 4).join('\n') : 'Sin errores'); await nav.close(); srv.close();
