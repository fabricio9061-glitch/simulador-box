// Prueba que cada uno de una raza sea distinto: node herramientas/mente-razas.mjs [semilla] [días] [carpeta]    Con PARTE=raza (o dias) hace solo esa parte.
// memoria: un líder echa al padre de un chico, y se mira qué piensa de grande del que manda (world/life.js). enano: a quién perdona. foto: un orco cobarde.
// raza: pone la misma fiera delante de un cobarde y de uno de carácter fuerte, con los suyos al lado, y cuenta qué hace cada uno (ai/own-way.js).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/mente-razas', parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [];
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
async function abrir() {
  const pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' });
  pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(([seed]) => { performance.setResourceTimingBufferSize(5000); localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  await pag.evaluate(() => {
    const S = __sb, w = S.world, m = S.grid, W = m.w ?? m.W, H = m.h ?? m.H; S.clock.speed = 0; let at = null, bd = 1e9;
    for (let y = 9; y < H - 9; y++) for (let x = 9; x < W - 9; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (d >= bd) continue; let ok = true; for (let j = -4; j <= 4 && ok; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) { ok = false; break; } if (ok) { bd = d; at = [x, y]; } }
    window.A = { at, w, folk: r => [...w.query('Person', 'Health')].filter(e => (w.get(e, 'Person').race ?? null) === r && !w.has(e, 'Carcass')), job: e => w.get(e, 'Brain')?.job?.type ?? '-', name: e => w.get(e, 'Person')?.name };
  });
  return pag;
}
const boton = async (pag, t) => { for (const b of await pag.locator(`button:has-text("${t}")`).all()) { const q = await b.boundingBox(); if (q && q.x < 360) { await b.click(); return; } } };   // un botón de la ficha, no del menú de abajo
const foto = async (pag, n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, n + '.png') }); };

