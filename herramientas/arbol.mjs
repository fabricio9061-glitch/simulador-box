// Prueba el árbol genealógico: node herramientas/arbol.mjs partida.json [carpeta de las capturas] [días]
// Abre una partida guardada (de antes o de ahora), la deja andar, abre el árbol en compu y en celular, lo guarda y lo vuelve a abrir, mata y revive a alguien.
// Con IDIOMA=en (o pt, zh) dice qué quedó sin traducir. Con CELULAR=1, en un teléfono. Con GRANDE=1, una familia inventada de seis generaciones.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [, , partida, salida = '/tmp/arbol', dias = '0.03'] = process.argv, idioma = process.env.IDIOMA, cel = !!process.env.CELULAR;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], ctx = await nav.newContext(cel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: idioma ?? 'es' } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: idioma ? 1 : 2, locale: idioma ?? 'es' }), pag = await ctx.newPage();
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 2026 } } }; });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d${idioma ? '&faltan' : ''}`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const foto = async n => { await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, `${n}${cel ? '-celular' : ''}.png`) }); };
const abrir = async (f, seed = 2026) => { await pag.setInputFiles('#importFile', f); await pag.waitForFunction(n => window.__sb.world.query && [...__sb.world.query('Person')].length > 0, null, { timeout: 120000 }); await pag.waitForTimeout(1500); await pag.evaluate(() => { __sb.clock.speed = 0; }); };
await abrir(partida);
const kin = () => pag.evaluate(() => { const P = Object.values(__sb.stats.kin.p); return { todos: P.length, vivos: P.filter(r => r.x == null).length, sinNombre: P.filter(r => r.u).length, pesa: JSON.stringify(__sb.stats.kin).length, gente: [...__sb.world.query('Person', 'Health')].length }; });
console.log('al abrir', JSON.stringify(await kin()));
for (let i = 0; i < +dias * 3600; i += 50) await pag.evaluate(() => __sb.simulate(50));
const K = await kin(); console.log('después', JSON.stringify(K)); ver(K.vivos === K.gente, 'están todos los vivos');
const boton = () => pag.evaluate(() => document.querySelector('[data-v="kin"]')?.getAttribute('aria-label'));
if (!cel) { await pag.click('[data-c="civ"]'); await foto('menu'); await pag.hover('[data-v="kin"]'); await pag.click('[data-v="kin"]'); } else { await pag.tap('[data-c="civ"]'); await foto('menu'); await pag.tap('[data-v="kin"]'); }
await foto('familias');
if (process.env.GRANDE) {                                                  // una familia inventada de seis generaciones: muertos, viudos que se vuelven a casar y primos que se casan
  await pag.evaluate(() => {
    const K = __sb.stats.kin, P = K.p = {}; let id = 1, z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647, N = ['Tomás', 'Lucía', 'Mateo', 'Ana', 'Bautista', 'Valentín', 'Renata', 'Joaquín', 'Carmen', 'Zoe'], now = K.now, day = 3600;
    const col = ['#e8b88a', '#c08050', '#8a5a3a'], uno = (m, d, b, f) => { const e = id++; P[e] = { n: N[e % 10], f, m, d, b, l: ['#5080c0', ['#3a2620', '#b0662e', '#c8a060'][e % 3], col[e % 3]], v: 0 }; if (b + 45 * day < now) { P[e].x = b + (20 + r() * 25) * day; P[e].c = ['vejez', 'lobo', 'peste'][e % 3]; } else if (now - b < 8 * day) P[e].st = 'young'; return e; };
    const par = (a, b) => { (P[a].w ??= []).push(b); (P[b].w ??= []).push(a); };
    let b = now - 105 * day, a = uno(null, null, b, 0), c = uno(null, null, b, 1); par(a, c); P[a].r = 'king'; let gen = [[a, c]];
    for (let g = 0; g < 5; g++) { b += 20 * day; const kids = [], next = []; for (const [p, q] of gen) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) kids.push(uno(P[p].f ? p : q, P[p].f ? q : p, b + i * day, i & 1));
      if (g < 4) kids.forEach((k, i) => { if (r() < 0.25) return; const primo = kids.find(o => o > k && !P[o].w && P[o].m !== P[k].m && P[o].f !== P[k].f && !P[k].w); const q = primo && r() < 0.4 ? primo : P[k].w ? null : uno(null, null, b, 1 - P[k].f); if (q == null) return; par(k, q); next.push([k, q]); if (i % 4 === 1) { const s = uno(null, null, b, 1 - P[k].f); par(k, s); next.push([k, s]); } }); gen = next; }
    if (id > 9) P[7].r = 'king';
    document.querySelector('.kfams button').click(); __sb.kinTree?.draw(true);
  });
  await pag.waitForTimeout(1800); await foto('grande'); console.log('gente:', await pag.evaluate(() => [Object.keys(__sb.stats.kin.p).length, document.querySelectorAll('.kn').length]));
}
ver(await pag.evaluate(() => !document.getElementById('kin').hidden && document.querySelectorAll('.kn').length > 0), 'se abre con gente');
const encima = await pag.evaluate(() => { const L = [...document.querySelectorAll('.kn')].map(b => [parseFloat(b.style.left), parseFloat(b.style.top)]); let n = 0; for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) if (L[i][1] === L[j][1] && Math.abs(L[i][0] - L[j][0]) < 69) n++; return n; }); ver(encima === 0, 'nadie encimado', encima);
// el más joven: su camino hasta los primeros
const hijo = await pag.evaluate(() => { const P = __sb.stats.kin.p; const hondo = e => { const r = P[e]; return r ? 1 + Math.max(0, ...[r.m, r.d].filter(x => x != null).map(hondo)) : 0; }; return +Object.keys(P).filter(e => P[e].x == null).sort((a, b) => hondo(b) - hondo(a))[0]; });
await pag.evaluate(() => document.querySelector('#kin [data-close]').click()); await pag.evaluate(e => { __sb.selected = e; }, hijo).catch(() => {});
await pag.keyboard.press('b'); await pag.waitForTimeout(300);
const en = await pag.evaluate(() => [...document.querySelectorAll('.kfams button')].length); console.log('familias', en);
for (let i = 0; i < en && !(await pag.$(`.kn[data-e="${hijo}"]`)); i++) await pag.evaluate(i => document.querySelectorAll('.kfams button')[i].click(), i);
const ir = async e => { const b = await pag.$(`.kn[data-e="${e}"]`); await b.evaluate(x => x.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))); };
await ir(hijo); await foto(process.env.GRANDE ? 'grande-camino' : 'camino'); console.log('quién:', await pag.innerText('#kinWho'));
const muerto = await pag.$('.kn.gone'); if (muerto) { await muerto.evaluate(x => x.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))); await foto('muerto'); console.log('muerto:', await pag.innerText('#kinWho')); }
await pag.evaluate(() => document.querySelector('[data-zoom="fit"]').click()); await foto(process.env.GRANDE ? 'grande-entera' : 'entera');
if (!cel) {                                                                // arrastrar no elige; tocar sí
  const caja = await (await pag.$('#kinView')).boundingBox(), x = caja.x + caja.width / 2, y = caja.y + 30, antes = await pag.evaluate(() => document.querySelector('.kworld').style.transform);
  await pag.mouse.move(x, y); await pag.mouse.down(); await pag.mouse.move(x + 90, y + 40, { steps: 5 }); await pag.mouse.up(); ver(antes !== await pag.evaluate(() => document.querySelector('.kworld').style.transform), 'se arrastra');
  const p = await pag.evaluate(() => { const v = document.getElementById('kinView').getBoundingClientRect(); for (const b of document.querySelectorAll('.kn:not(.on)')) { const r = b.getBoundingClientRect(), X = r.x + r.width / 2, Y = r.y + r.height / 3; if (X > v.x + 9 && X < v.right - 160 && Y > v.y + 9 && Y < v.bottom - 60) return [X, Y, b.dataset.e]; } });
  await pag.mouse.click(p[0], p[1]); ver(await pag.evaluate(e => document.querySelector('.kn.on')?.dataset.e === e, p[2]), 'se elige con un clic');
}
if (process.env.GRANDE) { await nav.close(); srv.close(); if (malo.length) { console.error(malo.join('\n')); process.exit(1); } console.log('Sin errores.'); process.exit(0); }
// uno muere y vuelve
const r = await pag.evaluate(async e => { const S = __sb, w = S.world, P = S.stats.kin.p, h = w.get(e, 'Health'), o = []; h.cause = 'rayo'; h.hp = 0; S.simulate(12); o.push(P[e].x != null && P[e].c); S.revive({ e }); S.simulate(12); o.push(P[e].x == null && P[e].o === 1); return o; }, hijo);
ver(r[0] === 'rayo', 'queda anotado de qué murió', r[0]); ver(r[1], 'y que volvió');
// las otras razas: cada una con su cara; después se guarda, se abre y tiene que quedar todo igual
if (!idioma) {
  const nuevos = await pag.evaluate(() => { const S = __sb, G = S.world, L = [...G.query('Person', 'Position')].map(e => G.get(e, 'Position')), at = L[0], antes = new Set(Object.keys(S.stats.kin.p)); for (const z of ['alien', 'dwarf', 'orc', 'elf']) for (let i = 0; i < 2; i++) S.summon(Math.round(at.x) + i, Math.round(at.y), z); S.simulate(12); const N = Object.keys(S.stats.kin.p).filter(e => !antes.has(e)); if (N.length > 1) { S.stats.kin.p[N[0]].w = [+N[1]]; } return N.map(e => S.stats.kin.p[e].race ?? '?'); });
  ver(['alien', 'dwarf', 'orc', 'elf'].every(z => nuevos.includes(z)), 'también las otras razas', nuevos.join(' '));
  await pag.evaluate(() => __sb.kinTree?.draw(true)); await pag.evaluate(() => { const L = document.querySelector('.kfams'); if (L) L.scrollLeft = 1e6; }); await foto('razas');
  const antes = await pag.evaluate(() => JSON.stringify(__sb.stats.kin.p)), [d] = await Promise.all([pag.waitForEvent('download'), pag.evaluate(() => __sb.exportGame())]), f = path.join(salida, 'guardada.json'); await d.saveAs(f);
  await pag.evaluate(() => { __sb.stats.kin.p = {}; }); await abrir(f); const igual = await pag.evaluate(a => { const A = JSON.parse(a), B = __sb.stats.kin.p; return Object.keys(A).filter(e => A[e].n !== B[e]?.n || A[e].m !== B[e]?.m || (A[e].x == null) !== (B[e]?.x == null)).length; }, antes); ver(igual === 0, 'se guarda y se abre igual', igual);
}
const guarda = await pag.evaluate(() => JSON.stringify(__sb.stats.kin.p).length);
if (idioma) console.log('sin traducir:', await pag.evaluate(() => [...__faltan.keys()].slice(0, 60)));
const t = await pag.evaluate(() => { const b = document.getElementById('kin'); if (b.hidden) return null; const t0 = performance.now(); document.querySelector('.kfams button').click(); return performance.now() - t0; }); console.log('dibujar una familia:', t?.toFixed(1), 'ms', guarda);
await nav.close(); srv.close(); if (malo.length) { console.error('\nERRORES\n' + [...new Set(malo)].join('\n')); process.exit(1); } console.log('\nSin errores.');
