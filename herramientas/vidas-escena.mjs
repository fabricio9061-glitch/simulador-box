// Lo que le hace la mala vida a uno (world/lifespan.js): enferma, hiere, deja con hambre o con sed a unos cuantos, los compara con otros sanos, mira que uno con un órgano
// en las últimas muera de eso, que la partida guardada lo recuerde, y saca fotos de sus fichas.   node herramientas/vidas-escena.mjs [semilla] [carpeta]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '11', dir = '/tmp/vidas'] = process.argv.slice(2), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-UY' }); let mal = 0; const ok = (b, t) => { if (!b) mal++; console.log(b ? 'bien ' : 'MAL  ', t); };
p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.panelOpen', '1'); localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
const r = await p.evaluate(() => {
  const S = __sb, W = S.world, D = 3600; S.clock.speed = 0; const de = id => [...W.query('Species', 'Health', 'Age')].filter(e => W.get(e, 'Species').id === id && !W.has(e, 'Carcass'));
  const at = W.get(de('cow')[0], 'Position'); for (let i = 0; i < 4; i++) S.summon(Math.floor(at.x) + i, Math.floor(at.y) + 2); S.simulate(130);
  const cows = de('cow'), deer = de('deer'), P = [...W.query('Person', 'Health')], L = { enferma: cows[0], sana: cows[1], herida: deer[0], hambre: deer[1], gripe: P[0], sano: P[1] }, was = {}; for (const k in L) was[k] = W.get(L[k], 'Age').max;
  const duck = S.grid.critters.filter(c => c.k === 'duck' && !c.gone && !c.young && c.vt), dw = [duck[0].agemax, duck[1].agemax]; window.__L = L; window.__d = duck;
  for (const id of ['wolf', 'lion', 'bear', 'fox', 'cobra', 'viper', 'boa', 'snake']) for (const e of de(id)) W.destroy(e);   // que nadie se los coma en el medio
  for (let i = S.grid.critters.length; i--;) if (['jaguar', 'caiman', 'eagle', 'polar'].includes(S.grid.critters[i].k)) S.grid.critters.splice(i, 1);
  for (let i = 0; i < 90; i++) {                                           // tres días de lo mismo, sin dejar que se curen ni que se mueran
    const g = (e, c) => W.get(e, c) ?? {}; g(L.enferma, 'Vital').ill = { k: 'fiebre', sev: 0.5, at: S.clock.tick }; g(L.herida, 'Vital').injury = { leg: 1, sev: 0.7, at: S.clock.tick, by: null }; g(L.hambre, 'Needs').hunger = 0.05;
    if (W.has(L.gripe, 'Health') && !W.has(L.gripe, 'Sick')) W.add(L.gripe, 'Sick', { kind: 'gripe', severity: 0.4, since: S.clock.tick, treatedUntil: 0, doctor: null }); g(L.gripe, 'Sick').severity = 0.4; if (duck[0].vt) duck[0].vt.ill = { k: 'gripe', sev: 0.5, at: S.clock.tick };
    for (const k in L) { const h = g(L[k], 'Health'); h.hp = Math.max(h.hp, h.max * 0.9); } duck[0].vh = duck[1].vh = 1; S.simulate(120);
  }
  const out = {}; for (const k in L) out[k] = [(W.get(L[k], 'Age').max - was[k]) / D, [...W.get(L[k], 'Toll') ?? []]]; out.pato = [(duck[0].agemax - dw[0]) / D, duck[0].toll]; out.patoSano = [(duck[1].agemax - dw[1]) / D, duck[1].toll];
  return out;
});
for (const k in r) console.log(k.padEnd(9), `${r[k][0].toFixed(2)} días`, JSON.stringify(r[k][1]));
ok(r.enferma[0] < -3 && r.sana[0] > -0.5, "la vaca enferma pierde vida y la sana casi nada"); ok(r.herida[0] < 0 && r.hambre[0] < 0, 'la herida y el hambre también la acortan'); ok(r.gripe[0] < 0, 'y la gripe a la gente'); ok(r.pato[0] < r.patoSano[0], 'y a las criaturas chicas');
await p.evaluate(() => { window.requestAnimationFrame = f => { window.__f = f; return 0; }; });
const foto = async (k, n, tap) => { await p.evaluate(k => { const e = __L[k]; if (e != null) __sb.select(e); else __sb.select(null, { k: 'critter', o: __d[0] }); __sb.ficha(); }, k); await p.waitForTimeout(80); if (tap) { await p.locator(`#panel [${tap}]`).first().dispatchEvent('pointerdown'); await p.waitForTimeout(120); await p.evaluate(() => __sb.ficha()); } await p.waitForTimeout(80); await p.locator('#panel').screenshot({ path: path.join(dir, n + '.png') }); if (tap) { await p.locator(tap.startsWith('data-tab') ? '#panel [data-tab=""]' : `#panel [${tap}]`).first().dispatchEvent('pointerdown'); await p.waitForTimeout(80); } };
for (const k of ['enferma', 'gripe', 'pato', 'sana']) { await foto(k, k + '-cuadro', 'data-tip="life"'); await foto(k, k + '-vida', 'data-tab="vida"'); await foto(k, k + '-cuerpo', 'data-tab="cuerpo"'); }
const fin = await p.evaluate(() => {                                       // uno con los pulmones en las últimas y uno solo viejo; y la partida guardada
  const S = __sb, W = S.world, a = W.get(__L.enferma, 'Age'), z = W.get(__L.sana, 'Age'), T = W.get(__L.enferma, 'Toll'), t = [...T], pt = [...__d[0].toll], pe = __d[0].e, s = S.snapshot();
  T[1] = 0.95; a.ticks = Math.round(a.max * 1.26); z.ticks = Math.round(z.max * 1.26); S.simulate(5);
  const de = [__L.enferma, __L.sana].map(e => W.get(e, 'Carcass')?.cause); S.load(s); S.simulate(1);
  const c = S.grid.critters.find(c => c.e === pe); return { de, antes: [t, pt], ahora: [S.world.get(__L.enferma, 'Toll'), c?.toll] };
});
console.log(JSON.stringify(fin)); ok(fin.de[0] === 'pulmones' && fin.de[1] === 'vejez', 'una muere de los pulmones y la otra de vieja'); ok(JSON.stringify(fin.antes) === JSON.stringify(fin.ahora), 'la partida guardada lo recuerda');
await nav.close(); srv.close(); process.exit(mal ? 1 : 0);
