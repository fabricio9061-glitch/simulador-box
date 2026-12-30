// Dos mutantes en la misma isla, o el que manda que muta: node herramientas/mutantes-juntos.mjs quien [semilla] [días] [carpeta]
// quien: lizard, gorilla, wolf, caiman, spider, bat, octopus, o una raza (human, dwarf, orc, elf, alien). CASO=dos (por defecto), jefe (muta el que manda, y el Antídoto lo devuelve)
// nave (la nave nodriza se lleva al que manda; quien: human) o pausa (el Mutágeno recién abierto el mundo, antes de que pase el primer instante). Con dos, cuenta qué hacen, si se cruzan y si alguno queda trabado o pasa hambre.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), quien = process.argv[2] ?? 'gorilla', semilla = +(process.argv[3] ?? 11), dias = +(process.argv[4] ?? 2), salida = process.argv[5] ?? '/tmp/mutantes-juntos', caso = process.env.CASO ?? 'dos';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ev = (f, a) => pag.evaluate(f, a), sim = n => ev(n => __sb.simulate(n), n), ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); }, raza = ['human', 'dwarf', 'orc', 'elf', 'alien'].includes(quien);
await ev(() => {
  const S = window.S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0; window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  window.pueblos = () => (S.village ? [S.village, ...(S.village.rivals ?? [])] : []);
  window.busca = q => { const b = []; if (['lizard', 'caiman', 'bat', 'octopus'].includes(q)) b.push(...S.grid.critters.filter(c => c.k === q && !c.gone && !c.young)); else if (q === 'spider') b.push(...S.grid.bugs.filter(c => c.k === q && !c.gone && (c.g ?? 1) >= 1)); else b.push(...[...W.query('Species', 'Health', 'Age')].filter(e => (W.get(e, 'Person') ? W.get(e, 'Person').race ?? 'human' : W.get(e, 'Species').id) === q && !W.has(e, 'Pregnancy') && !W.has(e, 'Carcass') && W.get(e, 'Age').ticks > 21 * 3600)); return b; };
  window.pos = e => W.get(e, 'Position') ?? W.get(e, 'Critter');
});
if (caso === 'pausa') {
  const r = await ev(() => ['lizard', 'caiman', 'octopus', 'bat', 'spider', 'gorilla', 'wolf'].map(q => [q, busca(q).length ? __sb.mutate(busca(q)[0]) : 'no hay'])); ver(r.every(x => x[1] === 'ok' || x[1] === 'espera' || x[1] === 'no hay'), 'en pausa, todos mutan', JSON.stringify(r)); await sim(200);
} else {
  await sim(20);
  if (raza) {
    await ev(([q, n]) => { let bd = 1e9, at; const g = S.grid; for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < g.w - 12; x++) { let ok = g.passable(x, y); for (let k = 0; ok && k < 25; k++) ok = g.passable(x - 4 + (k % 5) * 2, y - 4 + (k / 5 | 0) * 2); const d = Math.hypot(x - g.w / 2, y - g.h / 2); if (ok && d < bd) { bd = d; at = [x, y]; } } for (let i = 0; i < n; i++) S.summon(at[0] - 3 + i % 5, at[1] - 1 + (i / 5 | 0), q === 'human' ? null : q); }, [quien, 14]);
    for (let k = 0; k < 40 && !(await ev(() => pueblos().some(v => (v.head ?? v.leader) != null))); k++) await sim(100); await sim(1200);
  }
}
if (caso === 'jefe') {
  const a = await ev(() => { const v = pueblos()[0]; window.X = v.head ?? v.leader; window.V = v; const b = W.get(X, 'Brain'); b.plan = { steps: ['EatStored', 'Rest'], i: 0, on: false, text: 'prueba', at: 0, until: 1e9, p: 1 }; const n = W.get(X, 'Person').name, w = v.head != null ? 'head' : 'leader'; if (b.inside) b.inside = b.asleep = false; const r = S.mutate(X); return [r, w, n, X, W.get(X, 'Brain').plan ?? null]; });
  ver(a[0] === 'ok', 'el que manda muta', JSON.stringify(a)); ver(a[4] === null, 'olvida sus planes de persona'); await sim(+(process.env.ESPERA ?? 900));
  const b = await ev(() => { const h = V.head ?? V.leader; return [h, h != null && W.has(h, 'Person') ? W.get(h, 'Person').name : null, [...W.query('Leader')].length, (V.log ?? []).slice(-8).map(l => l.text)]; });
  ver(b[0] !== a[3] && b[1], 'el pueblo tiene a otro que manda', JSON.stringify(b));
  await ev(() => { if (W.has(X, 'Health')) S.antidote({ e: X }); }); await sim(700);
  const c = await ev(() => [W.has(X, 'Person'), W.has(X, 'Leader'), !!W.get(X, 'Brain')?.head, V.head ?? V.leader, [...W.query('Leader')].map(e => [e, W.get(e, 'Home')?.village]), (V.log ?? []).slice(-5).map(l => l.text)]); ver(c[0], 'el Antídoto lo devuelve', JSON.stringify(c)); ver(c[3] === a[3] || !c[1], 'no quedan dos mandando');
}
if (caso === 'nave') {   // la nave nodriza se lleva a quien manda
  const a = await ev(() => { const v = pueblos()[0]; window.V = v; const p = pos(v.leader); S.ship(p.x, p.y); let q; for (let k = 0; k < 4000 && !q; k++) { S.simulate(1); q = S.grid.nave?.aboard.find(o => o.who.e != null && W.has(o.who.e, 'Person')); } if (!q) return null; const e = q.who.e; if (V.leader !== e) { if (V.leader != null) W.remove(V.leader, 'Leader'); V.leader = e; V.leaderName = W.get(e, 'Person').name; W.add(e, 'Leader', { since: 0, rank: 'leader' }); } S.grid.nave.until = 0; for (let k = 0; k < 5000 && S.grid.nave; k++) S.simulate(1); S.simulate(320); return [e, V.leader, (V.log ?? []).slice(-6).map(l => l.text)]; });
  ver(a && a[1] !== a[0] && a[2].some(t => /nave nodriza se llevó a/.test(t)), 'el historial dice que se lo llevó la nave, y eligen a otro', JSON.stringify(a));
}
if (caso === 'dos') {
  if (quien === 'bat') for (let k = 0; k < 80 && (await ev(() => busca('bat').filter(c => c.mi && c.preg == null).length)) < 2; k++) await sim(100);   // salen de la cueva de a poco
  if (quien === 'spider') await ev(async () => { const g = S.grid, A = await import('/src/world/spiders.js' + document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]); let n = 0, X0 = 0; for (let y = 20; y < g.h - 20 && n < 2; y++) for (let x = 20; x < g.w - 20 && n < 2; x++) if (g.passable(x, y, false) && (n === 0 || Math.hypot(x - X0, y - Y0) > 14)) { X0 = x; window.Y0 = y; (g.bugs ??= []).push(A.makeSpider(g, x + 0.5, y + 0.5, S.clock.tick, Math.random, { g: 1, sex: 'F', young: false, vf: 0.8 })); n++; } S.simulate(3); });
  const r = await ev(q => { const b = busca(q), a = b[0], p = typeof a === 'number' ? pos(a) : a, o = b.slice(1).sort((x, y) => { const P = typeof x === 'number' ? pos(x) : x, Q = typeof y === 'number' ? pos(y) : y; return Math.hypot(P.x - p.x, P.y - p.y) - Math.hypot(Q.x - p.x, Q.y - p.y); }); const L = [a]; let rs = [S.mutate(a)]; for (const c of o) if (L.length < 2) { const s = S.mutate(c); rs.push(s); if (s === 'ok') L.push(c); } window.D = L.map(c => typeof c === 'number' ? c : c.e); window.C = D.map(() => ({ job: {}, quieto: 0, max: 0, sin: 0, min: 1, x: 0, y: 0, dist: 1e9 })); return [rs, D]; }, quien);
  ver(r[1].length === 2, 'mutan los dos', JSON.stringify(r));
  let cerca = 0, n = 0; for (let k = 0; k < dias * 72; k++) { const f = await ev(() => { let near = 0; for (let i = 0; i < 25; i++) { S.simulate(2); const L = D.map(e => W.has(e, 'Position') && !W.has(e, 'Carcass') ? W.get(e, 'Position') : W.get(e, 'Critter')); L.forEach((p, j) => { const c = C[j]; if (!p || p.gone) { c.fin ??= [+(S.clock.tick / 3600).toFixed(2), W.get(D[j], 'Health')?.cause ?? W.get(D[j], 'Carcass')?.cause ?? '?']; return; } const b = W.get(D[j], 'Brain'), job = b?.job?.type ?? p.s ?? '-', d = Math.hypot(p.x - c.x, p.y - c.y); c.job[job] = (c.job[job] ?? 0) + 1; c.x = p.x; c.y = p.y; const m = W.get(D[j], 'Mover'); if (m?.path?.length && d < 0.005) c.sin++; else { c.max = Math.max(c.max, c.sin); c.sin = 0; } c.min = Math.min(c.min, W.get(D[j], 'Needs')?.hunger ?? p.vf ?? 1); }); if (L[0] && L[1] && Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y) < 6) near++; } return near; }); cerca += f; n += 25; }
  const c = await ev(() => [C.map((c, j) => ({ e: D[j], fin: c.fin, trabado: Math.max(c.max, c.sin) * 2, hambre: +c.min.toFixed(2), lair: W.get(D[j], 'Brain')?.eth?.lair ?? null, job: Object.fromEntries(Object.entries(c.job).sort((a, b) => b[1] - a[1]).slice(0, 9)) })), Object.fromEntries(Object.entries(S.grid.eth ?? {}).filter(([k]) => /coloso|atomo|sobek|aracne|lobizon|camazotz|kraken|engendro|encono|socavon|raigon|amasijo|mutante/i.test(k)))]);
  console.log('juntos (a menos de 6 casillas):', Math.round(100 * cerca / n) + ' %'); for (const x of c[0]) { console.log(JSON.stringify(x)); ver(x.trabado < 300, 'no queda trabado', x.trabado + ' pasos'); ver(x.fin || x.hambre > 0.05, 'come', x.hambre); } console.log(JSON.stringify(c[1]));
}
console.log(malo.length ? `\n${malo.length} problemas:\n${[...new Set(malo)].join('\n').slice(0, 3500)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
