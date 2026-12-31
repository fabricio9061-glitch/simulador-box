// Prueba el Antídoto y la Bendición: node herramientas/antidoto.mjs [semilla] [carpeta de las capturas]
// Toca de verdad los botones: el Mutágeno sobre un mutante no hace nada y el Antídoto lo devuelve, también a medio crecer y si además es zombie;
// cura a una persona infectada, a una persona zombie y a una criatura chica zombie; y la gripe y la peste, en la gente y en los animales. La Bendición no cura la infección zombie ni al enfermo.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/antidoto', { chromium } = createRequire(import.meta.url)('playwright');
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
  window.O = { g: null }; const G = [...w.query('Species', 'Health')].filter(e => w.get(e, 'Species').id === 'gorilla' && !w.has(e, 'Carcass') && !w.has(e, 'Pregnancy') && w.get(e, 'Age').ticks > 40 * 3600);
  O.g = { e: G.find(e => w.get(e, 'Sex').sex === 'M') ?? G[0] }; O.g2 = { e: G.find(e => e !== O.g.e) };
  const c = S.grid.critters.find(c => ['crab', 'hedgehog', 'tortoise'].includes(c.k) && !c.gone && !c.away && !c.young); O.c = { c };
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
// ---- mutantes ----
console.log(await usar('mutagen', 'g')); let s = await st('g'); ver(s.mut && s.dir === 1, 'el Mutágeno muta', JSON.stringify(s));
await sim(240); await foto('1-mutante', 'g', 4, -2);
console.log(await usar('mutagen', 'g')); s = await st('g'); ver(s.mut && s.dir === 0, 'otro toque del Mutágeno no lo devuelve', JSON.stringify(s));
await foto('2-barra', 'g', 4, -2);
console.log(await usar('antidote', 'g')); s = await st('g'); ver(s.dir === -1, 'el Antídoto lo empieza a devolver', JSON.stringify(s));
await sim(45); await foto('3-se-achica', 'g', 4, -2); await sim(90); s = await st('g'); await foto('4-vuelto', 'g', 5, -1); ver(!s.mut && s.sp === 'gorilla' && s.max < 400, 'vuelve a ser gorila', JSON.stringify(s));
const medio = await pag.evaluate(async () => { const m = await import('/src/world/mutagen.js'), S = __sb; if (S.mutate(O.g2.e) !== 'ok') return null; S.simulate(80); const b = br(O.g2), a = m.stature(b, S.clock.tick); const r = S.antidote(O.g2); return [a, m.stature(b, S.clock.tick), r]; });
ver(medio && Math.abs(medio[0] - medio[1]) < 0.09 && medio[2] === 'm', 'a medio crecer se achica desde ese tamaño', JSON.stringify(medio)); await sim(130); s = await st('g2'); ver(s.sp === 'gorilla' && !s.mut, 'y vuelve a ser gorila', JSON.stringify(s));
await pag.evaluate(async () => { const S = __sb; S.mutate(O.g.e); S.simulate(200); window.Z = await import('/src/world/zombie.js'); Z.zombify(S.world, S.grid, O.g, S.clock.tick); br(O.g).zv.end = S.clock.tick; S.simulate(140); });
s = await st('g'); ver(s.z && s.mut, 'mutante y zombie', JSON.stringify(s)); ver(await pag.evaluate(() => __sb.antidote(O.g)) === 'zm', 'un toque le saca las dos cosas'); await sim(130); s = await st('g'); ver(!s.z && !s.mut && s.sp === 'gorilla', 'gorila sano', JSON.stringify(s));
// la lagartija: es de las criaturas chicas, y de gigante pasa a los animales grandes
await pag.evaluate(() => { const c = __sb.grid.critters.find(c => c.k === 'lizard' && !c.gone && !c.young && c.preg == null); O.l = { c }; window.L0 = { e: c.e, sex: c.sex, ph: c.ph }; __sb.mutate(c); O.l = { e: c.e }; __sb.simulate(200); }); s = await st('l'); ver(s.mut && s.sp !== 'lizard', 'la lagartija es gigante', JSON.stringify(s)); await foto('4-gigante', 'l', 4, -2);
console.log(await usar('mutagen', 'l')); s = await st('l'); ver(s.mut && s.dir === 0, 'otro toque del Mutágeno no lo devuelve'); console.log(await usar('antidote', 'l')); await sim(40); await foto('4-gigante-se-achica', 'l', 4, -2); await sim(90);
ver(await pag.evaluate(() => { const c = __sb.grid.critters.find(c => c.e === L0.e && !c.gone); return c?.k === 'lizard' && c.sex === L0.sex && c.ph === L0.ph; }), 'vuelve a ser la misma lagartija');
// ---- zombies ----
await pag.evaluate(() => { const S = __sb, p = at(O.g); let b = null; for (let r = 25; r < 90 && !b; r += 4) for (let a = 0; a < 6.28 && !b; a += 0.4) { const x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r); let k = 0; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) k += S.grid.inside(x + i, y + j) && S.grid.passable(x + i, y + j) && !S.grid.tree[(y + j) * S.grid.w + x + i]; if (k > 46) b = [x, y]; } const n0 = new Set(W.query('Person')); for (let i = 0; i < 3; i++) S.summon(b[0] - 2 + i * 2, b[1]); const P = [...W.query('Person')].filter(e => !n0.has(e)); O.p1 = { e: P[0] }; O.p2 = { e: P[1] }; O.p3 = { e: P[2] }; });
await sim(5); console.log(await usar('zombie', 'p1')); s = await st('p1'); ver(s.zv, 'infectada', JSON.stringify(s));
console.log(await usar('bless', 'p1')); s = await st('p1'); ver(s.zv && s.luck === 1, 'la Bendición no le cura la infección', JSON.stringify(s));
await foto('5-bendecida-infectada', 'p1', 5, 0);
console.log(await usar('antidote', 'p1')); s = await st('p1'); ver(!s.zv && s.imm, 'el Antídoto sí', JSON.stringify(s));
const nombre = await pag.evaluate(() => { const S = __sb, n = W.get(O.p2.e, 'Person').name; Z.zombify(S.world, S.grid, O.p2, S.clock.tick); br(O.p2).zv.end = S.clock.tick; S.simulate(110); return n; });
s = await st('p2'); ver(s.z && !s.p, 'persona zombie', JSON.stringify(s)); console.log(await usar('bless', 'p2')); s = await st('p2'); ver(s.z, 'bendecida sigue zombie', JSON.stringify(s)); await foto('6-zombie', 'p2', 6, 0);
console.log(await usar('antidote', 'p2')); s = await st('p2'); await foto('7-curada', 'p2', 6, 0); ver(!s.z && s.p && s.imm && await pag.evaluate(() => W.get(O.p2.e, 'Person').name) === nombre, 'el Antídoto la cura y es la misma', JSON.stringify(s));
await pag.evaluate(() => { const S = __sb; Z.zombify(S.world, S.grid, O.c, S.clock.tick); br(O.c).zv.end = S.clock.tick; S.simulate(110); }); s = await st('c'); ver(s.z, 'criatura chica zombie', JSON.stringify(s)); ver(await pag.evaluate(() => __sb.antidote(O.c)) === 'z', 'el Antídoto la cura'); await sim(60); s = await st('c'); ver(!s.z && s.imm, 'sana', JSON.stringify(s));
ver(await pag.evaluate(() => __sb.antidote(O.c)) === 'nada', 'al sano no le hace nada');
// ---- la gripe y la peste (31 dic: el dueño dijo que sí) ----
await pag.evaluate(() => { const S = __sb, D = O.d = { c: S.grid.critters.find(c => c.k === 'duck' && !c.gone && !c.away && !c.young) }; O.v = { e: [...W.query('Species', 'Health')].find(e => ['cow', 'deer', 'sheep'].includes(W.get(e, 'Species').id) && !W.has(e, 'Carcass')) };
  W.has(O.p3.e, 'Sick') && W.remove(O.p3.e, 'Sick'); W.add(O.p3.e, 'Sick', { kind: 'gripe', severity: 0.6, since: S.clock.tick, treatedUntil: 0, doctor: null }); S.simulate(5); D.c.vt.ill = { k: 'gripe', sev: 0.6, at: S.clock.tick }; });
