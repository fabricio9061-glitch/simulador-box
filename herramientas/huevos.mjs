// Cuántos huevos nacen y cuántos no, por especie, y cuánto estuvieron destapados los nidos.  node herramientas/huevos.mjs [semilla] [días] [carpeta]   RAIZ=otra carpeta mide otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '3', dir = '/tmp/huevos'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1000, height: 700 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(() => { __sb.clock.speed = 0; window.__H = { bad: {}, nests: new Map(), seen: new WeakSet(), born: {} }; for (const c of __sb.grid.critters) window.__H.seen.add(c); });
for (let d = 0; d < +dias * 4; d++) {
  for (let j = 0; j < 9; j++) await p.evaluate(() => {
    const S = __sb, H = window.__H, g = S.grid;
    for (let q = 0; q < 5; q++) {
      S.simulate(20);
      for (const c of g.critters) { if (!H.seen.has(c)) { H.seen.add(c); if (c.egg || c.em) H.born[c.k] = (H.born[c.k] ?? 0) + 1; } const E = c.eggs; if (E && typeof E === 'object') H.nests.set(`${c.k}${c.uid ?? c.home}:${E.at}`, [c.k, E.cc ?? 0, E.w?.[0] ?? S.clock.tick - E.at]); if (c.k === 'duck' && c.eggs) H.nests.set(`duck${c.uid ?? ''}:${c.laid}`, ['duck', c.cc ?? 0, S.clock.tick - c.laid]); }
      for (const n of g.critterState.penguinNests ?? []) if (n.eggs && n.w) H.nests.set(`penguin${n.id}:${n.at}`, ['penguin', n.cc ?? 0, n.w[0]]);
      (g.swallowNests ?? []).forEach((n, j) => { if (n.eggs) H.nests.set(`swallow${j}:${n.laid}`, ['swallow', n.cc ?? 0, n.warm ?? 0]); });
      for (const b of g.critterState.badEggs ?? []) if (!H.seen.has(b)) { H.seen.add(b); const k = `${b.k} ${b.why}${b.cold ? ' frío' : ''}`; H.bad[k] = (H.bad[k] ?? 0) + 1; }
      for (const e of S.world.query('Egg')) { const E = S.world.get(e, 'Egg'); if (E.bad && !H.seen.has(E)) { H.seen.add(E); const k = `${E.species} ${E.bad}${E.chill ? ' frío' : ''}`; H.bad[k] = (H.bad[k] ?? 0) + 1; } }
    }
  });
  if (d % 4 === 3) console.log(`día ${(d + 1) / 4}`, await p.evaluate(() => {
    const H = window.__H, by = {}; for (const [k, cc, w] of H.nests.values()) if (w > 2500) (by[k] ??= []).push((cc / (w + (k === 'duck' || k === 'heron' ? 0 : cc))).toFixed(2));
    const n = {}; for (const c of __sb.grid.critters) if (!c.gone) n[c.k] = (n[c.k] ?? 0) + 1;
    return JSON.stringify({ malos: H.bad, nacidos: H.born, destapado: by, eth: Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /huevo/i.test(k))), gente: __sb.stats?.births, quedan: n });
  }));
}
await writeFile(`${dir}/${seed}.json`, await p.evaluate(() => { const o = __sb.save?.(); return typeof o === 'string' ? o : JSON.stringify(o ?? null); }));
if (malo.length) console.log('ERRORES', malo.length, malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
