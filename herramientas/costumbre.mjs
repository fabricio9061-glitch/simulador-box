// Los animales libres que se acostumbran (src/ai/at-ease.js).
//   node herramientas/costumbre.mjs reglas             un ciervo manso, uno nervioso, una cría con su madre, un león echado y uno que acecha, y el susto
//   GENTE=10 node herramientas/costumbre.mjs isla [semilla] [días]   con un pueblo al lado de los ciervos; sin GENTE, una isla entera: a cuántos se acostumbró cada especie
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [modo = 'reglas', semilla = '777', dias = '1'] = process.argv.slice(2);
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 800, height: 600 }, locale: 'es' }); pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 500)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 40000 });
await pag.evaluate(() => { __sb.clock.speed = 0; });
if (process.env.MUNDO) await pag.evaluate(t => { __sb.load(t); __sb.clock.speed = 0; }, fs.readFileSync(process.env.MUNDO, 'utf8'));
if (process.env.GENTE) await pag.evaluate(n => { const w = __sb.world, e = [...w.query('Species', 'Position')].find(e => w.get(e, 'Species').id === 'deer'), p = w.get(e, 'Position'); for (let i = 0; i < n; i++) __sb.summon(Math.floor(p.x) + 5 + i % 3, Math.floor(p.y) + (i / 3 | 0)); }, +process.env.GENTE);
if (modo === 'reglas') console.log(JSON.stringify(await pag.evaluate(async () => {
  const A = await import('/src/ai/at-ease.js'), S = await import('/src/ai/senses.js'), w = __sb.world, out = {};
  const de = id => [...w.query('Species', 'Brain', 'Genes', 'Health')].filter(e => w.get(e, 'Species').id === id && !w.has(e, 'Livestock'));
  const genio = (e, n, c = 0.5) => { const g = w.get(e, 'Genes'); g.mind = { ...(g.mind ?? {}), nervous: n, curious: c, bold: 0.5 }; }, [a, b, c, d] = de('deer'), leon = de('lion')[0], lobo = de('wolf')[0], vaca = de('cow')[0] ?? de('goat')[0];
  const t0 = __sb.clock.tick, pasa = (e, o, n, intent = 'pasa', from = t0) => { let t = from; for (let k = 0; k < n; k++) { for (let i = 0; i < 7; i++, t += 20) S.reactTo(w, e, { e: o, d: 12, seen: true, intent }, 7, t); t += 500; } return t; };
  const M = await import('/src/ai/mind.js'); genio(a, 0.1, 0.9); genio(b, 0.95, 0.1); out.nervios = [M.mindOf(w, a).nervous, M.mindOf(w, b).nervous];
  let t = pasa(a, vaca, 12); pasa(b, vaca, 12); out.manso = A.easeOf(w.get(a, 'Brain'), vaca, t); out.nervioso = A.easeOf(w.get(b, 'Brain'), vaca, t);
  pasa(a, leon, 40); out.leon = A.easeOf(w.get(a, 'Brain'), leon, t); const r = (i, d) => S.reactTo(w, a, { e: leon, d, seen: true, intent: i }, 7, t);
  out.leonEchado = [3.2, 2.4, 1.8].map(d => r('ocupado', d)); out.leonAcecha = r('acecha', 5.5);
  A.spoilEase(w.get(a, 'Brain'), leon, t); out.trasElSusto = A.easeOf(w.get(a, 'Brain'), leon, t); out.otroLeon = A.easeOf(w.get(a, 'Brain'), lobo, t); out.ficha = A.easeText(w, a, t);
  return out;
}), null, 1));
else for (let k = 0; k < +dias * 2; k++) {
  await pag.evaluate(() => { for (let i = 0; i < 30; i++) __sb.simulate(60); });
  console.log(JSON.stringify(await pag.evaluate(async () => { const A = await import('/src/ai/at-ease.js'), w = __sb.world, n = {}; let easy = 0;
    for (const e of w.query('Species', 'Brain')) { const b = w.get(e, 'Brain'); for (const k in b.ease ?? {}) { const o = w.get(+k, 'Species')?.id, v = A.easeOf(b, k, __sb.clock.tick), q = `${w.get(e, 'Species').id}>${o}`; (n[q] ??= [0, 0]); n[q][0]++; n[q][1] = Math.max(n[q][1], +v.toFixed(2)); if (v >= A.EASY) easy++; } }
    return { dia: +(__sb.clock.tick / 3600).toFixed(1), easy, n }; })));
}
await nav.close(); srv.close();
