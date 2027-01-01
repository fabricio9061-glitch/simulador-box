// Sigue el pan de un pueblo grande: cuánto siembran, siegan y hornean, qué comen, cuánto queda guardado y en qué anda el molino. Una fila por cada cuarto de día.
//   node herramientas/pan.mjs [semilla] [días] [partida guardada, o «-» para empezar] [personas=50]
// Las partidas guardadas salen de pueblos-grandes.mjs (SEMILLA-diaN.json). GUARDA=archivo deja la partida al terminar; RAIZ=otra carpeta prueba otra versión. TRABAJO=1 dice en qué se les va el día a los granjeros.
// MOLINO=1 les deja el molino hecho y TRIGO=60 guardado, para ver hornear sin esperar; ECON=market, con dueños (el trigo, de cinco vecinos).
// Lo que va entre corchetes son cantidades de ese cuarto de día.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', dias = '1', desde = '-', gente = '50'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, locale: 'es' }), fallas = new Set();
pag.on('pageerror', e => fallas.add(String(e.stack ?? e).slice(0, 500))); pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) fallas.add(m.text()); });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (desde !== '-') await pag.evaluate(s => __sb.load(s), fs.readFileSync(desde, 'utf8'));
await pag.evaluate(async ([n, old]) => {
  const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  if (!old) {                                                            // el lugar con más tierra pareja, el mismo que usa pueblos-grandes.mjs
    const g = S.grid, W = g.w, c = [];
    for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let k = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) k++; if (k > 90) c.push([k, x, y]); }
    c.sort((a, b) => b[0] - a[0]); const [, x, y] = c[0]; for (let i = 0; i < n; i++) S.summon(x + i % 6 - 3, y + (i / 6 | 0) - 2);
  }
  let was = { ...(S.grid.eth ?? {}) }; const time = {}, errs = {}, whose = i => (S.grid.maker[i] || 1) - 1;
  const id = v => v.id ?? 0, towns = () => (S.village ? [S.village, ...(S.village.rivals ?? []), ...(S.village.colonies ?? [])].filter((v, i, L) => v?.center && L.indexOf(v) === i) : []), grown = e => S.world.get(e, 'Age').ticks > 4 * 3600;
  window.__pan = { errs,
    run(k) { for (let i = 0; i < k; i++) { try { S.simulate(1); } catch (e) { const t = String(e.stack ?? e).slice(0, 400); errs[t] = (errs[t] ?? 0) + 1; } if (i % 25 === 0) for (const e of S.world.query('Person', 'Brain')) { const b = S.world.get(e, 'Brain'); if (b.task === 'farmer' || b.task === 'crafter') { const q = `${b.task} ${b.job?.type ?? '-'}${b.job?.work ? ':' + b.job.work : b.job?.recipe ? ':' + b.job.recipe : ''}`; time[q] = (time[q] ?? 0) + 1; } } } },
    row() {
      const w = S.world, g = S.grid, now = g.eth ?? {}, d = {}; for (const k in now) if (/^(siega|come|vaca|panes|hornadas|arar)/.test(k) && now[k] !== (was[k] ?? 0)) d[k] = now[k] - (was[k] ?? 0); was = { ...now };
      const L = towns().map(v => {
        const A = [...w.query('Person', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === id(v) && !w.has(e, 'Carcass')), it = w.get(v.storage, 'Inventory')?.items ?? {}, F = g.farmList.filter(i => whose(i) === id(v)), n = f => F.filter(f).length, task = {};
        for (const e of A) { const t = w.get(e, 'Brain').task ?? '-'; task[t] = (task[t] ?? 0) + 1; }
        const P = g.planList.filter(i => g.plan[i] === 6 && g.planOwner[i] === id(v))[0];
        return `#${id(v)} ${A.length}p hambre ${A.filter(e => w.get(e, 'Needs').hunger < 0.3).length} · campo marcado ${n(i => g.farm[i] === 1)} (con árbol ${n(i => g.farm[i] === 1 && (g.tree[i] || g.bush[i]))}) arado ${n(i => g.farm[i] === 2)} trigo ${n(i => g.farm[i] === 3 && !g.crop[i])}+${n(i => g.farm[i] === 4 && !g.crop[i])} (${n(i => g.farm[i] === 3 && !g.crop[i] && g.growth[i] > 0.45)} a medio crecer) verdura ${n(i => g.farm[i] >= 3 && g.crop[i])} · azadas ${[...w.query('Person', 'Hoe')].length}+${(it.hoe | 0) + (it.whoe | 0) + (it.bhoe | 0) + (it.ihoe | 0)} · casas ${v.huts.length} molino ${v.mill != null ? 'sí' : P != null ? `obra ${g.planHave[P]}/12` : v.millAt ? 'guardado' : 'no'} · ${v.econ?.k ?? 'share'} · pan de ${Object.entries(v.own ?? {}).filter(([, a]) => a.g.bread).map(([e, a]) => `${w.get(+e, 'Person')?.name}:${a.g.bread}`).join(' ') || 'todos'} · almacén ${Object.entries(it).filter(([, q]) => q > 0).map(([k, q]) => `${k} ${q}`).join(', ')} · tareas ${Object.entries(task).map(([k, q]) => `${k} ${q}`).join(', ')}`;
      });
      return `día ${(S.clock.tick / 3600).toFixed(2)} [${Object.entries(d).map(([k, n]) => `${k} ${n}`).join(', ')}]\n   ${L.join('\n   ')}`;
    },
    time: () => Object.entries(time).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, n]) => `${k} ${n}`).join(', '),
  };
}, [+gente, desde !== '-']);
if (process.env.MOLINO) console.log(await pag.evaluate(async ([kind, n]) => {   // para ver hornear sin esperar: el molino hecho y trigo guardado
  const [W, H] = await Promise.all(['/src/world/workshops.js?v=' + document.querySelector('script[src*="main.js"]').src.split('v=')[1], '/src/world/housing.js'].map(p => import(p))), S = __sb, v = S.village;
  if (v.mill == null) { const s = v.millAt ?? H.hutSite(S.grid, v, 'mill'); W.makeWorkshop(S.world, S.grid, v, s[0], s[1], 6); v.millAt = null; }
  const it = S.world.get(v.storage, 'Inventory').items; it.wheat = (it.wheat ?? 0) + n; if (kind) v.econ = { k: kind, at: S.clock.tick, n: 1, of: 1 };
  if (kind) { const L = [...S.world.query('Person', 'Home')].filter(e => (S.world.get(e, 'Home').village ?? 0) === (v.id ?? 0)); for (let i = 0; i < n; i++) { const A = ((v.own ??= {})[L[i % 5]] ??= { g: {}, c: 0 }); A.g.wheat = (A.g.wheat ?? 0) + 1; } }
  return `molino puesto, trigo ${it.wheat}, economía ${v.econ?.k ?? 'share'}`;
}, [process.env.ECON, +(process.env.TRIGO ?? 60)]));
for (let k = 0; k < +dias * 4; k++) { for (let i = 0; i < 3; i++) await pag.evaluate(() => __pan.run(300)); console.log(await pag.evaluate(() => __pan.row())); }
if (process.env.TRABAJO) console.log('tiempo:', await pag.evaluate(() => __pan.time()));
if (process.env.GUARDA) fs.writeFileSync(process.env.GUARDA, await pag.evaluate(() => __sb.snapshot()));
console.log('errores', [...Object.entries(await pag.evaluate(() => __pan.errs)), ...fallas]);
await nav.close(); srv.close();
