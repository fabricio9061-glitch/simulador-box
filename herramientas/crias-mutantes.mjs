// Prueba a las crías que mutan (world/mutant-kid.js): node herramientas/crias-mutantes.mjs [semilla] [días de cada una] [carpeta de las capturas]. Q=human,gorilla,wolf,lizard,caiman,octopus,spider,bat hace solo esas; también Q=alien,orc,dwarf,elf.
import { fileURLToPath } from 'node:url';
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), seed = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 1), out = process.argv[4] ?? '/tmp/crias';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(out, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: +(process.env.VW ?? 1100), height: +(process.env.VH ?? 700) }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [seed]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);
try { await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
await pag.evaluate(() => { __sb.clock.speed = 0; window.S = __sb; window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }); });
const ev = (f, a) => pag.evaluate(f, a), sim = n => ev(n => __sb.simulate(n), n);
const foto = async (n, x, y, z = 5) => { await ev(([x, y, z]) => { const s = document.querySelector('.stage'), c = S.cam; const t = document.querySelector('#toast'); if (t) t.hidden = true; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(out, n + '.png') }); };
const ver = (b, q, d = '') => { console.log(b ? 'bien ' : 'MAL  ', q, d); if (!b) malo.push(q); };
await prueba({ pag, sim, foto, ver, ev }); } catch (e) { malo.push(e.stack ?? String(e)); }
console.log(malo.length ? `${malo.length} problemas:\n${[...new Set(malo)].join('\n').slice(0, 3500)}` : 'Todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
async function prueba({ pag, sim, foto, ver, ev }) {
  await sim(60); const quienes = (process.env.Q ?? 'human,gorilla,wolf,lizard,caiman,octopus,spider,bat').split(',');
  for (const from of quienes) {
    const r = await ev(async from => {
      const g = S.grid, raza = ['alien', 'orc', 'dwarf', 'elf'].includes(from) ? from : null, big = !!raza || ['human', 'gorilla', 'wolf'].includes(from), t = S.clock.tick; let o; window.C = null;
      if (from === 'human' || raza) { for (let i = 0; i < 6; i++) S.summon(60 + i, 60, raza ?? undefined); S.simulate(5); }
      if (big) { o = [...W.query('Species', 'Age', 'Brain')].find(e => W.get(e, 'Species').id === (raza ? 'human' : from) && !W.has(e, 'Carcass') && !W.has(e, 'Pregnancy') && (W.get(e, 'Person')?.race ?? null) === raza && !W.get(e, 'Brain').mutant); if (o == null) return 'no hay'; W.get(o, 'Age').ticks = 4 * 3600; S.simulate(30); }
      else {
        if (from === 'spider') { const A = await import('/src/world/spiders.js?v=' + (document.querySelector('script[src*="main.js"]').src.match(/v=(\d+)/)[1])); let at; for (let y = 30; y < g.h && !at; y++) for (let x = 30; x < g.w - 30; x++) if (g.passable(x, y, false)) { at = [x + .5, y + .5]; break; } const b = A.makeSpider(g, at[0], at[1], t, Math.random, { g: 0.2, sex: 'F', young: true, vf: .8 }); g.bugs.push(b); S.simulate(3); o = b; }
        else { for (let i = 0; i < 200 && !g.critters.some(c => c.k === from && !c.gone); i++) S.simulate(50); o = g.critters.find(c => c.k === from && !c.gone && c.mi); if (!o) return 'no hay'; o.young = true; o.sz = 0.4; o.born = S.clock.tick - 1200; o.preg = o.due = o.nest = undefined; }
      }
      window.X = big ? o : o.e; window.C = big ? null : o; return S.mutate(o);
    }, from);
    ver(r === 'ok', from + ' muta de cría', r); if (r !== 'ok') continue;
    const pos = () => ev(() => { const p = W.get(X, 'Position') ?? W.get(X, 'Critter') ?? C; return [p.x, p.y]; }), dat = () => ev(async () => { const K = await import('/src/world/mutant-kid.js?v=' + document.querySelector('script[src*="main.js"]').src.match(/v=(\d+)/)[1]), b = W.get(X, 'Brain') ?? W.get(X, 'Critter')?.kr; return { id: W.get(X, 'Species')?.id ?? W.get(X, 'Critter')?.k, y: +K.youth(b, S.clock.tick).toFixed(2), hp: W.get(X, 'Health')?.hp | 0, max: W.get(X, 'Health')?.max, job: W.get(X, 'Brain')?.job?.type ?? W.get(X, 'Critter')?.s, txt: W.get(X, 'Brain')?.label }; });
    await sim(90); await foto(`${from}-1-creciendo`, ...await pos(), 6); await sim(120); await foto(`${from}-2-mutada`, ...await pos(), 6); const a = await dat(); console.log(JSON.stringify(a)); ver(a.y < 0.95 && a.y > 0.4, from + ' queda chica', a.y);
    if (from === 'human' || from === 'gorilla') { await ev(() => S.select(X)); await foto(`${from}-3-ficha`, ...await pos(), 6); await ev(() => S.select(null)); }
    await sim(3600 * dias); const b = await dat(); console.log(JSON.stringify(b)); if (b.id == null) { console.log('murió'); continue; } ver(b.y > a.y, from + ' sigue creciendo', b.y); ver(!(b.max > 1) || b.max > a.max, from + ' aguanta más', [a.max, b.max]); await foto(`${from}-4-un-dia`, ...await pos(), 6);
    await ev(() => S.antidote(W.has(X, 'Species') ? { e: X } : { c: W.get(X, 'Critter') })); await sim(130); console.log(await ev(() => { const c = W.get(X, 'Critter'); return JSON.stringify([W.get(X, 'Species')?.id ?? c?.k, c?.young, c?.sz, c?.g, W.get(X, 'Person')?.name, W.get(X, 'Age')?.ticks, W.get(X, 'Health')?.max]); })); await foto(`${from}-5-vuelve`, ...await pos(), 6); await sim(300);
  }
}
