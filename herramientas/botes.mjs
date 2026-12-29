// Mira cómo va la gente en los botes: node herramientas/botes.mjs [semilla] [carpeta]
// Pone en el mar un bote de cada clase con alguien a bordo y saca capturas de la remada, de cerca y de lejos; después deja andar el mundo y comprueba que
// el que navega de verdad vaya sentado y que el remo salga siempre de sus manos.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/botes';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const limpia = () => pag.evaluate(() => { for (const o of document.body.querySelectorAll('*')) if (o.tagName !== 'CANVAS' && !o.querySelector('canvas:not([width="0"])#top2d, #gl, #top2d')) o.style.visibility = 'hidden'; });
const at = await pag.evaluate(() => {
  const S = __sb, w = S.world, g = S.grid, m = S.map, W = g.w; S.clock.speed = 0; let mar = null, tierra = null, bd = 1e9;
  for (let y = 8; y < g.h - 8; y++) for (let x = 10; x < W - 10; x++) { const d = Math.hypot(x - W / 2, y - g.h / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; tierra = [x, y]; } }
  bd = 1e9; for (let y = 8; y < g.h - 8; y++) for (let x = 10; x < W - 10; x++) { let ok = true; for (let b = -5; b <= 5 && ok; b++) for (let a = -8; a <= 8 && ok; a++) if (m.bio[(y + b) * W + x + a] > 1) ok = false; const d = Math.hypot(x - W / 2, y - g.h / 2); if (ok && d < bd) { bd = d; mar = [x, y]; } }
  for (let i = 0; i < 9; i++) S.summon(tierra[0] + i % 3, tierra[1] + (i / 3 | 0)); 
  const gente = [...w.query('Person', 'Brain')], pone = (k, dx, dy, bote, job, face = 1, mas = {}) => {
    const e = gente[k], b = w.create(), x = mar[0] + dx, y = mar[1] + dy; w.add(b, 'Position', { x, y, face });
    w.add(b, 'Boat', { kind: bote, dock: null, berth: true, crew: e, path: [], village: 0, built: 7, ashore: false, moving: true, ...mas });
    const p = w.get(e, 'Position'), br = w.get(e, 'Brain'), mv = w.get(e, 'Mover'); mv.path.length = 0; Object.assign(p, { x, y: y - 0.15, face, dir: 'side' }); br.asleep = false; br.visit = null; br.job = { ...job, boat: b, ship: b };
    if (bote === 'umiak' || bote === 'cargo') br.canoe = b; if (job.row) { w.destroy(b); } return [e, b];
  };
  window.L = [pone(0, -5, -3, 'umiak', { type: 'Umiak', phase: 'sail' }), pone(1, -1.5, -3, 'umiak', { type: 'Umiak', phase: 'fish', spot: [mar[0], mar[1]] }, 1, { moving: false }), pone(2, 2, -3, 'umiak', { type: 'Umiak', phase: 'sail' }, -1, { moving: false }), pone(3, 5.5, -3, 'umiak', { type: 'Umiak', phase: 'sail', act: 'guard', vsShark: 'fight' }, 1, { oar: 1, moving: false }),
    pone(4, -5.5, 0.5, 'boat', { type: 'FishBoat', phase: 'sail', aboard: true }), pone(5, -2, 0.5, 'raft', { type: 'FishBoat', phase: 'fish', aboard: true, spot: [mar[0] - 2, mar[1]] }, 1, { moving: false }), pone(6, 1.5, 0.5, 'none', { type: 'WhaleHunt', aboard: true, row: true }, -1), pone(7, 5, 1, 'cargo', { type: 'Caravan' })];
  { const [r, b] = L[0], e = gente[8], q = w.get(b, 'Position'), br = w.get(e, 'Brain'); Object.assign(w.get(e, 'Position'), { x: q.x - 0.55, y: q.y - 0.15, face: 1, dir: 'side' }); w.get(e, 'Mover').path.length = 0; br.canoe = b; br.asleep = false; br.job = { type: 'Caravan' }; br.trade = { move: 'prueba', lead: r, sea: { ship: b }, bag: {} }; }   // uno que va sentado con el que rema
  return { mar, n: gente.length };
});
const cam = z => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [at.mar[0], at.mar[1] - 1, z]);
await cam(11); for (let i = 0; i < 6; i++) { await pag.waitForTimeout(i ? 180 : 1500); await limpia(); await pag.screenshot({ path: path.join(salida, `remada-${i}.png`) }); }
await cam(2.2); await pag.waitForTimeout(900); await pag.screenshot({ path: path.join(salida, 'lejos.png'), clip: { x: 350, y: 220, width: 300, height: 200 } });
// De verdad: un pueblo de hielo con su bote de cuero sale al mar por su cuenta (ai/jobs/ice-boat-jobs.js).
const vivo = await pag.evaluate(async () => {
  const S = __sb, w = S.world, g = S.grid; L.push([[...w.query('Person', 'Brain')].find(e => w.get(e, 'Brain').trade?.lead === L[0][0]), L[0][1]]); for (const [e, b] of L) { w.get(e, 'Brain').canoe = null; w.destroy(e); if (w.has(b, 'Boat')) w.destroy(b); }
  const V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0] ?? '', imp = n => import('/src/' + n + V), I = await imp('world/ice-isle.js'), U = await imp('world/umiak.js');
  const C = []; for (let y = 4; y < g.h - 4; y += 2) for (let x = 4; x < g.w - 4; x += 2) if (I.isleAt(g, x, y)) { let n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (I.isleAt(g, x + a, y + b) && g.passable(x + a, y + b)) n++; if (n > 70) C.push([x, y]); }
  if (!C.length) return 'esta semilla no tiene isla de hielo'; const [x, y] = C[0]; for (let i = 0; i < 6; i++) S.summon(x + i % 3, y + (i / 3 | 0)); S.simulate(200);
  const v = [S.village, ...Object.values(S.village).filter(Array.isArray).flat()].find(t => t?.center && t.storage != null && I.isleAt(g, ...t.center)); if (!v) return 'no se fundó el pueblo de hielo';
  Object.assign(w.get(v.storage, 'Inventory').items, { fish: 45, meat: 25, blubber: 22, hide: 16, bones: 12, wood: 4 }); (v.lore ??= {}).bote = 1; for (const e of w.query('Person', 'Home')) if (w.get(e, 'Home').village === v.id) { (w.get(e, 'Brain').ice ??= {}).bote = 1; w.get(e, 'Needs').hunger = 1; }
  let b = null; for (let i = 0; i < 40 && b == null; i++) { S.simulate(10); b = U.boatOf(w, v); } if (b == null) return 'sin bote'; w.get(b, 'Boat').built = U.PARTS;
  window.B = b; for (let i = 0; i < 700; i++) { S.simulate(10); const e = U.riderOf(w, b); if (e != null && w.get(e, 'Brain').canoe === b && w.get(b, 'Boat').moving) { S.clock.speed = 1; return { e, label: w.get(e, 'Brain').job?.label, tick: S.clock.tick }; } } return 'no salió en dos días';
});
if (typeof vivo === 'object') for (let i = 0; i < 4; i++) { await pag.evaluate(() => { const s = document.querySelector('.stage'), c = __sb.cam, q = __sb.world.get(B, 'Position'); c.z = 14; c.x = s.clientWidth / 2 - q.x * 84; c.y = s.clientHeight / 2 - q.y * 84; }); await pag.waitForTimeout(i ? 350 : 1200); await limpia(); await pag.screenshot({ path: path.join(salida, `de-verdad-${i}.png`), clip: { x: 300, y: 170, width: 400, height: 300 } }); }
console.log('de verdad:', JSON.stringify(vivo));
console.log(malo.length ? 'MAL ' + malo.slice(0, 4).join('\n') : 'sin errores', JSON.stringify(at), salida); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
