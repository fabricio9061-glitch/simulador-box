// Cómo se gobiernan los pueblos (src/world/polity.js): node herramientas/politica.mjs [semilla] [días] [carpeta]
// PARTE=llegan: pone varios pueblos de cada raza y mira qué eligen la primera noche. PARTE=cambia: arma a mano cada cambio (votar, ceder, revuelta, a la fuerza, morir quien guía).
// CASO=viejos|nuevos|muere hace solo una parte de PARTE=cambia (corren a la vez).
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
  const pag = await abrir(), r = await pag.evaluate(async caso => { const va = q => !caso || caso === q;
    const S = __sb, { w } = P, url = n => [...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes(n)), { WAYS } = await import(url('/world/polity.js')), { bond } = await import(url('/world/social.js')), out = [];
    const { hourOf } = await import(url('/core/calendar.js')), { politySystem } = await import(url('/world/polity.js'));
    P.pon(0, 'human', 9); S.simulate(320); const v = P.towns()[0], noche = () => { let t = Math.ceil(S.clock.tick / 100) * 100; while (hourOf(t) < 19 || hourOf(t) >= 21) t += 100; v.polDay = null; politySystem(w, S.village, t); S.simulate(320); };   // la noche se llama sola, sin esperar el día entero
    noche(); out.push(['llegada', P.cuenta(v)]);
    const F = () => P.folk(v), quiere = (e, k, x = 0.6) => { const H = (w.get(e, 'Brain').hum ??= { y: {} }); H.pol = { d: Object.fromEntries(Object.keys(WAYS).map(q => [q, q === k ? x : -0.6])) }; }, sano = () => { for (const e of F()) Object.assign(w.get(e, 'Needs'), { hunger: 0.9, thirst: 0.9, energy: 0.9 }); };
    const pone = (k, temper) => { const L = v.leader; v.polity = { k, at: S.clock.tick - 9 * 3600, by: 'talk', n: 5, of: 9, votedAt: S.clock.tick }; v.askedAt = v.grabbedAt = null; v.woes = { hunger: 5, war: 0, cruel: 0 }; v.polity.mull = { n: 9 }; v.polity.purse = 9; if (L != null) w.get(L, 'Person').temper = temper; return L; };
    const prueba = (nombre, k, temper, todos, antes = () => {}) => { const L = pone(k, temper); sano(); F().forEach(e => quiere(e, e === L ? k : todos)); antes(L); noche(); out.push([nombre, P.cuenta(v), v.log.slice(-4).map(q => q.text), P.name(L)]); };
    if (va('viejos')) {
    prueba('votan pasar a rey', 'vote', 'justo', 'crown');
    prueba('el rey generoso cede', 'crown', 'generoso', 'vote');
    prueba('el rey tirano no quiere: revuelta', 'crown', 'tirano', 'council', L => { const M = w.get(L, 'Genes').mind; M.social = 0.1; M.bold = 0.9; });
    { pone('vote', 'justo'); v.woes = v.polity.mull = null; sano(); F().forEach((e, i) => quiere(e, i % 4 ? 'council' : 'vote')); noche(); out.push(['sin motivo, una noche', P.cuenta(v), v.log.slice(-2).map(q => q.text)]); for (let i = 0; i < 2; i++) { sano(); v.woes = { hunger: 5, war: 0, cruel: 0 }; F().forEach((e, i) => quiere(e, i % 4 ? 'council' : 'vote')); noche(); } out.push(['con hambre, tres noches', P.cuenta(v), v.log.slice(-2).map(q => q.text)]); }
    prueba('uno se queda con todo', 'folk', 'justo', 'folk', L => { const G = F().filter(e => e !== L && !w.has(e, 'Pregnancy')), a = G[0]; for (const e of F()) w.get(e, 'Genes').mind.bold = 0.2; for (const e of G.slice(0, 3)) { quiere(e, 'force'); if (e !== a) bond(w, e, a, 0.8); w.get(e, 'Genes').mind.bold = 0.8; } Object.assign(w.get(a, 'Genes').mind, { bold: 0.98, social: 0.6, active: 0.8, nervous: 0.1 }); });
    }
    if (va('nuevos')) {
    // un dios que guía, y unos pocos que lo tienen todo
    const X = await import(url('/world/faith.js')), cree = (e, d) => { (w.get(e, 'Brain').hum ??= { y: {} }).fe = { d: { ...d }, view: 0, w: {} }; }, g = { id: 1, name: 'Varmira', sex: 'F', dom: 'harvest', trait: 0, town: 0, by: 'x', day: 1, why: '', tales: [] }; S.village.gods = { n: 1, list: [g] };
    prueba('casi todos creen y lo quieren', 'vote', 'justo', 'god', () => F().forEach((e, i) => cree(e, i < 7 ? { 1: 0.8 } : { you: 0.8 })));
    { const L = v.leader; sano(); cree(L, {}); S.simulate(700); out.push(['quien guía deja de creer', P.cuenta(v), v.log.slice(-2).map(q => q.text)]); F().forEach(e => cree(e, {})); S.simulate(700); out.push(['ya nadie cree', P.cuenta(v), v.log.slice(-2).map(q => q.text)]); }
    { F().forEach((e, i) => cree(e, i % 2 ? { 1: 0.8 } : { you: 0.8 })); const L = pone('vote', 'justo'); F().forEach((e, i) => quiere(e, i < 4 ? 'god' : 'vote')); sano(); noche(); out.push(['creen en dioses distintos', P.cuenta(v), v.log.slice(-1).map(q => q.text)]); }
    { const G = F().filter(e => e !== v.leader), ricos = G.slice(0, 2); pone('vote', 'justo'); F().forEach(e => { quiere(e, 'vote'); cree(e, {}); }); v.econ = { k: 'market', at: 0, by: 'talk' }; v.own = {}; for (const e of F()) { const r = ricos.includes(e); v.own[e] = { g: r ? { bread: 20, berries: 20 } : {}, c: r ? 20 : -6 }; if (r) Object.assign(w.get(e, 'Genes').mind, { bold: 0.9, active: 0.9 }), w.get(e, 'Person').temper = 'justo'; else { w.get(e, 'Genes').mind.bold = 0.15; for (const o of ricos) bond(w, e, o, 0.6); } } Object.assign(w.get(v.storage, 'Inventory').items, { bread: 60, berries: 60 }); sano(); const t = Math.ceil(S.clock.tick / 100) * 100; noche(); out.push(['unos pocos lo tienen todo', P.cuenta(v), v.log.slice(-3).map(q => q.text)]);
      for (const e of F()) { w.get(e, 'Genes').mind.bold = 0.8; quiere(e, 'folk'); v.polity.at = -1e5; } v.woes = { hunger: 5, war: 0, cruel: 0 }; v.polity.mull = { n: 9 }; v.polity.purse = 9; v.boughtAt = S.clock.tick; for (const e of F()) for (const o of v.polity.seats ?? []) if (o !== e) bond(w, e, o, -0.9, false); v.askedAt = null; sano(); noche(); out.push(['los demás se cansan de los ricos', P.cuenta(v), v.log.slice(-2).map(q => q.text)]); v.econ = { k: 'share', at: 0, by: 'talk' }; v.own = {}; if (!v.polity) pone('vote', 'justo'); }
    }
    if (va('viejos')) { pone('vote', 'justo'); sano(); const va_ = d => { v.polity.votedAt = S.clock.tick - d * 3600; F().forEach(e => quiere(e, 'vote')); S.simulate(620); return S.clock.tick - v.polity.votedAt < 700; };
      out.push(['elecciones antes de tiempo', { voto: va_(9) }], ['elecciones a su tiempo', { ...P.cuenta(v), voto: va_(16) }, v.log.slice(-2).map(q => q.text)]);
      for (const [n, k, x] of [['no lo quieren', 'vote', -0.9], ['no quieren al del sorteo', 'lot', -0.9], ['lo quieren', 'vote', 0.6]]) { const L = pone(k, 'justo'); v.polity.votedAt -= 5 * 3600; const at = v.polity.votedAt; sano(); F().forEach(e => { quiere(e, k); if (e !== L) bond(w, e, L, x * 2, false); }); noche(); out.push([n, { ...P.cuenta(v), antes: P.name(L), voto: v.polity.votedAt > at }, v.log.slice(-2).map(q => q.text)]); } }
    if (va('muere')) for (const k of Object.keys(WAYS)) { const L = pone(k, 'justo'); F().forEach(e => quiere(e, k)); F().filter(e => e !== L).forEach(e => { w.get(e, 'Health').hp = w.get(e, 'Health').max; }); S.simulate(320); w.get(v.leader, 'Health').hp = 0; S.simulate(620); if (F().length < 7) P.pon(0, 'human', 2); out.push([`muere quien guía (${k})`, P.cuenta(v), v.log.slice(-4).map(q => q.text)]); }
    return out;
  }, process.env.CASO ?? null);
  for (const q of r) console.log(JSON.stringify(q)); const de = n => r.find(q => q[0].startsWith(n))?.[1], dicho = n => !!de(n);
  if (dicho('votan')) ver(de('votan').way === 'crown', 'votan y queda un rey'); if (dicho('el rey gen')) ver(de('el rey gen').way === 'vote', 'el generoso cede'); if (dicho('el rey tir')) ver(de('el rey tir').way === 'council' && de('el rey tir').seats > 1, 'al tirano lo sacan y queda un consejo'); if (dicho('elecciones')) { ver(!de('elecciones antes').voto, 'a los 9 días todavía no votan'); ver(de('elecciones a su').voto, 'a los 16 días votan'); ver(de('no lo q').voto && de('no quieren').voto, 'si no lo quieren, eligen antes'); ver(!de('lo quieren').voto, 'si lo quieren, esperan'); } if (dicho('sin motivo')) { ver(de('sin motivo').way === 'vote', 'sin motivo no cambian'); ver(de('con hambre').way === 'council', 'con un motivo que dura, sí'); } if (dicho('uno se')) ver(de('uno se').way === 'force', 'uno se queda con el mando'); if (dicho('casi todos')) ver(de('casi todos').way === 'god' && de('casi todos').head !== '-', 'guía quien habla por su dios'); if (dicho('quien guía')) ver(de('quien guía').way === 'god', 'buscan a otro que crea'); if (dicho('ya nadie')) ver(de('ya nadie').way === null, 'sin creyentes se habla de nuevo'); if (dicho('creen')) ver(de('creen').way !== 'god', 'con dioses distintos no'); if (dicho('unos pocos')) ver(de('unos pocos').way === 'rich' && de('unos pocos').seats > 1, 'mandan los ricos'); if (dicho('los demás')) ver(de('los demás').way !== 'rich', 'los sacan'); ver(r.filter(q => q[0].startsWith('muere')).every(q => q[1].head !== '-'), 'si muere quien guía, sigue otro'); await pag.close();
}
// PARTE=razas: a un pueblo de cada raza le toca votar a quien lo guía; con lo votado hace 9 días, si lo quieren esperan, y si no lo quieren adelantan.
if (parte('razas')) { const pag = await abrir(), r = await pag.evaluate(async RZ => { const S = __sb, { w } = P, url = n => [...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes(n)), { bond } = await import(url('/world/social.js')), { politySystem } = await import(url('/world/polity.js'));
  RZ.slice(0, P.at.length).forEach((z, k) => P.pon(k, z, 6)); for (let i = 0; i < 50 && !(P.towns().length > 1 && P.towns().every(v => P.head(v) != null)); i++) S.simulate(100); const out = {};
  for (const x of [1.8, -1.8]) { const at = new Map(); for (const v of P.towns()) { const F = P.folk(v), L = P.head(v); v.recall = null; v.polity = { k: 'vote', at: S.clock.tick - 9 * 3600, by: 'talk', n: 4, of: 6, votedAt: S.clock.tick - 9 * 3600 }; at.set(v, v.polity.votedAt); v.askedAt = v.grabbedAt = S.clock.tick; for (const e of F) if (e !== L) bond(w, e, L, x, false); v.polDay = null; }
    const t = Math.floor(S.clock.tick / 3600) * 3600 + 3000; politySystem(w, S.village, t); for (const v of P.towns()) (out[v.race ?? 'human'] ??= []).push({ guia: P.name(P.head(v)), adelantan: v.polity.votedAt !== at.get(v), dijo: v.log.slice(-1)[0]?.text });
    if (x < 0) { S.simulate(3600); for (const v of P.towns()) out[v.race ?? 'human'].push({ guia: P.name(P.head(v)), way: v.polity?.k, voto: S.clock.tick - (v.polity?.votedAt ?? 0) < 3700, dijo: v.log.map(q => q.text).filter(q => /otaron|adelantan/.test(q)).slice(-2) }); } }
  return out; }, (process.env.RAZAS ?? 'orc,elf,dwarf,neander').split(','));
  for (const [z, q] of Object.entries(r)) { console.log(z, JSON.stringify(q)); ver(!q[0].adelantan && q[1].adelantan && q[2].voto, `${z}: si no lo quieren, votan antes`); } await pag.close(); }
if (parte('fotos')) for (const [n, width, height] of [['compu', 1280, 800], ['celular', 390, 844]]) {
  const pag = await abrir(); await pag.setViewportSize({ width, height });
  await pag.evaluate(async () => { const S = __sb, { w } = P, url = n => [...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes(n)), { hourOf } = await import(url('/core/calendar.js')), { politySystem } = await import(url('/world/polity.js')); P.pon(0, 'human', 8); S.simulate(320); const v = P.towns()[0]; let t = Math.ceil(S.clock.tick / 100) * 100; while (hourOf(t) < 19 || hourOf(t) >= 21) t += 100; politySystem(w, S.village, t); v.polity.k = 'council'; v.recall = {}; S.simulate(620); S.select(P.head(v)); });
  await pag.waitForTimeout(800); await ficha(pag, 'Mente'); await pag.screenshot({ path: path.join(salida, `persona-${n}.png`) }); console.log(await pag.locator('#panel').innerText().then(t => t.slice(0, 1500)));
  await pag.evaluate(() => __sb.town?.(0)); await pag.waitForTimeout(800); await ficha(pag, 'Gobierno'); await pag.screenshot({ path: path.join(salida, `pueblo-${n}.png`) }); await pag.close();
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
