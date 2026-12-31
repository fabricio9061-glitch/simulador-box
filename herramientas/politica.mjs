// Cómo se gobiernan los pueblos (src/world/polity.js): node herramientas/politica.mjs [semilla] [días] [carpeta]
// PARTE=llegan: pone varios pueblos de cada raza y mira qué eligen la primera noche. PARTE=cambia: arma a mano cada cambio (votar, ceder, revuelta, a la fuerza, morir quien guía).
// PARTE=dias: una isla con dos pueblos de la gente y uno de orcos, varios días sola. RAZAS=orc,elf achica la primera.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 3), salida = process.argv[4] ?? '/tmp/politica', parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
async function abrir(seed = semilla) {
  const pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' });
  pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(([seed]) => { performance.setResourceTimingBufferSize(5000); localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [seed]);
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  await pag.evaluate(() => {
    const S = __sb, w = S.world, m = S.grid, W = m.w ?? m.W, H = m.h ?? m.H; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
    const all = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]);
    const at = []; for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 48)) at.push([x, y]);   // lugares lejos entre sí: cada uno es un pueblo
    window.P = { at, w, towns: () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean), pon: (k, raza, n) => { for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), raza === 'human' ? undefined : raza); },
      folk: v => [...w.query('Person', 'Health', 'Home', 'Brain')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass')), name: e => w.get(e, 'Person')?.name ?? '-', head: v => (v.race ? v.head : v.leader),
      cuenta: v => ({ pueblo: v.faction?.name ?? 'Valdoro', raza: v.race ?? 'human', n: P.folk(v).length, way: v.polity?.k ?? null, by: v.polity?.by, votos: v.polity && `${v.polity.n}/${v.polity.of}`, head: P.name(P.head(v)), pol: w.get(P.head(v), 'Leader')?.pol, seats: v.polity?.seats?.length, rey: v.polity?.king != null ? P.name(v.polity.king) : undefined, tuvo: (v.polities ?? []).map(q => q.k + ':' + q.by).join(' ') }) };
  });
  return pag;
}
const ficha = async (pag, sec) => { await pag.locator(`.panel button:has-text("${sec}"), button:has-text("${sec}")`).first().click({ timeout: 3000 }).catch(() => {}); await pag.waitForTimeout(400); };

