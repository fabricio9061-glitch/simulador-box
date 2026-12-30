// Prueba que los enviados crucen el mar: node herramientas/razas-barco.mjs [recado] [raza1] [raza2] [carpeta] [semilla]
// Abre un canal de lado a lado de la isla, pone un pueblo en cada orilla (persona, orc, dwarf, elf, alien), los deja terminar su primera obra y espera.
// Que se arme el bote, el cruce, la charla y la vuelta salen solos. En medio del mar guarda y abre la partida. Saca una captura de cada paso.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, que = A[2] ?? 'greet', ra = A[3] ?? 'orc', rb = A[4] ?? 'dwarf', salida = A[5] ?? '/tmp/barco', semilla = A[6] ?? '2026';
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
await p.evaluate(([ra, rb, x, y]) => {
  const S = __sb, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  [[ra, x], [rb, x + 38]].forEach(([r, X]) => { for (let i = 0; i < 7; i++) S.summon(X + i % 3, y + (i / 3 | 0), r === 'persona' ? null : r); });
  const PLENTY = { human: { bread: 60, wood: 50, iron: 20, hide: 20 }, dwarf: { stone: 60, wood: 30, iron: 30, coal: 25, gold: 14, shroom: 60 }, elf: { walnut: 60, apple: 30, chamomile: 20, mint: 20 }, orc: { dmeat: 80, hide: 40, wood: 40, bones: 30, spear: 9 }, alien: { glow: 80 } };
  window.A = { w, poor: null, towns: () => [S.village, ...(S.village.rivals ?? [])], n: v => v.faction?.name ?? 'Valdoro', hungry: () => { for (const e of w.query('Person', 'Needs')) { const n = w.get(e, 'Needs'); n.hunger = Math.max(n.hunger, 0.7); if (n.thirst != null) n.thirst = Math.max(n.thirst, 0.7); } },
    run(k) { for (let i = 0; i < k; i += 50) { A.hungry(); for (const v of A.towns()) { const I = w.get(v.storage, 'Inventory'); if (I && v !== A.poor) for (const [k, q] of Object.entries(PLENTY[v.race ?? 'human'])) I.items[k] = Math.max(I.items[k] ?? 0, q); } S.simulate(50); } },
    envoy: () => A.towns().flatMap(v => { const E = v.envoy, T = E && w.get(E.who, 'Brain')?.envoy; if (!T) return []; const q = w.get(E.who, 'Position'); return [{ e: E.who, what: T.what, phase: T.phase, act: w.get(E.who, 'Brain').job?.act ?? null, sea: !!T.sea, yes: T.yes, x: q.x, y: q.y, talk: w.get(E.who, 'Brain').job?.talk ?? null, label: w.get(E.who, 'Brain').label, from: A.n(v) }]; }) };
}, [ra, rb, ...lugar]);
const foto = async (n, x, y, z = 6) => { await p.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await p.waitForTimeout(700); await p.screenshot({ path: path.join(salida, n + '.png') }); };
for (let i = 0; i < 80; i++) { await p.evaluate(() => A.run(50)); if (await p.evaluate(() => A.towns().every(v => { const k = A.w.get(v.storage, 'Structure').kind; return k !== 'stash' || !(v.race || k === 'stash') || (v.race && !A.w.get(v.storage, 'Structure').rise && A.w.get(v.storage, 'Structure').name !== 'Lugar de reunión'); }))) break; }
console.log('pueblos:', await p.evaluate(() => A.towns().map(v => `${A.n(v)} (${v.race ?? 'gente'}) ${A.w.get(v.storage, 'Structure').name}`).join(' · ')), await p.evaluate(() => `día ${__sb.clock.day} ${__sb.clock.hour.toFixed(1)}`));
await p.evaluate(([que]) => {                                               // la situación. Y el reloj, justo antes de que quien guía lo piense
  const C = __sb.clock, h = C.tick % 3600; C.tick += (h < 1300 ? 1300 : h < 2050 ? 2050 : 4900) - h;
  const [a, b] = A.towns(), id = v => v.id ?? 0, set = (v, u, o) => Object.assign((v.relations ??= {})[id(u)] ??= { opinion: 0, state: 'neutral', since: 0 }, o), t = __sb.clock.tick;
  const op = { greet: 0, ally: 0.75, no: 0.3, aid: 0.6, plead: 0.1, mend: -0.35 }[que], met = que === 'greet' ? {} : { met: t }, st = que === 'aid' ? { state: 'ally' } : {};
  set(a, b, { opinion: op, ...met, ...st, trades: que === 'ally' ? 3 : 0 }); set(b, a, { opinion: op, ...met, ...st, trades: que === 'ally' ? 3 : 0 });
  if (que === 'no') { b.relations[id(a)].taken = { iron: 6, wood: 5 }; a.relations[id(b)].trades = 5; }
  if (que === 'aid') { A.poor = b; const I = A.w.get(b.storage, 'Inventory'); for (const k in I.items) I.items[k] = 0; (a.market ??= {})[id(b)] = { at: t, p: 7, items: {} }; }
  if (que === 'plead') { const g = __sb.grid, [cx, cy] = b.center; let n = 0; for (let y = cy - 14; y <= cy + 14 && n < 24; y++) for (let x = cx - 14; x <= cx + 14 && n < 24; x++) { const i = y * g.w + x; if (g.inside(x, y) && g.tree[i]) { g.tree[i] = 0; g.treeCutUntil[i] = t + 30 * 3600; n++; } } console.log('tocones', n); }
}, [que]);
p.on('console', m => /tocones/.test(m.text()) && console.log(m.text()));
let visto = '', cruzo = false, guardo = false; const pasos = new Set();
for (let i = 0; i < 500; i++) {
  await p.evaluate(() => A.run(25)); const E = (await p.evaluate(() => A.envoy()))[0]; if (!E) { if (cruzo) break; continue; }
  const k = `${E.from} ${E.what} ${E.phase} ${E.act ?? ''} ${E.talk != null ? 'habla' : ''}`; if (visto === k) { if (process.env.DETALLE && i % 8 === 0) console.log('   ', E.x.toFixed(1), E.y.toFixed(1), E.label); continue; } visto = k;
  console.log(`  ${await p.evaluate(() => `${__sb.clock.day}d ${__sb.clock.hour.toFixed(1)}h`)} ${k} «${E.label}»`); const n = `${E.phase}${E.act ? '-' + E.act : ''}`;
  if (!pasos.has(n)) { pasos.add(n); if (E.phase === 'sail') await p.evaluate(() => A.run(100)); const q = (await p.evaluate(() => A.envoy()))[0] ?? E; await foto(`${que}-${ra}-${rb}-${pasos.size}-${n}`, q.x, q.y, 7); }
  if (E.phase === 'sail' && !guardo) { guardo = true; const ok = await p.evaluate(() => { const q = () => JSON.stringify(A.envoy().map(E => ({ ...E, label: 0, act: 0 }))), a = q(); __sb.load(__sb.snapshot()); return [a === q(), a, q()]; }); if (!ok[0]) console.log('   distinto al abrir', ok); }
  if (E.phase === 'sailback') cruzo = true;
}
console.log(await p.evaluate(() => A.towns().map(v => `${A.n(v)}: ${JSON.stringify(v.relations)}\n   ` + (v.log ?? []).slice(-9).map(l => l.text).join('\n   ')).join('\n')));
console.log('botes:', await p.evaluate(() => [...A.w.query('Boat')].map(b => { const t = A.w.get(b, 'Boat'), q = A.w.get(b, 'Position'); return `${t.hull ?? t.kind} ${t.built} ${t.ashore ? 'en tierra' : 'en el agua'} at ${t.at} out ${t.out} (${q.x},${q.y})`; }).join(' | ')));
{ const b = await p.evaluate(() => { const b = [...A.w.query('Boat')][0]; if (b == null) return null; __sb.select(b); const q = A.w.get(b, 'Position'); return [q.x, q.y]; }); if (b) await foto(`${que}-${ra}-${rb}-ficha`, ...b, 7); }
if (!cruzo) malo.push('nadie cruzó y volvió');
await nav.close(); srv.close(); console.log(malo.length ? `MAL ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'Todo bien'); process.exit(malo.length ? 1 : 0);
