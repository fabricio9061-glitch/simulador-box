// En qué cree cada uno (src/world/faith.js): node herramientas/religion.mjs [semilla] [días] [carpeta]
// RAZA=orc pone tres pueblos de esa raza. PARTE=casos: a la misma gente le cae un castigo, una bendición o un rayo, y cuenta cómo lo toma cada uno.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/religion', RAZA = process.env.RAZA ?? 'human';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { performance.setResourceTimingBufferSize(3000); localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 45000 }).catch(() => { console.log('no abre', malo.join('\n')); process.exit(1); });
await pag.evaluate(([raza]) => {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  const all = [], at = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]); for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 48)) at.push([x, y]);
  for (let k = 0; k < Math.min(3, at.length); k++) for (let i = 0; i < 9; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), raza === 'human' ? undefined : raza);
  const towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean), folk = v => [...w.query('Person', 'Health', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
  S.simulate(151);
  window.Q = { towns, folk, w, tot: { n: 0, gifts: 0, thefts: 0 } };
}, [RAZA]);
if (process.env.PARTE === 'casos') {
  const r = await pag.evaluate(async () => {
    const { towns, folk, w } = Q, url = n => performance.getEntriesByType('resource').map(r => r.name).find(q => q.includes(n)), X = await import(url('/world/faith.js')), out = {}, L = towns().flatMap(folk), v = S => towns()[0], mal = [];
    const G = (__sb.village.gods = { n: 2, list: [1, 2].map(id => ({ id, name: 'Dios' + id, sex: 'M', dom: id === 1 ? 'storm' : 'heal', trait: 0, town: id, by: 'x', day: 1, why: '', tales: [] })) }); let t = __sb.clock.tick;
    for (const what of ['curse', 'bless', 'bolt', 'voice', 'revive']) for (const cree of ['nada', 'vos', 'otro']) { const T = (out[`${what} a uno que cree en ${cree}`] = {}), U = (out[`   lo que piensan los que miran (la mitad cree en vos)`] ??= {});
      for (const P of L) { t += 977; for (const e of L) { const b = w.get(e, 'Brain'); b.asleep = false; (b.hum ??= { y: {} }).fe = { d: e === P ? (cree === 'vos' ? { you: 0.6 } : cree === 'otro' ? { 1: 0.6 } : {}) : e % 2 ? { you: 0.7 } : {}, view: 0, w: {} }; }
        const p = w.get(P, 'Position'); X.deed(w, __sb.village, what, p.x, p.y, P, t); for (const e of L) { const q = w.get(e, 'Brain').hum.fe, k = q.last?.k ?? 'son cosas que pasan'; const Z = e === P ? T : what === 'curse' && e % 2 ? U : null; if (Z) Z[k] = (Z[k] ?? 0) + 1; for (const x of Object.values(q.d)) if (!(x >= 0 && x <= 1)) mal.push('fe ' + x); X.creedRows(w, e, t); } } }
    const C = (out['charlas entre uno que cree en vos y uno que cree en otro dios'] = {}); for (const e of L) for (const o of L) { if (e === o) continue; t += 1300; for (const [q, d] of [[e, { you: 0.7 }], [o, { 1: 0.6 }]]) w.get(q, 'Brain').hum.fe = { d, view: 0, w: {} }; const q = X.tellFaith(w, e, o, 0.5, t), k = !q ? 'no dice nada' : q.r ?? (w.get(o, 'Brain').hum.fe.d.you ? 'lo hace dudar' : 'no lo mueve'); C[k] = (C[k] ?? 0) + 1; if (q) { X.faithSay(q); X.heardFaith(q); } X.creedRows(w, o, t); }
    return [out, mal];
  });
  for (const [k, q] of Object.entries(r[0])) console.log(k, JSON.stringify(q)); malo.push(...r[1]); console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
}
await pag.evaluate(async () => { const url = performance.getEntriesByType('resource').map(r => r.name).find(q => q.includes('/world/faith.js')); Q.X = await import(url); });
for (let d = 0; d < dias; d++) {
  const t = Date.now(), r = await pag.evaluate(d => {
    const { towns, folk, w, X } = Q; for (let i = 0; i < 36; i++) __sb.simulate(100);
    if (d === 0) { const v = towns()[0], L = folk(v), e = L[0], p = w.get(e, 'Position'); X.deed(w, __sb.village, 'bless', p.x, p.y, e, __sb.clock.tick); }   // una bendición, para que alguno te conozca
    return towns().map(v => { const P = X.faithRows(w, v); return `${v.faction?.name ?? 'Valdoro'}: ${P?.sum} · ${P?.who.map(q => q[2] + ' ' + q[1]).join(' · ')}\n     ${P?.gods.map(g => g.head + ' | ' + g.rows.map(q => q[1]).join(' | ')).join('\n     ')}`; });
  }, d);
  console.log(`día ${d + 1} (${Math.round((Date.now() - t) / 1000)} s)\n  ` + r.join('\n  '));
}
console.log((await pag.evaluate(() => Q.towns().flatMap(v => Q.folk(v).slice(0, 5).map(e => Q.X.creedRows(Q.w, e, __sb.clock.tick).rows.map(r => r[2] + ' ' + r[1]).join(' / '))))).join('\n'));
const abre = async t => { await pag.locator(`button:has-text("${t}")`).first().click({ timeout: 9000 }).catch(() => malo.push('no se abre ' + t)); await pag.waitForTimeout(400); };
await pag.evaluate(() => __sb.town?.(0)); await pag.waitForTimeout(700); await abre('En qué creen'); await pag.screenshot({ path: path.join(salida, `pueblo-${RAZA}.png`) });
await pag.evaluate(() => { const L = Q.folk(Q.towns()[0]); __sb.select(L.sort((a, b) => Q.X.creedRows(Q.w, b, 0).rows.length - Q.X.creedRows(Q.w, a, 0).rows.length)[0]); }); await pag.waitForTimeout(600); await abre('Mente'); await pag.screenshot({ path: path.join(salida, `ficha-${RAZA}.png`) });
console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
