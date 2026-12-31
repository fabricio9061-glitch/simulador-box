// ¿Cambian la forma de cazar y de escapar según cómo les fue? node herramientas/manas.mjs REPO SEMILLA DIAS (FOTO=archivo.png saca la ficha de uno que cambió; CARGA=1 además guarda y vuelve a cargar)
// MANA y HUYE con ESCENA: ver más abajo. FOTO abre «Mente» en la ficha de un cazador que cambió.
// Deja vivir la isla y cuenta las mañas de cada uno (src/ai/craft.js), cuántos cambiaron, y cuántos quedan de cada especie. Con otra carpeta en REPO se compara con otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ = '.', semilla = '11', dias = '2'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ locale: 'es', viewport: { width: 1280, height: 800 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(() => { __sb.clock.speed = 0; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
// ESCENA=wolf:rabbit suelta cazadores con hambre y presas cerca, sin nadie más, y los obliga a usar una sola maña cada uno (MANA=near, HUYE=dodge): sirve para ver si rinden distinto.
if (process.env.ESCENA) {
  const r = await pag.evaluate(async ([par, mana, huye, dias]) => {
    const S = __sb, w = S.world, g = S.grid, [H, P] = par.split(':'), { spawnAnimal } = await import('/src/entities/spawn.js'), { makeRng } = await import('/src/core/rng.js'), rng = makeRng(5);
    S.simulate(1); for (const e of [...w.query('Species')]) w.destroy(e); g.critters.length = 0; const sum = {}, usos = {}; g.eth = {};
    const sitios = []; for (let i = 0; i < 4000 && sitios.length < 10; i++) { const x = 12 + rng() * (g.w - 24) | 0, y = 12 + rng() * (g.h - 24) | 0; let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b)) n++; if (n > 130 && !sitios.some(q => Math.hypot(q[0] - x, q[1] - y) < 22)) sitios.push([x, y]); }
    const fuerza = (e, t, k, way) => { const W = ((w.get(e, 'Brain').learn ??= { fear: {}, hunt: {} }).way ??= {}), q = (W[t] ??= {})[k] ??= { now: way, t: {}, h: {} }; q.now = way; for (const u in q.t) { (usos[t] ??= {})[u] = [(usos[t][u]?.[0] ?? 0) + q.t[u][0], (usos[t][u]?.[1] ?? 0) + q.t[u][1]]; } q.t = {}; };
    let sueltas = 0, vivas = 0; const cz = []; for (let v = 0; v < dias * 6; v++) {
      for (const e of [...w.query('Species')]) w.destroy(e); cz.length = 0; const pr = [];
      for (const [x, y] of sitios) { cz.push(spawnAnimal(w, rng, H, x, y, { sex: 'M', ageFrac: 0.4 })); for (let i = 0; i < 4; i++) { const a = rng() * 6.28, X = Math.round(x + Math.cos(a) * 9), Y = Math.round(y + Math.sin(a) * 9); if (g.passable(X, Y)) pr.push(spawnAnimal(w, rng, P, X, Y, { sex: i % 2 ? 'M' : 'F', ageFrac: 0.4 })); } }
      for (let i = 0; i < 60; i++) { for (const e of cz) if (w.has(e, 'Needs')) { w.get(e, 'Needs').hunger = 0.25; w.get(e, 'Needs').thirst = 1; w.get(e, 'Needs').energy = 1; (w.get(e, 'Brain').cooldown ??= {}).Hunt = 0; fuerza(e, 'hunt', P, mana); } for (const e of pr) if (w.has(e, 'Brain') && w.has(e, 'Needs')) { fuerza(e, 'run', H, huye); } S.simulate(10); }
      sueltas += pr.length; vivas += pr.filter(e => w.has(e, 'Health') && w.get(e, 'Health').hp > 0 && !w.has(e, 'Carcass')).length;
    }
    return { sitios: sitios.length, sueltas, vivas, usos, eth: Object.fromEntries(Object.entries(g.eth).filter(([k]) => /^(caza:|escapa:(cover|dodge)|cambia)/.test(k))) };
  }, [process.env.ESCENA, process.env.MANA ?? 'own', process.env.HUYE ?? 'own', +dias]);
  console.log(process.env.ESCENA, 'caza', process.env.MANA ?? 'own', 'huye', process.env.HUYE ?? 'own', JSON.stringify(r)); if (malo.length) console.log(malo[0]); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
}
const mirar = () => pag.evaluate(() => {
  const S = __sb, w = S.world, g = S.grid, vivos = {}, man = {}, uno = [];
  const ver = (k, b, x, y, e) => { vivos[k] = (vivos[k] ?? 0) + 1; const W = b?.learn?.way; for (const t of ['hunt', 'run']) for (const o in W?.[t] ?? {}) { const n = W[t][o].now ?? 'own', q = `${k} ${t === 'hunt' ? 'caza' : 'huye de'} ${o}`; (man[q] ??= {})[n] = (man[q][n] ?? 0) + 1; if (n !== 'own') uno.push([q, n, x, y, e]); } };
  for (const e of w.query('Species', 'Brain')) if (!w.has(e, 'Person') && !w.has(e, 'Carcass')) { const p = w.get(e, 'Position'); ver(w.get(e, 'Species').id, w.get(e, 'Brain'), p.x, p.y, e); }
  for (const c of g.critters ?? []) if (!c.gone) ver(c.k, c, c.x, c.y, null);
  const eth = Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => /^(caza:|cambia|escapa:)/.test(k)));
  return { eth, man, vivos, cazas: S.stats?.kills, uno };
});
for (let d = 1; d <= +dias; d++) { const t0 = Date.now(); await pag.evaluate(() => __sb.simulate(3600)); const r = await mirar(); console.log(`día ${d} (${Math.round((Date.now() - t0) / 1000)} s)`, JSON.stringify(r.eth)); if (d === +dias) { console.log('mañas', JSON.stringify(r.man)); console.log('vivos', JSON.stringify(r.vivos)); console.log('distintos', r.uno.length); } if (malo.length) break; }
if (process.env.CARGA) {
  const r = await pag.evaluate(async () => { const S = __sb, w = S.world, todo = () => { const o = []; for (const e of w.query('Species', 'Brain')) { const W = w.get(e, 'Brain').learn?.way; if (W) o.push(e + JSON.stringify(W)); } return o; }; const chicas = () => S.grid.critters.filter(c => c.learn?.way && !c.gone).map(c => c.k + JSON.stringify(c.learn.way)).sort();
    const a = [todo(), chicas()], x = S.snapshot(); S.load(x); const W2 = __sb.world, b = []; for (const e of W2.query('Species', 'Brain')) { const W = W2.get(e, 'Brain').learn?.way; if (W) b.push(e + JSON.stringify(W)); } const c = chicas(); return { grandes: [a[0].length, b.length, a[0].sort().join() === b.sort().join()], chicas: [a[1].length, c.length, a[1].join() === c.join()] }; });
  console.log('al guardar y abrir (antes, después, iguales)', JSON.stringify(r)); if (!r.grandes[2] || !r.chicas[2]) malo.push('se perdió alguna maña al guardar');
}
if (process.env.FOTO) {
  const t = await pag.evaluate(() => { const S = __sb, w = S.world; window.requestAnimationFrame = window.__raf; for (const e of [...w.query('Species', 'Brain')].sort((a, b) => (JSON.stringify(w.get(b, 'Brain').learn?.way?.hunt ?? '')).length - (JSON.stringify(w.get(a, 'Brain').learn?.way?.hunt ?? '')).length)) { const W = w.get(e, 'Brain').learn?.way; if (w.has(e, 'Person') || w.has(e, 'Carcass') || !W || !Object.values(W.hunt ?? {}).concat(Object.values(W.run ?? {})).some(q => q.now !== 'own')) continue; const p = w.get(e, 'Position'), s = document.querySelector('.stage'), c = S.cam; S.select(e); c.z = 6; c.x = s.clientWidth / 2 - p.x * 36; c.y = s.clientHeight / 2 - p.y * 36; S.ficha(); S.draw(); return [w.get(e, 'Species').id, JSON.stringify(W)]; } return null; });
  console.log('ficha de', String(t)); await pag.waitForTimeout(800); const q = await pag.evaluate(() => { const r = document.querySelector('[data-tab=mente]')?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }); if (q) await pag.mouse.click(...q); await pag.waitForTimeout(500); await pag.screenshot({ path: process.env.FOTO }); console.log((await pag.evaluate(() => document.body.innerText)).split('\n').filter(l => /aprendió/i.test(l)));
}
if (malo.length) console.log('ERRORES\n' + malo.slice(0, 3).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
