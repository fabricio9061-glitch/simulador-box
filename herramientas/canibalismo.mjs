// El canibalismo (src/world/cannibal.js): node herramientas/canibalismo.mjs [semilla] [días] [carpeta]
// PARTE=cuentas: cuántos se animarían según lo mal que estén y quién era, y cuántos son malos de verdad. PARTE=hambre: un pueblo sin nada que comer y un cuerpo.
// PARTE=maldad: un malo y uno solo, muchas veces. PARTE=juicio: qué vota el pueblo. PARTE=dias: días comunes, para ver que casi no pase.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/canibalismo', PARTE = process.env.PARTE ?? 'cuentas', GENTE = +(process.env.GENTE ?? 12);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: +(process.env.DPR ?? 1), locale: 'es' });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { performance.setResourceTimingBufferSize(3000); localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 45000 }).catch(() => { console.log('no abre', malo.join('\n')); process.exit(1); });
await pag.evaluate(async ([n, raza]) => {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; const ok = (x, y) => { for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) if (!m.passable(x + i, y + j)) return false; return true; };
  const all = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]); const [, x, y] = all[0], lejos = all.filter(q => Math.hypot(q[1] - x, q[2] - y) > 34);
  for (let i = 0; i < n; i++) S.summon(x - 3 + i % 6, y - 2 + (i / 6 | 0) % 5, raza || undefined); S.simulate(151);
  const url = n => performance.getEntriesByType('resource').map(r => r.name).find(q => q.includes(n)), C = await import(url('/world/cannibal.js')), N = await import(url('/world/tidings.js')), E = await import(url('/entities/spawn.js')), M = await import(url('/world/human-needs.js')).catch(() => 0);
  const folk = () => [...w.query('Person', 'Health', 'Brain', 'Position')].filter(e => !w.has(e, 'Carcass')), grown = () => folk().filter(e => E.lifeStage(w, e) !== 'young'), towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean);
  const die = (e, cause = 'hambre') => { const h = w.get(e, 'Health'); h.hp = 0; h.cause = cause; S.simulate(11); return w.has(e, 'Carcass'); }, name = e => w.get(e, 'Person')?.name ?? w.get(e, 'Carcass')?.who?.name;
  const tally = () => Object.fromEntries(Object.entries({ ...(m.tally ?? {}), ...(m.eth ?? {}) }).filter(([k]) => /canibal|flesh|condena/.test(k)));
  // Sin nada que comer en todo el lugar: ni guardado, ni encima, ni en las matas.
  const bare = () => { for (const q of w.query('Inventory')) { const I = w.get(q, 'Inventory').items; for (const k in I) if (!['wood', 'stone', 'iron', 'hide', 'bones'].includes(k)) I[k] = 0; } m.berries?.fill(0); m.fruit?.fill(0); };
  window.Q = { lejos, S, w, m, C, N, folk, grown, towns, die, name, tally, bare, log: () => towns().flatMap(v => (v.log ?? []).slice(-9).map(q => q.text)), cam: (p, z) => { S.cam.z = z; S.draw(); S.cam.x = innerWidth / 2 - p.x * z * 6; S.cam.y = innerHeight / 2 - p.y * z * 6; S.draw(); } };
}, [GENTE, process.env.RAZA ?? '']);
const fin = async () => { console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0); };
const foto = n => pag.screenshot({ path: path.join(salida, `${n}.png`) }), ver = (e, n, z = 9) => pag.evaluate(([e, z]) => { Q.S.select(null); Q.cam(Q.w.get(e, 'Position'), z); }, [e, z]).then(() => pag.waitForTimeout(250)).then(() => foto(n));
if (PARTE === 'cuentas') {
  console.log(JSON.stringify(await pag.evaluate(() => { const { w, C, grown, die } = Q, L = grown(), dead = L[0]; die(dead); const c = w.get(dead, 'Carcass'), out = { adultos: grown().length, malos: grown().filter(e => C.dark(w, e)).length }; for (const r of [null, 'amigo', 'hijo']) for (const hp of [0.7, 0.5, 0.3, 0.1]) { let y = 0; for (const e of grown()) { const h = w.get(e, 'Health'), was = h.hp; h.hp = h.max * hp; c.who.ties[e] = r ? [r, 0.6] : undefined; if (!r) delete c.who.ties[e]; if (C.dares(w, e, dead, c)) y++; h.hp = was; } out[`${r ?? 'vecino'} con ${hp * 100}% de salud`] = Math.round(100 * y / grown().length) + '%'; } return out; }), null, 1)); await fin();
}
if (PARTE === 'hambre') {
  await pag.evaluate(() => { const { w, grown, die, bare } = Q; die(grown()[0]); bare(); for (const e of Q.folk()) { const n = w.get(e, 'Needs'), h = w.get(e, 'Health'); n.hunger = 0; n.thirst = 1; h.hp = h.max * 0.55; } });
  const vio = []; for (let i = 0; i < 14; i++) { const r = await pag.evaluate(vio => { for (let k = 0; k < 30; k++) { Q.bare(); for (const e of Q.folk()) Q.w.get(e, 'Needs').thirst = 1; Q.S.simulate(10); const e = Q.grown().find(e => { const j = Q.w.get(e, 'Brain').job; return j?.type === 'EatDead' && !vio.includes(j.phase); }); if (e != null) { const j = Q.w.get(e, 'Brain').job; return [e, j.phase, Q.name(e), j.label]; } } return null; }, vio);
    if (r) { vio.push(r[1]); console.log(r.join(' · ')); await ver(r[0], `hambre-${r[1]}`); if (r[1] === 'eat') { await pag.evaluate(e => { Q.S.select(e); Q.S.ficha?.(); }, r[0]); await pag.waitForTimeout(400); await foto('hambre-ficha'); } } }
  console.log(JSON.stringify(await pag.evaluate(() => ({ cuenta: Q.tally(), quedan: Q.folk().length, log: Q.log(), textos: Q.grown().map(e => Q.C.cannibalText(Q.w, e, Q.S.clock.tick)).filter(Boolean), noticias: Q.towns().flatMap(v => (v.talk ?? []).filter(F => F.k === 'flesh').map(F => Q.grown().map(e => Q.N.newsOf(Q.w, e).find(n => n.id === F.id)?.take ?? '-').join(' '))) })), null, 1)); await fin();
}
if (PARTE === 'maldad') {
  const vio = []; for (let v = 0; v < +(process.env.VECES ?? 12); v++) {
    const ok = await pag.evaluate(v => { const { w, grown, C, S, lejos } = Q, t = S.clock.tick, e = grown().find(e => C.dark(w, e)), o = e != null && grown().find(o => o !== e && !C.dark(w, o) && !w.has(o, 'Soldier') && !w.has(o, 'Pregnancy')); if (o == null || o === false) return null; const L = lejos[v % lejos.length]; [[e, -4], [o, 3]].forEach(([q, d]) => { const p = w.get(q, 'Position'), b = w.get(q, 'Brain'), n = w.get(q, 'Needs'); p.x = L[1] + d + 0.5; p.y = L[2] + 0.5; w.get(q, 'Mover').path = []; b.inside = null; b.asleep = false; b.job = null; b.nextThink = t; n.hunger = n.thirst = n.energy = n.sleep = 0.9; w.get(q, 'Health').hp = w.get(q, 'Health').max; }); Object.assign(w.get(e, 'Brain').flesh ??= {}, { next: t, lookAt: 0, prey: undefined }); return [e, o]; }, v);
    if (!ok) { console.log('no quedan'); break; }
    for (let i = 0; i < 6; i++) { const r = await pag.evaluate(([e, vio]) => { for (let k = 0; k < 60; k++) { Q.S.simulate(4); const j = Q.w.get(e, 'Brain')?.job; if (j?.type === 'DarkDeed' && !vio.includes(j.phase)) return [j.phase, j.label]; } return null; }, [ok[0], vio]); if (r) { vio.push(r[0]); console.log(r.join(' · ')); await ver(ok[0], `maldad-${r[0]}`); } }
  }
  console.log(JSON.stringify(await pag.evaluate(() => ({ cuenta: Q.tally(), quedan: Q.folk().length, log: Q.log(), textos: Q.grown().map(e => Q.C.cannibalText(Q.w, e, Q.S.clock.tick)).filter(Boolean) })), null, 1)); await fin();
}
if (PARTE === 'juicio') {
  console.log(JSON.stringify(await pag.evaluate(() => { const { w, N, C, S, grown, towns } = Q, out = {}; const v = towns()[0], t0 = S.clock.tick;
    for (const kill of [0, 1]) for (let n = 0; n < 60; n++) { const L = grown(), e = L.filter(x => x !== v.leader)[n % (L.length - 1)], tick = t0 + n * 7 + kill * 1000; v.talk = []; v.sentence = null; v.banish = []; for (const o of L) w.get(o, 'Brain').hum.news = []; const was = L.map(o => JSON.stringify(w.get(o, 'Bonds') ?? null));
      N.newsFlesh(w, S.village, e, { name: 'Alguien Muerto', fem: false, ties: {} }, { vict: 999999, kill, poor: kill ? undefined : 1 }, L, tick); C.judge(w, Q.m, S.village, v, tick); const k = `${kill ? 'mató' : 'hambre'}: ${v.sentence?.kind ?? (v.banish.length ? 'exile' : v.talk[0]?.judged ? 'se queda' : 'sin juicio')}`; out[k] = (out[k] ?? 0) + 1; for (const o of L) { const q = N.newsOf(w, o)[0]; if (q) { const z = `${kill ? 'mató' : 'hambre'} piensa ${q.take}`; out[z] = (out[z] ?? 0) + 1; } } L.forEach((o, i) => { const b = JSON.parse(was[i]); if (b) Object.assign(w.get(o, 'Bonds'), b); }); }
    v.sentence = null; v.banish = []; return out; }), null, 1)); await fin();
}
for (let d = 0; d < dias; d++) { await pag.evaluate(() => { for (let i = 0; i < 36; i++) Q.S.simulate(100); }); console.log(`día ${d + 1}`, JSON.stringify(await pag.evaluate(() => ({ gente: Q.folk().length, cuenta: Q.tally() })))); } await fin();