if (parte('llegan')) for (const raza of (process.env.RAZAS ?? 'human,orc,elf,dwarf,alien,neander').split(',')) {
  const pag = await abrir(), r = await pag.evaluate(raza => { const n = Math.min(5, P.at.length); for (let k = 0; k < n; k++) P.pon(k, raza, 7); for (let i = 0; i < 36; i++) { __sb.simulate(100); if (P.towns().every(v => v.polity) && i > 2) break; } __sb.simulate(400); return P.towns().map(P.cuenta); }, raza);
  console.log(raza, r.map(q => `${q.way}(${q.votos}, ${q.head}${q.pol ? ' ' + q.pol : ''}${q.seats ? ' x' + q.seats : ''})`).join(' · ')); ver(r.every(q => q.way || q.n < 3), `${raza}: todos eligieron la primera noche`); await pag.close();
}
if (parte('cambia')) {
  const pag = await abrir(), r = await pag.evaluate(async () => {
    const S = __sb, { w } = P, url = n => [...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes(n)), { WAYS } = await import(url('/world/polity.js')), { bond } = await import(url('/world/social.js')), out = [];
    const { hourOf } = await import(url('/core/calendar.js')), { politySystem } = await import(url('/world/polity.js'));
    P.pon(0, 'human', 9); S.simulate(320); const v = P.towns()[0], noche = () => { let t = Math.ceil(S.clock.tick / 100) * 100; while (hourOf(t) < 19 || hourOf(t) >= 21) t += 100; v.polDay = null; politySystem(w, S.village, t); S.simulate(320); };   // la noche se llama sola, sin esperar el día entero
    noche(); out.push(['llegada', P.cuenta(v)]);
    const F = () => P.folk(v), quiere = (e, k, x = 0.6) => { const H = (w.get(e, 'Brain').hum ??= { y: {} }); H.pol = { d: Object.fromEntries(Object.keys(WAYS).map(q => [q, q === k ? x : -0.6])) }; }, sano = () => { for (const e of F()) Object.assign(w.get(e, 'Needs'), { hunger: 0.9, thirst: 0.9, energy: 0.9 }); };
    const pone = (k, temper) => { const L = v.leader; v.polity = { k, at: S.clock.tick - 9 * 3600, by: 'talk', n: 5, of: 9, votedAt: S.clock.tick }; v.askedAt = v.grabbedAt = null; if (L != null) w.get(L, 'Person').temper = temper; return L; };
    const prueba = (nombre, k, temper, todos, antes = () => {}) => { const L = pone(k, temper); sano(); F().forEach(e => quiere(e, e === L ? k : todos)); antes(L); noche(); out.push([nombre, P.cuenta(v), v.log.slice(-4).map(q => q.text), P.name(L)]); };
    prueba('votan pasar a rey', 'vote', 'justo', 'crown');
    prueba('el rey generoso cede', 'crown', 'generoso', 'vote');
    prueba('el rey tirano no quiere: revuelta', 'crown', 'tirano', 'council', L => { const M = w.get(L, 'Genes').mind; M.social = 0.1; M.bold = 0.9; });
    prueba('uno se queda con todo', 'folk', 'justo', 'folk', L => { const G = F().filter(e => e !== L && !w.has(e, 'Pregnancy')), a = G[0]; for (const e of F()) w.get(e, 'Genes').mind.bold = 0.2; for (const e of G.slice(0, 3)) { quiere(e, 'force'); if (e !== a) bond(w, e, a, 0.8); w.get(e, 'Genes').mind.bold = 0.8; } Object.assign(w.get(a, 'Genes').mind, { bold: 0.98, social: 0.6, active: 0.8, nervous: 0.1 }); });
    { pone('vote', 'justo'); sano(); v.polity.votedAt = S.clock.tick - 9 * 3600; F().forEach(e => quiere(e, 'vote')); S.simulate(620); out.push(['elecciones a su tiempo', P.cuenta(v), v.log.slice(-2).map(q => q.text)]); }
    for (const k of Object.keys(WAYS)) { const L = pone(k, 'justo'); F().forEach(e => quiere(e, k)); F().filter(e => e !== L).forEach(e => { w.get(e, 'Health').hp = w.get(e, 'Health').max; }); S.simulate(320); w.get(v.leader, 'Health').hp = 0; S.simulate(620); if (F().length < 7) P.pon(0, 'human', 2); out.push([`muere quien guía (${k})`, P.cuenta(v), v.log.slice(-4).map(q => q.text)]); }
    return out;
  });
  for (const q of r) console.log(JSON.stringify(q)); const de = n => r.find(q => q[0].startsWith(n))[1];
  ver(de('votan').way === 'crown', 'votan y queda un rey'); ver(de('el rey gen').way === 'vote', 'el generoso cede'); ver(de('el rey tir').way === 'council' && de('el rey tir').seats > 1, 'al tirano lo sacan y queda un consejo'); ver(de('uno').way === 'force', 'uno se queda con el mando'); ver(r.filter(q => q[0].startsWith('muere')).every(q => q[1].head !== '-'), 'si muere quien guía, sigue otro'); await pag.close();
}
if (parte('fotos')) for (const [n, width, height] of [['compu', 1280, 800], ['celular', 390, 844]]) {
  const pag = await abrir(); await pag.setViewportSize({ width, height });
  await pag.evaluate(async () => { const S = __sb, { w } = P, url = n => [...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes(n)), { hourOf } = await import(url('/core/calendar.js')), { politySystem } = await import(url('/world/polity.js')); P.pon(0, 'human', 8); S.simulate(320); const v = P.towns()[0]; let t = Math.ceil(S.clock.tick / 100) * 100; while (hourOf(t) < 19 || hourOf(t) >= 21) t += 100; politySystem(w, S.village, t); v.polity.k = 'council'; v.recall = {}; S.simulate(620); S.select(P.head(v)); });
  await pag.waitForTimeout(800); await ficha(pag, 'Mente'); await pag.screenshot({ path: path.join(salida, `persona-${n}.png`) }); console.log(await pag.locator('#panel').innerText().then(t => t.slice(0, 1500)));
  await pag.evaluate(() => __sb.town?.(0)); await pag.waitForTimeout(800); await ficha(pag, 'Cómo se gobiernan'); await pag.screenshot({ path: path.join(salida, `pueblo-${n}.png`) }); await pag.close();
}
if (parte('dias')) {
  const pag = await abrir(); await pag.evaluate(() => { P.pon(0, 'human', 8); P.pon(1, 'human', 7); P.pon(2, 'orc', 7); });
  for (let d = 0; d < dias; d++) { const t = Date.now(); console.log(`día ${d + 1}`, JSON.stringify(await pag.evaluate(() => { for (let i = 0; i < 36; i++) __sb.simulate(100); return P.towns().map(P.cuenta); })), Math.round((Date.now() - t) / 1000) + ' s'); }
  console.log((await pag.evaluate(() => P.towns().map(v => `${v.faction?.name}: ` + (v.log ?? []).map(q => `[${q.day}] ${q.text}`).join(' | ')))).join('\n'));
  await pag.evaluate(() => { const v = P.towns()[0]; __sb.select(P.head(v)); }); await pag.waitForTimeout(600); await ficha(pag, 'gobernarse'); await pag.screenshot({ path: path.join(salida, 'persona.png') });
  await pag.evaluate(() => { const v = P.towns()[0], s = document.querySelector('.stage'), c = __sb.cam; c.z = 4; c.x = s.clientWidth / 2 - v.center[0] * 24; c.y = s.clientHeight / 2 - v.center[1] * 24; }); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, 'pueblo.png') });
  await pag.close();
}
console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
