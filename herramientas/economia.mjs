// De quién son las cosas (src/world/economy.js): node herramientas/economia.mjs [semilla] [días] [carpeta]
// FORMA=market|barter|gift|tribute|share: los pueblos arrancan con ese sistema ya puesto; sin eso, eligen solos. RAZA=human pone tres pueblos de esa raza.
// Cada día cuenta cuántos comen bien, cuántos cambios, ayudas y robos hubo, y revisa que las cuentas den.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/economia', FORMA = process.env.FORMA ?? null, RAZA = process.env.RAZA ?? 'human';
const VER = (await readFile(path.join(RAIZ, 'index.html'), 'utf8')).match(/main\.js\?v=(\d+)/)[1];
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text() + ' ' + (m.location().url ?? '')));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 45000 }).catch(() => { console.log('no abre', malo.join('\n')); process.exit(1); });
await pag.evaluate(([forma, raza]) => {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  const all = [], at = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]); for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 48)) at.push([x, y]);
  for (let k = 0; k < Math.min(3, at.length); k++) for (let i = 0; i < 9; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), raza === 'human' ? undefined : raza);
  const towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean), folk = v => [...w.query('Person', 'Health', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
  S.simulate(151); if (forma) { for (const v of towns()) { v.econ = { k: forma, at: S.clock.tick, by: 'talk', n: 5, of: 9 }; v.own = {}; v.econDay = 0; } }
  window.Q = { towns, folk, w, tot: { n: 0, gifts: 0, thefts: 0 } };
}, [FORMA, RAZA]);
if (process.env.PARTE === 'casos') {                                     // uno tiene toda la comida y otro llega con hambre: qué pasa en cada sistema, con cada carácter
  const r = await pag.evaluate(async () => {
    const { towns, folk, w } = Q, url = n => [...performance.getEntriesByType('resource')].map(r => r.name).find(q => q.includes(n)), E = await import(url('/world/economy.js')), { bond, opinion } = await import(url('/world/social.js')), pon = (a, b, x) => bond(w, a, b, x - opinion(w, a, b), false), v = towns()[0], store = w.get(v.storage, 'Inventory'), out = {}, mal = [];
    for (const forma of ['gift', 'barter', 'market', 'tribute']) for (const [hambre, mal_] of [[0.45, 0], [0.1, 0], [0.1, 1]]) {
      const T = (out[`${forma} con ${hambre === 0.1 ? 'mucha' : 'algo de'} hambre${mal_ ? ', a uno que lo odia y con las manos vacías' : ''}`] = {}); let tick = __sb.clock.tick;
      for (const e of folk(v)) for (const o of folk(v)) { if (e === o || w.get(e, 'Family').partner === o) continue;
        tick += 700; v.econ = { k: forma, at: 0, by: 'talk' }; store.items = { berries: 30, bread: 10, wood: 12 }; v.own = { [o]: { g: { berries: 30, bread: 10 }, c: 0 }, [e]: { g: mal_ ? {} : { wood: 6 }, c: mal_ ? -10 : 0 } }; if (mal_) { v.own[o].c = 10; pon(o, e, -0.9); pon(e, o, -0.5); } else { pon(o, e, 0); pon(e, o, 0); } w.get(e, 'Needs').hunger = hambre; const H = (w.get(e, 'Brain').hum ??= { y: {} }); H.eco = { d: {} };
        const k = E.bite({ w, tick }, v, e, ['berries', 'bread'], store), q = H.eco.last?.k ?? 'nada', b = Object.values(v.own).reduce((n, a) => n + (a.g.berries ?? 0) + (a.g.bread ?? 0), 0), c = Object.values(v.own).reduce((n, a) => n + a.c, 0); T[q] = (T[q] ?? 0) + 1;
        if (b !== 40 - (k ? 1 : 0) || Math.abs(c) > 0.01) mal.push(`${forma}: comida ${b} con ${k}, monedas ${c}`); if (!k !== ['no', 'nada'].includes(q)) mal.push(`${forma}: ${k} y ${q}`); }
    }
    return [out, mal];
  });
  for (const [k, q] of Object.entries(r[0])) console.log(k, JSON.stringify(q)); malo.push(...r[1]); console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
}
// PARTE=caja: el mismo pueblo con un tirano, un rey generoso, un consejo y una votación: qué cobra cada uno, a dónde va y que las monedas no aparezcan ni se pierdan.
if (process.env.PARTE === 'caja') {
  const r = await pag.evaluate(async ver => {
    const { towns, folk, w } = Q, T = await import(`/src/world/treasury.js?v=${ver}`), { bond, opinion } = await import('/src/world/social.js?v=' + ver), TPD = 3600, v = towns()[0], store = w.get(v.storage, 'Inventory'), L = folk(v), out = [], mal = [], H = (v.leader ??= L[0]);
    for (const quieren of [false, true]) for (const [k, t] of [['crown', 'tirano'], ['crown', 'generoso'], ['force', 'tirano'], ['council', 'justo'], ['vote', 'justo'], ['folk', 'justo']]) {
      const tick = 40000; for (const e of L) w.get(e, 'Person').temper = 'justo'; w.get(H, 'Person').temper = t; v.log = []; v.levy = null; v.minter = null; v.lawNo = null; v.keepRest = 0;
      v.polity = { k, at: 0, votedAt: 0, ...(k === 'council' && { seats: L.slice(0, 3) }) }; v.econ = { k: 'market', at: 0, by: 'talk' }; v.coin = { by: 'Prueba', who: L[0], mark: 'un búho', of: 'gold', at: 0, made: 90 }; store.items = { coin: 90, gold: 0 };
      v.own = Object.fromEntries(L.map((e, i) => [e, { g: i ? { coin: 10 } : {}, c: 0 }])); for (const e of L) if (e !== H) bond(w, e, H, (quieren ? 0.4 : 0) - opinion(w, e, H), false); T.mintLaw(w, v, L, tick); if (!v.coin.law) { out.push(`${quieren ? 'querido' : 'neutro'} ${k} ${t}: no lo aceptaron: ${v.log.at(-1)?.text}`); continue; }
      const law = { ...v.coin.law }; let got = 0, reyes = 0, dodge = 0, aid = 0; for (let d = 1; d < 5; d++) { if (d === 3 && quieren) for (const e of L) if (e !== H) bond(w, e, H, -0.8 - opinion(w, e, H), false); T.levy(w, v, L, store, tick + d * TPD); got += v.levy.got; reyes += v.levy.out; dodge += v.levy.dodge; aid += v.levy.aid; const h = Object.values(v.own).reduce((n, a) => n + (a.g.coin ?? 0), 0); if (h > 90 || Object.values(v.own).some(a => (a.g.coin ?? 0) < 0 || (a.g.coin ?? 0) % 1)) mal.push(`${k}: ${h} con dueño`); }
      out.push(`${quieren ? 'querido' : 'neutro'} ${k} ${t}: impuesto ${law.tax} parte ${law.cut} para quien manda ${law.keep} perdona ${law.free}, a favor ${law.yes}/${law.of}; en 4 días juntó ${got}, ${reyes} para quien manda, ${dodge} escondieron, ${aid} ayudas, quien manda tiene ${v.own[H]?.g.coin ?? 0}, caja ${90 - Object.values(v.own).reduce((n, a) => n + (a.g.coin ?? 0), 0)}`);
    }
    return [out, mal];
  }, VER);
  console.log(r[0].join('\n')); malo.push(...r[1]); console.log(malo.length ? `FALLA: ${malo.join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
}
// MONEDAS=1: ya inventadas, con algo de oro guardado (una parte de todos y otra de cada uno).
if (process.env.IDEA) await pag.evaluate(async ver => { const C = await import(`/src/world/coinage.js?v=${ver}`); for (const v of Q.towns()) v.coin = { by: 'Prueba', who: Q.folk(v)[0], mark: 'un búho', of: C.pickMetal(Q.w, __sb.grid, v) ?? 'gold', at: __sb.clock.tick, made: 0 }; }, VER);   // IDEA=1: ya las quieren, pero el oro lo tienen que ir a buscar
if (process.env.MONEDAS) await pag.evaluate(() => { for (const v of Q.towns()) { const L = Q.folk(v), st = Q.w.get(v.storage, 'Inventory'); v.coin = { by: 'Prueba', who: L[0], mark: 'un búho', at: __sb.clock.tick, made: 0 }; st.items.gold = (st.items.gold ?? 0) + 6; v.own ??= {}; for (const e of L.slice(0, 3)) (v.own[e] ??= { g: {}, c: 0 }).g.gold = 1; } });
// FOTO=Tarea: espera a que alguien esté en eso (Mint, Shop...) y lo fotografía de cerca, con su ficha.
if (process.env.FOTO) {
  const e = await pag.evaluate(([k]) => { const w = Q.w; for (let i = 0; i < 700; i++) { __sb.simulate(5); for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.job; if (j?.type === k && (j.act === 'hammer' || j.phase === 'mind' || j.phase === 'pay') && !w.get(e, 'Mover').path.length) return e; } } return null; }, [process.env.FOTO]);
  if (e == null) malo.push('nadie llegó a ' + process.env.FOTO); else { await pag.evaluate(e => { const p = Q.w.get(e, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = 5; c.x = s.clientWidth / 2 - p.x * 6 * c.z; c.y = s.clientHeight / 2 - p.y * 6 * c.z; }, e); await pag.waitForTimeout(900); await pag.screenshot({ path: path.join(salida, `${process.env.FOTO}.png`) }); await pag.evaluate(e => __sb.select(e), e); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, `${process.env.FOTO}-ficha.png`) }); }
}
for (let d = 0; d < dias; d++) {
  const t = Date.now(), r = await pag.evaluate(() => {
    const { towns, folk, w } = Q, hambre = new Map(), oro = {}; for (let i = 0; i < 36; i++) { __sb.simulate(100); for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'MineGold' || j?.type === 'MineIron' || j?.type === 'Mint') oro[`${j.type} ${j.label}`] = (oro[`${j.type} ${j.label}`] ?? 0) + 1; } for (const v of towns()) for (const e of folk(v)) if (w.get(e, 'Needs').hunger < 0.15) hambre.set(v, (hambre.get(v) ?? 0) + 1); }
    return towns().map(v => { const L = folk(v), st = w.get(v.storage, 'Inventory')?.items ?? {}, own = Object.values(v.own ?? {}), mal = []; for (const k in st) { const h = own.reduce((n, a) => n + (a.g[k] ?? 0), 0); if (h > st[k] + 4) mal.push(`${k} ${h}>${st[k]}`); } if (v.coin && (st.coin ?? 0) !== v.coin.made) mal.push(`hechas ${v.coin.made} y hay ${st.coin}`); const c = own.reduce((n, a) => n + a.c, 0); if (Math.abs(c) > 0.01) mal.push(`monedas ${c}`);
      return `${v.faction?.name ?? 'Valdoro'} [${v.polity?.k}/${v.econ?.k}:${v.econ?.by}] gente ${L.length} hambre ${L.map(e => w.get(e, 'Needs').hunger.toFixed(1)).join(' ')} (muy baja ${hambre.get(v) ?? 0} veces) guardado ${Object.values(st).reduce((a, b) => a + b, 0)} con dueño ${own.reduce((n, a) => n + Object.values(a.g).reduce((x, y) => x + y, 0), 0)} cambios ${JSON.stringify(v.trades ?? {})} cuentas ${own.map(a => a.c).join(' ')} oro ${st.gold ?? 0} monedas ${v.coin ? `${v.coin.of ?? 'gold'} ${v.coin.mark}, hechas ${v.coin.made}, hay ${st.coin ?? 0}: ${own.map(a => a.g.coin ?? 0).join(' ')}` : 'no'} caja ${(st.coin ?? 0) - own.reduce((n, a) => n + (a.g.coin ?? 0), 0)} ley ${JSON.stringify(v.coin?.law ?? null)} acuña ${v.minter ?? '-'} impuestos ${JSON.stringify(v.levy ?? null)} ${mal.length ? 'NO DA: ' + mal.join(', ') : ''}`; }).concat(JSON.stringify(oro));
  });
  console.log(`día ${d + 1} (${Math.round((Date.now() - t) / 1000)} s)\n  ` + r.join('\n  '));
}
if (process.env.IDEA) console.log('oro cerca:', await pag.evaluate(() => { const g = __sb.grid; return Q.towns().map(v => { let b = 1e9, n = 0; for (let i = 0; i < g.ore.length; i++) if (g.ore[i] === 3) { n++; b = Math.min(b, Math.hypot(i % g.w - v.center[0], (i / g.w | 0) - v.center[1])); } return `${v.faction?.name}: a ${Math.round(b)} de ${n}, sin: ${JSON.stringify(v.gone ?? v.none ?? {})}, picos ${JSON.stringify(Object.fromEntries(Object.entries(Q.w.get(v.storage, 'Inventory').items).filter(([k]) => /pick|gold|stone|obsid/.test(k))))}`; }).join(' | '); }));
console.log((await pag.evaluate(() => Q.towns().map(v => `${v.faction?.name}: ` + (v.log ?? []).map(q => q.text).filter(t => /repart|cosas|impuesto|las monedas|decidió|cambió|parte|comida, por|prefieren|moneda/i.test(t)).join(' | ') + ' // ' + Q.folk(v).map(e => { const q = Q.w.get(e, 'Brain').hum?.eco?.last; return q ? `${q.k}:${q.name}:${q.what ?? ''}` : '-'; }).join(', ')))).join('\n'));
const abre = async t => { await pag.locator(`button:has-text("${t}")`).first().click({ timeout: 9000 }).catch(() => malo.push('no se abre ' + t)); await pag.waitForTimeout(400); };
await pag.evaluate(() => __sb.town?.(0)); await pag.waitForTimeout(700); await abre('Economía'); await pag.screenshot({ path: path.join(salida, `pueblo-${FORMA ?? 'solo'}.png`) });
await pag.evaluate(() => { const L = Q.folk(Q.towns()[0]), v = Q.towns()[0]; __sb.select(L.sort((a, b) => Object.keys(v.own?.[b]?.g ?? {}).length - Object.keys(v.own?.[a]?.g ?? {}).length)[0]); }); await pag.waitForTimeout(600); await abre('Lugar'); await pag.screenshot({ path: path.join(salida, `persona-${FORMA ?? 'solo'}.png`) });
console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
