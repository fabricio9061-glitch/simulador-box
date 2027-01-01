// Los sacrificios (src/world/sacrifice.js): node herramientas/sacrificios.mjs [semilla] [días] [carpeta]
// PARTE=dias: pide una vida en tres pueblos (FE y VISTA: cuánto creen y cómo te ven) y cuenta qué pasó. PARTE=casos: lo mismo muchas veces sobre la misma gente, sin esperar. PARTE=ficha: capturas. QUIEN=chico|solo fuerza el caso.
// PARTE=dias: a tres pueblos (uno te quiere, otro te teme, otro apenas cree) se les pide de a una cosa, y cuenta qué hizo cada uno. PARTE=ficha: capturas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/sacrificios', PARTE = process.env.PARTE ?? 'dias', [ANCHO, ALTO] = (process.env.TAM ?? '1280x800').split('x').map(Number);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], pag = await nav.newPage({ viewport: { width: ANCHO, height: ALTO }, locale: 'es', hasTouch: ANCHO < 700 });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { performance.setResourceTimingBufferSize(3000); localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 45000 }).catch(() => { console.log('no abre', malo.join('\n')); process.exit(1); });
await pag.evaluate(async () => {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  const all = [], at = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]); for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 48)) at.push([x, y]);
  [[undefined, 10], ['orc', 7], ['elf', 7]].forEach(([r, n], k) => { if (at[k]) for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), r); });
  S.simulate(151); const url = n => performance.getEntriesByType('resource').map(r => r.name).find(q => q.includes(n)), P = await import(url('/world/prayers.js')), X = await import(url('/world/faith.js')), O = await import(url('/world/offerings.js')), Z = await import(url('/world/sacrifice.js')), Y = await import(url('/world/worship.js')), towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(v => v?.center), folk = v => [...w.query('Person', 'Health', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
  window.Q = { towns, folk, w, P, X, O, Z, Y, m };
  // Deja un pueblo listo: altar hecho, despensa y un corral con ovejas.
  const B = (await import(url('/world/build.js'))).BUILD, sp = await import(url('/entities/spawn.js')), rng = Object.assign(() => Math.random(), { gauss: (m = 0, s = 1) => m + s * (Math.random() - 0.5) });
  Q.pen = (v, kind = 'sheep', n = 6) => {
    const [cx, cy] = v.center; let best = null, bd = 99; const free = (x, y) => { for (let b = -3; b <= 5; b++) for (let a = -5; a <= 5; a++) { const i = (y + b) * m.w + x + a; if (!m.inside(x + a, y + b) || !m.passable(x + a, y + b) || m.tree[i] || m.built[i] || m.blocked[i]) return false; } return true; };
    for (let dy = -28; dy <= 28; dy++) for (let dx = -28; dx <= 28; dx++) { const d = Math.hypot(dx, dy); if (d > 6 && d < bd && free(cx + dx, cy + dy)) { bd = d; best = [cx + dx, cy + dy]; } } if (!best) return false; const [x, y] = best;
    for (let b = -2; b <= 3; b++) for (let a = -4; a <= 4; a++) if (Math.abs(a) === 4 || b === -2 || b === 3) m.built[(y + b) * m.w + x + a] = a === 0 && b === 3 ? B.GATE : B.FENCE; m.buildVersion++;
    for (let k = 0; k < n; k++) { const c = sp.spawnAnimal(w, rng, kind, x - 2 + k % 5, y + (k / 5 | 0) + 0.5, { ageFrac: 0.4, sex: k < 2 ? 'M' : 'F' }); w.add(c, 'Livestock', { milk: 0, led: false, penned: true }); } return true;
  };
  Q.ready = v => { const e = folk(v).find(e => X.creed(w, e).k === 'you'), a = e != null && (Y.altarFor(w, v, 'you') ?? Y.startAltar(w, m, v, e, S.clock.tick)); if (a == null || a === false) return 'sin lugar para el altar'; w.get(a, 'Structure').lv = 1; Object.assign(w.get(v.storage, 'Inventory').items, { berries: 30, wheat: 10, bread: 10, hide: 2, gold: 2 }); return Q.pen(v) ? 'listo' : 'sin lugar para el corral'; };
  [[0.6, 0.6], [0.5, -0.6], [0.35, 0]].forEach(([c, view], k) => { const v = towns()[k]; if (v) for (const e of folk(v)) { const f = X.fe(w, e); if (e % 5) { f.d.you = c; f.view = view; } } });
});
const fin = async () => { console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0); };
const FE = +(process.env.FE ?? 0.75), VISTA = +(process.env.VISTA ?? 0);
await pag.evaluate(([c, view]) => { Q.creer = v => { for (const e of Q.folk(v)) Object.assign(Q.X.fe(Q.w, e), { d: { you: Math.min(1, c * (0.75 + 0.5 * ((e * 0.618) % 1))) }, view, life: undefined, lost: undefined }); }; for (const v of Q.towns()) { Q.ok = [...(Q.ok ?? []), Q.ready(v)]; Q.creer(v); } }, [FE, VISTA]);
console.log(await pag.evaluate(() => Q.ok.join(', ')));
const PASO = () => { const { towns, folk, w, X, m } = Q; return towns().map(v => `${v.faction?.name ?? 'el primero'} (${folk(v).length}): ${JSON.stringify(v.rited ?? v.rite)} · vista ${(folk(v).reduce((a, e) => a + (X.feOf(w, e)?.view ?? 0), 0) / folk(v).length).toFixed(2)} · dolidos ${folk(v).filter(e => X.feOf(w, e)?.lost).length}`).join('\n'); };
if (PARTE === 'dias') {
  console.log(await pag.evaluate(() => Q.towns().map(v => Q.Z.askLife(Q.w, Q.m, v, __sb.clock.tick).text).join('\n')));
  for (let d = 0; d < dias * 2; d++) { await pag.evaluate(() => { for (let i = 0; i < 18; i++) __sb.simulate(100); }); console.log(`medio día ${d + 1}\n` + await pag.evaluate(PASO)); }
  console.log(JSON.stringify(await pag.evaluate(() => Object.fromEntries(Object.entries({ ...(Q.m.tally ?? {}), ...(Q.m.eth ?? {}) }).filter(([k]) => /vida/i.test(k)))))); await fin();
}
if (PARTE === 'casos') {
  const r = await pag.evaluate(() => { const { towns, folk, w, X, Z, m } = Q, S = __sb, out = {}, mal = []; for (let n = 0; n < 150; n++) for (const v of towns()) { Q.creer(v); v.rites = []; v.rite = v.rited = null; v.banish = []; const t = (Math.floor(S.clock.tick / 3600) + 3 * n + 1) * 3600; if (!Z.askLife(w, m, v, t - 2600).ok) { out.noPidio = (out.noPidio ?? 0) + 1; continue; }
    for (const e of folk(v)) w.get(e, 'Brain').asleep = false; let chosen = '';
    for (let k = t - 2585; k < t + 7200 && v.rite; k += 20) { for (const a of Z.riteSystem(w, m, S.village, k)) { if (a.chosen) chosen = `${v.rite.self ? 'se ofrece' : v.rite.kid ? 'chico' : 'elegido'} ${v.rite.mood}`; } Z.riteView(w, v, k); for (const e of folk(v)) { Z.riteThought(w, v, e, k); } if (v.rite?.phase === 'walk') { v.rite = null; chosen += ' → altar'; break; } }
    const q = v.rited ? `${v.rited.how}${v.rited.kid ? ' (chico)' : ''} ${chosen}` : chosen || 'sigue'; out[q] = (out[q] ?? 0) + 1; for (const e of folk(v)) { const x = X.feOf(w, e); if (!(Math.abs(x.view) <= 1)) mal.push('vista ' + x.view); } v.banish = []; } return [out, mal]; });
  console.log(JSON.stringify(r[0], null, 1)); malo.push(...r[1]); await fin();
}
const foto = n => pag.screenshot({ path: path.join(salida, `${n}-${ANCHO}.png`) }), cubre = async n => { const r = await pag.evaluate(() => { const p = document.getElementById('panel'); return [...p.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(e).overflowX)).length; }); if (r) malo.push(`${n}: ${r} cosas cortadas`); };
const ficha = async n => { await pag.evaluate(() => { __sb.select(null, { k: 'topic', t: 'pray', id: Q.v.id ?? 0 }); __sb.ficha(); }); await pag.waitForTimeout(600); await foto(n); await cubre(n); };
await pag.evaluate(() => { Q.v = Q.towns()[Q.ok.indexOf('listo')]; }); await ficha('antes'); await pag.locator('[data-tab="w-life"]').click(); await pag.waitForTimeout(400); await foto('pedir'); await cubre('pedir'); await pag.locator('[data-life]').click(); await pag.waitForTimeout(300);
// Ya eligieron: la ficha con el botón de perdonar, y el altar al atardecer.
await pag.evaluate(q => { const { v, w, folk, X } = Q, R = v.rite, L = folk(v), kid = L.find(e => !Q.Z.riteView || (w.get(e, 'Age').ticks < 20 * 3600 && w.get(e, 'Age').ticks > 7 * 3600)), who = q === 'chico' && kid != null ? kid : L[2]; while ((__sb.clock.tick % 3600) < 2400) __sb.simulate(50); R.at = __sb.clock.tick; L.forEach((e, i) => { X.fe(w, e).life = { at: R.at, how: i % 4 === 3 ? 'no' : i % 4 === 2 ? 'fear' : 'faith' }; }); v.rite ??= R; Object.assign(v.rite, { phase: 'wait', who, mood: 'beg', name: w.get(who, 'Person').name ?? 'Alguien', votes: { [L[0]]: who, [L[1]]: who } }); }, process.env.QUIEN); await ficha('elegido');
const ok = await pag.evaluate(() => { for (let i = 0; i < 900; i++) { __sb.simulate(2); if (Q.v.rite?.pray >= 100) return true; if (!Q.v.rite) return false; } return false; }); console.log('en el altar:', ok);
await pag.evaluate(() => { const a = Q.Y.altarFor(Q.w, Q.v, 'you'), z = 9, k = z * 6, p = Q.w.get(a, 'Position'); __sb.select(null); __sb.cam.z = z; __sb.draw(); __sb.cam.x = innerWidth / 2 - p.x * k; __sb.cam.y = innerHeight * 0.5 - p.y * k; __sb.draw(); }); await pag.waitForTimeout(500); await foto('altar');
if (process.env.PERDON) { await ficha('antes-perdon'); await pag.locator('[data-spare]').click(); await pag.waitForTimeout(400); await foto('perdon'); } else { await pag.evaluate(() => { for (let i = 0; i < 60 && Q.v.rite; i++) __sb.simulate(2); __sb.simulate(4); __sb.draw(); }); await pag.waitForTimeout(150); await foto('luz'); }
await pag.evaluate(() => __sb.simulate(300)); await ficha('despues'); console.log(await pag.evaluate(PASO)); await fin();
