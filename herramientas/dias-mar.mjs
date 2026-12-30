// Días de juego seguidos en una isla con barcos de verdad, sin armar ningún viaje: node herramientas/dias-mar.mjs [semilla] [días] [carpeta]
// Pone un pueblo de gente con puerto, el de la isla de hielo, uno de orcos y uno de enanos, y mira cada diez pasos si dos barcos quedan encimados (también uno en el agua con otro subido a la playa), si alguno no avanza
// con el rumbo puesto, y si alguien queda a bordo de un bote que ya no está. Cuenta los viajes y saca dos capturas por día.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla = '2026', dias = '3', carpeta = '/tmp/dias-mar'] = process.argv.slice(2), RAIZ = process.cwd(); fs.mkdirSync(carpeta, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1200, height: 760 }, locale: 'es' }), malo = []; pag.on('pageerror', e => malo.push(String(e.stack ?? e).slice(0, 600)));
await pag.addInitScript(seed => { performance.setResourceTimingBufferSize(3000); window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log('pueblos', JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, g = S.grid, I = await import(performance.getEntriesByType('resource').map(r => r.name).find(r => r.includes('/world/ice-isle.js'))); S.clock.speed = 0; window.__towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean);
  const coast = (x, y) => { for (let r = 6; r < 16; r += 2) for (let k = 0; k < 12; k++) { const X = Math.round(x + Math.cos(k * 0.52) * r), Y = Math.round(y + Math.sin(k * 0.52) * r); if (g.inside(X, Y) && g.lakes[g.lakeId[Y * g.w + X]]?.sea) return true; } return false; };
  const C = []; for (let y = 10; y < g.h - 10; y += 3) for (let x = 10; x < g.w - 10; x += 3) { let n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (g.passable(x + a, y + b)) n++; if (n > 74 && coast(x, y) && !I.isleAt(g, x, y)) C.push([x, y]); }
  const at = []; for (const r of [null, 'orc', 'dwarf']) { let best = null, bd = -1; for (const c of C) { const d = at.length ? Math.min(...at.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))) : 1; if (d > bd) { bd = d; best = c; } } if (!best) break; at.push(best); for (let i = 0; i < 9; i++) S.summon(best[0] + i % 3, best[1] + (i / 3 | 0), r ?? undefined); } S.simulate(200); return at;
})));
for (const f of ['pueblo-de-hielo.js', 'puerto.js']) console.log(f, JSON.stringify(await pag.evaluate(fs.readFileSync(path.join(RAIZ, 'herramientas/comercio', f), 'utf8'))));
await pag.evaluate(async () => {                                              // y dos de pesca en el mismo muelle
  const F = await import(performance.getEntriesByType('resource').map(r => r.name).find(r => r.includes('/world/fishing.js'))), v = __towns().find(t => t.port != null); if (v) for (const k of ['raft', 'boat']) F.makeBoat(__sb.world, __sb.grid, v.port, k);
  const w = __sb.world; window.V = { enc: [], quieto: [], huerf: [], visto: {}, pos: new Map() };
  window.mira = n => { for (let i = 0; i < n; i += 10) { __sb.simulate(10); const t = __sb.clock.tick, B = [...w.query('Boat', 'Position')].map(b => [b, w.get(b, 'Boat'), w.get(b, 'Position')]);
    for (let a = 0; a < B.length; a++) for (let c = a + 1; c < B.length; c++) if (Math.abs(B[a][2].x - B[c][2].x) < (B[a][1].kind === 'cargo' || B[c][1].kind === 'cargo' ? 2.2 : 1.4) && Math.abs(B[a][2].y - B[c][2].y) < 0.5) V.enc.push([t, B[a][0], B[a][1].kind, B[c][0], B[c][1].kind, B[a][2].x | 0, B[a][2].y | 0]);
    for (const [b, o, p] of B) { const q = V.pos.get(b), k = `${p.x.toFixed(2)},${p.y.toFixed(2)}`; if (!q || q.k !== k || !o.path.length) V.pos.set(b, { k, t }); else if (t - q.t === 400) V.quieto.push([t, b, o.kind, k, o.path.length]); if (o.moving || o.path.length) V.visto[`${o.war ? 'guerra ' : ''}${o.kind}`] = (V.visto[`${o.war ? 'guerra ' : ''}${o.kind}`] ?? 0) + 1; }
    for (const e of w.query('Person', 'Brain')) { const c = w.get(e, 'Brain').canoe; if (c != null && !w.has(c, 'Boat')) V.huerf.push([t, e, c, w.get(e, 'Brain').label]); } } };
});
let ms = 0; for (let i = 0; i < +dias * 12; i++) {
  const t = Date.now(); await pag.evaluate(() => mira(300)); ms += Date.now() - t;
  if (i % 6 === 2) { const s = await pag.evaluate(() => { const w = __sb.world, b = [...w.query('Boat', 'Position')].sort((a, c) => w.get(c, 'Boat').path.length - w.get(a, 'Boat').path.length)[0]; if (b == null) return null; const p = w.get(b, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = 5; c.x = s.clientWidth / 2 - p.x * 30; c.y = s.clientHeight / 2 - p.y * 30; return true; }); if (s) { await pag.waitForTimeout(700); await pag.screenshot({ path: `${carpeta}/${i}.png` }); } }
  if (i % 12 === 11) console.log('día', await pag.evaluate(() => `${(__sb.clock.tick / 3600).toFixed(2)} gente ${__towns().map(v => `${v.race ?? 'persona'}${v.ice ? ' (hielo)' : ''} ${[...__sb.world.query('Person', 'Home')].filter(e => (__sb.world.get(e, 'Home').village ?? 0) === (v.id ?? 0)).length}`).join(' · ')} en marcha ${JSON.stringify(V.visto)} encimados ${V.enc.length} quietos ${V.quieto.length} huérfanos ${V.huerf.length}`), Math.round(ms / 1000) + ' s');
}
const r = await pag.evaluate(() => ({ enc: V.enc.slice(0, 8), quieto: V.quieto.slice(0, 8), huerf: V.huerf.slice(0, 5), log: __towns().flatMap(v => (v.log ?? []).filter(n => /barco|bote|mar\b|comerci|naveg/.test(n.text)).slice(-10).map(n => `[${v.id ?? 0}] ${n.day} ${n.text}`)) })); console.log(r.log.join('\n'));
for (const k of ['enc', 'quieto', 'huerf']) if (r[k].length) malo.push(`${k}: ${JSON.stringify(r[k])}`);
console.log(malo.length ? `MAL\n${malo.join('\n')}` : 'Todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
