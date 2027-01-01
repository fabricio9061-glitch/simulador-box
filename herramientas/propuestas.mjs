// Lo que quien juega les propone a los pueblos (src/world/proposals.js): propone de todo en seis pueblos y cuenta qué contestan, por qué, y si algún gobierno cambió.
//   node herramientas/propuestas.mjs [semilla] [rondas]     unas 2 rondas por minuto
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), seed = +(process.argv[2] ?? 2026), rondas = +(process.argv[3] ?? 2), { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), p = await nav.newPage(); p.on('pageerror', e => console.log('ERROR', e.stack)); p.setDefaultTimeout(300000);
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing);
const V = await p.evaluate(() => [...document.querySelectorAll('script[src*="main.js"]')].map(s => s.src.split('?v=')[1])[0] ?? performance.getEntriesByType('resource').map(r => r.name).find(n => /proposals/.test(n)).split('?v=')[1]);
await p.evaluate(() => {
  const S = __sb, m = S.grid, at = [], all = []; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  for (let y = 9; y < m.h - 9; y += 3) for (let x = 9; x < m.w - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - m.w / 2, y - m.h / 2), x, y]); all.sort((a, b) => a[0] - b[0]); for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 46)) at.push([x, y]);
  [[undefined, 10], [undefined, 10], [undefined, 8], ['orc', 6], ['elf', 6]].forEach(([r, n], k) => { if (at[k]) for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), r); });
});
await p.evaluate(() => __sb.simulate(3900));
await p.evaluate(() => { const S = __sb, w = S.world, v = S.village, L = [...w.query('Person', 'Brain', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && e !== v.leader && (w.get(e, 'Age')?.ticks ?? 0) > 0).slice(0, 5); for (const e of L) if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { kills: 0 }); });
for (let r = 0; r < rondas; r++) {
  const out = await p.evaluate(async ([V, r]) => {
    const O = await import(`/src/world/proposals.js?v=${V}`), S = __sb, w = S.world, all = [S.village, ...(S.village.rivals ?? [])], folk = v => [...w.query('Person', 'Health')].filter(e => (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0)), topics = ['gov', 'econ', 'faith', 'news', 'chief'], out = [], was = all.map(v => v.polity?.k);
    const put = []; all.forEach((v, i) => { for (let j = 0; j < 5; j++) { const t = i ? topics[(i + r + j) % 5] : ['chief', 'gov', 'news', 'faith', 'econ'][(r + j) % 5], xs = t === 'news' ? (v.talk ?? []).map(q => q.id).reverse() : [null]; for (const x of xs) { const L = O.offersFor(w, S.village, v, t, x, folk(v)).list; if (!L.length) continue; const o = L[(r * 3 + i) % L.length], R = O.propose(w, S.grid, S.village, v, t, o.k, o.x ?? null, S.clock.tick, folk(v)); if (R.ok) { put.push([v, t]); return; } out.push(R.text); } } });
    S.simulate(2540); for (const [v, t] of put) { const q = O.offerView(w, S.village, v, t); out.push(`${v.faction?.name} ${v.race ?? 'gente'} [${t}] «${q.say}» ${q.text}\n      ${(q.rows ?? []).map(r => `${r[2]} ${r[1]}`).join('\n      ')}`); }
    all.forEach((v, i) => { if (was[i] && v.polity?.k !== was[i]) out.push(`OJO: ${v.faction?.name} cambió de gobierno: ${was[i]} a ${v.polity?.k} (${v.polity?.by})`); }); return out;
  }, [V, r]); console.log(`--- ronda ${r + 1}\n${out.join('\n')}`);
}
await nav.close(); srv.close();
