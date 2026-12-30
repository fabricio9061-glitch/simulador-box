// Prueba el Mutágeno en los que no mutan (world/reject.js): node herramientas/rechazo.mjs [semilla] [carpeta de las capturas]
// Toca los botones de verdad en un animal, una persona, una criatura chica, un insecto y uno del agua: se retuercen y se enferman. Los fuertes se salvan
// con una marca para siempre, los débiles mueren, y el Antídoto los cura en el medio y también después. Mira además que se guarde y se cargue.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/rechazo', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(() => {
  const S = __sb; S.clock.speed = 0; for (let i = 0; i < 4000 && Math.abs(S.clock.hour - 10) > 0.1; i++) S.simulate(1);
  const w = window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  window.at = o => o.e != null ? W.get(o.e, 'Position') : o.c; window.br = o => o.e != null ? W.get(o.e, 'Brain') : o.c;
  window.st = o => { const b = br(o); return { sp: o.e != null ? W.get(o.e, 'Species')?.id : o.c.k, p: o.e != null && W.has(o.e, 'Person'), z: !!b.mad?.z, zv: !!b.zv, imm: !!b.zimm, luck: b.luck ?? 0, mut: !!b.mutant, dir: b.morph?.dir ?? 0, max: o.e != null ? Math.round(W.get(o.e, 'Health').max) : 0 }; };
  const kin = (id, n) => [...w.query('Species', 'Health')].filter(e => w.get(e, 'Species').id === id && !w.has(e, 'Carcass') && !w.has(e, 'Pregnancy') && w.get(e, 'Age').ticks > 40 * 3600).slice(0, n).map(e => ({ e }));
  const libres = ks => ks.map(k => S.grid.critters.find(c => c.k === k && !c.gone && !c.away && !c.young && !c.aloft)).filter(Boolean).map(c => ({ c }));
  window.O = {}; const put = (q, o) => { if (o) O[q] = o; }; let n = 0;
  for (const id of ['deer', 'cow', 'bear', 'wolf', 'lion', 'elephant', 'snake', 'cobra', 'rabbit', 'chicken', 'sheep', 'monkey']) put(id, kin(id, 1)[0]);
  for (const o of libres(['crab', 'hedgehog', 'tortoise', 'frog', 'duck', 'jaguar', 'shark', 'pfish', 'octopus', 'whale', 'owl', 'caiman', 'eagle'])) put(o.c.k, o);
  for (const k of ['ant', 'beetle', 'butterfly', 'scorpion', 'cricket', 'spider']) { const b = S.grid.bugs.find(b => b.k === k && !b.gone); if (b) O[k] = { b, c: b }; }
  put('g', kin('gorilla', 1)[0]);
});
const sim = n => pag.evaluate(n => __sb.simulate(n), n), st = q => pag.evaluate(q => st(O[q]), q);
const mirar = async (q, z = 5, dy = -1) => { await pag.evaluate(([q, z, dy]) => { const p = at(O[q]), s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y + dy) * 6 * z; }, [q, z, dy]); await pag.waitForTimeout(600); };
const foto = async (n, q, z, dy) => { await mirar(q, z, dy); await pag.screenshot({ path: `${salida}/${n}.png` }); };
// Elige el poder en la barra y toca a quien se pide, como quien juega. Devuelve lo que dijo el juego.
const usar = async (id, q) => {
  if (!await pag.evaluate(id => !!document.querySelector(`.tile[data-t="${id}"]`), id)) await pag.evaluate(() => document.querySelector('.dk[data-c="god"]').click());
  await pag.waitForTimeout(200); await pag.evaluate(id => { const t = document.querySelector(`.tile[data-t="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id);
  await mirar(q, 5, 0); const b = await pag.locator('.stage').boundingBox();
  await pag.mouse.click(b.x + b.width / 2, b.y + b.height / 2 - 6); await pag.waitForTimeout(250); return pag.evaluate(() => document.getElementById('toast').textContent ?? '');
};

const dato = q => pag.evaluate(q => { const o = O[q], b = br(o), e = o.e, v = W.get(e ?? o.c.e, 'Vital'); return { sp: q, tox: b.tox ? { sev: +b.tox.sev.toFixed(2), won: b.tox.won, fit: b.tox.fit } : null, warp: b.warp ?? null, ill: v?.ill?.k ?? null, sick: e != null ? W.get(e, 'Sick')?.kind ?? null : null, hp: e != null ? +(W.get(e, 'Health')?.hp / W.get(e, 'Health')?.max).toFixed(2) : +(o.c.vh ?? 1).toFixed(2), job: e != null ? b.job?.type : o.c.s, muerto: e != null ? W.has(e, 'Carcass') || !W.has(e, 'Health') : !!o.c.gone || !!o.c.dead }; }, q);
await pag.evaluate(() => { let b = null; const S = __sb; for (let y = 20; y < S.grid.h - 20 && !b; y += 5) for (let x = 20; x < S.grid.w - 20 && !b; x += 5) { let k = 0; for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) k += S.grid.inside(x + i, y + j) && S.grid.passable(x + i, y + j) && !S.grid.tree[(y + j) * S.grid.w + x + i]; if (k > 78) b = [x, y]; } const n0 = new Set(W.query('Person')); for (let i = 0; i < 4; i++) S.summon(b[0] - 3 + i * 2, b[1]); const P = [...W.query('Person')].filter(e => !n0.has(e)); ['p1', 'p2', 'p3', 'p4'].forEach((q, i) => { O[q] = { e: P[i] }; }); S.simulate(5); });
const todos = await pag.evaluate(() => Object.keys(O)); console.log('hay:', todos.join(' '));
// ---- tocarlos ----
let d; for (const q of ['deer', 'p1']) { console.log(await usar('mutagen', q)); d = await dato(q); ver(d.tox && (d.ill ?? d.sick) === 'mutageno', `${q}: lo rechaza y se enferma`, JSON.stringify(d)); }
console.log(await usar('mutagen', 'deer'));
await sim(35); for (const [q, z] of [['deer', 6], ['p1', 7]]) { d = await dato(q); ver(d.job === 'Throes', `${q}: se retuerce`, d.job); for (let i = 0; i < 3; i++) { await foto(`1-${q}-${i}`, q, z, -0.5); await pag.waitForTimeout(170); } }
const raros = todos.filter(q => !['deer', 'p1', 'p2', 'p3', 'p4', 'g'].includes(q)), r0 = await pag.evaluate(L => { const m = {}; for (const q of L) m[q] = __sb.mutate(O[q].e ?? O[q].c); return m; }, raros); console.log(JSON.stringify(r0));
ver(raros.every(q => r0[q] === 'rechaza'), 'todos los demás lo rechazan'); await sim(40);
for (const q of raros) await foto(`2-${q}`, q, q === 'whale' || q === 'elephant' ? 4 : 8, 0);
console.log((await Promise.all(raros.map(dato))).map(x => JSON.stringify(x)).join('\n'));
// ---- la ficha ----
await pag.evaluate(() => __sb.select(O.deer.e)); await foto('3-ficha', 'deer', 5, 0);
// ---- el Antídoto en el medio ----
console.log(await usar('antidote', 'deer')); d = await dato('deer'); ver(!d.tox && !d.ill && !d.warp, 'el Antídoto lo cura en el medio', JSON.stringify(d));
// ---- fuerte y débil ----
await pag.evaluate(() => { for (const [q, h] of [['p2', 1], ['p3', 0.25]]) { const n = W.get(O[q].e, 'Needs'); n.hunger = n.thirst = h; const H = W.get(O[q].e, 'Health'); H.hp = H.max * h; } __sb.mutate(O.p2.e); __sb.mutate(O.p3.e); window.G = null; });
console.log('fuerza', await pag.evaluate(async () => { const R = await import('/src/world/reject.js'); return ['p2', 'p3', ...Object.keys(O)].map(q => `${q} ${R.grit(__sb.world, O[q].e ?? O[q].c, __sb.clock.tick).toFixed(2)}`).join(', '); }));
// guardar y cargar con el rechazo a medias
const guard = await pag.evaluate(() => { const S = __sb, m = JSON.parse(JSON.stringify(S.snapshot())), a = [br(O.p2).tox.end, W.get(O.p2.e, 'Person').name]; S.load(m); const e = [...W.query('Person')].find(e => W.get(e, 'Person').name === a[1]); return [a[0], br({ e })?.tox?.end, S.grid.rejects?.got, S.grid.critters.filter(c => c.tox).length, S.grid.bugs.filter(c => c.tox).length]; });
ver(guard[0] === guard[1] && guard[2] > 0, 'se guarda y se carga', JSON.stringify(guard));
await pag.evaluate(() => { for (const q in O) if (O[q].c) { const c = O[q].c; const n = [...__sb.grid.critters, ...__sb.grid.bugs].find(x => x.k === c.k && x.tox); if (n) O[q] = { c: n }; } });
// ---- tres días ----
for (let k = 0; k < 12; k++) { await sim(900); const L = await Promise.all(Object.keys(await pag.evaluate(() => O)).map(q => dato(q).catch(() => ({ sp: q, muerto: true })))); console.log(`+${(k + 1) / 4} días:`, L.map(x => `${x.sp} ${x.muerto ? 'MURIÓ' : x.tox ? `${x.tox.won === 1 ? 'sanando' : x.tox.won === 0 ? 'muriendo' : 'enfermo'} ${x.tox.sev} vida ${x.hp}` : x.warp ? 'marca ' + Object.keys(x.warp).filter(k => !['n', 'at'].includes(k)) : 'sano'}`).join(' | ')); }
const marcados = await pag.evaluate(() => Object.keys(O).filter(q => { const o = O[q]; return !(o.c?.gone) && br(o)?.warp; })); console.log('marcados', marcados.join(' '));
ver(marcados.length > 0, 'quedan marcados'); for (const q of marcados) await foto(`4-marca-${q}`, q, 8, 0);
if (marcados[0]) { const q = marcados.find(q => q === 'p2') ?? marcados[0]; console.log(await usar('antidote', q)); d = await dato(q); ver(!d.warp, 'el Antídoto le saca la marca', JSON.stringify(d)); }
ver(await pag.evaluate(() => __sb.antidote(O.p4)) === 'nada', 'al sano no le hace nada');
ver(await pag.evaluate(() => __sb.mutate(O.g.e)) === 'ok', 'el gorila sigue mutando');
console.log(malo.length ? `\nMAL (${malo.length}):\n${malo.slice(0, 8).join('\n')}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
