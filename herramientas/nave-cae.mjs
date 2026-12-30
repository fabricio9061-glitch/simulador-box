// Prueba que la nave nodriza y sus platillos se rompan y se caigan: node herramientas/nave-cae.mjs [semilla] [carpeta de las capturas] [partes]
// Partes: rayo (con el ratón), bombas (de cada una, encima y en el suelo), flechas (aldeanos con arco que deciden solos), adentro (los que tenía bajan sanos), aliens (los que manejaban saltan y se quedan), guardar. Una sola bomba: node herramientas/nave-cae.mjs 2026 /tmp/x bombas nuke
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/nave-cae', PARTES = (process.argv[4] ?? 'rayo,bombas,flechas,adentro,aliens,guardar').split(',');
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
const abrir = async () => { await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  return pag.evaluate(async () => {
    const S = __sb, v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0] ?? '', imp = p => import(`/src/${p}${v}`); S.clock.speed = 0;
    window.H = await imp('world/ship-harm.js'); window.B = await imp('world/bombs.js'); window.A = await imp('core/achievements.js');
    const m = S.map, W = m.W; let b = null, bn = -1;
    for (let y = 14; y < m.H - 14; y += 2) for (let x = 14; x < W - 14; x += 2) { let n = 0; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (S.grid.passable(x + i, y + j) && !S.grid.tree[(y + j) * W + x + i] && [4, 5, 6].includes(m.bio[(y + j) * W + x + i])) n++; if (n > bn) { bn = n; b = [x, y]; } }
    window.N = () => S.grid.nave; window.madre = () => N()?.crafts.find(c => c.kind === 'madre'); window.platos = () => N()?.crafts.filter(c => c.kind === 'plato' && !['dock', 'fall'].includes(c.s)) ?? [];
    window.hasta = (ok, max) => { for (let i = 0; i < max; i++) { if (ok()) return i; S.simulate(1); } return -1; };
    window.llama = (x, y) => { hasta(() => !N(), 4000); for (const k of S.grid.naveLog?.minds ?? []) k.hp = 1000; S.ship(x, y); hasta(() => madre()?.s === 'seek', 200); };
    return b;
  }); };
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, typeof dato === 'string' ? dato : JSON.stringify(dato)); if (!bien) malo.push(que); };
const mirar = (x, y, z) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam, b = s.getBoundingClientRect(); c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; return [b.left + s.clientWidth / 2, b.top + s.clientHeight / 2]; }, [x, y, z]);
const foto = async (n, x, y, z = 5) => { await mirar(x, y, z); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, n + '.png') }); };
const elige = async id => { if (!await pag.$(`[data-t=${id}]`)) await pag.click('.dk[data-c=god]'); await pag.click(`[data-t=${id}]`); await pag.waitForTimeout(200); };
const [lx, ly] = await abrir();
if (PARTES.includes('rayo')) {
  await pag.evaluate(([x, y]) => { llama(x, y); hasta(() => platos().length, 400); __sb.simulate(40); }, [lx, ly]); await elige('bolt');
  let n = 0; for (; n < 4; n++) { const p = await pag.evaluate(() => { const c = platos()[0] ?? null; return c && [c.x, c.y - c.z]; }); if (!p) break; const [cx, cy] = await mirar(...p, 5); await pag.mouse.click(cx, cy); await pag.waitForTimeout(150); if (await pag.evaluate(() => N().crafts.some(c => c.s === 'fall'))) { n++; break; } }
  await pag.evaluate(() => __sb.simulate(12)); let q = await pag.evaluate(() => { const c = N().crafts.find(c => c.s === 'fall'); return c && [c.x, c.y - c.z + 1]; }); if (q) await foto('platillo-cae', ...q, 6);
  await pag.evaluate(() => hasta(() => __sb.grid.wrecks?.length, 60)); await pag.waitForTimeout(400); const o = await pag.evaluate(() => __sb.grid.wrecks?.at(-1) ?? null); if (o) { await foto('platillo-choca', o.x, o.y, 6); await pag.waitForTimeout(3500); await foto('platillo-restos', o.x, o.y, 7); }
  ver(n === 2 && !!o, 'dos rayos con el ratón voltean un platillo', { n, o, logro: await pag.evaluate(() => A.state.did.platocae) });
  for (n = 0; n < 16; n++) { const p = await pag.evaluate(() => { const c = madre(); return c && c.s !== 'fall' ? [c.x, c.y - c.z] : null; }); if (!p) break; if (n === 3) await foto('madre-golpeada', ...p, 5); const [cx, cy] = await mirar(...p, 4); await pag.mouse.click(cx, cy); await pag.waitForTimeout(150); }
  await pag.evaluate(() => __sb.simulate(38)); q = await pag.evaluate(() => { const c = N()?.crafts.find(c => c.kind === 'madre'); return c && [c.x, c.y - c.z + 2]; }); if (q) await foto('madre-cae', ...q, 4);
  await pag.evaluate(() => hasta(() => __sb.grid.wrecks?.some(o => o.k === 'madre'), 400)); await pag.waitForTimeout(300); const w = await pag.evaluate(() => __sb.grid.wrecks?.find(o => o.k === 'madre') ?? null); if (w) { await foto('madre-choca', w.x, w.y, 4); await pag.waitForTimeout(4500); await foto('madre-restos', w.x, w.y, 5); }
  ver(n >= 5 && !!w, 'los rayos voltean la nave nodriza', { n, w, logro: await pag.evaluate(() => A.state.did.navecae) });
  if (w) { await pag.keyboard.press('Escape'); await pag.evaluate(() => hasta(() => !N(), 400)); await pag.evaluate(() => __sb.simulate(3600 * 3)); await foto('madre-restos-3-dias', w.x, w.y, 5); const s = await pag.evaluate(() => { const a = __sb.grid.wrecks.length; __sb.load(__sb.snapshot()); return [a, __sb.grid.wrecks?.length]; }); ver(s[0] > 0 && s[0] === s[1], 'los restos se guardan', s); const f = await pag.evaluate(() => { for (const o of __sb.grid.wrecks) o.at -= 3600 * 14; __sb.simulate(3600 / 12); return __sb.grid.wrecks.length; }); ver(f === 0, 'y se deshacen', String(f)); }
}
if (PARTES.includes('bombas')) for (const k of (process.argv[5] ?? 'dynamite,bomb,meteor,shower,nuke').split(',')) for (const como of ['encima', 'suelo']) {
  await abrir(); const r = await pag.evaluate(([k, como, x, y]) => {
    llama(x, y); hasta(() => platos().length, 400); __sb.simulate(30); const c = platos()[0] ?? madre(), M = madre(), a = [c.m.hp, M.m.hp], g = __sb.grid;
    if (como === 'suelo') B.drop(g, k, c.x, c.y, __sb.clock.tick, Math.random); else { const n = g.falling?.length ?? 0; B.drop(g, k, M.x, M.y, __sb.clock.tick, Math.random); if (k !== 'nuke') g.falling[n].on = M; }
    __sb.simulate(k === 'nuke' ? 60 : como === 'suelo' ? 34 : 48); return { plato: [a[0], +c.m.hp.toFixed(1)], madre: [a[1], +M.m.hp.toFixed(1)], s: [c.s, M.s], quedan: N()?.crafts.length ?? 0, crater: g.craters?.length ?? 0 };
  }, [k, como, lx, ly]);
  ver(como === 'encima' ? r.madre[1] < r.madre[0] : k === 'dynamite' || r.plato[1] < r.plato[0] || r.madre[1] < r.madre[0], `${k} ${como}`, r);
}
if (PARTES.includes('flechas')) {
  await abrir(); const r = await pag.evaluate(([x, y]) => {
    const S = __sb, w = S.world, L = []; for (let i = 0; i < 9; i++) L.push(S.summon(x + i % 3 * 2 - 2, y + (i / 3 | 0) * 2 - 2)); const P = [...w.query('Person')]; S.simulate(400);
    for (const e of P) w.add(e, 'Bow', { uses: 45, arrows: 8 }); llama(x, y); window.F = { quien: {}, tira: 0, max: 0 };
    for (let i = 0; i < 1500 && N(); i++) { S.simulate(1); let n = 0; for (const e of P) if (w.get(e, 'Brain')?.job?.type === 'ShootShip') { n++; F.quien[e] = 1; } F.max = Math.max(F.max, n); if (n >= 2 && P.some(e => w.get(e, 'Brain')?.job?.shot?.land) && !F.foto && i > 200) { const e = P.find(e => w.get(e, 'Brain')?.job?.shot?.land), p = w.get(e, 'Position'); F.foto = [p.x, p.y - 1]; return F; } }
    return F;
  }, [lx, ly]); if (r.foto) await foto('flechas', ...r.foto, 5);
  const f = await pag.evaluate(() => { const w = __sb.world, P = [...w.query('Person')]; let min = 1, sus = {}; for (let i = 0; i < 2500 && N(); i++) { __sb.simulate(1); for (const c of N()?.crafts ?? []) { min = Math.min(min, H.left(c)); if (c.scared) sus[c.n] = 1; } } return { min: +min.toFixed(2), asustados: Object.keys(sus), tally: __sb.grid.brawls?.flechaNave ?? __sb.grid.eth?.flechaNave, restos: __sb.grid.wrecks?.map(o => o.k), logro: A.state.did.naveflecha, gente: P.map(e => { const m = w.get(e, 'Genes'); return !!w.get(e, 'Health') && w.get(e, 'Brain').job?.type; }), muertos: P.filter(e => !w.get(e, 'Brain') || w.has(e, 'Carcass')).map(e => w.get(e, 'Carcass')?.cause ?? 'ya no está'), causas: __sb.stats.causes?.human ?? __sb.stats.causesOf?.human }; });
  ver(r.max > 0 && f.min < 1, 'los aldeanos con arco se defienden', { max: r.max, tiraron: Object.keys(r.quien).length, ...f });
}
if (PARTES.includes('adentro')) {
  await abrir(); const r = await pag.evaluate(([x, y]) => {
    const S = __sb, w = S.world; for (let i = 0; i < 6; i++) S.summon(x + i * 2 - 6, y + i % 2 * 3); llama(x, y);
    const alla = () => [...w.query('Mover')].filter(e => w.get(e, 'Mover').aloft?.by === 'nave').map(e => ({ e })).concat(S.grid.critters.filter(c => c.aloft?.by === 'nave').map(c => ({ c })));
    if (hasta(() => alla().length >= 2, 2500) < 0) return null; const L = alla(), t = S.clock.tick; H.harm(w, S.grid, madre(), 1000, t); S.simulate(260);
    return { llevaba: L.length, vivos: L.filter(o => (o.e != null ? w.get(o.e, 'Health')?.hp > 0 && !w.has(o.e, 'Carcass') : !o.c.gone)).length, aire: alla().length, escondidos: L.filter(o => (o.e != null ? w.get(o.e, 'Brain')?.inDen : o.c.away)).length, nave: !!N(), restos: S.grid.wrecks?.length, muertos: L.filter(o => (o.e != null ? !(w.get(o.e, 'Health')?.hp > 0) || w.has(o.e, 'Carcass') : o.c.gone)).map(o => (o.e != null ? [w.get(o.e, 'Species')?.id, w.get(o.e, 'Carcass')?.cause] : o.c.k)) };
  }, [lx, ly]);
  ver(r && r.vivos === r.llevaba && !r.aire && !r.escondidos && !r.nave, 'los que tenía bajan sanos', r);
}
if (PARTES.includes('aliens')) for (const que of ['plato', 'madre']) {
  await abrir(); const r = await pag.evaluate(([x, y, que]) => {
    const S = __sb; llama(x, y); hasta(() => platos().length, 400); S.simulate(20); const c = que === 'plato' ? platos()[0] : madre(), t = S.clock.tick, m = { ...c.m }; H.harm(S.world, S.grid, c, 1000, t); S.simulate(14);
    window.al = () => [...S.world.query('Person')].filter(e => S.world.get(e, 'Person').race === 'alien' && !S.world.has(e, 'Carcass')); const e = al()[0], p = e != null && S.world.get(e, 'Position'), A = e != null && S.world.get(e, 'Mover').aloft; return { n: al().length, m, mente: e != null && S.world.get(e, 'Genes').mind, en: p && [p.x, p.y - (A?.z ?? 0)] };
  }, [lx, ly, que]); if (r.en) await foto('alien-salta-' + que, ...r.en, que === 'plato' ? 7 : 4);
  await pag.evaluate(() => __sb.simulate(14)); if (r.en) await foto('alien-baja-' + que, r.en[0], r.en[1] + 2, que === 'plato' ? 7 : 4);
  const f = await pag.evaluate(() => { __sb.simulate(260); const w = __sb.world, L = al(); return { n: L.length, vida: L.map(e => +(w.get(e, 'Health').hp / w.get(e, 'Health').max).toFixed(2)), aire: L.filter(e => w.get(e, 'Mover').aloft).length, pueblos: [__sb.village, ...(__sb.village?.rivals ?? [])].filter(v => v?.race).length, hacen: L.map(e => w.get(e, 'Brain').label), log: __sb.village?.log?.slice(-5).map(l => l.text), en: (() => { const p = L.length && w.get(L[0], 'Position'); return p && [p.x, p.y]; })() }; });
  if (f.en) await foto('alien-abajo-' + que, ...f.en, 5); ver(f.n >= (que === 'plato' ? 1 : 3) && !f.aire && f.vida.every(v => v > 0.5) && f.pueblos === 1, 'caen los aliens: ' + que, { ...r, ...f });
  if (que === 'madre') { const d = await pag.evaluate(() => { __sb.simulate(3600 * 2); const w = __sb.world, L = al(); return { n: L.length, hambre: L.map(e => +w.get(e, 'Needs').hunger.toFixed(2)), hechas: [...w.query('Structure')].map(e => w.get(e, 'Structure')).filter(s => s.alien).map(s => s.kind + (s.of ?? '')), otra: (() => { __sb.simulate(1); __sb.ship(20, 20); return madre().m; })() }; }); await foto('alien-dos-dias', ...f.en, 5); ver(d.n >= f.n, 'dos días después siguen vivos y levantan su pueblo', d); }
}
if (PARTES.includes('guardar')) {
  await abrir(); const r = await pag.evaluate(([x, y]) => {
    llama(x, y); H.harm(__sb.world, __sb.grid, madre(), 45, __sb.clock.tick); const a = madre().m.hp; __sb.load(__sb.snapshot()); __sb.clock.speed = 0; const nadie = !N(); __sb.ship(x, y); const b = madre().m.hp; hasta(() => madre()?.s === 'seek', 200);
    H.harm(__sb.world, __sb.grid, madre(), 999, __sb.clock.tick); __sb.simulate(5); const u = __sb.load(__sb.snapshot()); __sb.simulate(5); __sb.clock.speed = 0; __sb.ship(x, y); return { a, nadie, b, u, c: madre().m.hp, veces: madre().m.falls };
  }, [lx, ly]);
  ver(r.nadie && Math.abs(r.a - r.b) < 1 && r.c === 100 && r.veces === 1, 'el daño se guarda, y la que cayó vuelve nueva', r);
}
await nav.close(); srv.close(); if (malo.length) { console.error(`\n${malo.length} fallas:\n` + [...new Set(malo)].slice(0, 12).join('\n')); process.exit(1); } console.log('\nSin errores.');
