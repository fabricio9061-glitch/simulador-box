// Prueba el Reloj (world/rewind.js) y la vida de los neandertales: node herramientas/reloj.mjs [semilla] [días] [carpeta de las capturas]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 3), salida = process.argv[4] ?? '/tmp/reloj';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 }).catch(e => { console.log(malo.join('\n').slice(0, 3000)); throw e; });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); }, ev = (f, a) => pag.evaluate(f, a), sim = async n => { for (; n > 0; n -= 200) await ev(k => __sb.simulate(k), Math.min(n, 200)); };
await ev(() => {
  __sb.clock.speed = 0; window.W = new Proxy({}, { get: (_, k) => (typeof __sb.world[k] === 'function' ? __sb.world[k].bind(__sb.world) : __sb.world[k]) });
  window.raza = e => W.get(e, 'Person')?.race ?? null; window.neas = () => [...W.query('Person', 'Health')].filter(e => raza(e) === 'neander' && !W.has(e, 'Carcass'));
});
const foto = async (n, z, x, y) => { await ev(([z, x, y]) => { const s = document.querySelector('.stage'), c = __sb.cam; document.querySelector('#toast').hidden = true; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [z, x, y]); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, n + '.png') }); };
const donde = e => ev(e => { const c = W.get(e, 'Critter'), p = c ?? W.get(e, 'Position'); return [p.x, p.y]; }, e);
// un pueblo de gente en un lugar despejado
const PU = await ev(() => { let bd = 1e9, at; const g = __sb.grid; for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < g.w - 12; x++) { let ok = g.passable(x, y); for (let k = 0; ok && k < 25; k++) ok = g.passable(x - 4 + (k % 5) * 2, y - 4 + (k / 5 | 0) * 2); const d = Math.hypot(x - g.w / 2, y - g.h / 2); if (ok && d < bd) { bd = d; at = [x, y]; } } for (let i = 0; i < 12; i++) __sb.summon(at[0] - 3 + i % 5, at[1] - 1 + (i / 5 | 0), null); for (const [i, r] of ['orc', 'elf', 'dwarf', 'alien'].entries()) window['R' + r] = __sb.summon(at[0] - 3 + i, at[1] + 3, r); return at; });
await sim(300);
const L = await ev(() => [...W.query('Person', 'Health')].filter(e => !raza(e)));
// una persona, ida y vuelta
const X = L[0], antes = await ev(e => { const P = W.get(e, 'Person'), H = W.get(e, 'Health'); return { n: P.name, max: H.max, mente: JSON.stringify(W.get(e, 'Genes').mind), color: W.get(e, 'Genes').color, v: W.get(e, 'Home').village }; }, X);
ver(await ev(e => __sb.rewind(e), X) === 'atras', 'la persona empieza a cambiar'); ver(await ev(e => __sb.rewind(e), X) === 'ya', 'no se la puede tocar dos veces');
await sim(45); await foto('1-cambia', 9, ...await donde(X)); console.log(await ev(e => JSON.stringify([W.get(e, 'Brain').job, W.get(e, 'Brain').label]), X)); await sim(60);
ver(await ev(([e, n]) => raza(e) === 'neander' && W.get(e, 'Person').name === n, [X, antes.n]), 'es neandertal y conserva el nombre'); await foto('2-neandertal', 9, ...await donde(X)); await ev(e => __sb.select(e), X); await foto('2-ficha', 5, ...await donde(X)); await ev(() => __sb.select(null));
const medio = await ev(e => ({ v: W.get(e, 'Home').village, max: W.get(e, 'Health').max, was: Object.keys(W.get(e, 'Brain').was), mente: JSON.stringify(W.get(e, 'Genes').mind) }), X); console.log(antes, medio); ver(medio.v !== antes.v && medio.max > antes.max && medio.mente !== antes.mente, 'otro pueblo, otro cuerpo, otra mente');
await ev(e => __sb.rewind(e), X); await sim(100); const fin = await ev(e => ({ n: W.get(e, 'Person').name, max: W.get(e, 'Health').max, mente: JSON.stringify(W.get(e, 'Genes').mind), color: W.get(e, 'Genes').color, v: W.get(e, 'Home').village, r: raza(e) }), X); ver(!fin.r && fin.n === antes.n && Math.abs(fin.max - antes.max) <= 1 && fin.mente === antes.mente && fin.v === antes.v && fin.color === antes.color, 'vuelve a ser la misma persona', JSON.stringify(fin));
// los que no cambian
for (const r of ['orc', 'elf', 'dwarf', 'alien']) ver(await ev(r => __sb.rewind(window['R' + r]), r) === 'raza', 'no le hace nada: ' + r);
ver(await ev(e => { __sb.zombify(e); return __sb.rewind(e); }, L[11]) === 'zombie', 'no le hace nada al infectado'); ver(await ev(e => { __sb.mutate(e); return __sb.rewind(e); }, L[10]) === 'mutante', 'no le hace nada al mutante'); await ev(([a, b]) => { W.destroy(a); W.destroy(b); }, [L[10], L[11]]);
// un mono, ida y vuelta
const M = await ev(() => { const c = __sb.grid.critters.find(c => c.k === 'monkey' && !c.young && !c.gone && c.preg == null); window.MZ = c.e; return [c.e, __sb.rewind(c), c.mi.join(), c.z]; }); ver(M[1] === 'adelante', 'el mono empieza a cambiar', JSON.stringify(M)); await sim(25); await foto('3-mono-a', 9, ...await donde(M[0])); await sim(35);
ver(await ev(e => raza(e) === 'neander' && !W.has(e, 'Critter') && W.has(e, 'Home'), M[0]), 'el mono es neandertal'); await foto('3-mono-b', 9, ...await donde(M[0])); await ev(e => __sb.rewind(e), M[0]); await sim(100);
ver(await ev(([e, mi]) => { const c = W.get(e, 'Critter'); return c?.k === 'monkey' && !c.gone && c.mi.join() === mi && __sb.grid.critters.includes(c) && !W.has(e, 'Person'); }, [M[0], M[2]]), 'vuelve a ser el mismo mono');
ver(await ev(e => { const c = W.get(e, 'Critter'); return __sb.rewind(c); }, M[0]) === 'adelante', 'y otra vez neandertal'); for (const e of [X, L[1], L[2], L[3], L[4]]) await ev(e => __sb.rewind(e), e); await sim(45);
// guardar a mitad del cambio
ver(await ev(() => { const s = JSON.parse(JSON.stringify(__sb.snapshot())); __sb.load(s); return true; }), 'guarda y abre a mitad del cambio'); await sim(80); console.log('grupo', await ev(() => JSON.stringify(neas().map(e => [W.get(e, 'Person').name, W.get(e, 'Sex').sex, W.get(e, 'Home').village])))); ver((await ev(() => neas().length)) >= 6, 'son seis después de abrir');
// la vida (sin dibujar: la ventana chiquita deja todo el tiempo para el juego)
if (process.env.SOLOVIDA) await ev(() => { for (const v of [__sb.village, ...__sb.village.rivals]) if (v.race !== 'neander') for (const e of [...W.query('Person', 'Home')]) if (W.get(e, 'Home').village === (v.id ?? 0)) W.destroy(e); });
const chica = () => pag.setViewportSize({ width: 160, height: 120 }), grande = () => pag.setViewportSize({ width: 1100, height: 700 }); await chica(); const t0 = Date.now();
const N = () => ev(() => { const v = [__sb.village, ...__sb.village.rivals].find(v => v.race === 'neander'); const s = v && W.get(v.storage, 'Structure'); return v && { n: neas().length, at: v.center, hogar: !!s?.hearth, lit: s?.lit, meat: s?.meat, rise: s?.rise?.n, items: { ...W.get(v.storage, 'Inventory').items }, chozas: v.huts.length, obra: v.workAt != null, jefe: v.head, sabe: Object.keys(v.lore ?? {}), eth: Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /neander/.test(k)), hora: __sb.clock.hour }; });
const cuenta = {}, visto = {}; for (let k = 0; k < dias * 72; k++) {
  await sim(50); const q = await ev(() => neas().map(e => { const b = W.get(e, 'Brain'), p = W.get(e, 'Position'); return [b.job?.type ?? '-', b.job?.act ?? null, b.label, p.x, p.y]; }));
  for (const [t, a, l, x, y] of q) { cuenta[t] = (cuenta[t] ?? 0) + 1; const c = ['BuildShelter', 'Knap', 'HearthCook', 'FireNight', 'NeaCare', 'FirstWork'].includes(t) && a ? t + '-' + a : t === 'HuntGame' && a ? t : null; if (c && !visto[c]) { visto[c] = l; await grande(); await foto('4-' + c, 7, x, y); await chica(); } }
  if (k % 18 === 17) console.log(Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(await N())); if (!q.length) break;
}
console.log(JSON.stringify(cuenta), visto); console.log(await ev(() => { const v = [__sb.village, ...__sb.village.rivals].find(v => v.race === 'neander'); return JSON.stringify([v.log?.slice(-14), neas().map(e => [W.get(e, 'Person').name, W.get(e, 'Needs').hunger.toFixed(2), Math.round(W.get(e, 'Health').hp)])]); }));
const f = await N(); await grande(); await foto('5-campamento', 5, ...f.at); ver(f.hogar, 'prendieron el hogar'); ver(f.chozas > 0, 'tienen refugio'); ver(cuenta.HuntGame > 0, 'cazan'); ver(cuenta.FireNight > 0, 'se juntan al fuego'); ver(f.n >= 5, 'siguen vivos', f.n);
console.log('encimados', await ev(() => JSON.stringify(__sb.overlaps?.() ?? null).slice(0, 400)));
await nav.close(); srv.close(); console.log(malo.join('\n').slice(0, 2500) || 'sin errores');
