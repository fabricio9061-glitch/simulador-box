// La cuenta de la comida de un pueblo: de dónde entra, cuánta se come, cuánta se echa a perder y qué queda sin juntar en los campos, las plantas y los cuerpos.
//   node herramientas/comida.mjs partida.json [pasos=7200]     (la partida sale de pueblos-grandes.mjs; RAIZ=otra carpeta prueba otra versión)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [save, ticks = 7200] = process.argv.slice(2), pw = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await pw.chromium.launch(), pag = await nav.newPage(); pag.on('pageerror', e => console.log(String(e.stack).slice(0, 400))); pag.on('console', m => { if (/^·/.test(m.text())) console.log(m.text()); });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 100000 });
await pag.evaluate(s => { __sb.load(s); __sb.clock.speed = 0; window.requestAnimationFrame = () => 0; }, fs.readFileSync(save, 'utf8'));
await pag.evaluate(async n => {
  const S = __sb, w = S.world, g = S.grid, v = S.village, vid = v.id ?? 0, W = g.w, [cx, cy] = v.center, dias = n / 3600;
  const mods = await Promise.all([...new Set(performance.getEntriesByType('resource').map(r => r.name).filter(u => /villager-jobs\.js/.test(u)))].map(u => import(u))), FOODS = mods.map(m => m.FOODS).find(Boolean);
  const add = (o, k, q = 1) => { o[k] = (o[k] ?? 0) + q; }, top = (o, m = 18) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, m).map(([k, q]) => `${k} ${Math.round(q * 10) / 10}`).join(', ');
  const folk = () => [...w.query('Person', 'Needs', 'Brain')].filter(e => (w.get(e, 'Home')?.village ?? 0) === vid && !w.has(e, 'Carcass'));
  const held = P => { const t = {}, I = new Set([v.storage, ...(v.huts ?? []), ...P, ...(v.granaries ?? [])]); for (const e of I) { const q = e != null && w.get(e, 'Inventory')?.items; if (q) for (const k in q) if (FOODS[k] && q[k] > 0) t[k] = (t[k] ?? 0) + q[k]; } return t; };
  const near = i => Math.hypot(i % W - cx, ((i / W) | 0) - cy) < 45, plants = () => { const o = { bayas: 0, fruta: 0, caida: 0 }; for (let i = 0; i < g.berries.length; i++) if (near(i)) { o.bayas += g.berries[i] | 0; o.fruta += g.fruit[i] | 0; o.caida += g.fallen?.[i] | 0; } return JSON.stringify(o); };
  const field = () => { const o = {}; for (const i of g.farmList) if (near(i)) add(o, ['', 'marcado', 'arado', 'sembrado', 'maduro'][g.farm[i]] + (g.farm[i] > 2 ? ' ' + g.crop[i] : '')); return top(o); };
  const entra = {}, sale = {}, campo = {}, oficio = {}, carne = {}, come0 = { ...g.eth }; let was = held(folk()), F = new Map(g.farmList.map(i => [i, [g.farm[i], g.growth[i], g.crop[i]]])), car = new Map(), hu = 0, hn = 0, baja = 0, prev = new Map();
  console.log('· al empezar: gente ' + folk().length + ' campos ' + field() + ' plantas ' + plants() + ' guardado ' + top(was));
  for (let t = 0; t < n; t++) {
    S.simulate(1); const P = folk(), now = held(P);
    for (const k in FOODS) { const d = (now[k] ?? 0) - (was[k] ?? 0); if (d > 0) add(entra, k, d); else if (d < 0) add(sale, k, -d); } was = now;
    for (const e of P) { const h = w.get(e, 'Needs').hunger, b = prev.get(e); if (b != null && h < b) baja += b - h; prev.set(e, h); if (t % 20 === 0) { hn++; if (h < 0.3) hu++; const H = S.clock.hour; if (H >= 7 && H < 18.5 && w.get(e, 'Age').ticks > 14400) add(oficio, (w.get(e, 'Brain').task ?? '-') + '>' + (w.get(e, 'Brain').job?.type ?? '-')); } }
    for (const i of g.farmList) { const a = F.get(i), f = g.farm[i]; if (a && a[0] !== f) { const c = a[2]; if (f === 4) add(campo, 'madura ' + c); else if (a[0] === 4) add(campo, (f === 2 && a[1] > 0.99 && a[1] >= 1.5 ? 'SE PUDRE ' : f === 2 ? 'cosecha ' : 'pierde ') + c); else if (a[0] === 3) add(campo, 'se pierde brote ' + c); else if (f === 3) add(campo, 'siembra ' + g.crop[i]); } F.set(i, [f, g.growth[i], g.crop[i]]); }
    if (t % 5 === 0) { const seen = new Set(); for (const c of w.query('Carcass', 'Position')) { const p = w.get(c, 'Position'); if (Math.hypot(p.x - cx, p.y - cy) > 45) continue; seen.add(c); const C = w.get(c, 'Carcass'), id = w.get(c, 'Species')?.id ?? '?'; if (!car.has(c)) { car.set(c, { id, m: C.meat, at: t }); add(carne, 'cuerpos'); add(carne, 'carne total', C.meat); } car.get(c).m = C.meat; car.get(c).rot = C.rotAt; } for (const [c, o] of car) if (!seen.has(c)) { add(carne, 'quedó sin comer', o.m); if (o.m > 20) add(carne, 'sin comer ' + o.id); car.delete(c); } }
    if (t % 60 === 0) await new Promise(r => setTimeout(r));
  }
  const val = o => Object.entries(o).reduce((a, [k, q]) => a + FOODS[k] * q, 0), come = {}; for (const k in g.eth) if (k.startsWith('come:')) { const q = g.eth[k] - (come0[k] ?? 0); if (q > 0) come[k.slice(5)] = q; }
  const perdida = {}; for (const k in sale) { const q = sale[k] - (come[k] ?? 0); if (q > 0.5) perdida[k] = q; }
  console.log('· por día, en panzas llenas: gasta la gente ' + (baja / dias).toFixed(1) + ', entra ' + (val(entra) / dias).toFixed(1) + ', se come ' + (val(come) / dias).toFixed(1) + ', sale sin comerse ' + (val(perdida) / dias).toFixed(1));
  console.log('· entra: ' + top(entra)); console.log('· se come: ' + top(come)); console.log('· sale sin comerse (se pudre, se gasta o se va con alguien): ' + top(perdida));
  console.log('· campo: ' + top(campo, 30)); console.log('· cuerpos cerca: ' + top(carne));
  const T = Object.values(oficio).reduce((a, b) => a + b, 0); console.log('· de día: ' + Object.entries(oficio).sort((a, b) => b[1] - a[1]).slice(0, 34).map(([k, q]) => k + ' ' + (100 * q / T).toFixed(1) + '%').join(', '));
  console.log('· al terminar: gente ' + folk().length + ' con hambre ' + (100 * hu / hn).toFixed(1) + '% campos ' + field() + ' plantas ' + plants() + ' guardado ' + top(held(folk())));
}, +ticks); await nav.close(); srv.close();
