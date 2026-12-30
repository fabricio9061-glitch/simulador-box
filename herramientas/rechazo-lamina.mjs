// Lámina para mirar el dibujo del rechazo al Mutágeno: node herramientas/rechazo-lamina.mjs [semilla] [carpeta]. Pone varias especies en fila: retorciéndose, con ojos y con bultos.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/rechazo', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(() => {
  const S = __sb; S.clock.speed = 0; for (let i = 0; i < 4000 && Math.abs(S.clock.hour - 10) > 0.1; i++) S.simulate(1);
  const w = window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  window.at = o => o.e != null ? W.get(o.e, 'Position') : o.c; window.br = o => o.e != null ? W.get(o.e, 'Brain') : o.c;
  window.st = o => { const b = br(o); return { sp: o.e != null ? W.get(o.e, 'Species')?.id : o.c.k, p: o.e != null && W.has(o.e, 'Person'), z: !!b.mad?.z, zv: !!b.zv, imm: !!b.zimm, luck: b.luck ?? 0, mut: !!b.mutant, dir: b.morph?.dir ?? 0, max: o.e != null ? Math.round(W.get(o.e, 'Health').max) : 0 }; };
  const kin = (id, n) => [...w.query('Species', 'Health')].filter(e => w.get(e, 'Species').id === id && !w.has(e, 'Carcass') && !w.has(e, 'Pregnancy') && w.get(e, 'Age').ticks > 40 * 3600).slice(0, n).map(e => ({ e }));
  const libres = ks => ks.map(k => S.grid.critters.find(c => c.k === k && !c.gone && !c.away && !c.young && !c.aloft)).filter(Boolean).map(c => ({ c }));
  window.O = {}; const put = (q, o) => { if (o) O[q] = o; }; let n = 0;
  for (const id of ['deer', 'cow', 'bear', 'wolf', 'lion', 'elephant', 'snake', 'cobra', 'rabbit', 'chicken', 'sheep', 'monkey', 'bear', 'gorilla']) put(id, kin(id, 1)[0]);
  for (const o of libres(['crab', 'hedgehog', 'tortoise', 'frog', 'duck', 'jaguar', 'shark', 'pfish', 'octopus', 'whale', 'owl', 'caiman', 'eagle'])) put(o.c.k, o);
  for (const k of ['ant', 'beetle', 'butterfly', 'scorpion', 'cricket', 'spider']) { const b = S.grid.bugs.find(b => b.k === k && !b.gone); if (b) O[k] = { b, c: b }; }
  put('g', kin('gorilla', 1)[0]);
});
const sim = n => pag.evaluate(n => __sb.simulate(n), n), st = q => pag.evaluate(q => st(O[q]), q);
const mirar = async (q, z = 5, dy = -1) => { await pag.evaluate(([q, z, dy]) => { const p = at(O[q]), s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y + dy) * 6 * z; }, [q, z, dy]); await pag.waitForTimeout(600); };
const foto = async (n, q, z, dy) => { await mirar(q, z, dy); await pag.screenshot({ path: `${salida}/${n}.png` }); };
// Elige el poder en la barra y toca a quien se pide, como quien juega. Devuelve lo que dijo el juego.
const usar = async (id, q) => {
  if (!await pag.evaluate(id => !!document.querySelector(`.tile[data-t="${id}"]`), id)) await pag.evaluate(() => document.querySelector('.dk[data-c="god"]').click());
  await pag.waitForTimeout(200); await pag.evaluate(id => { const t = document.querySelector(`.tile[data-t="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id);
  await mirar(q, 5, 0); const b = await pag.locator('.stage').boundingBox();
  await pag.mouse.click(b.x + b.width / 2, b.y + b.height / 2 - 6); await pag.waitForTimeout(250); return pag.evaluate(() => document.getElementById('toast').textContent ?? '');
};

const dato = q => pag.evaluate(q => { const o = O[q], b = br(o), e = o.e, v = W.get(e ?? o.c.e, 'Vital'); return { sp: q, tox: b.tox ? { sev: +b.tox.sev.toFixed(2), won: b.tox.won, fit: b.tox.fit } : null, warp: b.warp ?? null, ill: v?.ill?.k ?? null, sick: e != null ? W.get(e, 'Sick')?.kind ?? null : null, hp: e != null ? +(W.get(e, 'Health')?.hp / W.get(e, 'Health')?.max).toFixed(2) : +(o.c.vh ?? 1).toFixed(2), job: e != null ? b.job?.type : o.c.s, muerto: e != null ? W.has(e, 'Carcass') || !W.has(e, 'Health') : !!o.c.gone || !!o.c.dead }; }, q);
await pag.evaluate(() => { let b = null; const S = __sb; for (let y = 20; y < S.grid.h - 20 && !b; y += 5) for (let x = 20; x < S.grid.w - 20 && !b; x += 5) { let k = 0; for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) k += S.grid.inside(x + i, y + j) && S.grid.passable(x + i, y + j) && !S.grid.tree[(y + j) * S.grid.w + x + i]; if (k > 78) b = [x, y]; } const n0 = new Set(W.query('Person')); for (let i = 0; i < 4; i++) S.summon(b[0] - 3 + i * 2, b[1]); const P = [...W.query('Person')].filter(e => !n0.has(e)); ['p1', 'p2', 'p3', 'p4'].forEach((q, i) => { O[q] = { e: P[i] }; }); S.simulate(5); });
const todos = await pag.evaluate(() => Object.keys(O)); console.log('hay:', todos.join(' '));

const C = await pag.evaluate(() => { const S = __sb, g = S.grid; let best = null, bk = 0; for (let y = 15; y < g.h - 15; y += 3) for (let x = 15; x < g.w - 15; x += 3) { let k = 0; for (let j = -6; j < 7; j++) for (let i = -9; i < 10; i++) { const a = (y + j) * g.w + x + i; k += g.inside(x + i, y + j) && g.passable(x + i, y + j) && !g.tree[a] && !(g.bush?.[a]) && !(g.snow?.[a]); } const temp = g.map?.temp?.[y * g.w + x] ?? 1; if (k > bk && temp > 0.3) { bk = k; best = [x, y]; } } return [best, bk]; }); console.log(JSON.stringify(C));
const fase = async (nom, tox, warp) => { await pag.evaluate(([C, tox, warp]) => { const L = Object.keys(O).filter(q => !['shark', 'pfish', 'octopus', 'whale', 'duck', 'ant', 'g', 'p4', 'eagle','butterfly'].includes(q)); window.L9 = L; L.forEach((q, i) => { const o = O[q], b = br(o), p = at(o), x = C[0] - 8 + (i % 7) * 2.7, y = C[1] - 5 + Math.floor(i / 7) * 2.9; if (o.c) { b.s = 'sit'; b.z = 0; b.swim = false; b.rx = null; } else { b.asleep = b.resting = false; b.perched = null; const m = W.get(o.e, 'Mover'); m.path = []; m.swim = false; b.job = { type: 'Throes' }; } p.x = x; p.y = y; p.face = 1; p.dir = 'side'; const T = __sb.clock.tick; b.tox = tox ? { at: T, end: T + 9999, sev: tox, won: null, cared: 0, fit: T - 30, len: 130, next: T + 999 } : undefined; b.warp = warp ? { n: 1, at: T, ...warp } : undefined; }); const s = document.querySelector('.stage'), c = __sb.cam; c.z = 6; c.x = s.clientWidth / 2 - C[0] * 36; c.y = s.clientHeight / 2 - C[1] * 36; }, [C[0], tox, warp]); for (let i = 0; i < 3; i++) { await pag.waitForTimeout(i ? 230 : 700); await pag.screenshot({ path: `${salida}/z-${nom}-${i}.png` }); } };
await pag.evaluate(() => { const s = document.createElement('style'); s.textContent = '.dock,#panel,#info,.dk{visibility:hidden!important}'; document.head.append(s); });
await fase('espasmo', 0.9, null); await fase('nada', 0, null); await fase('ojos', 0, { eyes: 1 }); await fase('bultos', 0, { lumps: 1 });
await pag.evaluate(() => { window.N = 1; }); console.log(malo.slice(0, 5)); await nav.close(); srv.close(); process.exit(0);