if (parte('raza')) {
  const dist = {};
  for (const [raza, fiera] of [['orc', 'bear'], ['elf', 'wolf'], ['alien', 'wolf'], ['dwarf', 'bear'], ['neander', 'bear']].filter(q => !process.env.RAZA || q[0] === process.env.RAZA)) {
    const pag = await abrir();
    const r = await pag.evaluate(async ([raza, fiera]) => {
      const S = __sb, { w, at } = A, { spawnAnimal } = await import('/src/entities/spawn.js'), rnd = Object.assign(() => Math.random(), { gauss: () => 0 });
      for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza);
      const F = A.folk(raza), nacen = F.map(e => w.get(e, 'Genes').mind.bold), out = {};
      S.simulate(300); for (let i = 0; i < 9 && (S.clock.hour < 9 || S.clock.hour > 15); i++) S.simulate(600);
      const uno = F[0];
      for (const [tipo, bold, nervous] of [['cobarde', 0.08, 0.8], ['normal', null, 0.5], ['fuerte', 0.95, 0.2]]) {
        const N = {}; let largo = 0;
        for (let v = 0; v < 3; v++) {
          F.forEach((e, i) => { const p = w.get(e, 'Position'), h = w.get(e, 'Health'), n = w.get(e, 'Needs'), M = w.get(e, 'Genes').mind, b = w.get(e, 'Brain'); if (!p) return; p.x = at[0] + (i % 3) * 1.2 + 0.5; p.y = at[1] + (i / 3 | 0) * 1.2 + 0.5; h.hp = h.max; Object.assign(n, { hunger: 0.9, thirst: 0.9, energy: 0.9 }); b.asleep = false; b.inside = null; b.job = null; b.nextThink = 0; b.fears = {}; b.cooldown = {}; w.get(e, 'Mover').path = []; if (M) { M.bold = e === uno ? bold ?? (raza === 'orc' ? 0.7 : 0.5) : raza === 'orc' ? 0.75 : 0.5; M.nervous = e === uno ? nervous : 0.5; } });
          const p = w.get(uno, 'Position'), x = spawnAnimal(w, rnd, fiera, Math.floor(p.x) - 3, Math.floor(p.y)); w.get(x, 'Needs').hunger = 0.05;
          for (let t = 0; t < 40; t++) { S.simulate(3); if (!w.has(uno, 'Health') || !w.has(x, 'Health') || w.has(x, 'Carcass')) break; const h = w.get(uno, 'Health'); h.hp = Math.max(h.hp, h.max * 0.9); w.get(x, 'Brain').job = { type: 'Hunt', target: uno, ...(w.get(x, 'Brain').job?.type === 'Hunt' ? w.get(x, 'Brain').job : {}) }; const j = A.job(uno); N[j] = (N[j] ?? 0) + 1; largo++; }
          if (w.has(x, 'Health')) w.destroy?.(x) ?? w.remove(x, 'Position');
        }
        out[tipo] = N;
      }
      return { nacen, out };
    }, [raza, fiera]);
    dist[raza] = r; console.log(raza, 'coraje al llegar', r.nacen.join(' '), '\n  ', JSON.stringify(r.out)); await pag.close();
  }
}
if (parte('foto')) {                                                        // una osa contra seis orcos: el más cobarde corre y los demás la esperan
  const pag = await abrir();
  const e = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, { spawnAnimal } = await import('/src/entities/spawn.js'), rnd = Object.assign(() => 0.5, { gauss: () => 0 }); for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'orc'); for (let i = 0; i < 9; i++) S.simulate(100);
    const F = A.folk('orc'); F.forEach((e, i) => { const M = w.get(e, 'Genes').mind, p = w.get(e, 'Position'), b = w.get(e, 'Brain'); M.bold = i ? 0.8 : 0.08; M.nervous = i ? 0.4 : 0.8; p.x = at[0] + i % 3 + 0.5; p.y = at[1] + (i / 3 | 0) + 0.5; w.get(e, 'Mover').path = []; b.job = null; b.nextThink = 0; });
    const x = spawnAnimal(w, rnd, 'bear', at[0] - 3, at[1]); w.get(x, 'Needs').hunger = 0.05; for (let i = 0; i < 24; i++) { w.get(x, 'Brain').job = { type: 'Hunt', target: F[0] }; S.simulate(1); } S.select(F[0]); return { ...w.get(F[0], 'Position'), hacen: F.map(A.job), n: A.name(F[0]) };
  });
  console.log(JSON.stringify(e)); ver(e.hacen[0] === 'Flee', 'el orco cobarde corre con cinco al lado', e.hacen.join(' ')); await foto(pag, 'orco', e.x, e.y, 5); await pag.locator('button:has-text("Carácter")').first().click().catch(() => {}); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'orco-ficha.png') }); await pag.close();
}
if (parte('enano')) {
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, { spawnAnimal } = await import('/src/entities/spawn.js'), O = await import(performance.getEntriesByType('resource').map(q => q.name).find(n => /own-way/.test(n))), rnd = Object.assign(() => Math.random(), { gauss: () => 0 });
    for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'dwarf'); for (let k = 0; k < 12; k++) S.simulate(300);
    const F = A.folk('dwarf'), v = S.village.race ? S.village : S.village.rivals.find(q => q?.race === 'dwarf'); F.forEach((e, i) => { const M = w.get(e, 'Genes').mind; M.social = i < 3 ? 0.9 : 0.15; M.nervous = i < 3 ? 0.2 : 0.8; });
    const x = spawnAnimal(w, rnd, 'bear', Math.floor(v.center[0]) + 25, Math.floor(v.center[1])), t = S.clock.tick; w.get(x, 'Brain').job = null;
    v.grudges = [{ foe: x, beast: 'el oso', hurt: [A.name(F[4])], e: F[4], kin: [], at: t, day: 1 }]; const L = [];
    for (let d = 1; d <= 8; d++) L.push(F.map(e => O.sore(w, e, v.grudges[0], t + d * 3600) ? 1 : 0).join('')); for (let k = 0; k < 10; k++) S.simulate(300);
    return { L, paid: v.grudges[0].paid ?? 0, agravios: v.grudges.map(g => [g.beast, g.at - t, g.paid ?? 0]), t: S.clock.tick - t, sigue: F.map(e => O.owedBy(w, e, v.grudges[0])), owed: F.map(e => w.get(e, 'Brain')?.owed ?? 0), dejan: F.map(e => Object.keys(w.get(e, 'Brain')?.hum?.let ?? {}).length) };
  });
  const e = await pag.evaluate(() => { const e = A.folk('dwarf')[0]; __sb.select(e); return A.w.get(e, 'Position'); }); await foto(pag, 'enano', e.x, e.y); await pag.locator('text=Cómo es').first().click().catch(() => {}); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(salida, 'enano-ficha.png') });
  console.log('enano', JSON.stringify(r)); ver(r.dejan.slice(0, 3).some(n => n) || r.paid > 0, 'los que perdonan fácil lo dejan ir'); ver(!r.dejan[4], 'el herido rencoroso no'); await pag.close();
}
if (parte('memoria')) {                                                    // un líder echa al padre de un chico; años después manda otro
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), O = await mod('world/orders'), L = await mod('world/life'), K = await mod('world/kingdoms');
    for (let i = 0; i < 9; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0)); for (let i = 0; i < 12; i++) S.simulate(100);
    const F = A.folk(null), v = S.village, out = {}; v.leader ??= F[0]; const jefe = v.leader, [papa, hijo, otro, nuevo, tio] = F.filter(e => e !== jefe);
    w.get(hijo, 'Family').father = papa; w.get(hijo, 'Family').mother = null; w.get(papa, 'Family').partner = null; w.get(jefe, 'Person').temper = 'tirano'; w.get(nuevo, 'Person').temper = 'justo';
    const edad = w.get(hijo, 'Age'), era = edad.ticks; edad.ticks = 5 * 3600; for (const e of [hijo, otro]) { const M = w.get(e, 'Genes').mind; Object.assign(M, { bold: 0.5, nervous: 0.5, social: 0.5, active: 0.5, curious: 0.5 }); w.get(e, 'Bonds') && (w.get(e, 'Bonds').of = {}); }
    const C = { w, grid: S.grid, tick: S.clock.tick, village: v }, X = { who: papa, by: jefe, doer: jefe, kind: 'exile', name: A.name(papa) }; v.sentence = X; O.settled(C, X, 'gone'); v.banish = []; edad.ticks = era;
    const t = S.clock.tick, f = (e, l, d) => +L.wary(w, e, l, t + d * 3600).k.toFixed(2);
    out.recuerda = L.lifeRowsOf(w, hijo, t); out.jefe = [0, 8, 24].map(d => f(hijo, jefe, d)); out.nuevo = [0, 8, 24].map(d => f(hijo, nuevo, d)); out.otroAlNuevo = f(otro, nuevo, 0);
    for (const e of [hijo, otro]) Object.assign(w.get(e, 'Needs'), { hunger: 0.9, energy: 0.9 }); v.fear = 0; out.obedece = [O.answer(w, hijo, nuevo, v, 'lena'), O.answer(w, otro, nuevo, v, 'lena')];
    L.lived(w, otro, { k: 'killed', who: A.name(tio), tie: 'hermano', by: 99999, name: 'Gorm', town: 77, race: 'orc', w: 0.8 }, t); L.lived(w, tio, { k: 'saved', who: null, tie: 'yo', by: 99999, name: 'Gorm', town: 77, race: 'orc', w: 0.7 }, t);
    out.orcos = [otro, tio, nuevo].map(e => +L.viewOf(w, e, 'orc', 77, t).k.toFixed(2)); out.otrosOrcos = +L.viewOf(w, otro, 'orc', 78, t).k.toFixed(2); out.piensa = [hijo, otro, tio].map(e => { for (let k = 0; k < 6; k++) { const s = L.lifeThought(w, e, t + k * 350); if (s) return s; } return ''; });
    S.select(hijo); return { ...out, p: w.get(hijo, 'Position'), hijo, n: w.get(hijo, 'Brain').hum.life.length };
  });
  console.log(JSON.stringify(r, null, 1)); ver(r.nuevo[0] > 0.1 && r.otroAlNuevo === 0, 'desconfía del líder nuevo solo el que lo vivió'); ver(r.jefe[0] > r.nuevo[0], 'más del que lo echó'); ver(r.orcos[0] < 0 && r.orcos[1] > 0 && r.orcos[2] === 0, 'cada uno ve distinto a los orcos');
  await foto(pag, 'memoria', r.p.x, r.p.y, 5); await boton(pag, 'Vida'); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'memoria-ficha.png') });
  await pag.close();
}
if (process.env.PARTE === 'fauna') {                                         // solo animales: cuántos quedan y a cuántos les cambió algo lo que vivieron
  const pag = await abrir(); for (let f = dias * 3600; f > 0; f -= 300) await pag.evaluate(() => __sb.simulate(300));
  console.log(JSON.stringify(await pag.evaluate(() => { const { world: w, grid } = __sb, V = {}, W = {}; for (const e of w.query('Species', 'Health')) if (!w.has(e, 'Carcass')) { const k = w.get(e, 'Species').id; V[k] = (V[k] ?? 0) + 1; } for (const c of grid.critters) if (!c.gone && ['duck', 'monkey', 'jaguar', 'caiman', 'owl', 'polar', 'seal', 'penguin', 'turtle', 'heron', 'eagle'].includes(c.k)) V[c.k] = (V[c.k] ?? 0) + 1; for (const q of [...w.query('Brain')].map(e => w.get(e, 'Brain')).concat(grid.critters)) for (const [t, r] of Object.entries(q.drift ?? {})) if (r.why) { const k = r.why + ' ' + t + (r.d > 0 ? '+' : '-'); W[k] = (W[k] ?? 0) + 1; } return { V, W }; })));
  await pag.close();
}
if (parte('madres')) {                                                     // la misma pérdida a muchas madres: que no todas queden igual
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), L = await mod('ai/lived'), { spawnAnimal } = await mod('entities/spawn'), M = await mod('ai/mind'), D = await mod('systems/death'), rnd = Object.assign(() => Math.random(), { gauss: () => 0 });
    const out = {}, fotos = [];
    for (const id of ['deer', 'elephant', 'bear', 'wolf', 'cow', 'boar']) {
      const N = {}; let huye0 = 0, huye1 = 0, cuida = 0;
      for (let i = 0; i < 24; i++) { const e = spawnAnimal(w, rnd, id, A.at[0], A.at[1]), k = spawnAnimal(w, rnd, id, A.at[0] + 1, A.at[1]); w.get(k, 'Family') ? w.get(k, 'Family').mother = e : w.add(k, 'Family', { mother: e }); w.get(k, 'Age').ticks = 100; w.get(k, 'Health').hp = 0; w.get(k, 'Health').cause = 'lobo'; w.get(e, 'Genes').mind = null; M.mindOf(w, e); huye0 += M.fleeDistance(w, e); D.deathSystem(w, S.clock.tick, { deaths: {}, deathsOf: {} }); huye1 += M.fleeDistance(w, e); const b = w.get(e, 'Brain'), W = Object.keys(b.ways ?? {}).filter(q => q !== 'n')[0] ?? 'nada'; N[W] = (N[W] ?? 0) + 1; cuida += L.careK(b) / 24; if (id === 'elephant' && i < 1) fotos.push(L.waysText(b, true, S.clock.tick)); w.destroy(e); w.destroy(k); }
      out[id] = { ...N, huye: [huye0 / 24, huye1 / 24].map(q => +q.toFixed(2)), cuida: +cuida.toFixed(2) };
    }
    const c = S.grid.critters.filter(q => ['duck', 'monkey', 'jaguar', 'caiman', 'owl'].includes(q.k) && q.mi && !q.young).slice(0, 12), N = {}; for (const m of c) { const kid = { young: true, mom: m, x: m.x, y: m.y, k: m.k }; globalThis.__sbDeath(kid, 'zorro'); const W = Object.keys(m.ways ?? {}).filter(q => q !== 'n')[0] ?? 'nada'; (N[m.k] ??= []).push(W); }
    return { out, chicos: N, fotos };
  });
  { const e = await pag.evaluate(async () => { const { w } = A, L = await import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/ai/lived.js'))), e = [...w.query('Species', 'Health')].find(e => w.get(e, 'Species').id === 'elephant' && !w.has(e, 'Carcass') && w.get(e, 'Sex').sex === 'F'); Object.assign(w.get(e, 'Genes').mind, { bold: 0.85, nervous: 0.2, social: 0.3, active: 0.7 }); L.goThrough(w, e, 'kid', __sb.clock.tick); __sb.select(e); return w.get(e, 'Position'); });
    await foto(pag, 'madre', e.x, e.y, 5); await boton(pag, 'Carácter'); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'madre-ficha.png') }); }
  console.log(JSON.stringify(r)); for (const [k, q] of Object.entries(r.out)) ver(['guard', 'wary', 'group', 'low'].filter(t => q[t] > 0).length >= 2, `${k}: no todas quedan igual`);
  await pag.close();
}
if (parte('metas')) {                                                      // cada uno toma la suya, o ninguna; y qué pasa cuando la logra o no se le da
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), M = await mod('world/aims'), L = await mod('world/settlers'), out = {};
    for (let i = 0; i < 14; i++) S.summon(at[0] + i % 4, at[1] + (i / 4 | 0)); S.simulate(300); const F = A.folk(null), v = S.village; let t = S.clock.tick - S.clock.tick % 300 + 100;
    const dia = () => { for (let k = 0; k < 12; k++) { t += 300; M.aimSystem(w, v, t); } }, metas = () => F.map(e => w.get(e, 'Brain')?.hum?.aim?.k ?? '-');
    for (const e of F) w.get(e, 'Brain').leave ??= { w: 0.1, why: [], bad: 0 };
    dia(); out.solos = metas().join(' ');
    const [a, b, c, d] = F.filter(e => !w.has(e, 'Leader')), set = (e, m) => { Object.assign(w.get(e, 'Genes').mind, m); const H = w.get(e, 'Brain').hum; H.aim = null; H.aimAt = 0; H.aims = []; };
    set(a, { bold: 0.95, active: 0.9, social: 0.1, curious: 0.3, nervous: 0.2 }); set(b, { social: 0.95, curious: 0.2, bold: 0.2, active: 0.5, nervous: 0.5 }); set(c, { curious: 0.98, bold: 0.85, social: 0.2, active: 0.6, nervous: 0.2 }); set(d, { bold: 0.1, active: 0.1, social: 0.1, curious: 0.1, nervous: 0.8 });
    w.get(a, 'Skills') || w.add(a, 'Skills', {}); w.get(a, 'Skills').hunt = 0.4; w.get(c, 'Brain').leave.w = 0.35; dia(); out.cuatro = [a, b, c, d].map(e => w.get(e, 'Brain').hum.aim?.k ?? null);
    const g = () => L.leaveGoal(w, v, v, c, t, 14, 14).t, con = g(), A0 = w.get(c, 'Brain').hum.aim; w.get(c, 'Brain').hum.aim = null; out.irse = [con, g()]; w.get(c, 'Brain').hum.aim = A0;
    const H = w.get(a, 'Brain').hum; out.fichas = [a, b, c].map(e => M.aimRows(w, e, t)?.rows.map(q => q[2] + ' ' + q[1])); for (let i = 0; i < 4; i++) M.hunted(w, a); w.get(a, 'Skills').hunt = 0.7; dia(); out.logro = [H.aim, H.aims];
    let n = 0; const B = w.get(b, 'Brain').hum; w.get(b, 'Genes').mind.social = 0.15; while (B.aim && n++ < 60) dia(); out.larga = [n, B.aims?.at(-1)]; S.select(a); return { ...out, p: w.get(a, 'Position') };
  });
  console.log(JSON.stringify(r, null, 1)); ver(r.cuatro[0] === 'hunter' && r.cuatro[1] === 'family' && r.cuatro[2] === 'town' && r.cuatro[3] === null, 'cada uno toma la que va con él, o ninguna'); ver(r.irse[0] > r.irse[1], 'la meta suma ganas de irse'); ver(r.logro[1]?.[0]?.how === 'done', 'la logra'); ver(r.larga[1]?.how === 'left', 'y si no va con él, la suelta');
  await foto(pag, 'metas', r.p.x, r.p.y, 5); await boton(pag, 'Vida'); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'metas-ficha.png') }); await pag.close();
}
if (parte('pueblos')) {                                                    // tres pueblos de orcos iguales: uno comercia, a otro lo atacan, a otro no le pasa nada. Y uno que se muda.
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), C = await mod('world/customs'), P = await mod('world/peoples'), W = await mod('world/race-army'), N = await mod('world/tidings'), M = await mod('ai/mind'), out = {};
    for (let i = 0; i < 24; i++) S.summon(at[0] + i % 5, at[1] + (i / 5 | 0), 'orc'); S.simulate(200);
    const F = A.folk('orc'), T = [0, 1, 2].map(k => ({ id: 70 + k, center: at, race: 'orc', relations: {}, faction: { name: 'Pueblo ' + k }, log: [] })), root = { id: 60, center: null, rivals: T, relations: {} }, afuera = { id: 99, center: at, faction: { name: 'Afuera' }, relations: {} };
    F.forEach((e, i) => { w.get(e, 'Home').village = 70 + i % 3; }); let t = S.clock.tick - S.clock.tick % 300 + 250;
    C.customSystem(w, root, t); const paso = () => { t += 300; C.customSystem(w, root, t); }, dias = n => { for (let k = 0; k < n * 12; k++) paso(); }, guerra = v => W.warriorsWanted(w, S.grid, v, t), miran = v => +P.regard(w, S.grid, v, afuera, t).k.toFixed(2);
    out.antes = T.map(v => [guerra(v), miran(v)]);
    for (let d = 0; d < 8; d++) { T[0].relations[99] = { ...T[0].relations[99], state: 'neutral', trades: d + 1 }; T[1].raidedAt = t; F.forEach((e, i) => { if (i % 3 < 2) N.hear(w, root, e, { id: 'n' + d, k: i % 3 ? 'raid' : 'deal', t: 70 + i % 3, at: t }, { tp: 'Pueblo', foe: 99, place: 'Afuera', race: null }, { saw: 1 }, t); }); dias(1); }
    delete T[0].relations[99].trades; T[0].past.s.deals = 0;                // que a la hora de mirar, lo distinto sea la costumbre y no los tratos con ese
    out.costumbres = T.map(v => v.customs); out.guerreros = T.map(guerra); out.enojo = T.map(v => +C.angerK(v).toFixed(2)); out.miran = T.map(miran); out.ficha = T.map(v => C.customRows(v)); out.log = T.map(v => v.log.map(q => q.text));
    const dos = F.filter((e, i) => i % 3 === 1).map(e => C.useOf(w, e, 'arms')); out.cadaUno = [Math.min(...dos), Math.max(...dos)];
    const x = F[1]; w.get(x, 'Home').village = 70; const era = C.useOf(w, x, 'arms'); dias(16); out.muda = [era, C.useOf(w, x, 'arms'), T[1].customs.arms, C.useOf(w, x, 'trade')]; dias(80); out.aLosDiezAnios = T.map(v => v.customs);
    F.forEach((e, i) => { w.get(e, 'Home').village = S.village.race ? S.village.id ?? 0 : S.village.rivals.find(q => q?.race === 'orc').id; }); return out;
  });
  console.log(JSON.stringify(r, null, 1)); const c = r.costumbres; ver(c[0].trade > 0.3 && c[1].arms > 0.3 && Math.max(...Object.values(c[2])) < 0.05, 'cada pueblo con su costumbre'); ver(r.guerreros[1] > r.guerreros[2] && r.guerreros[0] <= r.guerreros[2], 'el atacado se arma más'); ver(r.enojo[0] < 0 && r.miran[0] > r.miran[2] && r.miran[1] < r.miran[2], 'el que comercia es más pacífico'); ver(r.cadaUno[1] - r.cadaUno[0] > 0.1, 'y no todos lo toman igual'); ver(r.muda[1] < r.muda[2] + 0.05 && r.muda[3] > 0.05, 'el que se muda agarra lo del pueblo nuevo');
  await pag.evaluate(async () => { const C = await import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/customs.js'))), { w } = A, S = __sb, v = S.village.race ? S.village : S.village.rivals.find(q => q?.race === 'orc'); for (const e of A.folk('orc')) (w.get(e, 'Brain').hum ??= { y: {} }).use = { trade: 0.5, host: 0.3, arms: -0.1 }; v.past = { raids: 0, deals: 9, aids: 1, hungers: 0, s: {} }; C.customSystem(w, S.village, S.clock.tick - S.clock.tick % 300 + 250); });
  await pag.locator('button:has-text("Civilizaciones")').last().click(); await pag.waitForTimeout(400); await pag.locator('button:has-text("Pueblos")').first().click(); await pag.waitForTimeout(500); const t = pag.locator('[data-town]').first(); if (await t.count()) await t.click(); await pag.waitForTimeout(500); await pag.locator('text=Sus costumbres').first().click(); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(salida, 'pueblos-ficha.png') });
  await pag.close();
}
if (parte('dias')) {
  const pag = await abrir();
  await pag.evaluate(() => { const S = __sb, { at } = A; let k = 0; for (const r of [null, 'orc', 'elf', 'dwarf', 'alien', 'neander']) { const a = k++ / 6 * 6.283, m = S.grid; let x = at[0] + Math.round(Math.cos(a) * 34), y = at[1] + Math.round(Math.sin(a) * 26); for (let t = 0; t < 40 && !(m.inside(x, y) && m.passable(x, y)); t++) { x += Math.sign(at[0] - x); y += Math.sign(at[1] - y); } for (let i = 0; i < (r ? 6 : 9); i++) S.summon(x + i % 3, y + (i / 3 | 0), r ?? undefined); } });
  const t0 = await pag.evaluate(() => Object.fromEntries([null, 'orc', 'elf', 'dwarf', 'alien', 'neander'].map(r => [r, A.folk(r).length]))); console.log('llegan', JSON.stringify(t0));
  const N = {};
  for (let f = dias * 3600; f > 0; f -= 60) { await pag.evaluate(() => __sb.simulate(60)); const q = await pag.evaluate(() => [null, 'orc', 'elf', 'dwarf', 'alien', 'neander'].flatMap(r => A.folk(r).map(e => r + ':' + A.job(e)))); for (const k of q) N[k] = (N[k] ?? 0) + 1; }
  for (const r of Object.keys(t0)) console.log(r, Object.entries(N).filter(([k]) => k.startsWith(r + ':')).sort((a, b) => b[1] - a[1]).map(([k, n]) => k.split(':')[1] + ' ' + n).join(', '));
  console.log('quedan', JSON.stringify(await pag.evaluate(() => Object.fromEntries([null, 'orc', 'elf', 'dwarf', 'alien', 'neander'].map(r => [r, A.folk(r).length])))), JSON.stringify(await pag.evaluate(() => __sb.map.eth?.seAgarran ?? 0)));
  console.log('metas', JSON.stringify(await pag.evaluate(() => { const N = {}; for (const e of A.w.query('Person', 'Brain')) { const H = A.w.get(e, 'Brain').hum ?? {}, r = A.w.get(e, 'Person').race ?? 'gente'; for (const k of [H.aim?.k ?? 'ninguna', ...(H.aims ?? []).map(q => q.k + ' ' + q.how)]) N[r + ' ' + k] = (N[r + ' ' + k] ?? 0) + 1; } return N; })));
  console.log('costumbres', JSON.stringify(await pag.evaluate(() => [__sb.village, ...(__sb.village?.rivals ?? [])].filter(v => v?.center).map(v => [v.race ?? 'gente', v.customs, v.past]))));
  console.log('recuerdos', JSON.stringify(await pag.evaluate(() => { const N = {}; for (const q of [...__sb.world.query('Brain')].map(e => __sb.world.get(e, 'Brain')).concat(__sb.grid.critters)) for (const k in q.ways ?? {}) if (k !== 'n') N[k + ' ' + q.ways[k].why] = (N[k + ' ' + q.ways[k].why] ?? 0) + 1; for (const e of __sb.world.query('Person', 'Brain')) for (const m of __sb.world.get(e, 'Brain').hum?.life ?? []) { const k = m.k + (m.told ? ' contado' : ''); N[k] = (N[k] ?? 0) + 1; } return N; })));
  await pag.close();
}
await nav.close(); srv.close(); console.log(malo.length ? 'ERRORES ' + malo.slice(0, 5).join('\n') : 'sin errores'); process.exit(malo.length ? 1 : 0);
