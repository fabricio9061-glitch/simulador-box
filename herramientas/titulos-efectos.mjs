// Lo que pasa con un título ya ganado, y cómo se ganan sin ayuda (src/world/renown.js): node herramientas/titulos-efectos.mjs parte[,parte] [raza] [carpeta] [semilla]
// Partes: envidia (el envidioso lo encara) · asusta (en un asalto lo reconocen y se vuelven, contra el mismo asalto sin título) · guia (el pueblo vota con y sin fama)
//   tumba (muere, lo entierran, y al revivirlo sale el logro) · elegido (un bendecido vence a un mutante) · solo (oso y león, uno contra uno) · preso (toman prisionero a uno con título) · invicto
//   dias (isla con todos los animales y dos pueblos en guerra, DIAS=3: qué títulos salen solos y si los que festejan se enciman)
// La gente y sus caracteres se eligen; lo que hacen después sale de cada uno. Alrededor de un minuto cada parte: se pueden correr a la vez.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, partes = (A[2] ?? 'envidia').split(','), raza = A[3] ?? 'persona', raza2 = process.env.OTRA ?? 'orc', salida = A[4] ?? '/tmp/titulos', semilla = A[5] ?? '2026';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(); let mal = 0;
for (const parte of partes) {
  const malo = [], cel = process.env.CEL, p = await nav.newPage({ viewport: cel ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: !!cel, isMobile: !!cel, deviceScaleFactor: 2, locale: 'es' });
  p.on('pageerror', e => malo.push(e.stack ?? String(e))); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.click('[data-go=new]', { timeout: 60000 }); await p.fill('#mseed', semilla); if (parte !== 'dias') await p.click('[data-val=empty]'); await p.click('[data-go=create]');
  await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
  await p.evaluate(async ([raza, raza2]) => {
    const imp = m => import(new URL(m, document.baseURI).href), S = __sb, g = S.grid, m = S.map, W = g.w, H = g.h; S.clock.speed = 0; let best = null, bs = -1;
    const lib = (x, y) => { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [2, 3, 4].includes(m.bio[(y + b) * W + x + a]) && !g.tree[(y + b) * W + x + a]) n++; return n; };
    for (let y = 12; y < H - 12; y += 3) for (let x = 12; x < W - 40; x += 3) { const n = Math.min(lib(x, y), lib(x + 24, y)); if (n > bs) { bs = n; best = [x, y]; } }
    const [x, y] = best, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
    [[raza === 'persona' ? null : raza, x], [raza2 === 'persona' ? null : raza2, x + 24]].forEach(([r, X]) => { for (let i = 0; i < 8; i++) S.summon(X + i % 4, y + (i / 4 | 0), r); });
    const R = await imp('src/world/renown.js'), Sp = await imp('src/entities/spawn.js'), F = await imp('src/world/family.js'), M = await imp('src/ai/mind.js'), Fe = await imp('src/world/felt.js'), So = await imp('src/world/social.js'), rng = (await imp('src/core/rng.js')).makeRng(7);
    const C = window.C = { w, R, F, M, Sp, Fe, So, x, y, towns: () => [S.village, ...(S.village.rivals ?? [])], name: e => F.nameOf(w, e), at: e => w.get(e, 'Position'), mente: (e, o) => Object.assign(M.mindOf(w, e), o),
      of: v => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && Sp.lifeStage(w, e) !== 'young'),
      run(k, each) { for (let i = 0; i < k; i += 20) { for (const e of w.query('Person', 'Needs')) { const n = w.get(e, 'Needs'); for (const q of ['hunger', 'thirst', 'energy']) if (n[q] != null) n[q] = Math.max(n[q], 0.7); } S.simulate(20); if (each?.()) return true; } return false; },
      hora(h) { const c = S.clock, d = 3600; c.tick += ((Math.round((h - 6) / 24 * d) - c.tick % d) + 2 * d) % d; C.run(40); const x = h - c.hour; if (Math.abs(x) > 1) { c.tick += ((Math.round(x / 24 * d) % d) + d) % d; C.run(20); } },
      put: (e, X, Y) => { Object.assign(C.at(e), { x: X, y: Y }); w.get(e, 'Mover').path.length = 0; w.get(e, 'Brain').asleep = false; w.get(e, 'Brain').job = null; w.get(e, 'Brain').nextThink = 0; },
      arm: (e, W = 'espada') => { if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { xp: 30, weapon: { orc: 'garrote', dwarf: 'martillo', elf: 'hojas', alien: 'rayo' }[w.get(e, 'Person').race] ?? W, armor: 0, shield: 0, kills: 0 }); },
      cuentas: re => Object.fromEntries(Object.entries(S.grid.eth ?? {}).filter(([k]) => re.test(k))),
      guerra() { const [a, b] = C.towns(), t = S.clock.tick, id = v => v.id ?? 0; for (const [v, u] of [[a, b], [b, a]]) Object.assign((v.relations ??= {})[id(u)] ??= { opinion: 0 }, { opinion: -0.7, met: t - 7200, state: 'war', since: t, began: S.clock.day }); },
      bestia: (id, X, Y, hp) => { const e = Sp.spawnAnimal(S.world, rng, id, X, Y, { sex: 'M', ageFrac: 0.5 }), h = w.get(e, 'Health'); if (hp) h.hp = hp; return e; } };
    C.run(100); C.hora(10);
  }, [raza, raza2]);
  const foto = async (n, e, z = 8) => { await p.evaluate(([e, z]) => { const s = document.querySelector('.stage'), c = __sb.cam, q = C.at(e); c.z = z; c.x = s.clientWidth / 2 - q.x * 6 * z; c.y = s.clientHeight / 2 - q.y * 6 * z; }, [e, z]); await p.waitForTimeout(500); await p.screenshot({ path: path.join(salida, `${n}.png`) }); };
  const ficha = async (n, e) => { await p.evaluate(e => __sb.select(e), e); await foto(n, e, 6); const s = p.locator('[data-sec=fama]'); if (!(await s.count())) return console.log('  la ficha no tiene la sección de fama'); if (await s.getAttribute('aria-expanded') !== 'true') await s.click(); await s.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(salida, `${n}.png`) }); console.log('  ficha:', (await p.locator('.nsec', { has: s }).innerText()).replace(/\s*\n\s*/g, ' | ')); };
  let r;
  if (parte === 'envidia') {
    r = await p.evaluate(() => { const v = C.towns()[0], L = C.of(v), h = L[0], e = L.slice(1).find(o => !C.w.has(o, 'Pregnancy') && C.w.get(o, 'Family')?.partner !== h && !C.w.has(o, 'Leader')) ?? L[1]; C.mente(e, { bold: 0.95, nervous: 0.7, social: 0.1 }); C.mente(h, { bold: 0.8 }); C.put(h, C.x, C.y); C.put(e, C.x + 3, C.y);
      C.R.award(__sb.world, h, 'bear'); const m = C.w.get(e, 'Brain').hum?.fame?.[h]?.m; let vio = null; C.run(4000, () => { const j = C.w.get(e, 'Brain').job; if (j?.type === 'Brawl' && j.why === 'fama') { vio = j.label; return j.phase === 'fight'; } }); return { h, e, siente: m, vio, piensa: C.w.get(e, 'Brain').hum.wrong, hora: __sb.clock.hour.toFixed(1), c: C.cuentas(/fama|riña|discuten|Agarran|Disculpa|título/i) }; });
    await foto('envidia', r.e, 10); await ficha('envidia-ficha', r.e); await p.evaluate(() => C.run(600)); console.log('  después:', JSON.stringify(await p.evaluate(({ h, e }) => [h, e].map(o => [C.name(o), C.w.get(o, 'Person').renown]), r)));
  }
  if (parte === 'invicto') {
    r = await p.evaluate(() => { const L = C.of(C.towns()[0]).filter(o => !C.w.has(o, 'Pregnancy')), h = L[0]; C.mente(h, { bold: 0.97 }); let n = 3, seen = []; C.run(20); C.R.won(__sb.world, h, 3);   // ya ganó tres; las que faltan son de verdad, una por vez: alguien le tiene bronca y lo va a encarar
      for (let k = 0; k < 10 && !C.R.titlesOf(C.w, h).length; k++) { const F = C.w.get(h, 'Family'), e = L.slice(1).filter(o => o !== F?.partner)[k % (L.length - 2)]; C.mente(e, { bold: 0.8, social: 0.2 }); for (const o of [h, e]) { const H = C.w.get(o, 'Health'); H.hp = H.max; C.w.remove(o, 'Bruise'); (C.w.get(o, 'Brain').hum ??= { y: {} }).calmAt = 0; C.w.get(o, 'Brain').cooldown = {}; } C.hora(10); C.put(h, C.x, C.y); C.put(e, C.x + 2, C.y);
        C.w.get(e, 'Brain').hum.wrong = { who: h, why: 'golpe', at: __sb.clock.tick, k: 0.95 }; C.run(900, () => (C.w.get(h, 'Person').renown?.win ?? 0) !== n); const a = C.w.get(h, 'Person').renown?.win ?? 0; seen.push(a); n = a; }
      return { h, rachas: seen, t: C.R.titlesOf(C.w, h).map(k => C.R.titleName(C.w, h, k)), c: C.cuentas(/discuten|Agarran|Disculpa|título/i) }; });
    await ficha('invicto-ficha', r.h);
  }
  if (parte === 'asusta') {
    r = await p.evaluate(() => { const [a, b] = C.towns(), h = C.of(a)[0], L = C.of(b); C.guerra(); C.R.award(__sb.world, h, 'dragon'); C.arm(h); C.put(h, C.x, C.y); const out = [];
      for (const e of L.slice(0, 6)) { C.arm(e); const bold = [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][out.length]; C.mente(e, { bold }); const sin = C.R.dread(C.w, e, h); C.R.learn(__sb.world, e, h, 'dragon'); C.w.get(e, 'Brain').hum.fame[h].m = 'nada'; out.push({ bold, sin, con: C.R.dread(C.w, e, h), seVuelve: C.R.spooked(C.w, e, h, __sb.clock.tick) }); } return { h, out }; });
    // El mismo asalto, con y sin que sepan quién es.
    for (const sabe of [false, true]) console.log(`  asalto ${sabe ? 'sabiendo' : 'sin saber'}:`, JSON.stringify(await p.evaluate(({ sabe, h }) => { const S = __sb, w = C.w; window.G0 ??= S.snapshot(); S.load(window.G0); S.clock.speed = 0; const [a, b] = C.towns(), L = C.of(b); S.grid.eth = {}; for (const e of L) { const f = w.get(e, 'Brain').hum?.fame; if (f?.[h]) { if (!sabe) delete f[h]; else delete f[h].sized; } w.get(e, 'Health').hp = w.get(e, 'Health').max; }
      C.hora(10); const st0 = C.at(a.storage); C.of(a).forEach(e => { if (e !== h) C.put(e, st0.x - 16, st0.y); }); C.put(h, st0.x + 1.5, st0.y + 1); w.get(h, 'Health').hp = w.get(h, 'Health').max; L.slice(0, 6).forEach((e, i) => { C.mente(e, { bold: 0.45 + i * 0.06 }); C.put(e, C.at(h).x + 6 + i % 3, C.at(h).y - 1 + (i / 3 | 0)); if (w.get(e, 'Person').race) w.get(e, 'Brain').march = { what: 'raid', from: b.id ?? 0, to: a.id ?? 0, at: S.clock.tick, phase: 'go', food: {} }; }); const v = b; if (!L.some(e => w.get(e, 'Person').race)) v.raid = { target: a.id ?? 0, until: S.clock.tick + 3000, since: S.clock.tick, party: L.slice(0, 6) };
      S.grid.eth = {}; const st = new Set(); let rind = new Set(); C.run(700, () => { for (const e of L) { const q = w.get(e, 'Brain'); if (q?.job) st.add(q.job.type); if (q?.yielded) rind.add(e); } }); return { rendidos: rind.size, tareas: [...st].join(' '), heroe: w.has(h, 'Health') ? Math.round(w.get(h, 'Health').hp) : 'muerto', c: C.cuentas(/fama|preso|cautiv|prision/i), log: (a.log ?? []).slice(-4).map(l => l.text) }; }, { sabe, h: r.h })));
  }
  if (parte === 'guia') {
    r = await p.evaluate(() => { const v = C.towns()[0], S = __sb, L = C.of(v), old = v.leader ?? v.head, h = L.filter(o => o !== old).sort((a, b) => C.w.get(a, 'Age').ticks - C.w.get(b, 'Age').ticks).at(-3), out = {}, vota = () => { S.grid.eth = {}; if (v.race) { v.head = null; v.headAt = null; v.chief = null; } else { C.w.remove(v.leader, 'Leader'); v.leader = null; } C.run(1200, () => (v.race ? v.head : v.leader) != null); return [C.name(v.race ? v.head : v.leader), v.log.at(-1).text]; };
      out.heroe = C.name(h); out.sin = vota(); C.R.award(__sb.world, h, 'dragon'); for (const o of L) if (o !== h) C.R.learn(S.world, o, h, 'dragon'); out.sienten = C.R.renownCard(C.w, h).by; out.con = vota(); out.h = h; return out; });
  }
  if (parte === 'tumba') {
    r = await p.evaluate(() => { const v = C.towns()[0], h = C.of(v)[2], S = __sb; C.R.award(S.world, h, 'saver'); C.R.award(S.world, h, 'giant', { of: 'el Coloso' }); C.run(120); const H = C.w.get(h, 'Health'); H.hp = 0; H.cause = 'guerra'; C.run(9000, () => [...C.w.query('Structure')].some(e => C.w.get(e, 'Structure').kind === 'memorial')); const t = [...C.w.query('Structure')].find(e => C.w.get(e, 'Structure').kind === 'memorial'); return { h, t, who: t && C.w.get(t, 'Structure').who, log: v.log.slice(-5).map(l => l.text) }; });
    if (r.t != null) { await p.evaluate(e => __sb.select(e), r.t); await foto('tumba', r.t, 8); console.log('  la tumba dice:', await p.evaluate(async t => (await import(new URL('src/world/farewell.js', document.baseURI).href)).tombText(C.w.get(t, 'Structure')), r.t));
      await p.evaluate(() => { [...document.querySelectorAll('button')].find(b => /Divinidad/.test(b.textContent))?.click(); }); await p.waitForTimeout(300); const B = p.locator('button', { hasText: 'Revivir' }).or(p.locator('[title^=Revivir],[aria-label^=Revivir]')).first(); if (await B.count()) { await B.click(); const s = await p.evaluate(() => { const r = document.querySelector('.stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.click(s[0], s[1] - 8); await p.waitForTimeout(700); await p.screenshot({ path: path.join(salida, 'leyenda.png') }); } else console.log('  no encontré el botón Revivir', '');
      console.log('  volvió:', JSON.stringify(await p.evaluate(h => [C.w.has(h, 'Health'), C.R.titlesOf(C.w, h)], r.h)), await logros()); }
  }
  async function logros() { return p.evaluate(async () => { const M = await import([...document.querySelectorAll('script[type=importmap]')].length ? 'x' : new URL('src/core/achievements.js', document.baseURI).href).catch(() => null); return M ? ['elegido', 'leyenda'].map(k => `${k}: ${M.has(k) ? 'ganado' : 'no'}`).join(', ') : ['elegido', 'leyenda'].map(k => `${k}: ${(localStorage['simuladorbox.logros'] ?? '').includes(`"${k}"`) ? 'ganado' : 'no'}`).join(', '); }); }
  if (parte === 'elegido') {
    r = await p.evaluate(() => { const S = __sb, L = C.of(C.towns()[0]), h = L[0]; for (const e of L.slice(0, 5)) { C.arm(e); C.mente(e, { bold: 0.95 }); S.bless({ e }, 1); } const o = C.bestia('gorilla', C.x + 2, C.y + 3); S.mutate(o); C.run(300); const id = () => C.w.get(o, 'Species')?.id, H = C.w.get(o, 'Health'); const antes = [id(), H?.hp, H?.max]; if (H) H.hp = 12;
      L.slice(0, 5).filter(e => C.w.has(e, 'Health')).forEach((e, i) => { C.w.get(e, 'Health').hp = C.w.get(e, 'Health').max; C.put(e, C.at(o).x + (i % 2 ? 2 : -2), C.at(o).y + i - 2); }); const fin = C.run(1500, () => { const H = C.w.get(o, 'Health'); if (H) H.hp = Math.min(H.hp, 12); return C.w.has(o, 'Carcass') || !H; }); C.run(40); return { antes, fin, causa: C.w.get(o, 'Carcass')?.cause, heroes: [...C.w.query('Person')].filter(e => C.R.titlesOf(C.w, e).length).map(e => [e, C.name(e), C.R.mainTitle(C.w, e)]), log: C.towns()[0].log.slice(-3).map(l => l.text) }; });
    console.log(' ', await logros()); await p.waitForTimeout(500); if (r.heroes[0]) await ficha('elegido-ficha', r.heroes[0][0]);
  }
  if (parte === 'solo') {
    r = await p.evaluate(() => { const L = C.of(C.towns()[0]), out = []; ['bear', 'lion', 'bear', 'lion'].forEach((id, k) => { const h = L[k]; C.arm(h); C.mente(h, { bold: 0.97 }); C.hora(10); for (const e of L) if (e !== h) C.put(e, C.x + 24, C.y); C.w.get(h, 'Health').hp = C.w.get(h, 'Health').max; C.put(h, C.x, C.y); const o = C.bestia(id, C.x + 2, C.y, 14); C.w.get(o, 'Needs').hunger = 0.05; let t = 0; const fin = C.run(1200, () => { t += 20; return !C.w.has(o, 'Health') || C.w.has(o, 'Carcass') || !C.w.has(h, 'Health'); }); C.run(20); out.push([id, fin ? 'terminó' : 'sigue', t, C.w.get(o, 'Carcass')?.cause, C.R.titlesOf(C.w, h).map(q => C.R.titleName(C.w, h, q))]); if (C.w.has(o, 'Species') || C.w.has(o, 'Carcass')) C.w.destroy(o); }); return out; });
  }
  if (parte === 'preso') {
    r = await p.evaluate(() => { const [a, b] = C.towns(), S = __sb, h = C.of(a)[0], k = C.of(b)[0], w = C.w; C.guerra(); C.R.award(S.world, h, 'wall', { of: 'Prueba' }); C.R.won(S.world, h, 4); C.mente(h, { bold: 0.6 }); C.mente(k, { bold: 0.95, social: 0.05 }); C.arm(k); C.put(h, C.x + 14, C.y); C.put(k, C.x + 15, C.y); const H = w.get(h, 'Health'); H.hp = H.max * 0.35; w.get(h, 'Brain').yielded = { at: S.clock.tick, to: k }; C.R.lost(S.world, h, k);
      const st = []; C.run(2400, () => { const c = w.get(h, 'Brain')?.captive, s = `${c?.phase ?? 'libre'} ${w.get(h, 'Brain')?.job?.type}`; if (st.at(-1) !== s) st.push(s); return c?.phase === 'held'; }); C.run(400); return { h, k, tit: C.R.titlesOf(w, h), invicto: w.get(k, 'Person').renown, st: st.slice(0, 12), festejan: [...w.query('Person', 'Brain')].filter(e => w.get(e, 'Brain').job?.type === 'Cheer').length, sabe: C.R.renownCard(w, h) }; });
    await foto('preso', r.h, 9); await ficha('preso-ficha', r.h);
  }
  if (parte === 'dias') {
    await p.evaluate(() => { window.D = { min: 9, juntos: 0, veces: 0, fotos: 0 }; for (const v of C.towns()) C.of(v).slice(0, 4).forEach(e => C.arm(e)); C.guerra(); C.R.award(__sb.world, C.of(C.towns()[0])[0], 'bear'); });
    for (let k = 0; k < +(process.env.DIAS ?? 3) * 18; k++) {
      const e = await p.evaluate(() => { let quien = null; C.run(200, () => { const L = [...C.w.query('Person', 'Brain')].filter(e => { const j = C.w.get(e, 'Brain').job; return j?.type === 'Cheer' && (j.on || j.lead); }).map(e => [e, C.at(e)]); if (L.length > 1) { D.veces++; for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(L[i][1].x - L[j][1].x, L[i][1].y - L[j][1].y); D.min = Math.min(D.min, d); if (d < 0.6) D.juntos++; } } if (L.length > 2 && D.fotos < 3) { D.fotos++; quien = L[0][0]; return true; } return false; }); return quien; });
      if (e != null) await foto(`dias-fiesta-${raza}-${k}`, e, 10);
    }
    r = await p.evaluate(() => ({ dia: __sb.clock.day, D, gente: C.towns().map(v => C.of(v).length), c: C.cuentas(/fama|título|festeja|cuentaH|Agarran|tomaPreso|salvaChico/i), hazañas: C.towns().flatMap(v => (v.log ?? []).map(l => l.text)).filter(t => /Hazaña|no lo llaman|quién mató/.test(t)), heroes: [...C.w.query('Person', 'Health')].filter(e => C.R.titlesOf(C.w, e).length).map(e => [C.name(e), C.R.titlesOf(C.w, e), C.R.renownCard(C.w, e).by]) }));
  }
  console.log(`${parte} (${raza}):`, JSON.stringify(r)); console.log(malo.length ? (mal++, `MAL ${[...new Set(malo)].slice(0, 4).join('\n')}`) : 'Sin errores'); await p.close();
}
await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
