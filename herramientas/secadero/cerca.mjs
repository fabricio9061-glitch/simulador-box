// Capturas de cerca del secadero: vacío, con alguien colgando, cargado (de día, de noche y con lluvia), la ficha y el botón.
//   node herramientas/secadero/cerca.mjs PARTIDA CARPETA [idioma]   (desde la raíz; la partida: un .snapN de medir-aldeas.mjs)
// Si el pueblo no tiene secadero le pone uno terminado, y le da pescado y carne. Lo del final (varas cargadas) se cuelga a mano, solo para mirarlo.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const RAIZ = process.cwd(), [PARTIDA, SAL, LANG = 'es'] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const s = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')), d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => s.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 750 }, deviceScaleFactor: 1, locale: { es: 'es-UY', en: 'en-US', pt: 'pt-BR', zh: 'zh-CN' }[LANG] }); pag.on('pageerror', e => console.log('ERR', e.stack));
await pag.addInitScript(() => { window.claude = { hot: { data: { seed: 11 } } }; });
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing);
console.log(await pag.evaluate(async SNAP => {
  const S = __sb; S.clock.speed = 0; S.load(SNAP); await new Promise(o => setTimeout(o, 1500)); S.clock.speed = 0;
  const g = S.grid, w = S.world, v = [S.village, ...(S.village.rivals ?? [])].filter(v => v.storage != null).sort((a, b) => b.huts.length - a.huts.length)[0];
  const rk = window.rk = () => [...w.query('Structure')].find(e => w.get(e, 'Structure').kind === 'rack');
  if (rk() == null) {
    const url = performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/world/build.js')), B = await import(url), [cx, cy] = v.center; let ok = false;   // el módulo que usa el juego, con su ?v=
    for (let r = 4; r < 14 && !ok; r++) for (let a = 0; a < 24 && !ok; a++) { const x = Math.round(cx + r * Math.cos(a / 24 * 6.283)), y = Math.round(cy + r * Math.sin(a / 24 * 6.283)); if (B.placePlan(g, x, y, B.BUILD.RACK, v.id ?? 0)) { B.finishPlan(g, y * g.w + x); S.simulate(20); ok = true; } }
  }
  const st = w.get(rk(), 'Structure'); st.hang = []; Object.assign(w.get(v.storage, 'Inventory').items, { fish: 14, meat: 12 });
  while (S.clock.hour < 8 || S.clock.hour > 14) S.simulate(50);
  return { secadero: rk(), hora: S.clock.hour, casas: v.huts.length };
}, await readFile(PARTIDA, 'utf8')));
const look = async (n, z = 9) => {
  await pag.evaluate(z => { const S = __sb, p = S.world.get(rk(), 'Position'), e = document.querySelector('.stage'), c = S.cam; c.z = z; c.x = e.clientWidth / 2 - p.x * 6 * z; c.y = e.clientHeight / 2 - (p.y - 1) * 6 * z; }, z);
  await pag.waitForTimeout(900); await pag.screenshot({ path: `${SAL}/${n}.png` });
};
await look('vacio');
for (let k = 0, shots = 0; k < 160 && shots < 2; k++) {
  const j = await pag.evaluate(() => { const S = __sb; S.simulate(13); for (const p of S.world.query('Person', 'Brain')) { const j = S.world.get(p, 'Brain').job; if (j?.type === 'Dry') return [p, j.phase, j.label]; } });
  if (j?.[1] === 'work') { console.log('trabaja', j); await look('cuelga' + shots++); }
}
const load = d => pag.evaluate(d => { const st = __sb.world.get(rk(), 'Structure'); st.hang = Array.from({ length: 12 }, (_, i) => ({ k: i % 3 === 1 ? 'meat' : 'fish', d: d ?? [0, 0.6, 1][i % 3 === 0 ? (i / 3) % 3 | 0 : i % 3], wet: 0, s: i })); }, d);
await load(); await look('cargado'); await look('pueblo', 4);
await pag.evaluate(() => { __sb.select(rk()); }); await look('ficha', 5);
await pag.evaluate(() => { __sb.select(null); while (!__sb.clock.isNight) __sb.simulate(100); }); await load(1); await look('noche');
console.log(await pag.evaluate(() => JSON.stringify(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /^seca/.test(k)))));
await nav.close(); s.close(); process.exit(0);
