// Las noticias de boca en boca (world/tidings.js): node herramientas/noticias.mjs [semilla] [días] [carpeta]    Con PARTE=ataque (o rumores, secretos, guerra, diarias, dias) hace solo esa parte.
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
    await pag.locator('button:has-text("Civilizaciones")').last().click(); await pag.waitForTimeout(400); await pag.locator('button:has-text("Pueblos")').first().click(); await pag.waitForTimeout(500); const t = pag.locator('[data-town]').first(); if (await t.count()) await t.click(); await pag.waitForTimeout(500); await pag.locator('text=Noticias').first().click().catch(() => {}); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(salida, 'pueblo.png') });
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
if (parte('secretos')) {   // cada uno de veinte tiene algo para esconder: quién lo cuenta, quién se lo calla y quién miente; y qué pasa cuando lo descubren
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), N = await mod('world/tidings'), B = await mod('world/social'), out = { corrio: {}, robo: {}, mando: {} };
    for (let i = 0; i < 20; i++) S.summon(at[0] + i % 5, at[1] + (i / 5 | 0)); S.simulate(300); const P = A.folk(null), v = S.village, t = v.id ?? 0, T = S.clock.tick, sabe = (e, id) => N.newsOf(w, e).find(q => q.id === id), limpia = () => { for (const e of P) { const H = (w.get(e, 'Brain').hum ??= { y: {} }); H.news = []; H.liars = undefined; H.wrong = undefined; } }, mas = (o, k) => (o[k] = (o[k] ?? 0) + 1);
    const raid = { tp: 'X', foe: 77, place: 'Otro', race: null, n: 3 }, L = P.find(e => w.has(e, 'Leader')) ?? P[0]; const mentirosos = [], acusan = []; out.seCorre = []; out.culpas = [];
    for (let k = 0; k < 5; k++) for (let i = 0; i < 20; i++) {
      const a = P[i], o = P[(i + 1 + k) % 20], z = P[(i + 7) % 20]; limpia(); const T1 = T + k * 77;
      N.hear(w, v, a, { id: 'c', k: 'raid', t, at: T1 }, { ...raid, ran: 1 }, { saw: 1 }, T1); let d = N.tellNews(w, v, a, o, T1)?.d; if (d) { mas(out.corrio, d.hero === a ? 'miente' : d.runs?.includes(a) ? 'lo cuenta' : 'lo calla'); if (d.hero === a) mentirosos.push([a, o, z, T1]); } limpia();
      B.bond(w, a, z, -0.3, false); N.hear(w, v, a, { id: 'h', k: 'theft', t, at: T1 }, { tp: 'X', who: a, name: A.name(a), vict: P[(i + 9) % 20], victN: 'V' }, { saw: 1 }, T1); d = N.tellNews(w, v, a, o, T1)?.d; mas(out.robo, !d ? 'lo calla' : d.who === a ? 'lo confía' : 'acusa a otro'); if (d && d.who !== a) acusan.push([a, o, P[(i + 9) % 20], d.who, T1]); B.bond(w, a, z, 0.3, false); limpia();
      N.hear(w, v, a, { id: 'x', k: 'exile', t, at: T1 }, { tp: 'X', who: z, name: 'Z', by: a, byN: A.name(a), how: 'gone', kind: 'exile' }, { saw: 1 }, T1); d = N.tellNews(w, v, a, o, T1)?.d; mas(out.mando, !d ? 'lo calla' : d.how === 'gone' ? 'dice la verdad' : 'dice que se fue solo');
    }
    for (const mentiroso of mentirosos.slice(0, 6)) { limpia();                                             // le miente a o, y z, que lo vio correr, se lo cuenta después
      const [a, o, z, T1] = mentiroso, F = { id: 'c', k: 'raid', t, at: T1 }; N.hear(w, v, a, F, { ...raid, ran: 1 }, { saw: 1 }, T1); N.tellNews(w, v, a, o, T1); const antes = B.opinion(w, o, a); B.bond(w, o, z, 0.8, false);
      N.hear(w, v, z, F, { ...raid, runs: [a] }, { saw: 1 }, T1); w.get(z, 'Brain').hum.news[0].arg = undefined; out.dijo = N.newsRows(w, o, v)[0]; out.elMentiroso = N.newsRows(w, a, v)[0]; N.tellNews(w, v, z, o, T1); out.descubre = { sabe: N.newsRows(w, o, v), cae: B.opinion(w, o, a) - antes, leCree: N.faithIn(w, o, a, T1), enUnosDias: N.faithIn(w, o, a, T1 + 12 * 3600) }; for (let k = 0; k < 2; k++) for (const e of P) if (![a, o, z].includes(e)) N.tellNews(w, v, o, e, T1); out.seCorre.push(P.map(e => N.newsOf(w, e).filter(q => q.k === 'liar').length).reduce((x, y) => x + y));
    }
    for (const acusa of acusan.slice(0, 6)) { limpia();                                                 // el ladrón acusa a otro delante de la víctima, y un testigo lo aclara
      const [a, , vic, x, T1] = acusa, F = { id: 'h', k: 'theft', t, at: T1 }, d = { tp: 'X', who: a, name: A.name(a), vict: vic, victN: A.name(vic) }, z = P.find(e => ![a, vic, x].includes(e)); N.hear(w, v, vic, F, { ...d, who: x, name: A.name(x) }, { from: a, c: 0.6 }, T1); const H = w.get(vic, 'Brain').hum; const c = [H.wrong?.who === x]; B.bond(w, vic, z, 0.9, false); B.bond(w, z, a, -B.opinion(w, z, a), false); N.hear(w, v, z, F, d, { saw: 1 }, T1); out.conto = !!N.tellNews(w, v, z, vic, T1) || N.newsOf(w, z)[0]; c.push(H.wrong?.who === a); out.culpas.push(c); if (c[0] && c[1]) out.aclarado = N.newsRows(w, vic, v);
    }
    limpia(); const id0 = v.talk?.length ?? 0; N.newsTheft(w, v, P[3], P[4], false, T); out.dormido = { victima: !!N.newsOf(w, P[4])[0], testigos: P.filter(e => N.newsOf(w, e).length).length }; out.ficha = N.newsRows(w, P[3], v); out.pueblo = N.talkRows(w, v, P, T).rows[0];
    limpia(); v.talk = []; const g = S.grid; for (let k = 0; k < 60 && !(g.eth?.robaComida > 0); k++) { P.forEach((e, i) => { if (!w.has(e, 'Needs')) return; w.get(e, 'Needs').hunger = i < 8 ? 0.05 : 0.8; w.get(e, 'Inventory').items = i < 8 ? {} : { berries: 3 }; const st = w.get(e, 'Home')?.storage; if (st != null && w.has(st, 'Inventory')) w.get(st, 'Inventory').items = {}; }); S.simulate(20); } out.deVerdad = { robos: g.eth?.robaComida ?? 0, sale: N.talkRows(w, v, P, S.clock.tick)?.rows };   // y un robo que sale solo, por hambre
    if (mentirosos[0]) { const [a, o] = mentirosos[0], T1 = mentirosos[0][3]; N.hear(w, v, a, { id: 'c', k: 'raid', t, at: T1 }, { ...raid, ran: 1 }, { saw: 1 }, T1); N.tellNews(w, v, a, o, T1); S.select(a); out.p = w.get(a, 'Position'); } return out;
  });
  if (r.p) { await foto(pag, 'mentira', r.p.x, r.p.y, 5); await boton(pag, 'Mente'); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'mentira.png') }); }
  console.log(JSON.stringify(r, null, 1));
  ver(['miente', 'lo cuenta', 'lo calla'].every(k => r.corrio[k]), 'del que corrió: unos lo cuentan, otros lo callan y otros mienten'); ver(r.robo['lo calla'] > r.robo['acusa a otro'], 'el que robó casi siempre se lo calla'); ver(r.descubre?.cae < -0.1 && r.descubre.leCree < 0.6 && r.descubre.enUnosDias > 0.85, 'si lo descubren pierde la confianza, y la recupera con los días'); ver(r.seCorre.some(n => n > 1), 'y se corre la voz'); ver(!r.deVerdad.robos || r.deVerdad.sale?.length, 'el robo que sale solo se anota'); ver(!r.dormido.victima, 'la víctima que dormía no se entera sola'); ver(r.culpas.some(c => c[0] && c[1]), 'primero le echa la culpa al inocente y después al ladrón');
  await pag.close();
}
if (parte('guerra')) {   // empieza una guerra entre dos reinos y después hacen las paces: quién lo sabe en cada momento, y qué cree el que no
  const pag = await abrir();
  const r = await pag.evaluate(async dias => {
    const S = __sb, { w, at } = A, g = S.grid, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), D = await mod('world/diplomacy'), N = await mod('world/tidings'), out = {};
    for (let i = 0; i < 14; i++) S.summon(at[0] + i % 4, at[1] + (i / 4 | 0)); S.simulate(300); const casa = A.folk(null), v = S.village;
    let lejos = null; for (let r = 40; r < 70 && !lejos; r += 2) for (let a = 0; a < 6.28 && !lejos; a += 0.2) { const x = Math.floor(at[0] + Math.cos(a) * r), y = Math.floor(at[1] + Math.sin(a) * r); if ([0, 1, 2, 3].every(i => [0, 1].every(j => g.inside(x + i, y + j) && g.passable(x + i, y + j)))) lejos = [x, y]; }
    for (let i = 0; i < 8; i++) S.summon(lejos[0] + i % 4, lejos[1] + (i / 4 | 0)); S.simulate(300); const ellos = A.folk(null).filter(e => !casa.includes(e)), u = (v.rivals ?? []).find(q => q && (q.id ?? 0) === w.get(ellos[0], 'Home').village);
    casa.slice(7).forEach((e, i) => { const q = w.get(e, 'Position'); let put = null; for (let r = 26; r < 50 && !put; r += 2) for (let a = i; a < i + 6 && !put; a += 0.3) { const x = Math.floor(at[0] + Math.cos(a) * r), y = Math.floor(at[1] + Math.sin(a) * r); if (g.inside(x, y) && g.passable(x, y)) put = [x, y]; } q.x = put[0] + 0.5; q.y = put[1] + 0.5; w.get(e, 'Mover').path = []; w.get(e, 'Brain').job = null; });
    const vivos = L => L.filter(e => w.has(e, 'Health') && !w.has(e, 'Carcass') && (w.get(e, 'Home')?.village ?? -1) >= 0), cuenta = (L, a, b) => { const o = {}; for (const e of vivos(L)) { const k = N.believes(w, e, v, a, b, S.clock.tick); o[k] = (o[k] ?? 0) + 1; } return o; };
    const paso = (st, h) => { D.setState(v, v, u, st, S.clock.tick, 'prueba'); S.simulate(40); const L = [cuenta(casa, v, u)]; for (let i = 0; i < h; i++) { S.simulate(300); L.push(cuenta(casa, v, u)); } return L; };
    out.guerra = paso('war', dias * 6); out.fichaGuerra = N.talkRows(w, v, vivos(casa), S.clock.tick)?.rows; out.paz = paso('neutral', dias * 6); out.ficha = N.talkRows(w, v, vivos(casa), S.clock.tick)?.rows; out.ellos = cuenta(ellos, u, v); out.uno = vivos(casa).map(e => N.newsRows(w, e, v)).sort((a, b) => b.length - a.length)[0]; out.piensa = [...new Set(vivos(casa).map(e => { const q = N.newsOf(w, e).filter(q => q.k === 'war').at(-1); return q ? N.newsThought(w, e, q.got) || N.newsThought(w, e, q.got + 300) : ''; }))]; return out;
  }, dias);
  console.log(JSON.stringify(r, null, 1)); const f = r.guerra[0], q = r.paz[0];
  ver(f.war > 0 && f.neutral > 0, 'cuando empieza, unos lo saben y otros no'); ver(r.guerra.at(-1).war > f.war, 'la guerra se va sabiendo'); ver(q.war > 0 && q.neutral > 0, 'cuando termina, alguno todavía cree que siguen en guerra'); ver((r.paz.at(-1).war ?? 0) < q.war, 'y la paz se va sabiendo');
  await pag.close();
}
if (parte('diarias')) {   // lo de todos los días: una fiera, una pelea, una pareja que se sospecha y un invento; quién cuenta la verdad y quién no
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, mod = n => import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/' + n + '.js'))), N = await mod('world/tidings'), B = await mod('world/social'), out = { fiera: {}, mato: {}, empezo: {}, perdio: {}, frases: [] };
    for (let i = 0; i < 20; i++) S.summon(at[0] + i % 5, at[1] + (i / 5 | 0)); S.simulate(300); const P = A.folk(null), v = S.village, t = v.id ?? 0, T = S.clock.tick, limpia = () => { v.talk = []; for (const e of P) { const H = (w.get(e, 'Brain').hum ??= { y: {} }); H.news = []; H.liars = H.wrong = H.venom = undefined; } }, mas = (o, k) => (o[k] = (o[k] ?? 0) + 1), dos = (a, b, k) => B.bond(w, a, b, k - B.opinion(w, a, b), false);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 20; i++) { const a = P[i], o = P[(i + 1 + k) % 20], z = P[(i + 7) % 20], T1 = T + k * 77, d = { tp: 'X', who: a, name: A.name(a), F: w.get(a, 'Sex').sex === 'F', beast: 'boar', n: 1 }; let q;
      limpia(); N.hear(w, v, a, { id: 'f', k: 'beast', t, at: T1 }, { ...d, end: 'ran' }, { saw: 1 }, T1); q = N.newsOf(w, a)[0]; const said = N.newsOf(w, a) && (N.tellNews(w, v, a, z, T1), N.newsOf(w, z).find(x => x.id === 'f')); mas(out.fiera, !said ? 'lo calla' : said.d.end === 'stood' ? 'miente' : 'lo cuenta'); if (q.lied && out.frases.length < 2) out.frases.push(N.newsRows(w, a, v)[0][1]);
      limpia(); N.hear(w, v, a, { id: 'f', k: 'beast', t, at: T1 }, { ...d, end: 'hunt', beast: 'moose', pals: ['Uno', 'Dos'] }, { saw: 1 }, T1); N.tellNews(w, v, a, z, T1); q = N.newsOf(w, z).find(x => x.id === 'f'); mas(out.mato, q?.d.solo ? 'dice que solo' : 'dice la verdad'); if (q && out.frases.length < 4) out.frases.push(N.sayNews(q));
      if (z === o) continue; limpia(); N.newsBrawl(w, v, a, o, 'enojo', a, null, T1); for (const e of P) if (e !== a && e !== o) w.get(e, 'Brain').hum.news = []; N.tellNews(w, v, a, z, T1); q = N.newsOf(w, z).find(x => x.k === 'brawl'); mas(out.empezo, !q ? 'lo calla' : q.d.who !== a ? 'le echa la culpa al otro' : 'dice la verdad'); mas(out.perdio, !q ? 'lo calla' : q.d.won === a ? 'dice que ganó' : 'dice la verdad'); }
    const [a, b, c, x, y] = P; limpia();                                 // el que no soporta a x inventa que le robó; y, que quiere a x, se lo avisa
    for (const e of P) if (e !== a) dos(a, e, 0); dos(a, x, -1); dos(y, x, 0.8); dos(y, a, 0.6); dos(b, x, 0); w.get(a, 'Mood').stress = 0.8; let inventó = null; for (let k = 0; k < 40 && !inventó; k++) { w.get(a, 'Brain').hum.venom = 0; N.tellNews(w, v, a, y, T + k * 50); inventó = v.talk.find(q => q.d.made === a); }
    out.invento = inventó && { queda: N.newsRows(w, a, v)[0], pueblo: N.talkRows(w, v, P, T)?.rows[0], oyó: N.newsRows(w, y, v)[0] }; if (inventó) { if (!N.newsOf(w, y).find(q => q.id === inventó.id)) N.hear(w, v, y, inventó, { ...inventó.d, made: undefined }, { from: a, c: 0.7 }, T); const y0 = N.newsOf(w, y).find(q => q.id === inventó.id); y0.c = 0.9; if (y0.take === 'doubt') y0.take = 'calm'; dos(x, y, 0.9); N.tellNews(w, v, y, x, T); out.acusado = N.newsRows(w, x, v); }
    limpia(); const M = P.find(e => w.get(e, 'Sex').sex === 'M' && e !== a), F = P.find(e => w.get(e, 'Sex').sex === 'F' && e !== a), C = P.find(e => e !== M && e !== F); const f0 = [M, F, C].map(e => w.get(e, 'Family').partner); w.get(C, 'Family').partner = F; w.get(F, 'Family').partner = C;
    N.hear(w, v, C, { id: 'p', k: 'pair', t, at: T }, { tp: 'X', who: M, name: A.name(M), wth: F, wthN: A.name(F) }, { from: a, c: 0.9 }, T); out.pareja = [N.newsRows(w, C, v)[0], w.get(C, 'Brain').hum.wrong ?? null]; [M, F, C].forEach((e, i) => (w.get(e, 'Family').partner = f0[i])); N.newsBrawl(w, v, a, b, 'enojo', b, null, T); N.newsHunt(w, v, a, 'moose', [b, c], T); w.get(a, 'Brain').hum.news.push({ ...N.newsOf(w, a)[0], id: 'z', k: 'beast', at: T, got: T, d: { tp: 'X', who: a, name: A.name(a), F: w.get(a, 'Sex').sex === 'F', beast: 'bear', n: 1, end: 'ran' }, take: 'own', lied: { why: 'por vergüenza', n: 1 } }); S.select(a); out.p = w.get(a, 'Position'); return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await foto(pag, 'diarias', r.p.x, r.p.y, 5); await boton(pag, 'Mente'); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'diarias.png') });
  ver(['miente', 'lo cuenta', 'lo calla'].every(k => r.fiera[k]), 'del que corrió de la fiera: unos lo cuentan, otros lo callan y otros mienten'); ver(r.mato['dice que solo'] && r.mato['dice la verdad'], 'el que cazó con otros a veces dice que fue solo'); ver(r.empezo['le echa la culpa al otro'] && r.empezo['dice la verdad'], 'el que empezó la pelea a veces le echa la culpa al otro'); ver(r.invento, 'el que no lo soporta le inventa un robo'); ver(r.acusado?.length > 1, 'el acusado se entera y sabe quién miente'); ver(/celos|confía/.test(r.pareja[0][1]), 'la pareja oye el rumor y lo toma a su modo');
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
