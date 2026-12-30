// Prueba una guerra con mar de por medio: node herramientas/razas-mar.mjs [raza1] [raza2] [carpeta] [semilla] (persona, orc, dwarf, elf, alien)
// Abre un canal, pone un pueblo en cada orilla, deja que terminen su primera obra y raza1 le declara la guerra a raza2 con el botón de la ficha de los reinos.
// Que armen los botes, crucen, peleen y vuelvan sale de ellos. En medio del mar guarda y abre la partida. GENTE=10 PASOS=700 PAZ=1 (firma la paz en el mar)
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, ra = A[2] ?? 'orc', rb = A[3] ?? 'dwarf', salida = A[4] ?? '/tmp/mar', semilla = A[5] ?? '2026', gente = +(process.env.GENTE ?? 10);
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' }), malo = [];
p.on('pageerror', e => malo.push(e.stack ?? String(e))); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.click('[data-go=new]', { timeout: 60000 }); await p.fill('#mseed', semilla); await p.click('[data-val=empty]'); await p.click('[data-go=create]');
await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
const lugar = await p.evaluate(() => {
  const S = __sb, g = S.grid, m = S.map, W = g.w, H = g.h; S.clock.speed = 0; let best = null, bs = -1;
  const lib = (x, y) => { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [2, 3, 4].includes(m.bio[(y + b) * W + x + a]) && !g.tree[(y + b) * W + x + a]) n++; return n; };
  for (let y = 12; y < H - 12; y += 3) for (let x = 12; x < W - 50; x += 3) { const n = Math.min(lib(x, y), lib(x + 38, y)); if (n > bs) { bs = n; best = [x, y]; } }
  const cx = best[0] + 19; for (let y = 0; y < H; y += 3) for (let k = 0; k < 60 && [...Array(13)].some((_, a) => m.elev[y * W + cx - 6 + a] > S.params.sea - 0.06); k++) S.paint(cx, y, 9, 'lower');
  return best;
});
await p.waitForTimeout(1500);
await p.evaluate(([ra, rb, x, y, gente]) => {
  const S = __sb, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  [[ra, x], [rb, x + 38]].forEach(([r, X]) => { for (let i = 0; i < gente; i++) S.summon(X + i % 3, y + (i / 3 | 0), r === 'persona' ? null : r); });
  const PLENTY = { human: { bread: 60, wood: 50, iron: 20, hide: 20 }, dwarf: { stone: 60, wood: 30, iron: 30, coal: 25, gold: 14, shroom: 60 }, elf: { walnut: 60, apple: 30, chamomile: 20, mint: 20 }, orc: { dmeat: 80, hide: 40, wood: 40, bones: 30, spear: 9 }, alien: { glow: 80 } };
  window.A = { w, towns: () => [S.village, ...(S.village.rivals ?? [])], n: v => v.faction?.name ?? 'Valdoro',
    run(k) { for (let i = 0; i < k; i += 25) { for (const e of w.query('Person', 'Needs')) { const n = w.get(e, 'Needs'); n.hunger = Math.max(n.hunger, 0.7); if (n.thirst != null) n.thirst = Math.max(n.thirst, 0.7); } for (const v of A.towns()) { const I = w.get(v.storage, 'Inventory'); if (I) for (const [k, q] of Object.entries(PLENTY[v.race ?? 'human'])) I.items[k] = Math.max(I.items[k] ?? 0, q); } S.simulate(25); } },
    war: () => [...w.query('Person', 'Brain', 'Position', 'Home')].filter(e => w.get(e, 'Brain').march || w.get(e, 'Brain').canoe != null || ['Repel', 'Flash', 'Defend'].includes(w.get(e, 'Brain').job?.type)).map(e => { const b = w.get(e, 'Brain'), q = w.get(e, 'Position'), h = w.get(e, 'Health'); return { e, v: A.n(A.towns().find(v => (v.id ?? 0) === (w.get(e, 'Home').village ?? 0))), j: b.job?.type, ph: b.march?.phase, ship: b.march?.ship ?? null, canoe: b.canoe ?? null, act: b.job?.act ?? null, hp: Math.round(h.hp / h.max * 100), x: q.x, y: q.y, label: b.label }; }) };
}, [ra, rb, ...lugar, gente]);
const foto = async (n, x, y, z = 6) => { await p.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await p.waitForTimeout(700); await p.screenshot({ path: path.join(salida, n + '.png') }); };
for (let i = 0; i < 80; i++) { await p.evaluate(() => A.run(50)); if (await p.evaluate(() => A.towns().length > 1 && A.towns().every(v => { const s = A.w.get(v.storage, 'Structure'); return s.kind !== 'stash' || (v.race && !s.rise && s.name !== 'Lugar de reunión'); }))) break; }
if (ra === 'persona' || rb === 'persona') await p.evaluate(() => { for (const v of A.towns().filter(v => !v.race)) { let n = 0; for (const e of A.w.query('Person', 'Home')) if ((A.w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && n < 3 && !A.w.has(e, 'Soldier') && !A.w.has(e, 'Leader')) { A.w.add(e, 'Soldier', { xp: 40, weapon: 'espada', kills: 0 }); n++; } } });
await p.evaluate(() => { const C = __sb.clock, h = C.tick % 3600, H = 1100; C.tick += (h < H ? H : 3600 + H) - h; });
console.log('pueblos:', await p.evaluate(() => A.towns().map(v => `${A.n(v)} (${v.race ?? 'gente'})`).join(' · ')), await p.evaluate(() => `día ${__sb.clock.day} ${__sb.clock.hour.toFixed(1)}`));
// Como quien juega: Civilizaciones, Reinos, el reino, y el botón.
const boton = async que => { await p.evaluate(() => { __sb.select?.(null); }); await p.keyboard.press('r'); await p.waitForTimeout(400); const sec = p.locator('#panel [data-sec^="reino"], #panel details').first(); if (await sec.count()) await sec.click().catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: path.join(salida, `ficha-${que}.png`) }); const b = p.locator(`#panel [data-dip^="${que}:"]`).first(); if (!await b.count()) { malo.push('no está el botón ' + que); return; } await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(500); await p.screenshot({ path: path.join(salida, `ficha-${que}-2.png`) }); console.log('aviso:', await p.evaluate(() => document.querySelector('.toast, #toast')?.textContent)); };
await boton('war'); await p.keyboard.press('r');
let ultima = '', muertes = '{}', guardo = false, volvio = false; const fotos = new Set(), visto = new Set();
for (let i = 0; i < +(process.env.PASOS ?? 700); i++) {
  await p.evaluate(() => A.run(25)); const L = await p.evaluate(() => A.war()), hora = await p.evaluate(() => `${__sb.clock.day}d ${__sb.clock.hour.toFixed(1)}h`);
  const D = await p.evaluate(() => JSON.stringify(__sb.stats?.deathsOf?.human ?? __sb.stats?.deaths ?? {})); if (D !== muertes) { console.log('  muertes', D, 'a bordo:', L.filter(q => q.canoe != null).length); muertes = D; }
  const S = {}; for (const q of L) { const k = `${q.v} ${q.ph ?? q.j}${q.act === 'fight' ? ' PELEA' : ''}`; S[k] = (S[k] ?? 0) + 1; visto.add(q.ph ?? q.j); if (q.canoe != null && (!q.ph || q.canoe !== q.ship)) malo.push(`${hora}: a bordo sin marcha: ${JSON.stringify(q)}`); }
  const linea = Object.entries(S).map(([k, n]) => `${n} ${k}`).join(' · '); if (linea !== ultima && linea) { console.log(`  ${hora} ${linea} | salud ${L.map(q => q.hp).join(',')}`); ultima = linea; }
  const barcos = await p.evaluate(() => [...A.w.query('Boat')].map(b => ({ b, ...A.w.get(b, 'Position'), sea: !A.w.get(b, 'Boat').ashore, war: A.w.get(b, 'Boat').war }))); for (const a of barcos) for (const c of barcos) if (a.b < c.b && Math.abs(a.x - c.x) < 1.6 && Math.abs(a.y - c.y) < 0.6) malo.push(`${hora}: dos botes encimados ${a.x.toFixed(1)},${a.y.toFixed(1)}`);
  const F = [['arma', q => q.ph === 'build' && q.act], ['espera', q => q.ph === 'muster' && q.act], ['empuja', q => q.ph === 'dock' && q.act], ['rema', q => q.ph === 'sail' && q.canoe], ['baja', q => q.ph === 'go'], ['pelea', q => q.act === 'fight'], ['saquea', q => q.ph === 'loot' && q.act], ['vuelve', q => q.ph === 'sailback' && q.canoe], ['llega', q => q.ph === 'back']];
  for (const [k, f] of F) { const q = !fotos.has(k) && L.find(f); if (!q) continue; if (k === 'rema') await p.evaluate(() => A.run(150)); fotos.add(k); const z = k === 'rema' ? (await p.evaluate(() => A.war())).find(o => o.e === q.e) ?? q : q; await foto(`${ra}-${rb}-${fotos.size}-${k}`, z.x, z.y, 7);
    if (k === 'rema' && !guardo) { guardo = true; const r = await p.evaluate(() => { const q = () => JSON.stringify(A.war().map(o => ({ ...o, label: 0, act: 0, j: 0 }))), a = q(); __sb.load(__sb.snapshot()); return [a === q(), a, q()]; }); if (!r[0]) malo.push('distinto al abrir: ' + r[1] + ' / ' + r[2]); if (process.env.PAZ) { await boton('peace'); await p.keyboard.press('r'); } } }
  if (visto.has('sailback') && !L.some(q => q.ph)) { volvio = true; if (i > 100) break; }
}
console.log(await p.evaluate(() => A.towns().map(v => `${A.n(v)}: ${JSON.stringify(v.relations)} banda ${JSON.stringify(v.band ?? null)}\n   ` + (v.log ?? []).slice(-14).map(l => l.text).join('\n   ')).join('\n')));
console.log('botes:', await p.evaluate(() => [...A.w.query('Boat')].map(b => { const t = A.w.get(b, 'Boat'), q = A.w.get(b, 'Position'); return `${t.war ? 'guerra ' : ''}${t.hull ?? t.kind} ${t.built} ${t.ashore ? 'en tierra' : 'en el agua'} at ${t.at} (${q.x},${q.y})`; }).join(' | ')));
{ const b = await p.evaluate(() => { const b = [...A.w.query('Boat')].find(b => A.w.get(b, 'Boat').war); if (b == null) return null; __sb.select(b); const q = A.w.get(b, 'Position'); return [q.x, q.y]; }); if (b) await foto(`${ra}-${rb}-ficha-bote`, ...b, 7); }
if (!volvio) malo.push('no volvieron'); await nav.close(); srv.close(); console.log(malo.length ? `MAL (${malo.length}) ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'Todo bien'); process.exit(malo.length ? 1 : 0);
