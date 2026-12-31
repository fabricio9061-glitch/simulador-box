// ¿Qué tapa la vista, y qué hace el cazador que pierde a la presa? node herramientas/vista.mjs REPO SEMILLA [CARPETA para las capturas] (QUIEN=jaguar para uno solo; HORA=1800 para verlo de día, en pasos)
// En un claro vacío pone un cazador y una presa con algo en el medio: primero dice quién ve a quién, después suelta a un lobo, un león y un jaguar con
// hambre detrás de un ciervo que se mete tras una hilera de árboles y piedras, y anota cada vez que cambia lo que hacen y a cuánto creen que está de donde está.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ = '.', semilla = '2026', FOTOS] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ locale: 'es', viewport: { width: 1000, height: 640 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log(JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, w = S.world, g = S.grid; S.clock.speed = 0; S.simulate(1); const mod = p => import(new URL('src/' + p, location.href).href);
  const { spawnAnimal } = await mod('entities/spawn.js'), { makeRng } = await mod('core/rng.js'), { perceives } = await mod('ai/mind.js'), rng = makeRng(5);
  let best = null; for (let y = 14; y < g.h - 14; y += 2) for (let x = 14; x < g.w - 14; x += 2) { let n = 0; for (let b = -12; b <= 12; b++) for (let a = -12; a <= 12; a++) { const i = (y + b) * g.w + x + a; if (g.passable(x + a, y + b, false) && !(g.height?.near[i])) n++; } if (!best || n > best[0]) best = [n, x, y]; }
  const [, cx, cy] = best, clear = () => { for (let b = -13; b <= 13; b++) for (let a = -13; a <= 13; a++) { const i = (cy + b) * g.w + cx + a; g.tree[i] = 0; g.bush[i] = 0; g.ore[i] = 0; g.herb[i] = 0; } g.treeVersion++; };
  for (const e of [...w.query('Species', 'Position')]) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - cx, p.y - cy) < 30) w.destroy(e); } clear();
  const put = (id, x, y, o) => { const e = spawnAnimal(w, rng, id, cx + x, cy + y, { ageFrac: 0.35, sex: 'M', ...o }); w.get(e, 'Mover').path = []; return e; };
  Object.assign(window, { SC: { cx, cy, put, clear, w, g, mod, rng } });
  const out = {}; for (const [q, o] of [['deer', 'wolf'], ['elephant', 'wolf'], ['wolf', 'deer'], ['wolf', 'rabbit'], ['rabbit', 'wolf'], ['wolf', 'elephant']]) { const A = put(q, -2.5, 0.2), B = put(o, 2.5, 0.2), r = {};
    w.get(A, 'Position').face = 1; w.get(A, 'Mover').hd = 0; for (const [n, f] of [['nada', () => {}], ['mata', i => { g.bush[i] = 1; }], ['piedra', i => { g.ore[i] = 1; }], ['1 árbol', i => { g.tree[i] = 1; }], ['2 árboles', i => { g.tree[i] = 1; g.tree[i + 1] = 1; }]]) { clear(); f(cy * g.w + cx); r[n] = perceives(w, A, B, 5) ; } clear();
    w.destroy(A); w.destroy(B); out[`${q} mira ${o}`] = r; } return out; }), null, 0).replace(/},/g, '},\n'));
for (const id of (process.env.QUIEN ?? 'wolf,lion,jaguar').split(',')) {
  await pag.evaluate(async ([id, hora]) => { const { cx, cy, put, clear, w, g, mod, rng } = SC, tick = __sb.clock.tick; clear();
    for (const e of [...w.query('Species', 'Position')]) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - cx, p.y - cy) < 30) w.destroy(e); }
    for (let b = -5; b <= 5; b++) { const i = (cy + b) * g.w + cx; if (b % 3 === 0) g.ore[i] = 1; else g.tree[i] = g.tree[i + 1] = 1; } g.treeVersion++;
    const D = put('deer', -2, 0), p = w.get(D, 'Position'); SC.D = D; w.get(D, 'Needs').hunger = 1;
    if (id === 'jaguar') { const { newJaguar } = await mod('world/jaguars.js'); const c = newJaguar(rng, cx - 9, cy + 0.6, { sex: 'M', vf: 0.3, ve: 1, hx: cx, hy: cy }); g.critters.push(c); c.prey = { e: D, kind: 'deer' }; c.s = 'stalk'; c.t = 900; SC.H = c; SC.now = () => ({ t: c.prey?.e ?? c.prey?.c, s: c.s, S: c.prey?.S, x: c.x, y: c.y, l: c.s }); }
    else { const H = put(id, -8, 0); w.get(H, 'Needs').hunger = 0.12; w.get(H, 'Brain').nextThink = 0; SC.now = () => { const j = w.get(H, 'Brain').job, q = w.get(H, 'Position'); return { t: j?.target, s: j?.type, S: j?.S, x: q.x, y: q.y, l: j?.label }; }; }
    __sb.clock.tick = Math.floor(tick / 3600) * 3600 + 3600 + hora; SC.log = []; SC.last = ''; SC.t0 = __sb.clock.tick; }, [id, +(process.env.HORA ?? 3100)]);
  const foto = async n => { if (!FOTOS) return; await pag.evaluate(() => { const c = __sb.cam, s = document.querySelector('.stage'); c.z = 6; c.x = s.clientWidth / 2 - (SC.cx + 1) * 6 * c.z; c.y = s.clientHeight / 2 - SC.cy * 6 * c.z; }); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(FOTOS, `vista-${id}-${n}.png`) }); };
  await foto(0); let k = 1; const r = [];
  for (let n = 0; n < 45; n++) { const o = await pag.evaluate(() => { for (let i = 0; i < 10; i++) { __sb.simulate(2); const h = SC.now(), p = (h.t?.k ? h.t : SC.w.get(h.t ?? SC.D, 'Position')) ?? { x: h.x, y: h.y };
    const key = `${h.s}|${h.S?.on}|${h.l}`; if (key !== SC.last) { SC.last = key; return { t: __sb.clock.tick - SC.t0, qué: h.l, laVe: h.S?.on, dist: +Math.hypot(p.x - h.x, p.y - h.y).toFixed(1), error: h.S ? +Math.hypot(p.x - (h.S.on ? p.x : h.S.gx), p.y - (h.S.on ? p.y : h.S.gy)).toFixed(1) : null, presa: h.t == null ? undefined : h.t.k ?? SC.w.get(h.t, 'Species')?.id, muerta: (h.t != null && SC.w.has(h.t, 'Carcass')) || undefined }; } } return null; });
    if (!o) continue; r.push(JSON.stringify(o)); if (o.laVe === false && k < 3) await foto(k++); if (o.muerta) break; }
  console.log(`\n== ${id} detrás de un ciervo\n` + r.join('\n'));
}
if (malo.length) console.log('ERRORES\n' + malo.slice(0, 3).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
