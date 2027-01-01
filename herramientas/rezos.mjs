// Los rezos y tu fama (src/world/prayers.js): node herramientas/rezos.mjs [semilla] [días] [carpeta]
// PARTE=casos: a la misma gente se le cumple o no lo que pidió, y cuenta cómo lo toma cada uno. PARTE=dias: cómo les va solos; DIOS=bueno responde todo, DIOS=malo castiga al que reza. PARTE=ficha: capturas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/rezos', PARTE = process.env.PARTE ?? 'casos', DIOS = process.env.DIOS ?? 'nada', [ANCHO, ALTO] = (process.env.TAM ?? '1280x800').split('x').map(Number);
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
  S.simulate(151); const url = n => performance.getEntriesByType('resource').map(r => r.name).find(q => q.includes(n)), P = await import(url('/world/prayers.js')), X = await import(url('/world/faith.js')), towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(v => v?.center), folk = v => [...w.query('Person', 'Health', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
  window.Q = { towns, folk, w, P, X, m };
});
const fin = async () => { console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0); };
if (PARTE === 'casos') {
  const r = await pag.evaluate(() => {
    const { towns, folk, w, P, X, m } = Q, out = {}, mal = [], v = towns()[0], L = towns().flatMap(folk); let t = __sb.clock.tick + 9000;
    for (const [name, d, view] of [['cree y te quiere', { you: 0.6 }, 0.6], ['cree y no te conoce', { you: 0.5 }, 0], ['cree y te teme', { you: 0.6 }, -0.6], ['prueba sin creer', {}, 0]]) for (const how of ['enseguida', 'tarde', 'nunca', 'nunca, y su hijo murió']) for (const e of L) {
      if (how.includes('hijo') && !Object.keys(d).length) continue; t += 977; const n = w.get(e, 'Needs'), q = w.get(e, 'Brain'); (q.hum ??= { y: {} }).fe = { d: { ...d }, view, w: {}, pray: { k: 'you', for: how.includes('hijo') ? 'kin' : 'food', who: how.includes('hijo') ? 999999 : undefined, name: 'Bruno', tie: 'hijo', at: t - (how === 'enseguida' ? 300 : 4000), until: t - (how.startsWith('nunca') ? 1 : -500), air: !Object.keys(d).length } };
      n.hunger = how.startsWith('nunca') ? 0.2 : 0.8; P.settlePrayer(w, m, v, e, t); const F = q.hum.fe, k = `${name} · ${how}`, Z = (out[k] ??= {}); Z[F.prayed?.how ?? 'sigue'] = (Z[F.prayed?.how ?? 'sigue'] ?? 0) + 1; X.creedRows(w, e, t); P.prayerThought(w, e, t); if (!(F.view >= -1 && F.view <= 1) || Object.values(F.d).some(x => !(x >= 0 && x <= 1))) mal.push(JSON.stringify(F)); n.hunger = 0.8;
    }
    return [out, mal];
  });
  for (const [k, q] of Object.entries(r[0])) console.log(k, JSON.stringify(q)); malo.push(...r[1]); await fin();
}
if (PARTE === 'dias') {
  for (let d = 0; d < dias; d++) {
    const t = Date.now(), r = await pag.evaluate(([DIOS]) => {
      const { towns, folk, w, P, X, m } = Q, S = __sb;
      for (let i = 0; i < 36; i++) { S.simulate(100); for (const v of towns()) for (const e of P.pleading(w, v)) { const q = X.feOf(w, e).pray; if (q.hand != null || S.clock.tick - q.at < 200) continue; Q.n = (Q.n ?? 0) + 1;
        if (DIOS === 'bueno') { const r = P.answerPrayer(w, m, S.village, v, e, S.clock.tick, { rain: () => S.god('rain'), cure: o => w.remove(o, 'Sick') }); (Q.r ??= {})[r.ok ? r.omen ?? 'ok' : r.text.replace(/de \S+ no/, 'no')] = 1 + (Q.r?.[r.ok ? r.omen ?? 'ok' : r.text.replace(/de \S+ no/, 'no')] ?? 0); if (r.omen) X.deed(w, S.village, r.omen, r.x, r.y, r.who ?? null, S.clock.tick); if (!r.ok) q.hand = -1e9; }
        if (DIOS === 'malo') { const p = w.get(e, 'Position'); X.deed(w, S.village, 'curse', p.x, p.y, e, S.clock.tick); q.hand = S.clock.tick - 2000; } } }
      return towns().map(v => { const A = P.fameOf(w, v), T = P.prayerTopic(w, m, S.village, v, S.clock.tick); return `${v.faction?.name ?? 'el primero'} (${v.race ?? 'gente'}, ${folk(v).length}): ${A.k} ${A.mean.toFixed(2)} (+${A.good} -${A.bad} de ${A.all}) · creen en vos ${folk(v).filter(e => X.creed(w, e).k === 'you').length} · pedidos ${T?.asks.map(a => a.title).join('; ')}\n     ${T?.why.map(q => q[2] + ' ' + q[1]).join('\n     ')}`; });
    }, [DIOS]); console.log(`día ${d + 1} (${Math.round((Date.now() - t) / 1000)} s)\n  ` + r.join('\n  '));
  }
  console.log(JSON.stringify(await pag.evaluate(() => [Q.n, Q.r, Object.fromEntries(Object.entries({ ...(__sb.grid.tally ?? __sb.grid.eth ?? {}) }).filter(([k]) => /^(pide|rezo|reza)/.test(k)))]))); await fin();
}
// Las fichas: uno de cada pedido, responder uno y mirar qué queda.
await pag.evaluate(() => { const { towns, folk, w, X } = Q, v = towns()[0], t = __sb.clock.tick, L = folk(v); w.add(L[1], 'Sick', { kind: 'gripe', severity: 0.6, since: t, treatedUntil: 0, doctor: null }); [['rain'], ['food'], ['kin', L[1]], ['peace'], ['sick']].forEach(([k, who], i) => { const e = k === 'sick' ? L[1] : L[i + 2], f = X.fe(w, e); if (i < 3) f.d.you = 0.6; f.pray = { k: 'you', for: k, at: t - i * 900, until: t + 900 * (i + 1), ...(who != null && { who, tie: 'hijo', name: 'x' }), ...(i > 2 && { air: true }) }; }); });
const foto = n => pag.screenshot({ path: path.join(salida, `${n}-${ANCHO}.png`) }), cubre = async n => { const r = await pag.evaluate(() => { const p = document.getElementById('panel'); return [...p.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(e).overflowX)).length; }); if (r) malo.push(`${n}: ${r} cosas cortadas`); };
await pag.evaluate(() => { __sb.select(null, { k: 'topic', t: 'pray', id: 0 }); __sb.ficha(); }); await pag.waitForTimeout(900); await foto('rezos'); await cubre('rezos');
await pag.locator('.panel button.crow').nth(2).click(); await pag.waitForTimeout(400); await foto('uno'); await cubre('uno');
await pag.locator('[data-hear]').click(); await pag.waitForTimeout(500); await foto('respondido'); await pag.evaluate(() => __sb.simulate(400)); await pag.evaluate(() => __sb.ficha()); await pag.waitForTimeout(500); await foto('despues');
await pag.evaluate(() => { const e = Q.folk(Q.towns()[0])[2]; __sb.select(e); __sb.ficha(); }); await pag.waitForTimeout(500); await foto('persona'); await fin();
