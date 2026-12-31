// Lo que puede salir mal en un viaje por mar. Se corre desde la raíz del repositorio.
//   node herramientas/comercio/percances.mjs SEMILLA PARTIDA CARPETA armar          prepara un puerto (o PREP=pueblo-de-hielo.js) y guarda una partida en cada paso del viaje
//   node herramientas/comercio/percances.mjs SEMILLA CARPETA/sail.json - PERCANCE [días=1.6]    abre una y le hace eso al viaje: muere, barco, destino (mueren todos allá), muelle, aire, mutante (un atomosaurio al lado), kraken, tiburon (uno con hambre al lado), guardar, nada
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla, partida, carpeta, que, dias = '1.6'] = process.argv.slice(2), RAIZ = process.cwd();
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const { mutante } = await import('../suelta-mutante.mjs');
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 800, height: 500 } }); pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 600)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(s => { __sb.load(s); __sb.clock.speed = 0; window.requestAnimationFrame = () => 0; window.__towns = () => [__sb.village, ...(__sb.village?.rivals ?? [])].filter(Boolean); }, fs.readFileSync(partida, 'utf8'));
await pag.evaluate(() => {
  const S = __sb, day = () => (S.clock.tick / 3600).toFixed(2);
  window.__who = () => { const w = S.world; for (const e of w.query('Person', 'Brain')) { const T = w.get(e, 'Brain').trade; if (T?.sea) return e; } return null; };
  window.__see = e => { const w = S.world, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), T = b?.trade; return `${day()} #${e} [${w.get(e, 'Home')?.village ?? 0}] ${w.has(e, 'Carcass') ? 'MUERTO' : ''} ${T?.phase ?? 'sin viaje'} | ${b?.label} | en ${p?.x.toFixed(0)},${p?.y.toFixed(0)}${w.get(e, 'Mover')?.swim ? ' nadando' : ''}${b?.canoe != null ? ' a bordo' : ''} hambre ${w.get(e, 'Needs')?.hunger.toFixed(2)} lleva ${JSON.stringify(T ? { ...T.bag, ...T.got } : w.get(e, 'Inventory')?.items)}`; };
  window.__ship = b => { const w = S.world, t = w.has(b, 'Boat') && w.get(b, 'Boat'), p = t && w.get(b, 'Position'); return t ? `barco ${b} en ${p.x.toFixed(0)},${p.y.toFixed(0)} (casa ${t.home}) sale:${t.out} timón:${t.crew} camino:${t.path.length}` : `barco ${b} ya no está`; };
});
if (que === 'armar') {
  console.log(JSON.stringify(await pag.evaluate(fs.readFileSync(path.join(RAIZ, 'herramientas/comercio', process.env.PREP ?? 'puerto.js'), 'utf8')))); fs.mkdirSync(carpeta, { recursive: true });
  for (const fase of ['dock', 'sail', 'visit', 'deal', 'sailback']) {
    const r = await pag.evaluate(f => { const S = __sb; for (let i = 0; i < 9000; i += 5) { S.simulate(5); const e = __who(), T = e != null && S.world.get(e, 'Brain').trade; if (T && T.phase === f) { const t = S.world.get(T.sea.ship, 'Boat'); if (/sail/.test(f)) { const n = t.path.length; for (let k = 0; k < 4000 && t.path.length > n / 2; k++) S.simulate(1); } return { ver: __see(e), barco: __ship(T.sea.ship), json: S.snapshot() }; } } return null; }, fase);
    if (!r) { console.log(fase, 'no llegó'); break; } fs.writeFileSync(`${carpeta}/${fase}.json`, r.json); console.log(fase, r.ver, r.barco);
  }
} else {
  await pag.evaluate(`window.MUTANTE = ${mutante}`);
  const ini = await pag.evaluate(async q => {
    const S = __sb, w = S.world, e = __who(); if (e == null) return 'nadie de viaje'; const T = w.get(e, 'Brain').trade, b = T.sea.ship, v = __towns().find(t => (t.id ?? 0) === T.from), u = __towns().find(t => (t.id ?? 0) === T.to);
    window.__e = e; window.__b = b; window.__v = v; window.__log = new WeakSet(); for (const t of __towns()) for (const n of t.log ?? []) __log.add(n); const s = __see(e) + ' · ' + __ship(b);
    if (q === 'muere') { const h = w.get(e, 'Health'); h.hp = 0; h.cause = 'tiburón'; } if (q === 'barco') w.destroy(b); if (q === 'destino') for (const o of [...w.query('Person', 'Health')]) if ((w.get(o, 'Home')?.village ?? 0) === (u.id ?? 0)) { const h = w.get(o, 'Health'); h.hp = 0; h.cause = 'oso'; }
    if (q === 'muelle') { const d = w.get(b, 'Boat').dock; w.destroy(d); v.port = null; v.docks = v.docks?.filter(o => o !== d); } if (q === 'aire') { const p = w.get(e, 'Position'); S.god('tornado', Math.floor(p.x), Math.floor(p.y)); } if (q === 'mutante') { const r = await MUTANTE('atomo'); if (r !== 'ok') return r; const p = w.get(b, 'Position'); Object.assign(w.get(X, 'Position'), { x: p.x - 5, y: p.y }); w.get(X, 'Mover').path = []; w.get(X, 'Brain').job = null; }
    if (q === 'kraken') { const c = S.grid.critters.find(c => c.k === 'octopus' && !c.gone && !c.young); if (!c) return 'no hay pulpo'; S.mutate(c); for (let i = 0; i < 175; i++) S.simulate(1); const k = S.grid.critters.find(c => c.k === 'kraken'), p = w.get(b, 'Position'); if (!k) return 'no mutó'; k.x = p.x - 6; k.y = p.y; }
    if (q === 'tiburon') { const c = S.grid.critters.find(c => c.k === 'shark' && !c.gone && !c.young), p = w.get(b, 'Position'); if (!c) return 'no hay tiburón'; c.x = p.x - 3; c.y = p.y; c.vf = 0.02; }
    if (q === 'guardar') { S.load(S.snapshot()); }
    return s;
  }, que);
  console.log(que, '| antes:', ini);
  let last = ''; for (let i = 0; i < +dias * 12; i++) {
    const L = await pag.evaluate(([q, i]) => { const S = __sb, L = []; for (let k = 0; k < 30; k++) { S.simulate(10); } for (const t of __towns()) for (const n of t.log ?? []) if (!__log.has(n)) { __log.add(n); if (/comerci|barco|bote|mar|tibur|raken|atomo|corriente|cambió|llevó|dejó|naveg|volvi/.test(n.text)) L.push(`   [${t.id ?? 0}] ${n.text}`); } L.push(S.world.has(__e, 'Position') ? __see(__e) : `#${__e} ya no está`, __ship(__b) + ` caravana:${JSON.stringify(__v.caravan)}`); return L; }, [que, i]);
    const s = L.join('\n'); if (s !== last) console.log(s); last = s;
  }
}
await nav.close(); srv.close();
