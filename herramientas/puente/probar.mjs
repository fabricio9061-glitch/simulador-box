// El puente de punta a punta: el botón de Construir en Modo Dios y en los otros modos, gente y animales que cruzan, patos por abajo, guardar y abrir,
// una bomba con gente encima, el arreglo y borrarlo. node herramientas/puente/probar.mjs 11 [carpeta de capturas]
import { open } from './abrir.mjs';
const seed = +process.argv[2] || 11, dir = process.argv[3] ?? '.', { pag, shot, errs, close } = await open(seed, { dsf: 2 });
const lugar = await pag.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, src = await (await fetch('src/main.js')).text(), mod = n => import(new URL('src/' + src.match(new RegExp("'(\\./[^']*/" + n + "\\.js[^']*)'"))[1].slice(2), location.href));
  window.Br = await mod('bridge'); (await mod('settings')).settings.clouds = false;
  const out = [];
  for (const [dx, dy] of [[1, 0], [0, 1]]) { let best = null, bs = 1e9;
    for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < W - 12; x++) { const s = Br.spanFrom(g, x, y, dx, dy); if (!s || s.n < 3 || s.n > 6) continue;
      let t = 0; for (let b = -3; b <= 7; b++) for (let a = -4; a <= s.n + 4; a++) { const X = dx ? x + a : x + b - 2, Y = dx ? y + b : y + a; if (g.tree[Y * W + X] || g.bush[Y * W + X]) t++; }
      if (out.some(o => Math.hypot(o.x - x, o.y - y) < 14)) continue; if (t < bs) { bs = t; best = s; } }
    out.push({ ...best, trees: bs }); }
  return out;
});
console.log('lugares', JSON.stringify(lugar));
pag.setDefaultTimeout(30000);
const tocar = async (x, y) => { const p = await pag.evaluate(([x, y]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = 6; c.x = s.clientWidth / 2 - x * 6 * c.z; c.y = s.clientHeight / 2 - y * 6 * c.z; const r = s.getBoundingClientRect(); return [r.left + s.clientWidth / 2, r.top + s.clientHeight / 2]; }, [x, y]); await pag.waitForTimeout(400); await pag.mouse.click(...p); await pag.waitForTimeout(300); };
const estado = () => pag.evaluate(() => (__sb.grid.bridges ?? []).map(b => ({ n: b.n, hechos: Br.doneOf(__sb.grid, b), gente: b.folk, animales: b.wild, v: b.v, listo: b.done != null })));
const mitad = o => [o.x + o.dx * ((o.n >> 1) + 1) + 0.5, o.y + o.dy * ((o.n >> 1) + 1) + 0.5];
const elegir = async id => { await pag.evaluate(() => __sb.select(null)); if (!await pag.locator(`[data-t="${id}"]:visible`).count()) await pag.locator('[data-c="build"]:visible').first().click(); await pag.waitForTimeout(300); await pag.locator(`[data-t="${id}"]:visible`).first().click(); };
const modo = m => pag.evaluate(m => { __sb.params.start = m; }, m);
// 1. Modo Dios: al instante
const antes = await pag.evaluate(() => __sb.params.start); await modo('god'); await elegir('bridge'); for (const o of lugar) await tocar(...mitad(o)); console.log('dios', JSON.stringify(await estado()));
await pag.screenshot({ path: `${dir}/boton.png` }); await pag.keyboard.press('Escape');
// 2. Cruzan: gente, un lobo y un ciervo; y un pato nada por abajo
for (const [q, o] of lugar.entries()) {
  const r = await pag.evaluate(([o]) => { const S = __sb, w = S.world, g = S.grid, f = [S.summon(o.x, o.y), S.summon(o.x - o.dx, o.y - o.dy)]; window.F = f;
    f.forEach((e, k) => { const p = w.get(e, 'Position'), b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); p.x = o.x + 0.5; p.y = o.y + 0.5; b.nextThink = 1e9; b.job = null; m.path = Array.from({ length: o.n - k * 2 + 1 }, (_, i) => [o.x + o.dx * (i + 1), o.y + o.dy * (i + 1)]); });
    for (let i = 0; i < 25 + o.n * 5; i++) S.simulate(1);
    const pato = g.critters.find(c => c.k === 'duck' && !c.gone); if (pato) { pato.x = o.x + o.dx * 1.5 + 0.5 + o.dy * 0.9; pato.y = o.y + o.dy * 1.5 + 0.5 + o.dx * 0.75; pato.rx = null; }
    return f.map(e => { const p = w.get(e, 'Position'); return [p.x.toFixed(1), p.y.toFixed(1), w.get(e, 'Mover').swim ?? 0]; }); }, [o]);
  console.log('cruzan', JSON.stringify(r)); await shot(`${dir}/cruce${q}.png`, ...mitad(o), 12); await shot(`${dir}/lejos${q}.png`, ...mitad(o), 2);
}
// 3. guardar y abrir
console.log('guardar', JSON.stringify(await estado())); await pag.evaluate(() => __sb.load(__sb.snapshot())); await pag.waitForTimeout(1500); await pag.evaluate(() => { __sb.clock.speed = 0; }); console.log('abrir', JSON.stringify(await estado()));
// 4. ficha
{ const o = lugar[0]; await tocar(o.x + o.dx * 2 + 0.5, o.y + o.dy * 2 + 0.6); await pag.waitForTimeout(500); await pag.screenshot({ path: `${dir}/ficha.png` }); }
// 5. bomba con gente encima
const bomba = await pag.evaluate(([o]) => { const S = __sb, w = S.world, [x, y] = [o.x + o.dx * 2 + 0.5, o.y + o.dy * 2 + 0.5], e = S.summon(o.x, o.y), p = w.get(e, 'Position'), b = w.get(e, 'Brain'); p.x = o.x + o.dx * o.n + 0.5; p.y = o.y + o.dy * o.n + 0.5; b.nextThink = 1e9; b.job = null; w.get(e, 'Mover').path = []; S.god('dynamite', x, y); const L = []; for (let i = 0; i < 12; i++) { S.simulate(10); L.push([Br.doneOf(S.grid, S.grid.bridges[0] ?? { n: 0 }), w.has(e, 'Mover') ? w.get(e, 'Mover').swim ?? 0 : 'x']); } return L; }, [lugar[0]]);
console.log('bomba', JSON.stringify(bomba), JSON.stringify(await estado())); await shot(`${dir}/roto.png`, ...mitad(lugar[0]), 12);
// 6. borrar y otra vez, pero en un modo donde lo hacen ellos
await modo('god'); await elegir('erase'); await tocar(...mitad(lugar[1])); console.log('borrar', JSON.stringify(await estado())); await pag.keyboard.press('Escape');
await modo(antes === 'god' ? 'normal' : antes); await elegir('bridge'); await tocar(...mitad(lugar[1])); console.log('encargo', JSON.stringify(await estado())); await pag.keyboard.press('Escape');
const obra = await pag.evaluate(([o]) => { const S = __sb, w = S.world, L = []; for (let k = 0; k < 6; k++) S.summon(o.x - o.dx * 2, o.y - o.dy * 2); for (let i = 0; i < 24; i++) { S.simulate(150); L.push((S.grid.bridges ?? []).map(b => Br.doneOf(S.grid, b)).join('/')); } return L; }, [lugar[1]]);
console.log('en obra', obra.join(' ')); await shot(`${dir}/obra.png`, ...mitad(lugar[1]), 10);
console.log('errores', errs.length); await close();
