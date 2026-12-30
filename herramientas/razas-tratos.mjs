// Prueba cómo se tratan las razas: node herramientas/razas-tratos.mjs [semilla] [días] [razas, separadas por coma] [cuántos de cada una] [carpeta de las capturas]
// Pone un pueblo de cada raza (persona, orc, dwarf, elf, alien) alrededor del centro de una sola isla, deja pasar los días y cuenta enviados, tratos, alianzas y guerras.
// Con CONOCIDOS=1 arrancan como pueblos que ya se conocen: dos o tres tratos hechos, y a cada par le tocó llevarse mejor o peor (opinión de -0,35 a 0,55, según la semilla).
// Con LLENO=1 a todos les sobra lo suyo desde el primer día: así se ve en dos o tres días lo que de otra forma tarda. Al final guarda y abre, y compara.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, semilla = +(A[2] ?? 2026), dias = +(A[3] ?? 3), razas = (A[4] ?? 'persona,orc,dwarf,elf').split(','), cuantos = +(A[5] ?? 6), salida = A[6] ?? '/tmp/tratos', lleno = !!process.env.LLENO;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const puestos = await pag.evaluate(([razas, n, lleno]) => {
  const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H, g = S.grid, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }); S.clock.speed = 0;
  // La mancha de tierra más grande que se camina, y en ella lugares separados.
  const seen = new Int32Array(W * H), size = [0]; for (let i = 0; i < W * H; i++) if (!seen[i] && g.passable(i % W, (i / W) | 0)) { const k = size.length, q = [i]; seen[i] = k; for (let j = 0; j < q.length; j++) { const x = q[j] % W, y = (q[j] / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g.inside(x + a, y + b) && !seen[(y + b) * W + x + a] && g.passable(x + a, y + b)) { seen[(y + b) * W + x + a] = k; q.push((y + b) * W + x + a); } } size.push(q.length); }
  const big = size.indexOf(Math.max(...size)), T = []; for (let y = 8; y < H - 8; y++) for (let x = 8; x < W - 8; x++) { const i = y * W + x; if (seen[i] === big && [2, 3, 4, 5].includes(m.bio[i])) T.push([x, y]); }
  let cx = 0, cy = 0; for (const [x, y] of T) { cx += x; cy += y; } cx /= T.length; cy /= T.length; const at = [];
  for (const _ of razas) { let b = null, bs = -1e9; for (const [x, y] of T) { const near = Math.min(99, ...at.map(q => Math.hypot(q[0] - x, q[1] - y))), s = (near >= 34 ? 0 : (near - 34) * 5) - Math.abs(at.length ? near - 38 : 0) * 0.5 - Math.hypot(x - cx, y - cy) * 0.3; if (s > bs) { bs = s; b = [x, y]; } } at.push(b); }
  razas.forEach((r, k) => { for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), r === 'persona' ? null : r); });
  const PLENTY = { human: { bread: 60, wood: 50, iron: 20, hide: 20 }, dwarf: { stone: 60, wood: 30, iron: 30, coal: 25, gold: 14, shroom: 60 }, elf: { walnut: 60, apple: 30, chamomile: 20, mint: 20 }, orc: { dmeat: 80, hide: 40, wood: 40, bones: 30, spear: 9 }, alien: { glow: 80 } };
  window.A = { w, towns: () => [S.village, ...(S.village.rivals ?? [])], n: v => v.faction?.name ?? 'Valdoro',
    fill() { if (lleno) for (const v of A.towns()) { const I = w.get(v.storage, 'Inventory'); if (I) for (const [k, q] of Object.entries(PLENTY[v.race ?? 'human'])) I.items[k] = Math.max(I.items[k] ?? 0, q); } },
    run(k) { for (let i = 0; i < k; i += 50) { A.fill(); S.simulate(50); } },
    folk: v => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass')),
    envoys: () => [...w.query('Person', 'Brain')].filter(e => w.get(e, 'Brain').envoy).map(e => { const T = w.get(e, 'Brain').envoy, p = w.get(e, 'Position'); return { e, what: T.what, phase: T.phase, x: p.x, y: p.y, talk: w.get(e, 'Brain').job?.talk ?? null, label: w.get(e, 'Brain').label }; }),
    state: () => A.towns().map(v => `${A.n(v)} (${v.race ?? 'gente'}) ${A.folk(v).length} hab.: ` + A.towns().filter(u => u !== v).map(u => { const r = v.relations?.[u.id ?? 0]; return `${A.n(u)} ${r ? `${r.state}${r.met ? '' : ' (sin conocerse)'} ${r.opinion.toFixed(2)} trueques ${r.trades ?? 0}` : '-'}`; }).join(' · ')) };
  return at;
}, [razas, cuantos, lleno]);
if (process.env.CONOCIDOS) { console.log('se conocen:', await pag.evaluate(async seed => {
  for (let i = 0; i < 40 && A.towns().length < 2; i++) A.run(50); let h = seed; const r = () => ((h = (h * 48271) % 2147483647) / 2147483647), L = A.towns(), t = __sb.clock.tick, out = []; for (let i = 0; i < 9; i++) r();
  L.forEach((a, i) => L.slice(i + 1).forEach(b => { const op = +(-0.35 + 0.9 * r()).toFixed(2), n = 1 + Math.floor(r() * 3); for (const [v, u] of [[a, b], [b, a]]) (v.relations ??= {})[u.id ?? 0] = { opinion: op, state: 'neutral', since: t, met: t - 3 * 3600, trades: op < 0 ? 0 : n, ...(op < -0.1 && { taken: { wood: 2 + n } }) }; out.push(`${A.n(a)}-${A.n(b)} ${op}`); })); return out.join(' · ');
}, semilla)); }
console.log('dónde:', JSON.stringify(puestos));
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(900); await pag.screenshot({ path: path.join(salida, n + '.png') }); };
const vio = {}; const leidos = new Set();
for (let k = 0; k < dias * 72; k++) {
  await pag.evaluate(() => A.run(50));
  for (const E of await pag.evaluate(() => A.envoys())) { const q = E.phase === 'talk' && E.talk != null ? 'habla' : E.phase === 'go' ? 'va' : null; if (q && (vio[q + E.what] = (vio[q + E.what] ?? 0) + 1) === 1) await foto(`${q}-${E.what}`, E.x, E.y, 6); }
  if (k % (process.env.DETALLE ? 9 : 36) === 0) console.log(`--- día ${await pag.evaluate(() => `${__sb.clock.day} ${__sb.clock.hour.toFixed(1)}`)}\n` + (await pag.evaluate(() => A.state())).join('\n') + (process.env.DETALLE ? '\n  ' + (await pag.evaluate(() => A.towns().map(v => `${A.n(v)} guía ${v.head ?? v.leader ?? '-'} ${JSON.stringify(v.views ?? {})} ` + A.envoys().filter(E => (A.w.get(E.e, 'Home').village ?? 0) === (v.id ?? 0)).map(E => `${E.what}/${E.phase} ${E.x | 0},${E.y | 0} «${E.label}»`).join(' ')))).join('\n  ') : ''));
  for (const l of await pag.evaluate(() => A.towns().flatMap(v => (v.log ?? []).map(l => `${l.day}: ${l.text}`)))) if (!leidos.has(l)) { leidos.add(l); if (/alia|guerra|marcha|enviad|conoc|comerci|cambió|salió para|guerra|paz|promet|talando|hambre|recado|mala gana|disculpa|volvió|dejó|murió|humo|atac|rindi/.test(l)) console.log('   ', l); }
}
console.log('ganas de guerra (declara arriba de 0,62) y cómo se ven:', await pag.evaluate(() => A.towns().map(v => `${A.n(v)} ` + A.towns().filter(u => u !== v).map(u => { const r = v.relations?.[u.id ?? 0] ?? {}; return `${A.n(u)} ${r.state} op ${r.opinion?.toFixed(2)} furia ${r.fury ?? '-'} ve ${v.views?.[u.id ?? 0] ?? '-'} pidió ${r.lastAsk ?? '-'}`; }).join(' · ')).join('\n')));
const c = puestos[0]; await foto('final', c[0], c[1], 2);
await pag.evaluate(() => document.querySelector('[data-realm]')?.click()); for (const r of (await pag.evaluate(() => A.towns().map(v => v.id ?? 0)))) { await pag.evaluate(r => { const b = document.createElement('button'); b.dataset.realm = r; document.querySelector('#panel, .panel, main, body').append(b); b.click(); b.remove(); }, r); await pag.waitForTimeout(250); await pag.evaluate(() => document.querySelectorAll('[data-sec]').forEach(b => b.getAttribute('aria-expanded') === 'false' && b.click())); await pag.waitForTimeout(250); await pag.screenshot({ path: path.join(salida, `reino-${r}.png`) }); }
const g = await pag.evaluate(() => { const q = () => JSON.stringify([A.state(), A.envoys().map(E => [E.e, E.what, E.phase])]), x = q(); __sb.load(__sb.snapshot()); const y = q(); if (x !== y) console.log(x, y); A.run(300); return x === y; }); ver(g, 'guardar y abrir conserva tratos y enviados');
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
