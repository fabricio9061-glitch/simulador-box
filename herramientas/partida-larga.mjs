// Deja vivir solas a las razas en una isla durante muchos días y junta todo lo que no debería pasar: errores, números rotos, cosas encimadas, gente o animales
// trabados, pueblos con datos cruzados, y la partida que no vuelve igual al guardar y abrir.
//   node herramientas/partida-larga.mjs SEMILLA DIAS carpeta [human:12,orc:10,elf:10,dwarf:10,alien:10] [separación=36] [partida guardada para seguir]
// Deja en la carpeta SEMILLA.json (se reescribe cada día) y una partida cada cuatro (SEMILLA-diaN.json), que además se vuelve a abrir para seguir desde ahí.
// RAIZ=otra carpeta prueba otra versión. Lo que sale en «raro» es para mirar: no todo es un error.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '2026', dias = '16', sale = '/tmp/larga', grupos = 'human:12,orc:10,elf:10,dwarf:10,alien:10', sep = '36', desde] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, locale: 'es' }), errs = {};
const err = t => { const k = t.split('\n').slice(0, 4).join('\n'); errs[k] = (errs[k] ?? 0) + 1; };
pag.on('pageerror', e => err(String(e.stack ?? e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && err(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (desde) await pag.evaluate(s => __sb.load(s), fs.readFileSync(desde, 'utf8'));
const sitios = await pag.evaluate(([gs, sep, old]) => {
  const S = __sb, out = []; S.clock.speed = 0;
  if (!old) {
    const g = S.grid, W = g.w, c = [];
    for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
    c.sort((a, b) => b[0] - a[0]);
    for (const min of [sep, sep * 0.8, sep * 0.6, sep * 0.45]) for (const [, x, y] of c) { if (out.length >= gs.length) break; if (out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]); }
    out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1, r === 'human' ? undefined : r); });
  }
  const M = window.__m = { odd: {}, errs: {}, dead: {}, known: new Map(), still: new Map(), log: [], seen: new WeakSet(), born: {} };
  const day = () => +(S.clock.tick / 3600).toFixed(2), towns = () => (S.village ? [S.village, ...(S.village.rivals ?? [])] : []);
  const odd = (k, text) => { const o = M.odd[k] ??= { n: 0, first: day(), last: 0, txt: [] }; o.n++; o.last = day(); if (o.txt.length < 6 || o.n % 50 === 0) { o.txt.push(`d${day()} ${text}`); if (o.txt.length > 12) o.txt.splice(6, 1); } };
  const kind = e => S.world.get(e, 'Species')?.id ?? (S.world.has(e, 'Person') ? S.world.get(e, 'Person').race ?? 'human' : S.world.get(e, 'Critter')?.k ?? '?');
  M.run = n => { for (let i = 0; i < n; i++) try { S.simulate(1); } catch (e) { const k = String(e.stack ?? e).split('\n').slice(0, 5).join('\n').replace(/http:\/\/[^/]*\//g, ''); (M.errs[k] ??= { n: 0, first: day() }).n++; } };
  M.sample = () => {
    const w = S.world, now = new Set(), t = S.clock.tick;
    for (const v of towns()) for (const n of v.log ?? []) if (!M.seen.has(n)) { M.seen.add(n); M.log.push([day(), v.id ?? 0, n.text]); }
    for (const e of w.query('Position', 'Needs')) {
      if (w.has(e, 'Carcass')) continue;
      now.add(e); const p = w.get(e, 'Position'), n = w.get(e, 'Needs'), b = w.get(e, 'Brain'), k = kind(e), h = w.get(e, 'Health');
      if (!M.known.has(e) && t > 3600) M.born[k] = (M.born[k] ?? 0) + 1;
      M.known.set(e, { k, h: n.hunger, c: h?.cause });
      const q = M.still.get(e); if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 1.5) M.still.set(e, { x: p.x, y: p.y, t }); else if (t - q.t > 3600 && !q.told) { q.told = 1; odd(`quieto más de un día: ${k}`, `${e} en ${p.x | 0},${p.y | 0} «${b?.label}» ${b?.job?.type} ham ${n.hunger.toFixed(2)} sed ${n.thirst?.toFixed(2)} vida ${h?.hp?.toFixed(0)}`); }
      if (n.hunger === 0) { const z = M.still.get(e); if (!z.hun) { z.hun = 1; odd(`hambre en cero: ${k}`, `${e} en ${p.x | 0},${p.y | 0} «${b?.label}»`); } }
      if (n.thirst === 0) odd(`sed en cero: ${k}`, `${e} en ${p.x | 0},${p.y | 0} «${b?.label}»`);
      if (!S.grid.inside(Math.floor(p.x), Math.floor(p.y))) odd('fuera del mapa', `${k} ${e} ${p.x},${p.y}`);
    }
    for (const c of S.grid.critters) if (!c.gone) {
      if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || (c.z != null && !Number.isFinite(c.z))) odd(`posición rota: ${c.k}`, `${c.e} ${c.x},${c.y},${c.z} s=${c.s}`);
      else if (!c.away && (c.x < -30 || c.y < -30 || c.x > S.grid.w + 30 || c.y > S.grid.h + 30)) odd(`fuera del mapa: ${c.k}`, `${c.x | 0},${c.y | 0} s=${c.s}`);
      if (!['urchin', 'clam', 'coral', 'krill', 'ring', 'pfish'].includes(c.k) && !c.egg) { const q = M.still.get(c); if (!q || Math.hypot(c.x - q.x, c.y - q.y) > 1 || c.s !== q.s) M.still.set(c, { x: c.x, y: c.y, t, s: c.s }); else if (t - q.t > 3600 && !q.told) { q.told = 1; odd(`criatura quieta más de un día: ${c.k}`, `${c.e} en ${c.x | 0},${c.y | 0} s=${c.s} want=${c.want} lab=${c.lab} ham ${c.vf?.toFixed?.(2)}`); } }
    }
    for (const [e, o] of M.known) if (!now.has(e)) { M.known.delete(e); M.still.delete(e); const c = `${o.k}: ${w.get(e, 'Carcass')?.cause ?? o.c ?? (o.h < 0.05 ? 'hambre?' : '?')}`; M.dead[c] = (M.dead[c] ?? 0) + 1; }
  };
  // números rotos en todo el mundo, con el camino hasta ahí
  M.nan = () => {
    const seen = new Set(), walk = (o, p, d) => {
      if (typeof o === 'number') { if (Number.isNaN(o)) odd('número roto', p); return; }
      if (!o || typeof o !== 'object' || d > 7 || seen.has(o)) return; seen.add(o);
      if (o instanceof HTMLElement || typeof OffscreenCanvas !== 'undefined' && o instanceof OffscreenCanvas) return;
      if (ArrayBuffer.isView(o)) { if (o instanceof Float32Array || o instanceof Float64Array) for (let i = 0; i < o.length; i++) if (Number.isNaN(o[i])) { odd('número roto', `${p}[${i}]`); break; } return; }
      if (o instanceof Map) { for (const [k, v] of o) walk(v, `${p}(${typeof k === 'object' ? 'o' : k})`, d + 1); return; }
      if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) walk(o[i], `${p}[${o[i]?.k ?? i}]`, d + 1); return; }
      for (const k of Object.keys(o)) walk(o[k], `${p}.${k}`, d + 1);
    };
    for (const [k, m] of S.world.stores) walk(m, k, 0); for (const k of Object.keys(S.grid)) if (k !== 'map') walk(S.grid[k], 'grid.' + k, 0); walk(S.village, 'village', 0);
  };
  M.check = () => {
    const w = S.world, g = S.grid, all = towns(), ids = new Set(all.map(v => v.id ?? 0)), nm = v => `${v.faction?.name ?? v.name ?? 'primero'}(${v.race ?? 'gente'} ${v.id ?? 0})`;
    if (ids.size !== all.length) odd('pueblos con el mismo número', JSON.stringify(all.map(v => v.id)));
    for (const v of all) {
      if (v.storage != null && !w.has(v.storage, 'Structure')) odd('pueblo sin almacén', nm(v));
      if (v.leader != null && !w.has(v.leader, 'Person')) odd('manda alguien que ya no está', nm(v));
      if (v.head != null && !w.has(v.head, 'Person')) odd('guía alguien que ya no está', nm(v));
      for (const [k, r] of Object.entries(v.relations ?? {})) { const o = all.find(t => (t.id ?? 0) === +k); if (!o) { if (r.state !== 'neutral') odd('trato con un pueblo que no existe', `${nm(v)} ${r.state} ${k}`); continue; } const q = o.relations?.[v.id ?? 0]; if ((q?.state ?? 'neutral') !== r.state) odd('uno cree que hay guerra y el otro no', `${nm(v)} ${r.state} / ${nm(o)} ${q?.state}`); }
      for (const [k, n] of Object.entries(w.get(v.storage, 'Inventory')?.items ?? {})) if (!(n >= 0) ) odd('cantidad rota en el almacén', `${nm(v)} ${k}=${n}`);
    }
    for (const e of w.query('Structure', 'Position')) { const st = w.get(e, 'Structure'); if (!['ruin', 'memorial'].includes(st.kind) && st.village != null && st.village >= 0 && !ids.has(st.village)) odd('edificio de un pueblo que no existe', `${st.kind} ${st.village}`); }
    for (const e of w.query('Person')) {
      if (w.has(e, 'Carcass')) continue; const H = w.get(e, 'Home'), B = w.get(e, 'Brain'), F = w.get(e, 'Family');
      if (H && H.village != null && H.village >= 0 && !ids.has(H.village)) odd('persona de un pueblo que no existe', `${w.get(e, 'Person').name} ${H.village}`);
      if (!B) odd('persona sin mente', e);
      if (F?.partner != null && w.has(F.partner, 'Family') && w.get(F.partner, 'Family').partner !== e) odd('pareja que no es de los dos', `${e} ${F.partner} ${w.get(F.partner, 'Family').partner}`);
      for (const [k, n] of Object.entries(w.get(e, 'Inventory')?.items ?? {})) if (!(n >= 0)) odd('cantidad rota encima', `${e} ${k}=${n}`);
    }
    const gods = new Set((S.village?.gods?.list ?? []).map(q => String(q.id)));
    for (const v of all) {
      const P = v.polity, it = w.get(v.storage, 'Inventory')?.items ?? {}, held = {}; for (const [e, A] of Object.entries(v.own ?? {})) { if (!w.has(+e, 'Person')) odd('cuenta de alguien que ya no está', `${nm(v)} ${e} ${JSON.stringify(A)}`); for (const k in A.g) held[k] = (held[k] ?? 0) + A.g[k]; if (!Number.isFinite(A.c)) odd('monedas rotas', `${nm(v)} ${e}`); }
      for (const k in held) if (held[k] > (it[k] ?? 0) + 0.01) odd('tienen anotado más de lo que hay', `${nm(v)} ${k} ${held[k]} de ${it[k] ?? 0}`);
      for (const e of P?.seats ?? []) if (!w.has(e, 'Person')) odd('en el consejo hay alguien que ya no está', nm(v)); if (P?.k === 'god' && P.god !== 'you' && !gods.has(String(P.god))) odd('guía en nombre de un dios que no existe', nm(v));
    }
    for (const e of w.query('Person')) { for (const k in w.get(e, 'Brain')?.hum?.fe?.d ?? {}) if (k !== 'you' && !gods.has(k)) odd('cree en un dios que no existe', `${e} ${k}`); for (const q of w.get(e, 'Brain')?.hum?.news ?? []) if (S.clock.tick - q.at > 16 * 3600) odd('noticia viejísima', `${e} ${q.k}`); }
    for (const [k, l] of Object.entries(S.overlaps() ?? {})) odd(`encimado: ${k}`, JSON.stringify(l).slice(0, 220));
  };
  // cómo anda la sociedad de cada pueblo: gobierno, economía (cuánto tiene cada uno), en qué creen, qué noticias corren y cuántos mienten o callan
  M.social = v => {
    const w = S.world, id = v.id ?? 0, L = [...w.query('Person', 'Home', 'Brain')].filter(e => (w.get(e, 'Home').village ?? 0) === id && !w.has(e, 'Carcass')), faith = {}, news = {}, liar = [], mum = {}; let her = 0, rum = 0;
    for (const e of L) { const h = w.get(e, 'Brain').hum ?? {}, [k, c] = Object.entries(h.fe?.d ?? {}).sort((a, b) => b[1] - a[1])[0] ?? [null, 0], q = c >= 0.32 ? k : 'nada'; faith[q] = (faith[q] ?? 0) + 1; if (h.fe?.called) her++;
      for (const n of h.news ?? []) { news[n.k + (n.saw === 1 ? '*' : '')] = (news[n.k + (n.saw === 1 ? '*' : '')] ?? 0) + 1; if (n.was) rum++; if (n.lied) liar.push(n.lied.why); if (n.mum) mum[n.mum.split(' ')[0]] = (mum[n.mum.split(' ')[0]] ?? 0) + 1; } }
    return { way: v.polity?.k ?? null, by: v.polity?.by, ways: (v.polities ?? []).map(q => `${q.day}${q.k}:${q.by}`), econ: v.econ?.k ?? null, econBy: v.econ?.by, econAt: v.econ?.at, coins: Object.values(v.own ?? {}).map(a => a.c).sort((a, b) => b - a), goods: Object.values(v.own ?? {}).map(a => Math.round(Object.values(a.g).reduce((x, y) => x + y, 0))).sort((a, b) => b - a), faith, her, news, rum, liar, mum, uses: v.customs ? { ...v.customs } : null };
  };
  M.day = () => {
    const w = S.world, g = S.grid, pop = {}, hun = {}, add = (k, h) => { pop[k] = (pop[k] ?? 0) + 1; if (h != null) (hun[k] ??= []).push(h); };
    for (const e of w.query('Position', 'Needs')) if (!w.has(e, 'Carcass')) add(kind(e), w.get(e, 'Needs').hunger);
    for (const c of g.critters) if (!c.gone) add(c.k, c.vf); for (const b of g.bugs) add('bicho ' + (b.k ?? '?'));
    const v = towns().map(v => { const id = v.id ?? 0, L = [...w.query('Person', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === id && !w.has(e, 'Carcass')), ks = {}; for (const e of w.query('Structure')) { const st = w.get(e, 'Structure'); if ((st.village ?? 0) === id) ks[st.kind] = (ks[st.kind] ?? 0) + 1; }
      return { id, race: v.race ?? 'human', n: L.length, kids: L.filter(e => w.get(e, 'Age').ticks < 20 * 3600).length, hun: +(L.reduce((s, e) => s + w.get(e, 'Needs').hunger, 0) / Math.max(1, L.length)).toFixed(2), ks, it: { ...w.get(v.storage, 'Inventory')?.items }, rel: Object.entries(v.relations ?? {}).map(([a, r]) => `${a}${r.state?.[0]}${r.opinion?.toFixed(1)}`).join(' '), aims: L.map(e => w.get(e, 'Brain')?.aim?.k).filter(Boolean).join(','), stage: v.stage ?? null, soc: M.social(v) }; });
    return { day: day(), gods: (S.village?.gods?.list ?? []).map(q => `${q.name}(${q.dom},${q.town},d${q.day})`), eth: { ...g.eth }, deaths: JSON.parse(JSON.stringify(g.stats?.deathsOf ?? S.stats?.deathsOf ?? {})), pop, hun: Object.fromEntries(Object.entries(hun).map(([k, l]) => [k, [+(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2), +Math.min(...l).toFixed(2)]])), v, sizes: Object.fromEntries(Object.entries(g).filter(([, a]) => Array.isArray(a) && a.length > 300).map(([k, a]) => [k, a.length])) };
  };
  return out;
}, [grupos.split(','), +sep, !!desde]);
console.log(semilla, 'sitios', JSON.stringify(sitios));
const D = [], t0 = Date.now();
for (let d = 1; d <= +dias; d++) {
  await pag.evaluate(() => { window.requestAnimationFrame = () => 0; });
  for (let k = 0; k < 6; k++) await pag.evaluate(() => { for (let i = 0; i < 12; i++) { __m.run(50); __m.sample(); } __m.check(); });
  const r = await pag.evaluate(() => { __m.nan(); return __m.day(); }); D.push(r);
  let tam = null;
  if (d % 4 === 0) {                                                       // guardar, abrir lo guardado y seguir: tienen que quedar los mismos
    const txt = await pag.evaluate(() => __sb.snapshot()); tam = txt.length; fs.writeFileSync(path.join(sale, `${semilla}-dia${Math.round(r.day)}.json`), txt);
    r.vuelve = await pag.evaluate(s => { const a = __m.day(), w0 = __sb.world; try { __sb.load(s); } catch (e) { return 'no abre: ' + e.stack; } if (__sb.world === w0) return 'no abre'; __sb.clock.speed = 0; __m.known.clear(); __m.still.clear(); const b = __m.day(), out = []; for (const k of new Set([...Object.keys(a.pop), ...Object.keys(b.pop)])) if (a.pop[k] !== b.pop[k]) out.push(`${k} ${a.pop[k]}→${b.pop[k]}`); a.v.forEach((v, i) => { for (const k of ['n', 'rel', 'aims', 'ks', 'it']) if (JSON.stringify(v[k]) !== JSON.stringify(b.v[i]?.[k])) out.push(`${v.race} ${k} ${JSON.stringify(v[k])}→${JSON.stringify(b.v[i]?.[k])}`); }); return out; }, txt);
  }
  const f = await pag.evaluate(() => ({ raro: __m.odd, errores: __m.errs, muertos: __m.dead, nacidos: __m.born, log: __m.log }));
  fs.writeFileSync(path.join(sale, `${semilla}.json`), JSON.stringify({ semilla, sitios, D, ...f, consola: errs }));
  console.log(`${semilla} d${r.day} ${(Date.now() - t0) / 1000 | 0}s`, r.v.map(v => `${v.race}#${v.id}:${v.n}(${v.kids}) h${v.hun} ${v.soc.way}/${v.soc.econ}`).join(' '), '| errores', Object.keys(f.errores).length + Object.keys(errs).length, 'raros', Object.keys(f.raro).length, tam ? `| guardada ${(tam / 1e6).toFixed(1)}MB ${JSON.stringify(r.vuelve).slice(0, 300)}` : '');
}
await nav.close(); srv.close();
