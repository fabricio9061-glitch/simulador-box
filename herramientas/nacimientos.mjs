// Por qué nacen o no nacen chicos en los pueblos, y de qué muere la gente: para cada pareja, qué se lo impide; y de cada muerto, si tenía comida.
//   node herramientas/nacimientos.mjs SEMILLA DIAS carpeta [human:12,orc:10,elf:10,dwarf:10,alien:10,neander:10] [partida guardada para seguir]
// Deja SEMILLA.json (se reescribe cada día) y la última partida (SEMILLA-guardada.json). RAIZ=otra carpeta prueba otra versión. El embarazo dura 3 días:
// lo que dice si un pueblo va a crecer son los embarazos por día contra las muertes, no los nacidos de la primera semana.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', dias = '5', sale = '/tmp/nacen', grupos = 'human:12,orc:10,elf:10,dwarf:10,alien:10,neander:10', desde] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, locale: 'es' }), errs = {};
pag.on('pageerror', e => { const k = String(e.stack ?? e).slice(0, 400); errs[k] = (errs[k] ?? 0) + 1; });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (desde) await pag.evaluate(s => __sb.load(s), fs.readFileSync(desde, 'utf8'));
await pag.evaluate(async ([gs, old]) => {
  const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  if (!old) {                                                            // los mismos lugares que partida-larga.mjs
    const g = S.grid, W = g.w, c = [], out = [];
    for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
    c.sort((a, b) => b[0] - a[0]);
    for (const min of [36, 28.8, 21.6, 16.2]) for (const [, x, y] of c) { if (out.length >= gs.length) break; if (out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]); }
    out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1, r === 'human' ? undefined : r); });
  }
  const R = await import('/src/systems/reproduction.js'), { lifeStage } = await import('/src/entities/spawn.js'), { breedBlock } = await import('/src/ai/vitality.js'), { JOBS } = await import('/src/ai/jobs/animal-jobs.js');
  const N = window.__n = { why: {}, conc: [], dead: [], born: [], mate: {}, want: [], errs: {}, seen: new Map(), preg: new Set(), kids: new Set() }, day = () => +(S.clock.tick / 3600).toFixed(2);
  const race = e => S.world.get(e, 'Person').race ?? 'human', add = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  const towns = () => (S.village ? [S.village, ...(S.village.rivals ?? [])] : []), town = id => towns().find(v => (v.id ?? 0) === (id ?? 0));
  const step = JOBS.Mate.step; JOBS.Mate.step = function (ctx, e, job) {
    const p = ctx.w.has(e, 'Person'), f = job.target, pre = p && f != null ? { ce: R.canBreed(ctx.w, e, ctx.tick), cf: ctx.w.has(f, 'Health') && R.canBreed(ctx.w, f, ctx.tick), fb: ctx.w.get(f, 'Brain'), late: ctx.tick > job.giveUpAt } : null;
    const r = step.call(this, ctx, e, job);
    if (p) { if (!job.cnt) { job.cnt = 1; add(N.mate, 'empieza'); } if (r === 'DONE') add(N.mate, 'juntos'); if (r === 'FAIL') add(N.mate, 'no: ' + (!pre ? 'sin nadie' : !pre.ce ? 'él ya no puede' : !pre.cf ? 'ella ya no puede' : pre.late ? 'tardó' : pre.fb.asleep ? 'ella duerme' : job.shy > 60 ? 'ella en otra cosa: ' + pre.fb.job?.type : 'ella adentro de otro lado')); }
    return r;
  };
  const why = e => {
    const w = S.world, n = w.get(e, 'Needs'), h = w.get(e, 'Health'), t = S.clock.tick;
    if (w.has(e, 'Pregnancy')) return 'embarazada'; if (lifeStage(w, e) !== 'adult') return 'vieja o chica'; if ((w.get(e, 'Breeding')?.restUntil ?? 0) > t) return 'descansa del último rato';
    if (h.hp < h.max * 0.7) return 'lastimado'; if (n.hunger < 0.6) return 'hambre'; if (n.energy < 0.3) return 'cansado'; if (w.has(e, 'Vital') && breedBlock(w, e)) return 'estrés o enfermo';
    if (race(e) !== 'alien' && !R.roomForBaby(w, e, t)) return w.get(e, 'Home')?.hut == null ? 'sin casa' : 'sin lugar en casa';
    return R.canBreed(w, e, t) ? null : 'otra cosa (cuna)';
  };
  N.sample = full => {
    const w = S.world, now = new Set();
    for (const e of w.query('Person', 'Health')) {
      if (w.has(e, 'Carcass')) continue; now.add(e);
      const n = w.get(e, 'Needs'), H = w.get(e, 'Home'), o = N.seen.get(e);
      if (!o && w.get(e, 'Age').ticks < 3600) N.born.push([day(), race(e)]);
      const v = town(H?.village), it = v ? w.get(v.storage, 'Inventory')?.items ?? {} : {}, b = w.get(e, 'Brain');
      N.seen.set(e, { r: race(e), a: +(w.get(e, 'Age').ticks / 3600).toFixed(1), ham: +n.hunger.toFixed(2), sed: +(n.thirst ?? 1).toFixed(2), en: +n.energy.toFixed(2), job: b?.job?.type, lab: b?.label, hp: Math.round(w.get(e, 'Health').hp), it: Object.entries(it).filter(([k, q]) => q >= 1 && !/wood|stone|ore|coal|clay|brick|fiber|hide|rope|seed|iron|gold|coin/i.test(k)).map(([k, q]) => k + (q | 0)).join(' '), bolsa: Object.keys(w.get(e, 'Inventory')?.items ?? {}).join(' ') });
      if (w.has(e, 'Pregnancy')) { if (!N.preg.has(e)) N.conc.push([day(), race(e)]); N.preg.add(e); } else N.preg.delete(e);
      if (full && w.get(e, 'Sex').sex === 'F' && lifeStage(w, e) !== 'young') {
        const f = w.get(e, 'Family')?.partner, k = N.why[race(e)] ??= {}; let y;
        if (w.has(e, 'Pregnancy')) y = 'embarazada'; else if (f == null || !w.has(f, 'Health')) y = 'sin pareja'; else { const a = why(e), c = why(f); y = a ? 'ella: ' + a : c ? 'él: ' + c : 'los dos pueden'; if (!a && !c) { const p = w.get(e, 'Position'), q = w.get(f, 'Position'); N.want.push([race(e), S.clock.isNight ? 'noche' : 'día', +R.longing(w, e, S.clock.tick).toFixed(2), +R.longing(w, f, S.clock.tick).toFixed(2), Math.round(Math.hypot(p.x - q.x, p.y - q.y)), w.get(e, 'Brain').job?.type ?? '-', w.get(f, 'Brain').job?.type ?? '-']); } }
        add(k, y);
      }
    }
    for (const e of w.query('Structure')) { const B = w.get(e, 'Structure').baby; if (B && !N.kids.has(e + ':' + B.at)) { N.kids.add(e + ':' + B.at); N.conc.push([day(), 'alien']); } }
    for (const [e, o] of N.seen) if (!now.has(e)) { N.seen.delete(e); N.dead.push([day(), S.stats?.kin?.p?.[e]?.c ?? w.get(e, 'Carcass')?.cause ?? '?', o]); }
  };
  N.run = n => { for (let i = 0; i < n; i++) { try { S.simulate(1); } catch (e) { add(N.errs, String(e.stack ?? e).slice(0, 300)); } if (S.clock.tick % 25 === 0) N.sample(S.clock.tick % 300 === 0); } };
  N.day = () => ({ d: day(), pop: towns().map(v => { const L = [...S.world.query('Person', 'Home', 'Health')].filter(e => (S.world.get(e, 'Home').village ?? 0) === (v.id ?? 0)); let beds = 0; for (const e of S.world.query('Structure')) { const s = S.world.get(e, 'Structure'); if ((s.village ?? 0) === (v.id ?? 0)) beds += s.beds ?? 0; } return `${v.race ?? 'human'} ${L.length}/${beds} h${(L.reduce((s, e) => s + S.world.get(e, 'Needs').hunger, 0) / (L.length || 1)).toFixed(2)}`; }) });
}, [grupos.split(','), !!desde]);
const D = [], t0 = Date.now();
for (let d = 1; d <= +dias; d++) {
  for (let k = 0; k < 6; k++) await pag.evaluate(() => __n.run(600));
  const r = await pag.evaluate(() => ({ dia: __n.day(), why: __n.why, conc: __n.conc, dead: __n.dead, born: __n.born, mate: __n.mate, want: __n.want, errs: __n.errs })); D.push(r.dia);
  fs.writeFileSync(path.join(sale, `${semilla}.json`), JSON.stringify({ ...r, D, consola: errs }));
  if (d === +dias || d % 4 === 0) fs.writeFileSync(path.join(sale, `${semilla}-guardada.json`), await pag.evaluate(() => __sb.snapshot()));
  console.log(semilla, (Date.now() - t0) / 1000 | 0, 's', r.dia.d, r.dia.pop.join(' | '), '· embarazos', r.conc.length, 'nacidos', r.born.length, 'muertos', r.dead.length, 'errores', Object.keys(r.errs).length + Object.keys(errs).length);
}
await nav.close(); srv.close();
