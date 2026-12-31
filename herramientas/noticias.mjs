// Las noticias de boca en boca (world/tidings.js): node herramientas/noticias.mjs [semilla] [días] [carpeta]    Con PARTE=ataque (o dias) hace solo esa parte.
// ataque: entran tres de otro reino a un pueblo de doce; mira quién lo vio, y cuántos se van enterando en los días siguientes (días, 3 de fábrica) y qué piensa cada uno.
// dias: dos pueblos de gente y dos razas por su cuenta; cuenta qué noticias corrieron, cuántos saben cada una y qué costumbres quedaron.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/noticias', parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q);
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


if (parte('ataque')) {
  const pag = await abrir();
  const r = await pag.evaluate(async dias => {
    const S = __sb, { w, at } = A, g = S.grid, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), D = await mod('world/diplomacy'), N = await mod('world/tidings'), out = {};
    for (let i = 0; i < 12; i++) S.summon(at[0] + i % 4, at[1] + (i / 4 | 0)); S.simulate(300); const casa = A.folk(null), v = S.village;
    let lejos = null; for (let r = 34; r < 70 && !lejos; r += 2) for (let a = 0; a < 6.28 && !lejos; a += 0.2) { const x = Math.floor(at[0] + Math.cos(a) * r), y = Math.floor(at[1] + Math.sin(a) * r); if ([0, 1, 2, 3].every(i => [0, 1].every(j => g.inside(x + i, y + j) && g.passable(x + i, y + j)))) lejos = [x, y]; }
    for (let i = 0; i < 4; i++) S.summon(lejos[0] + i, lejos[1]); S.simulate(300); const ellos = A.folk(null).filter(e => !casa.includes(e)), u = (v.rivals ?? []).find(q => q && (q.id ?? 0) === w.get(ellos[0], 'Home').village);
    for (let k = 0; k < 40 && !(S.clock.hour > 9 && S.clock.hour < 11); k++) S.simulate(150);
    D.setState(v, v, u, 'war', S.clock.tick, 'prueba');
    casa.slice(6).forEach((e, i) => { const q = w.get(e, 'Position'), b = w.get(e, 'Brain'); let put = null; for (let r = 30; r < 50 && !put; r += 2) for (let a = i; a < i + 6 && !put; a += 0.3) { const x = Math.floor(at[0] + Math.cos(a) * r), y = Math.floor(at[1] + Math.sin(a) * r); if (g.inside(x, y) && g.passable(x, y)) put = [x, y]; } q.x = put[0] + 0.5; q.y = put[1] + 0.5; w.get(e, 'Mover').path = []; b.job = null; b.nextThink = 0; });   // la mitad anda lejos
    const p = w.get(casa[3], 'Position'), F = () => casa.filter(e => w.has(e, 'Health') && !w.has(e, 'Carcass')); ellos.slice(0, 3).forEach((e, i) => { const q = w.get(e, 'Position'); for (let a = i; a < 9; a++) { const x = Math.floor(p.x + Math.cos(a) * 6), y = Math.floor(p.y + Math.sin(a) * 6); if (g.passable(x, y)) { q.x = x + 0.5; q.y = y + 0.5; break; } } w.get(e, 'Mover').path = []; w.get(e, 'Brain').job = null; w.get(e, 'Brain').nextThink = 0; });
    for (let k = 0; k < 40; k++) { S.simulate(20); if (v.brewed) break; } for (const e of ellos) if (w.has(e, 'Position')) { const q = w.get(e, 'Position'); q.x = lejos[0] + 0.5; q.y = lejos[1] + 0.5; } D.setState(v, v, u, 'neutral', S.clock.tick, 'prueba');
    for (let k = 0; k < 30 && !v.brewed; k++) S.simulate(20);
    const f = v.talk?.find(q => q.k === 'raid'); if (!f) return { falla: 'no hubo ataque', brew: v.brew, raid: v.raidedAt, t: S.clock.tick }; const T0 = S.clock.tick, sabe = e => N.newsOf(w, e).find(q => q.id === f.id);
    out.gente = F().length; out.vieron = F().map(e => sabe(e)?.saw ?? '-').join(' '); out.saben = [];
    for (let h = 0; h < dias * 12; h++) { out.saben.push(F().filter(sabe).length); S.simulate(300); }
    out.saben.push(F().filter(sabe).length); out.ideas = {}; for (const e of F()) { const q = sabe(e); if (q) out.ideas[q.take] = (out.ideas[q.take] ?? 0) + 1; } out.pueblo = N.talkRows(w, v, F(), S.clock.tick); out.armas = F().map(e => w.get(e, 'Brain').hum?.use?.arms ?? 0);
    const e = F().find(e => sabe(e) && !sabe(e).saw) ?? F()[0]; out.uno = N.newsRows(w, e); out.piensa = F().map(e => { const q = sabe(e); for (let k = 0; q && k < 2; k++) { const s = N.newsThought(w, e, q.got + k * 300); if (s) return s; } return ''; }).filter(Boolean); S.select(e); return { ...out, p: w.get(e, 'Position') };
  }, dias);
  console.log(JSON.stringify(r, null, 1)); if (r.falla) malo.push(r.falla); else {
    ver(r.saben[0] < r.gente, 'al principio no lo saben todos'); ver(r.saben.at(-1) > r.saben[0], 'después se va sabiendo'); ver(Object.keys(r.ideas).length > 1, 'y no todos piensan lo mismo');
    await foto(pag, 'ataque', r.p.x, r.p.y, 5); await boton(pag, 'Mente'); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'uno.png') });
    await pag.locator('button:has-text("Civilizaciones")').last().click(); await pag.waitForTimeout(400); await pag.locator('button:has-text("Pueblos")').first().click(); await pag.waitForTimeout(500); const t = pag.locator('[data-town]').first(); if (await t.count()) await t.click(); await pag.waitForTimeout(500); await pag.locator('text=De qué se habla').first().click().catch(() => {}); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(salida, 'pueblo.png') });
  }
  await pag.close();
}
if (parte('rumores')) {   // una noticia pasa de boca en boca por doce personas, y se mira en qué cambia; después discuten y uno ve vivo al que daban por muerto
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), N = await mod('world/tidings'), out = { n: [], cambios: {}, contaron: 0 };
    for (let i = 0; i < 12; i++) S.summon(at[0] + i % 4, at[1] + (i / 4 | 0)); S.simulate(300); const P = A.folk(null), v = S.village, t = v.id ?? 0, T = S.clock.tick; const sabe = (e, id) => N.newsOf(w, e).find(q => q.id === id);
    for (let k = 0; k < 40; k++) {                                         // cuarenta noticias iguales, cada una por su camino
      const F = { id: 'p' + k, k: 'raid', t, at: T }, d = { tp: 'X', foe: 77, place: 'Otro', race: null, n: 4, hero: P[1], heroN: A.name(P[1]) }; for (const e of P) w.get(e, 'Brain').hum.news = [];
      N.hear(w, v, P[0], F, d, { saw: 1 }, T); for (let i = 0; i < 11; i++) { N.tellNews(w, v, P[i], P[i + 1], T + k * 13 + i); if (!sabe(P[i + 1], F.id)) break; out.contaron++; }
      const L = P.map(e => sabe(e, F.id)).filter(Boolean).at(-1); out.n.push(L.d.n ?? 0); for (const c of N.differs(L.d, d)) out.cambios[c] = (out.cambios[c] ?? 0) + 1; if (L.d.hero == null) out.cambios.olvidaHeroe = (out.cambios.olvidaHeroe ?? 0) + 1;
    }
    const [a, b, c] = P, F = { id: 'z', k: 'raid', t, at: T }, base = { tp: 'X', foe: 77, place: 'Otro', race: null }; for (const e of P) w.get(e, 'Brain').hum.news = [];
    N.hear(w, v, a, F, { ...base, n: 3 }, { saw: 1 }, T); N.hear(w, v, b, F, { ...base, n: 12 }, { from: c, c: 0.4 }, T); N.hear(w, v, c, F, { ...base, n: 12 }, { saw: 1 }, T);
    N.tellNews(w, v, a, b, T); N.tellNews(w, v, a, c, T); out.b = sabe(b, 'z'); out.c = sabe(c, 'z').d.n; out.otra = N.tellNews(w, v, a, c, T); v.talk = [{ ...F, d: { ...base, n: 3, did: [] } }]; out.fila = N.newsRows(w, b, v); out.filaC = N.newsRows(w, c, v); out.pueblo = N.talkRows(w, v, P, T)?.rows;
    N.hear(w, v, a, { id: 'm', k: 'exile', t, at: T }, { tp: 'X', who: b, name: A.name(b), by: c, byN: A.name(c), how: 'dead', kind: 'exile' }, { from: P[4], c: 0.8 }, T); out.antes = sabe(a, 'm').d.how; S.simulate(120); out.despues = sabe(a, 'm').d.how; out.vio = N.newsRows(w, a, v).at(-1); out.tick = S.clock.tick - T; return out;
  });
  console.log(JSON.stringify(r, null, 1));
  ver(r.n.some(n => n > 4), 'la historia se agranda'); ver(r.n.some(n => n === 4), 'y a veces llega igual'); ver(r.b.d.n === 3 && r.b.was, 'al que se lo contaron mal, el que estuvo lo convence'); ver(r.c === 12 && !r.otra, 'el que estuvo no cambia de idea y no lo discuten dos veces'); ver(r.antes === 'dead' && r.despues === 'gone', 've con vida al que daban por muerto');
  await pag.close();
}
if (parte('dias')) {
  const pag = await abrir();
  await pag.evaluate(() => { const S = __sb, { at } = A, m = S.grid; let k = 0; for (const r of [null, null, 'orc', 'dwarf']) { const a = k++ / 4 * 6.283; let x = at[0] + Math.round(Math.cos(a) * 34), y = at[1] + Math.round(Math.sin(a) * 26); for (let t = 0; t < 40 && !(m.inside(x, y) && m.passable(x, y)); t++) { x += Math.sign(at[0] - x); y += Math.sign(at[1] - y); } for (let i = 0; i < 9; i++) S.summon(x + i % 3, y + (i / 3 | 0), r ?? undefined); } });
  const t0 = Date.now(); for (let f = dias * 3600; f > 0; f -= 300) await pag.evaluate(() => __sb.simulate(300));
  console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(await pag.evaluate(async () => {
    const { world: w, village: v, grid, clock } = __sb, N = await import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/tidings.js'))), folk = [...w.query('Person', 'Health')].filter(e => !w.has(e, 'Carcass'));
    return [v, ...(v.rivals ?? []), ...(v.colonies ?? [])].filter(q => q?.center).map(q => { const F = folk.filter(e => (w.get(e, 'Home')?.village ?? 0) === (q.id ?? 0)); return { raza: q.race ?? 'gente', son: F.length, noticias: N.talkRows(w, q, F, clock.tick)?.rows.map(r => r[2] + ' ' + r[1]), costumbres: q.customs, paso: q.past }; }).concat({ cuentan: grid.eth?.cuentaNoticia ?? 0, uno: folk.map(e => N.newsRows(w, e, v)).sort((a, b) => b.length - a.length)[0] });
  }), null, 1));
  await pag.close();
}
await nav.close(); srv.close(); console.log(malo.length ? 'ERRORES ' + malo.slice(0, 5).join('\n') : 'sin errores'); process.exit(malo.length ? 1 : 0);
