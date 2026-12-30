// Lo que reloj.mjs no mira de los neandertales: node herramientas/reloj-familia.mjs crias|zombie|dos [semilla] [días] [carpeta]
// crias: nacen, crecen y tienen hijos (GEN=4 generaciones; se les adelanta el parto y la edad, lo demás sale solo), y se guarda y abre · zombie: uno infectado entre los suyos y dos vecinos, con fotos de las mordidas
// dos: dos grupos lejos uno del otro, con sus fuegos, varios días.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, parte = A[2] ?? 'crias', semilla = +(A[3] ?? 11), dias = +(A[4] ?? 2), salida = A[5] ?? '/tmp/reloj', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
const ev = (f, a) => pag.evaluate(f, a), sim = async n => { for (; n > 0; n -= 100) await ev(k => { FED(); __sb.simulate(k); }, Math.min(n, 100)); }, ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const foto = async (n, z, e) => { const ok = await ev(([z, e]) => { const p = W.get(e, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; if (!p) return false; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - p.y * 6 * z; __sb.draw(); return true; }, [z, e]); if (!ok) return; await pag.waitForTimeout(250); await pag.screenshot({ path: path.join(salida, `${parte}-${n}.png`) }); };
await ev(async parte => {
  const S = __sb; S.clock.speed = 0; window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  const Sp = await import('/src/entities/spawn.js'), F = await import('/src/world/family.js'), { SPECIES } = await import('/src/data/species.js'), rep = await import('/src/systems/reproduction.js'), TPD = 3600;
  Object.assign(window, { neas: () => [...W.query('Person', 'Health')].filter(e => W.get(e, 'Person').race === 'neander' && !W.has(e, 'Carcass')), nom: e => F.nameOf(W, e), etapa: e => Sp.lifeStage(W, e), pueblos: () => [S.village, ...(S.village?.rivals ?? [])].filter(v => v?.race === 'neander'),
    crecer: e => { W.get(e, 'Age').ticks = SPECIES.human.adultDays * TPD + 10; }, FED: () => { if (parte === 'crias') for (const e of W.query('Person', 'Needs')) { const n = W.get(e, 'Needs'); n.hunger = Math.max(n.hunger, 0.7); n.thirst = Math.max(n.thirst ?? 1, 0.7); n.energy = Math.max(n.energy, 0.6); } },
    prenar: (m, p) => { if (!W.has(m, 'Pregnancy')) rep.conceive(S.world, m, p, S.clock.tick); W.get(m, 'Pregnancy').dueAt = S.clock.tick + 200; },
    lugar: (lejos, d) => { const g = S.grid; let bd = 1e9, at = null; for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < g.w - 12; x++) { if (lejos && Math.hypot(x - lejos[0], y - lejos[1]) < d) continue; let ok = true; for (let k = 0; ok && k < 25; k++) ok = g.passable(x - 4 + (k % 5) * 2, y - 4 + (k / 5 | 0) * 2); const q = Math.hypot(x - g.w / 2, y - g.h / 2); if (ok && q < bd) { bd = q; at = [x, y]; } } return at; },
    grupo: (at, n) => { const L = []; for (let i = 0; i < n; i++) { const e = S.summon(at[0] - 2 + i % 4, at[1] - 1 + (i / 4 | 0), null); L.push(e); W.get(e, 'Sex').sex = i % 2 ? 'M' : 'F'; crecer(e); } return L; } });
}, parte);
if (parte === 'crias') {
  await ev(() => { window.L = grupo(lugar(), 6); for (const e of L) __sb.rewind(e); }); await sim(150); ver(await ev(() => neas().length) === 6, 'seis neandertales');
  let padres = await ev(() => [L[0], L[1]]); const linaje = []; for (let g = 1; g <= +(process.env.GEN ?? 4); g++) {
    await ev(([m, p]) => { window.antes = new Set(neas()); prenar(m, p); }, padres); let hijo = null; for (let i = 0; i < 14 && hijo == null; i++) { await sim(100); hijo = await ev(m => neas().find(e => !antes.has(e) && W.get(e, 'Family').mother === m) ?? null, padres[0]); }
    if (hijo == null) { ver(false, `generación ${g}: no nació`, await ev(m => JSON.stringify([W.get(m, 'Pregnancy'), W.get(m, 'Brain')?.job, W.get(m, 'Brain')?.label, etapa(m)]), padres[0])); break; }
    const q = await ev(([h, m]) => ({ n: nom(h), race: W.get(h, 'Person').race, was: !!W.get(h, 'Brain').was, tone: W.get(h, 'Person').tone, max: W.get(h, 'Health').max, home: W.get(h, 'Home')?.village === W.get(m, 'Home').village, et: etapa(h), reloj: __sb.rewind(h) }), [hijo, padres[0]]); linaje.push(q.n);
    ver(q.race === 'neander' && !q.was && q.home && q.reloj === 'nacido', `generación ${g}: ${q.n}`, JSON.stringify(q)); await sim(60); await foto(`gen${g}-bebe`, 11, hijo);
    const s = await ev(h => { W.get(h, 'Age').ticks = 3600 * 9; return etapa(h); }, hijo); await sim(60); await foto(`gen${g}-chico-${s}`, 11, hijo); await ev(h => crecer(h), hijo); await sim(100); await foto(`gen${g}-grande`, 11, hijo);
    padres = await ev(([h, L]) => { const s = W.get(h, 'Sex').sex, o = L.find(e => W.has(e, 'Health') && W.get(e, 'Sex').sex !== s && W.get(h, 'Family').mother !== e && W.get(h, 'Family').father !== e); return s === 'F' ? [h, o] : [o, h]; }, [hijo, await ev(() => L)]);
  }
  const n = await ev(() => neas().length), n2 = await ev(() => { __sb.load(JSON.parse(JSON.stringify(__sb.snapshot()))); return neas().length; }); ver(n === n2, 'guarda y abre con todos', `${n} ${n2}`); await sim(600); ver(await ev(() => neas().length) >= n - 1, 'siguen después de abrir'); console.log(linaje.join(' → '));
}
if (parte === 'zombie') {
  await ev(() => { const at = lugar(); window.L = grupo(at, 7); L.slice(0, 5).forEach(e => __sb.rewind(e)); }); await sim(150);
  await ev(() => { window.Z = L[0]; __sb.zombify(Z); }); let k = 0, desde = null; const visto = {}; const fin = Date.now() + 80000;
  for (let i = 0; i < 1500 && Date.now() < fin; i++) {
    const q = await ev(() => { __sb.simulate(4); const b = W.get(Z, 'Brain'); return { z: !!b?.mad?.z, job: b?.job?.type, bit: __sb.clock.tick - (b?.job?.hitAt ?? -99), tick: __sb.clock.tick, muerto: !W.has(Z, 'Health') || W.has(Z, 'Carcass'), cerca: L.some(e => e !== Z && W.has(e, 'Health') && Math.hypot(W.get(e, 'Position').x - W.get(Z, 'Position')?.x, W.get(e, 'Position').y - W.get(Z, 'Position')?.y) < 1.4), z2: [...W.query('Person', 'Brain')].filter(e => W.get(e, 'Brain').mad?.z).length }; });
    if (q.z && desde == null) { desde = q.tick; await foto('se-levanta', 11, await ev(() => Z)); await ev(() => { const C = __sb.clock, at = lugar(), put = (e, x, y) => { Object.assign(W.get(e, 'Position'), { x, y }); W.get(e, 'Mover').path.length = 0; const b = W.get(e, 'Brain'); b.asleep = false; b.job = null; b.nextThink = 0; }; C.tick += (3600 + 900 - C.tick % 3600) % 3600; put(Z, at[0], at[1]); L.slice(1).forEach((e, i) => put(e, at[0] + 1.2 * (i % 2 ? 1 : -1) * (1 + (i >> 1)), at[1] + 0.1 * i)); }); } visto[q.job] = (visto[q.job] ?? 0) + 1; if (q.z && q.cerca && q.bit >= 0 && q.bit < 5 && k < 6) await foto(`muerde${++k}`, 11, await ev(() => Z)); if (q.muerto) { console.log('lo mataron', q.tick); break; } if (q.z2 > 3) break;
  }
  const fin2 = await ev(() => JSON.stringify(L.filter(e => W.has(e, 'Health')).map(e => [W.get(e, 'Person')?.name ?? '?', W.get(e, 'Person')?.race ?? 'persona', W.get(e, 'Brain').mad?.z ? 'ZOMBIE' : W.get(e, 'Brain').zv ? 'infectado' : 'sano', Math.round(W.get(e, 'Health').hp), W.get(e, 'Brain').label]))); console.log(JSON.stringify(visto), fin2); ver(desde != null, 'se levantó'); ver(k > 0, 'muerde', k);
}
if (parte === 'dos') {
  const [a, b] = await ev(() => { const a = lugar(), b = lugar(a, 75); if (b) { for (const e of [...grupo(a, 6), ...grupo(b, 6)]) __sb.rewind(e); } return [a, b]; }); ver(!!b, 'hay dos lugares', JSON.stringify([a, b])); await sim(150);
  const est = () => ev(() => pueblos().map(v => ({ id: v.id ?? 0, c: v.center, n: neas().filter(e => (W.get(e, 'Home')?.village ?? 0) === (v.id ?? 0)).length, hogar: !!W.get(v.storage, 'Structure')?.hearth, chozas: v.huts.length, trato: v.relations })));
  ver((await est()).length === 2, 'son dos grupos', JSON.stringify(await est())); await pag.setViewportSize({ width: 160, height: 120 }); for (let d = 0; d < dias * 2; d++) { await sim(1800); console.log(`día ${(d + 1) / 2}`, JSON.stringify(await est())); } await pag.setViewportSize({ width: 900, height: 600 });
  const f = await est(); ver(f.length === 2 && f.every(v => v.hogar && v.n >= 4), 'los dos siguen con su fuego'); for (const v of f) await foto(`grupo${v.id}`, 6, await ev(id => pueblos().find(v => (v.id ?? 0) === id).storage, v.id)); console.log(await ev(() => pueblos().map(v => (v.log ?? []).slice(-6).map(l => l.text).join(' / ')).join('\n')));
}
await nav.close(); srv.close(); console.log(malo.length ? 'MAL:\n' + [...new Set(malo)].slice(0, 6).join('\n').slice(0, 2500) : 'sin errores'); process.exit(malo.length ? 1 : 0);
