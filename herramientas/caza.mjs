// ¿Los aldeanos terminan lo que salen a cazar? node herramientas/caza.mjs REPO SEMILLA DIAS [CUANTOS] (VER=1 lista cada cacería; PRESA=cow suelta una manada cerca y deja lanzas; FOTOS=carpeta saca capturas de la persecución)
// Suelta un pueblo sin leones, osos ni lobos cerca y anota cada cacería: qué buscaba, hasta dónde llegó y por qué la dejó. Con otra carpeta en REPO se compara con otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ = '.', semilla = '11', dias = '2', cuantos = '14'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 500, height: 400 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(N => {
  const S = __sb, w = S.world, g = S.grid; S.clock.speed = 0; window.requestAnimationFrame = () => 0; let best = null; S.simulate(1);
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * g.w + x + a])) n++; if (!best || n > best[0]) best = [n, x, y]; }
  for (const e of [...w.query('Species')]) if (['lion', 'bear', 'wolf'].includes(w.get(e, 'Species').id)) w.destroy(e);
  for (let i = 0; i < N; i++) S.summon(best[1] + i % 3, best[2] + (i / 3 | 0)); window.Q = { on: new Map(), out: [] };
}, +cuantos);
if (process.env.PRESA) await pag.evaluate(async id => {
  const S = __sb, w = S.world, g = S.grid, { spawnAnimal } = await import('/src/entities/spawn.js'), { makeRng } = await import('/src/core/rng.js'), rng = makeRng(7), p = w.get([...w.query('Person')][0], 'Position'); let n = 0;
  for (let r = 11; r < 24 && n < 10; r++) for (let a = 0; a < 6.28 && n < 10; a += 0.35) { const x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r); if (g.passable(x, y) && rng() < 0.5) spawnAnimal(w, rng, id, x, y, { sex: n++ % 2 ? 'M' : 'F', ageFrac: 0.4 }); }
  for (const e of [...w.query('Person')].slice(0, 5)) w.add(e, 'Spear', { uses: 18 });
}, process.env.PRESA);
let fotos = 0; const FOTOS = process.env.FOTOS;
for (let k = 0; k < +dias * 6; k++) for (let z = 0; z < (FOTOS ? 60 : 1); z++) { const cerca = await pag.evaluate(Z => {
  const S = __sb, w = S.world;
  for (let i = 0; i < 300 / Z; i++) { S.simulate(2); for (const e of w.query('Person', 'Brain')) {
    const j = w.get(e, 'Brain').job, was = Q.on.get(e);
    if (was && was.j !== j) { Q.out.push({ d: +(S.clock.tick / 3600).toFixed(2), qué: was.que, fase: was.f, mató: !!was.j.killed, trae: was.j.phase === 'home', siguió: j?.type ?? 'terminó', herida: was.hp, intentos: was.n, corrió: was.j.chaseT, cerca: +was.min.toFixed(1), lanza: was.sp, quiere: JSON.stringify(w.get(e, 'Brain').why), de: w.get(e, 'Brain').job?.why ?? (w.get(e, 'Brain').job?.type === 'Flee' ? w.get(e, 'Brain').job.label + ' ' + w.get(w.get(e, 'Brain').job.from ?? w.get(e, 'Brain').aware?.e, 'Species')?.id : undefined) }); Q.on.delete(e); }
    if (j?.type === 'HuntGame') { const h = j.prey != null && w.get(j.prey, 'Health'); const q = was?.j === j ? was : null, pp = j.prey != null && w.get(j.prey, 'Position'), p = w.get(e, 'Position'); Q.on.set(e, { n: (q?.n ?? 0) + (j.cd && j.cd !== q?.cd ? 1 : 0), cd: j.cd, min: Math.min(q?.min ?? 99, pp ? Math.hypot(pp.x - p.x, pp.y - p.y) : 99), sp: w.has(e, 'Spear'), j, f: j.phase, que: w.get(j.prey, 'Species')?.id ?? was?.que, hp: h ? +(h.hp / h.max).toFixed(2) : was?.hp }); }
  } }
  if (Z > 1) for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'HuntGame' && (j.phase === 'chase' || j.toss) && w.has(j.prey, 'Position')) { const p = w.get(e, 'Position'), q = w.get(j.prey, 'Position'), c = S.cam, s = document.querySelector('.stage'); c.z = 7; c.x = s.clientWidth / 2 - (p.x + q.x) / 2 * 6 * c.z; c.y = s.clientHeight / 2 - ((p.y + q.y) / 2 - 0.5) * 6 * c.z; document.querySelectorAll('.stage ~ *, #info').forEach(o => { o.style.visibility = 'hidden'; }); S.draw(); return `${j.label} ${Math.hypot(p.x - q.x, p.y - q.y).toFixed(1)}`; } }
}, FOTOS ? 60 : 1); if (cerca && fotos < 24) { const f = path.join(FOTOS, `caza-${semilla}-${String(fotos++).padStart(2, '0')}.png`); await pag.screenshot({ path: f }); console.log(f, cerca); } }
const r = await pag.evaluate(() => { const S = __sb, w = S.world, v = S.village, I = w.get(v.storage, 'Inventory')?.items ?? {}, por = {}; for (const o of Q.out) { const k = o.trae ? 'trajo la carne' : `${o.fase} → ${o.siguió}`; por[k] = (por[k] ?? 0) + 1; }
  return { salidas: Q.out.length, mataron: Q.out.filter(o => o.mató).length, por, carne: I.meat ?? 0, comida: Object.fromEntries(Object.entries(I).filter(([, n]) => n > 0)), hambre: [...w.query('Person', 'Needs')].map(e => +w.get(e, 'Needs').hunger.toFixed(2)), lista: Q.out }; });
console.log(`isla ${semilla}, ${dias} días:`, JSON.stringify({ ...r, lista: undefined })); if (process.env.VER) for (const o of r.lista) console.log(JSON.stringify(o));
if (malo.length) console.log('ERRORES\n' + malo.slice(0, 3).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