const mal = q => pag.evaluate(q => { const o = O[q], v = o.c ? o.c.vt : W.get(o.e, 'Vital'), i = o.e != null ? W.get(o.e, 'Immune') : null; return { mal: (o.e != null && W.get(o.e, 'Sick')?.kind) || v?.ill?.k || null, gripe: Math.max(i?.until ?? 0, v?.imm?.gripe ?? 0) > __sb.clock.tick, peste: Math.max(i?.peste ?? 0, v?.imm?.peste ?? 0) > __sb.clock.tick }; }, q);
let e = await mal('p3'); ver(e.mal === 'gripe', 'persona con gripe', JSON.stringify(e)); console.log(await usar('antidote', 'p3')); await foto('8-sin-gripe', 'p3', 6, 0); e = await mal('p3'); ver(!e.mal && e.gripe, 'el Antídoto le saca la gripe', JSON.stringify(e));
console.log(await usar('plague', 'p3')); e = await mal('p3'); ver(e.mal === 'peste', 'persona con peste', JSON.stringify(e)); console.log(await usar('antidote', 'p3')); e = await mal('p3'); ver(!e.mal && e.peste, 'el Antídoto le saca la peste, y queda inmune', JSON.stringify(e));
ver(await pag.evaluate(() => __sb.antidote(O.d)) === 'gripe', 'al pato, la gripe de las aves'); e = await mal('d'); ver(!e.mal && e.gripe, 'pato sano', JSON.stringify(e));
console.log(await usar('plague', 'v')); e = await mal('v'); ver(e.mal === 'peste', 'animal grande con peste', JSON.stringify(e)); ver(await pag.evaluate(() => __sb.antidote(O.v)) === 'peste', 'el Antídoto se la saca'); e = await mal('v'); ver(!e.mal && e.peste, 'animal sano', JSON.stringify(e));
await sim(100); ver(await pag.evaluate(() => ['p3', 'd', 'v'].every(q => { const o = O[q]; return !(o.e != null && W.get(o.e, 'Sick')) && !(o.c ? o.c.vt : W.get(o.e, 'Vital'))?.ill; })), 'siguen sanos después');
// ---- la bendición y las demás enfermedades: la misma gripe, con bendición y sin ella ----
const g = await pag.evaluate(() => { const S = __sb, out = {}; for (const [q, l] of [['p1', 1], ['p2', 0], ['p3', -1]]) { const e = O[q].e, b = br(O[q]); b.luck = l; W.get(e, 'Needs').hunger = 0.9; W.has(e, 'Sick') && W.remove(e, 'Sick'); W.add(e, 'Sick', { kind: 'gripe', severity: 0.4, since: S.clock.tick, treatedUntil: S.clock.tick + 9999, doctor: null }); } S.simulate(400); for (const q of ['p1', 'p2', 'p3']) out[q] = W.get(O[q].e, 'Sick')?.severity ?? 0; return out; });
ver(Math.abs(g.p1 - g.p2) < 0.004 && g.p3 > g.p2 + 0.004, 'con la bendición la gripe tarda lo mismo que sin ella; con la maldición, más', JSON.stringify(g));
const ab = await pag.evaluate(() => { __sb.mutate(O.g.e); __sb.simulate(200); __sb.antidote(O.g); __sb.simulate(20); const s = __sb.snapshot(), ok = __sb.load(s); __sb.simulate(130); return [ok, [...__sb.world.query('Species')].filter(e => __sb.world.get(e, 'Species').id === 'coloso').length]; }); ver(ab[1] === 0, 'guardar y abrir a mitad de la vuelta', JSON.stringify(ab));
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 3000)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
