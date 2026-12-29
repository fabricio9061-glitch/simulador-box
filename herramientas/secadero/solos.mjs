// ¿El pueblo levanta el secadero por su cuenta y lo usa? Nadie pone nada a mano: solo se sueltan los aldeanos.
//   node herramientas/secadero/solos.mjs REPO SEMILLA DIAS 10,7 salida.json   (unos 22 s por día de juego; deja una partida por día en salida.json.snapN)
// En lugar de 10,7 se le puede dar una de esas partidas, para seguirla con otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias, grupos, sal] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const s = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')), d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => s.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }), errs = []; pag.on('pageerror', e => errs.push(e.stack));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(gs => {
  const S = __sb, g = S.grid, W = g.w, H = g.h, c = [], out = []; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  for (let y = 8; y < H - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const k = (y + b) * W + x + a; if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[k])) n++; } if (n > 150) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]);
  for (const min of [50, 42, 36, 30]) for (const [, x, y] of c) { if (out.length >= gs.length) break; if (out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]); }
  out.forEach(([x, y], k) => { for (let i = 0; i < gs[k]; i++) S.summon(x + i % 3, y + (i / 3 | 0)); });
}, /^\d/.test(grupos) ? grupos.split(',').map(Number) : []);
if (!/^\d/.test(grupos)) await pag.evaluate(async SNAP => { __sb.load(SNAP); await new Promise(o => setTimeout(o, 1500)); __sb.clock.speed = 0; }, await readFile(grupos, 'utf8'));
// SIN_FIERAS=1: sin leones, osos ni lobos, para mirar la comida y no la pelea.
if (process.env.SIN_FIERAS) await pag.evaluate(() => { const w = __sb.world; for (const e of [...w.query('Species')]) if (['lion', 'bear', 'wolf'].includes(w.get(e, 'Species').id)) w.destroy(e); });
const filas = [];
for (let h = 0; h < dias * 8; h++) {                                        // ocho miradas por día
  const f = await pag.evaluate(() => {
    const S = __sb, w = S.world, g = S.grid, seen = (window.__seen ??= {}); 
    for (let i = 0; i < 18; i++) { S.simulate(25); for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'Dry') { const k = `${j.phase}`; seen[k] = (seen[k] ?? 0) + 1; } } }
    const vs = [S.village, ...(S.village?.rivals ?? [])].filter(v => v?.storage != null && w.has(v.storage, 'Inventory'));
    return { dia: +(S.clock.tick / 3600).toFixed(2), lluvia: g.weather, dry: { ...seen }, eth: Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => /^seca/.test(k))),
      pueblos: vs.map(v => { const it = w.get(v.storage, 'Inventory').items, st = v.rack != null && w.has(v.rack, 'Structure') ? w.get(v.rack, 'Structure') : null, jobs = {};
        let n = 0; for (const e of w.query('Person', 'Brain')) if ((w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0)) { n++; const j = w.get(e, 'Brain').job?.type; jobs[j] = (jobs[j] ?? 0) + 1; }
        const own = g.planList.filter(i => g.planOwner[i] === (v.id ?? 0)), pl = {}; for (const i of own) pl[g.plan[i]] = (pl[g.plan[i]] ?? 0) + 1;
        return { id: v.id ?? 0, gente: n, casas: v.huts.length, rooted: !!v.rooted, madera: it.wood ?? 0, fish: it.fish ?? 0, meat: it.meat ?? 0, dfish: it.dfish ?? 0, dmeat: it.dmeat ?? 0, perdida: v.spoiled ?? 0, cruda: v.spoiledRaw ?? 0, planes: pl, rack: st ? (st.hang ?? []).map(p => p.k[0] + p.d.toFixed(1)).join(' ') || 'vacío' : null, jobs, log: (v.log ?? []).filter(l => /secadero|pescado y carne/i.test(l.text)).map(l => l.day + ' ' + l.text) }; }) };
  });
  filas.push(f); console.log(JSON.stringify(f));
  if (h % 8 === 7) await writeFile(`${sal}.snap${(h + 1) / 8}`, await pag.evaluate(() => __sb.snapshot()));
}
if (errs.length) console.log('ERRORES', errs.slice(0, 5)); await writeFile(sal, JSON.stringify(filas)); await nav.close(); s.close(); process.exit(0);
