// ¿Cruzan caminando el agua bajita? (world/ford.js, v866): node herramientas/vadear.mjs [semilla] [días] [carpeta]
// Arma una isleta rodeada por un canal bajito de 4 casillas. Primero manda a uno de cada especie (y a cada raza) a la otra orilla; después deja a todos sueltos en la isleta y cuenta quién cruza por su cuenta.
// PARTES=uno,sueltos · SOLO=cow,lion · HONDO=1: el canal es hondo, y nadie tiene que cruzarlo a pie.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const E = process.env, RAIZ = E.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 0.5), salida = process.argv[4] ?? '/tmp/vadear', partes = (E.PARTES ?? 'uno,sueltos').split(','), { chromium } = createRequire(import.meta.url)('playwright'), malo = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const d = await readFile(path.join(RAIZ, p)); r.writeHead(200, { 'content-type': T[path.extname(p)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true }); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: +(E.DPR ?? 1), locale: 'es' }); pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
const centro = await pag.evaluate(hondo => {
  const S = window.S = __sb, g = S.grid, m = g.map, W = g.w, H = g.h; S.clock.speed = 0; window.w = S.world;
  let at, bd = 1e9; for (let y = 16; y < H - 16; y += 2) for (let x = 20; x < W - 20; x += 2) { let bad = Math.hypot(x - W / 2, y - H / 2) * 0.1; for (let b = -12; b <= 12; b += 2) for (let a = -15; a <= 15; a += 2) { const i = (y + b) * W + x + a; if (!g.terrainPassable(x + a, y + b)) bad += 1; if (g.rocky?.[i] || m.elev[i] > S.params.sea + 0.25) bad += 4; if (m.painted?.[i]) bad += 9; } if (bad < bd) { bd = bad; at = [x, y]; } }
  if (!at) return null; const [cx, cy] = at;
  for (let b = -12; b <= 12; b++) for (let a = -15; a <= 15; a++) { const d = Math.max(Math.abs(a) - 6, Math.abs(b) - 4), i = (cy + b) * W + cx + a; if (d > 0 && d <= 4) m.elev[i] = S.params.sea - (hondo ? 0.19 : 0.02); else m.elev[i] = Math.max(m.elev[i], S.params.sea + 0.06); }
  S.paint(3, 3, 1, 'lower'); return at;
}, !!E.HONDO);
if (!centro) { console.log('no hay lugar en esta isla'); process.exit(1); }
await pag.waitForTimeout(1500);
const foto = async (n, z = 3) => { await pag.evaluate(([[cx, cy], z]) => { const s = document.querySelector('.stage'), c = S.cam; c.z = z; c.x = s.clientWidth / 2 - cx * 6 * z; c.y = s.clientHeight / 2 - cy * 6 * z; }, [centro, z]); await pag.waitForTimeout(700); await pag.screenshot({ path: `${salida}/${n}.png` }); };
const limpio = o => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(' · ');
if (partes.includes('uno')) {
  const r = await pag.evaluate(async ([[cx, cy], solo]) => {
    const g = S.grid, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; void V;
    const { findPath } = await import('/src/ai/pathfinding.js'), { asWalker, asAnyone } = await import('/src/world/height.js');
    for (const r of [undefined, 'dwarf', 'orc', 'elf', 'alien', 'neander']) try { S.summon(cx, cy, r); } catch { /* esa no */ } { const { spawnAnimal } = await import('/src/entities/spawn.js'); spawnAnimal(w, Object.assign(() => Math.random(), { gauss: () => 0 }), 'unicorn', cx, cy, { sex: 'M', ageFrac: 0.35 }); } S.simulate(2);
    const manda = e => { const p = w.get(e, 'Position'), m = w.get(e, 'Mover'); w.get(e, 'Brain').asleep = false; asWalker(w, e); m.path = findPath(g, Math.floor(p.x), Math.floor(p.y), cx - 12, cy, { gates: true, maxNodes: 4000 }) ?? []; asAnyone(); return m.path.length > 0; };
    const una = new Map(); for (const e of w.query('Species', 'Mover', 'Position', 'Brain', 'Health')) { if (w.has(e, 'Carcass')) continue; const id = w.get(e, 'Species').id, r = w.get(e, 'Person')?.race, k = r ?? id; if (!una.has(k)) una.set(k, e); }
    window.una = una; if (solo) for (const k of [...una.keys()]) if (!solo.includes(k)) una.delete(k); const out = {}, dentro = new Map();
    for (const [k, e] of una) { const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), b = w.get(e, 'Brain'); p.x = cx + 0.5; p.y = cy + 0.5; m.path.length = 0; m.swim = 0; b.job = null; b.inDen = b.inside = b.asleep = b.resting = false; b.nextThink = 1e9; out[k] = manda(e) ? 'sale' : 'sin camino'; }
    for (let t = 0; t < 2500; t++) { S.simulate(1); for (const [k, e] of una) { if (!w.has(e, 'Position') || out[k] !== 'sale') continue; const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), b = w.get(e, 'Brain'); b.nextThink = 1e9; b.job = null; if (!m.path.length && p.x > cx - 10.5) manda(e); if (m.swim) { out[k] = 'NADA'; continue; } if (m.ford) dentro.set(k, (dentro.get(k) ?? 0) + 1); if (p.x < cx - 10.5) out[k] = `cruzó en ${t} (${dentro.get(k) ?? 0} en el agua)`; } }
    for (const [k, e] of una) if (out[k] === 'sale') { const p = w.has(e, 'Position') && w.get(e, 'Position'), m = p && w.get(e, 'Mover'); out[k] = p ? `NO LLEGA: a ${(cx - p.x).toFixed(1)} de ${10.5}, le faltan ${m.path.length} casillas${w.has(e, 'Carcass') ? ', murió' : ''}` : 'murió'; }
    for (const [, e] of una) if (w.has(e, 'Brain')) w.get(e, 'Brain').nextThink = 0; return out;
  }, [centro, E.SOLO?.split(',') ?? null]); console.log('de a uno:', limpio(r)); for (const [k, v] of Object.entries(r)) if (k !== 'otter' && !/^cruzó/.test(v) !== !!E.HONDO) malo.push(`${k}: ${v}`);
}
if (partes.includes('sueltos')) {
  await pag.evaluate(([cx, cy]) => {
    const g = S.grid; window.VA = new Map(); const n = {};
    const put = (o, k) => { if ((n[k] = (n[k] ?? 0) + 1) > 3) return false; o.x = cx + 0.5 + (Math.random() - 0.5) * 9; o.y = cy + 0.5 + (Math.random() - 0.5) * 6; return true; };
    for (const e of w.query('Species', 'Mover', 'Position', 'Brain', 'Health')) { if (w.has(e, 'Carcass')) continue; const k = w.get(e, 'Person')?.race ?? w.get(e, 'Species').id, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); if (!put(w.get(e, 'Position'), k)) continue; m.path.length = 0; m.swim = 0; b.job = null; b.inDen = b.inside = b.asleep = false; b.nextThink = 0; VA.set(e, { k }); }
    for (const c of g.critters) if (['jaguar', 'anteater', 'monkey', 'tortoise', 'squirrel', 'hedgehog', 'scorpion', 'chameleon', 'lizard'].includes(c.k) && !c.gone && !c.young) { if (!put(c, c.k)) continue; c.z = 0; c.tz = 0; c.via = null; c.tx = c.x; c.ty = c.y; c.s = { monkey: 'sit', squirrel: 'sit', hedgehog: 'still', scorpion: 'wait', chameleon: 'still', lizard: 'still' }[c.k] ?? 'walk'; c.on = -1; c.at = -1; c.t = 5; c.deep = 0; c.hx = c.x; c.hy = c.y; VA.set(c, { k: c.k }); }
  }, centro); await foto('isleta');
  for (let q = 0; q < Math.ceil(dias * 8); q++) await pag.evaluate(([cx, cy]) => { for (let t = 0; t < 150; t++) { S.simulate(3); for (const [o, v] of VA) { const big = typeof o === 'number', p = big ? w.get(o, 'Position') : o.gone ? null : o; if (!p || (big && w.has(o, 'Carcass'))) { v.fin ??= 'murió'; if (v.f && !v.out) v.fin = 'MURIÓ EN EL AGUA'; continue; } const f = big ? w.get(o, 'Mover').ford : S.grid.lakeWet[Math.floor(p.y) * S.grid.w + Math.floor(p.x)] && o.ford && !o.swim, n = big ? w.get(o, 'Mover').swim : o.swim; if (f) { v.f = (v.f ?? 0) + 3; if (v.f === 9 && !big) v.pie = 1; } if (n) v.n = (v.n ?? 0) + 3; v.out = !f && !n && (Math.abs(p.x - cx - 0.5) > 9 || Math.abs(p.y - cy - 0.5) > 7); if (v.out) v.cruzo = v.f ? 'a pie' : 'nadando'; } } }, centro);
  await foto('despues'); const r = await pag.evaluate(() => { const out = {}; for (const v of VA.values()) { const o = (out[v.k] ??= { n: 0 }); o.n++; const q = v.cruzo ?? v.fin ?? 'se quedó'; o[q] = (o[q] ?? 0) + 1; if (v.n) o.nadó = (o.nadó ?? 0) + 1; } return out; });
  for (const [k, v] of Object.entries(r)) console.log(' ', k, limpio(v));
}
console.log(malo.length ? `${malo.length} problemas:\n${[...new Set(malo)].join('\n').slice(0, 3000)}` : 'Todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
