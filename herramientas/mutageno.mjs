// Prueba el Mutágeno: node herramientas/mutageno.mjs [semilla] [días] [carpeta de las capturas]
// Muta al lomo plateado, mira cómo crece, si come, si los suyos lo siguen, si le rompe las casas al pueblo que lo lastimó, guarda, abre y lo devuelve a gorila.
// Con PARTE=mutar (o vida, furia, guardar, vuelve) hace solo esa parte.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 1), salida = process.argv[4] ?? '/tmp/mutageno';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q);
const D = await pag.evaluate(() => __sb.clock.dayTicks ?? 3600);
const quien = await pag.evaluate(() => {
  const S = __sb; S.clock.speed = 0; const w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  const G = [...w.query('Species', 'Health')].filter(e => w.get(e, 'Species').id === 'gorilla' && !w.has(e, 'Carcass'));
  window.G = G; const old = G.filter(e => w.get(e, 'Sex').sex === 'M' && w.get(e, 'Brain').eth?.pride != null).sort((a, b) => w.get(b, 'Age').ticks - w.get(a, 'Age').ticks)[0];
  window.X = old; window.W = w;
  window.st = () => { const b = w.get(X, 'Brain'), n = w.get(X, 'Needs'), H = w.get(X, 'Health'), p = w.get(X, 'Position'); return !b ? 'murió' : { sp: w.get(X, 'Species').id, hp: Math.round(H?.hp), max: Math.round(H?.max), h: +n?.hunger.toFixed(2), sed: +n?.thirst.toFixed(2), job: b.job?.type, act: b.job?.act, lab: b.label, furia: +(b.eth.rage ?? 0).toFixed(2), pueblo: b.eth.town, x: +p.x.toFixed(1), y: +p.y.toFixed(1), hora: +S.clock.hour.toFixed(1) }; };
  return { x: old, n: G.length };
});
console.log(quien); ver(quien.x != null, 'hay un lomo plateado');
const foto = async (n, z = 4, dy = -2, real = 0) => { await pag.evaluate(([z, dy]) => { const p = W.get(X, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y + dy) * 6 * z; }, [z, dy]); await pag.waitForTimeout(real || 700); await pag.screenshot({ path: `${salida}/${n}.png` }); };
const sim = n => pag.evaluate(n => __sb.simulate(n), n), st = () => pag.evaluate(() => st());
await pag.evaluate(() => { for (let i = 0; i < 6000 && !(__sb.clock.hour > 8 && __sb.clock.hour < 9); i++) __sb.simulate(1); W.get(X, 'Brain').asleep = false; });
await foto('0-antes');
ver(await pag.evaluate(() => { const k = G.find(e => W.get(e, 'Age').ticks < 36 * 3600); return k == null || __sb.mutate(k) === 'cria'; }), 'a la cría no le hace nada');
ver(await pag.evaluate(() => __sb.mutate(X)) === 'ok', 'muta');
for (let k = 1; k <= 6; k++) { await sim(29); console.log(JSON.stringify(await st())); if (parte('mutar') && !process.env.PARTE?.includes(',')) await foto(`1-muta-${k}`); }
await sim(60); await foto('2-ruge'); console.log(JSON.stringify(await st()));
ver((await st()).sp === 'coloso', 'es un coloso');
const cerca = () => pag.evaluate(() => { const p = W.get(X, 'Position'); return G.filter(e => e !== X && W.has(e, 'Position') && W.get(e, 'Brain')?.eth?.pride === W.get(X, 'Brain').eth.pride).map(e => +Math.hypot(W.get(e, 'Position').x - p.x, W.get(e, 'Position').y - p.y).toFixed(1)); });
if (parte('vida')) {
  await sim(200); await pag.evaluate(() => { W.get(X, 'Needs').hunger = 0.3; });
  let vio = {}; for (let k = 0; k < 90 && !(vio.arranca && vio.come); k++) { await sim(6); const s = await st(); if (!vio.va && s.job === 'GiantFeed') { vio.va = 1; await sim(20); await foto('3-va-a-comer'); } if (!vio.arranca && /Arranca/.test(s.lab)) { vio.arranca = 1; await sim(4); await foto('3-arranca'); } if (/se come el árbol/.test(s.lab)) { vio.come = 1; await sim(20); await foto('3-come'); } }
  ver(vio.come, 'arranca un árbol y se lo come', JSON.stringify(await st()));
  const cuenta = {}; for (let k = 0; k < dias * 72; k++) { await sim(Math.round(D / 72)); const s = await st(); if (s === 'murió') break; cuenta[s.job] = (cuenta[s.job] ?? 0) + 1; if (k % 9 === 0) console.log(JSON.stringify(s), 'los suyos a', (await cerca()).join(' '), 'árboles', await pag.evaluate(() => __sb.grid.tree.reduce((n, t) => n + !!t, 0))); }
  console.log(cuenta); const s = await st(); ver(s !== 'murió' && s.h > 0.1, 'vive y no pasa hambre'); await foto('4-despues');
}
if (parte('furia')) {
  await pag.evaluate(() => {
    const S = __sb, p = W.get(X, 'Position'), m = S.map; let at = null, bd = 1e9; const WW = m.w ?? m.W, HH = m.h ?? m.H;
    for (let y = 8; y < HH - 8; y++) for (let x = 8; x < WW - 8; x++) { const d = Math.abs(Math.hypot(x - p.x, y - p.y) - 24); let k = 0; for (let q = 0; q < 25; q++) k += m.bio[(y - 6 + (q % 5) * 3) * WW + x - 6 + (q / 5 | 0) * 3] === 5; if (k > 17 && d - k < bd) { bd = d - k; at = [x, y]; } }
    window.PU = at; for (let i = 0; i < 8; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0));
  });
  for (let k = 0; k < 40; k++) { await sim(500); if (await pag.evaluate(() => [...W.query('Structure')].filter(e => W.get(e, 'Structure').kind === 'hut').length) >= 3) break; }
  console.log('casas', await pag.evaluate(() => [...W.query('Structure')].map(e => W.get(e, 'Structure').kind).join(' ')));
  await pag.evaluate(() => { for (let i = 0; i < 6000 && !(__sb.clock.hour > 9 && __sb.clock.hour < 10); i++) __sb.simulate(1); const v = [__sb.village, ...(__sb.village.rivals ?? [])].find(v => v?.center)?.center ?? PU, q = W.get(X, 'Position'); q.x = v[0] + 13; q.y = v[1]; for (let r = 0; r < 12 && !__sb.grid.passable(q.x | 0, q.y | 0); r++) q.x += 1; q.x += 0.5; W.get(X, 'Mover').path = []; });
  await sim(5); await foto('5-llega', 2.5);
  await pag.evaluate(() => { const b = W.get(X, 'Brain'), H = W.get(X, 'Health'), p = [...W.query('Person', 'Home')][0]; b.ire = { foe: p, v: 0.5, fear: 0, why: 'dolor', care: 0, at: __sb.clock.tick }; H.hp -= H.max * 0.12; });
  const casas = () => pag.evaluate(() => [...W.query('Structure')].filter(e => W.get(e, 'Structure').kind !== 'ruin').length), antes = await casas(); let f = 0, g = 0;
  for (let k = 0; k < 220; k++) { await sim(5); const s = await st(); if (k % 10 === 0) console.log(JSON.stringify(s)); if (s === 'murió') break; if (/Rompe una casa|Tira la muralla/.test(s.lab) && f < 6 && ++g % 3 === 1) { await foto(`6-rompe-${++f}`, 3); } if (await casas() < antes && s.pueblo == null) break; }
  await sim(10); await foto('6-ruinas', 2.5); ver(await casas() < antes, 'le rompe las casas al pueblo que lo lastimó', `${antes} → ${await casas()}`);
  console.log('gente', await pag.evaluate(() => [...W.query('Person', 'Health')].map(e => W.get(e, 'Brain').label).join(' | ')));
  await sim(2500); const s = await st(); console.log(JSON.stringify(s)); ver(s === 'murió' || s.furia < 0.35, 'se le pasa la furia');
}
if (parte('guardar')) {
  await sim(150); const n = await pag.evaluate(() => W.get(X, 'Brain').name ?? null);
  await pag.evaluate(() => { __sb.select(X); }); await foto('8-ficha', 3);
  const ab = await pag.evaluate(() => { const a = JSON.stringify(st()), s = __sb.snapshot(), ok = __sb.load(s); return [a, JSON.stringify(st()), ok]; }); ver(ab[0].replace(/"(job|act|lab)":"[^"]*",/g, '') === ab[1].replace(/"(job|act|lab)":"[^"]*",/g, ''), 'guardar y abrir lo deja igual', ab.join(' '));
  await sim(300); console.log(JSON.stringify(await st()), n);
}
if (parte('vuelve')) {
  await pag.evaluate(() => { W.get(X, 'Brain').asleep = false; }); ver(await pag.evaluate(() => __sb.mutate(X)) === 'vuelve', 'el segundo toque lo devuelve');
  await sim(50); await foto('7-vuelve'); await sim(80); const s = await st(); await foto('7-gorila'); ver(s.sp === 'gorilla' && s.max < 400, 'vuelve a ser un gorila', JSON.stringify(s));
}
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 3000)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
