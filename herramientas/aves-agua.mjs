// ¿Algún ave que no nada se para en el agua honda? node herramientas/aves-agua.mjs SEMILLA DIAS
// Cuenta, por especie y por lo que hacía, los momentos en que un ave de tierra tuvo los pies en agua a más de una casilla de la orilla.
// ESCENA=carpeta: en vez de eso arma un lago con un pez muerto en lo hondo y un buitre con hambre, y lo filma.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), seed = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), ESC = process.env.ESCENA;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 760, height: 560 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, seed); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async () => {
  __sb.clock.speed = 0; const V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; window.V = V;
  window.agua = (g, x, y) => { const i = Math.floor(y) * g.w + Math.floor(x); return g.inside(Math.floor(x), Math.floor(y)) && !g.built[i] && !!(g.lakeWet?.[i]) && !g.terrainPassable(Math.floor(x), Math.floor(y)); };
  window.hondo = (g, x, y) => agua(g, x, y) && ![[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].some(([a, b]) => !agua(g, x + a, y + b));
  const { TIERRA = ['eagle', 'vulture', 'owl', 'parrot', 'toucan', 'swallow'] } = {}; window.mirar = R => { const g = __sb.grid; for (const c of g.critters) if (TIERRA.includes(c.k) && !c.gone && (c.z ?? 0) < 0.25) { if (agua(g, c.x, c.y)) { const k = `${c.k} ${c.s}${c.dk ? '/toma' : ''}${c.spo ? '/disputa' : ''} ${hondo(g, c.x, c.y) ? 'HONDO' : 'orilla'}`; R[k] = (R[k] ?? 0) + 1; } } };
});
if (!ESC) {
  const R = {}, n = () => pag.evaluate(() => { const o = {}; for (const c of __sb.grid.critters) if (['eagle', 'vulture', 'owl', 'heron'].includes(c.k) && !c.gone) (o[c.k] ??= []).push(+(c.vf ?? 1).toFixed(2)); return JSON.stringify(o); });
  console.log('al empezar', await n());
  for (let h = 0; h < dias * 12; h++) { const r = await pag.evaluate(() => { const R = {}; for (let i = 0; i < 150; i++) { __sb.simulate(2); mirar(R); } return R; }); for (const k in r) R[k] = (R[k] ?? 0) + r[k]; }
  console.log('al final', await n(), '\n', R, await pag.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /^ave/.test(k))))));
}
if (ESC) {   // CASO=chico (un pez, lo saca), grande (una foca en lo hondo: no la toca), orilla (la foca en el agua baja), espera (un buitre que esperaba parado en el agua), turno (tres buitres y un pez), aguila (pesca en lo hondo), buho (de noche, una rana en un nenúfar)
  const CASO = process.env.CASO ?? 'chico';
  console.log(CASO, await pag.evaluate(CASO => {
    const g = __sb.grid, w = __sb.world, tick = __sb.clock.tick; let at = null, bd = 1e9;
    __sb.simulate(Math.max(0, ((CASO === 'buho' ? 22.5 : 11) * 150 - tick % 3600 + 3600) % 3600));
    for (const L of g.lakes) if (!L.sea) for (const i of L.tiles) { const x = i % g.w + 0.5, y = Math.floor(i / g.w) + 0.5; let r = 0; while (r < 6 && [0, 1, 2, 3, 4, 5, 6, 7].every(a => agua(g, x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r))) r += 0.5; if (r >= 2.5 && Math.abs(r - 3) < bd) { bd = Math.abs(r - 3); at = [x, y]; } }
    if (!at) return 'sin lago hondo';
    if (CASO === 'orilla' || CASO === 'espera') { at = null; for (const L of g.lakes) if (!L.sea && !at) for (const i of L.tiles) { const x = i % g.w + 0.5, y = Math.floor(i / g.w) + 0.5; if (agua(g, x, y) && !hondo(g, x, y) && agua(g, x + 2, y) && agua(g, x + 3, y) && !agua(g, x - 1, y)) { at = [x, y]; break; } } }
    for (const c of g.critters) if (c.k === 'caiman' || (c.k === 'pfish' && c.sp === 2)) c.gone = true;
    let V = g.critters.filter(c => c.k === (CASO === 'aguila' ? 'eagle' : CASO === 'buho' ? 'owl' : 'vulture') && !c.gone && !c.young); if (CASO !== 'turno') V = V.slice(0, 1);
    window.AT = at; window.VS = V; g.weather = 'clear'; V.forEach((o, k) => { o.x = o.cx = at[0] + 3 + k; o.y = o.cy = at[1] - 2 - k; o.z = 3; o.vf = 0.3; o.vw = 1; o.eggs = null; o.sit = undefined; o.s = 'soar'; o.t = 1; o.a = 0; o.carc = null; });
    if (CASO === 'buho') {                                                   // la rana quieta sobre su hoja: el búho baja hasta que una vez la agarra
      const F = g.critters.filter(c => c.k === 'frog' && !c.gone && !c.young); if (!F.length) return 'sin ranas'; const o = V[0]; let n = 0, f = F[0]; o.x = at[0] + 4; o.y = at[1] - 3; o.z = 2; o.vf = 0.2;
      const pone = () => { f = F[n++ % F.length]; o.s = 'swoop'; o.prey = f; o.preyE = null; o.tx = at[0]; o.ty = at[1]; }, sim = __sb.simulate; pone();   // si falla, la próxima vez baja por otra (la que ya se asustó no se queda quieta)
      __sb.simulate = k => { if (!F.some(c => c.gone)) { if (o.s !== 'swoop') { o.z = 1; pone(); } f.x = at[0]; f.y = at[1]; f.s = 'sit'; f.t = 99; f.pad ??= 0; } sim(k); };
    } else if (CASO !== 'aguila') { const e = window.CE = w.create(); w.add(e, 'Position', { x: at[0], y: at[1], face: 1 }); const big = CASO === 'grande' || CASO === 'orilla' || CASO === 'espera', meat = big ? 60 : 2, k = big ? 'seal' : 'pfish'; if (CASO === 'espera') for (const o of V) { o.s = 'wait'; o.carc = e; o.side = 1; o.x = at[0] + 2.5; o.y = at[1]; o.z = 0; o.ph = 0.01; } w.add(e, 'Carcass', { meat, m0: meat, id: big ? 'seal' : 'carpa', kid: 987654, rotAt: tick + 99999, cause: 'viejo', human: false, crit: { k, sp: 0, sz: 1, sex: 'M', seed: 0.4 } }); }
    else for (const o of V) { o.s = 'eat'; o.x = at[0]; o.y = at[1]; o.z = 0.1; o.ate = 'fish'; o.t = 90; o.meal = null; }
    __sb.cam.z = 9; return JSON.stringify({ at, n: V.length });
  }, CASO));
  const fotos = +(process.env.FOTOS ?? 0); let was = '';
  for (let n = 0; n < +(process.env.PASOS ?? 600); n++) {
    const r = await pag.evaluate(() => { __sb.grid.weather = 'clear'; __sb.simulate(1); const R = {}; mirar(R); const w = __sb.world, q = window.CE != null && w.has(CE, 'Position') ? w.get(CE, 'Position') : null, car = q && w.get(CE, 'Carcass'); return { s: VS.map(o => `${o.s}${hondo(__sb.grid, o.x, o.y) && o.z < 0.25 ? ' ¡PARADO EN LO HONDO!' : ''}`).join(' | '), R, z: VS.map(o => [o.x, o.y, o.z].map(v => +v.toFixed(1)).join()).join(' '), q: q && [+q.x.toFixed(1), +q.y.toFixed(1), agua(__sb.grid, q.x, q.y) ? 'agua' : 'tierra', +car.meat.toFixed(2), JSON.stringify(car.air ?? null)].join(' ') }; });
    const S = r.s; if (S !== was) { console.log(n, S, '·', r.z, '·', r.q); was = S; }
    if (fotos && n % fotos === 0) { await pag.evaluate(() => { const c = __sb.cam, s = document.querySelector('.stage'); c.x = s.clientWidth / 2 - AT[0] * 6 * c.z; document.querySelectorAll('.stage ~ *, #info').forEach(q => { q.style.visibility = 'hidden'; }); c.y = s.clientHeight * 0.5 - (AT[1] - 1.5) * 6 * c.z; __sb.draw(); }); await pag.screenshot({ path: path.join(ESC, `${CASO}-${String(n).padStart(3, '0')}.png`) }); }
  }
}
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
