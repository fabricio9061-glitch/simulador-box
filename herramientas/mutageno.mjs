// Prueba el Mutágeno: node herramientas/mutageno.mjs [semilla] [días] [carpeta de las capturas]
// ESPECIE=lizard (de fábrica) o gorilla; SEXO=M o F. PARTE=mutar, aldea, vida, guardar, vuelve, caza, zombie o varios (o varias, con comas) hace solo esas.
// · aldea: hace un pueblo, pone al animal cerca, lo muta y mira si ataca a la gente y le rompe las casas. · vida: cuánto destruye, si encuentra su lugar y si no pasa hambre.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/mutageno';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 }).catch(e => { console.log(malo.join('\n').slice(0, 2000)); throw e; });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); }, parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q);
const sim = n => pag.evaluate(n => __sb.simulate(n), n), st = () => pag.evaluate(() => st()), D = 3600;
await pag.evaluate(() => {
  const S = __sb; S.clock.speed = 0; window.W = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  window.st = () => { const b = W.get(X, 'Brain'), n = W.get(X, 'Needs'), H = W.get(X, 'Health'), p = W.get(X, 'Position'); return !b || !H ? 'murió' : { sp: W.get(X, 'Species').id, hp: Math.round(H.hp), max: Math.round(H.max), h: +n.hunger.toFixed(2), sed: +n.thirst.toFixed(2), en: +n.energy.toFixed(2), job: b.job?.type ?? null, fase: b.job?.phase, lab: b.label, x: +p.x.toFixed(1), y: +p.y.toFixed(1), aliento: +(b.eth?.charge ?? 0).toFixed(2), furioso: (b.eth?.wild ?? 0) > S.clock.tick, lugar: b.eth?.lair?.map(Math.round), furia: +(b.eth?.rage ?? 0).toFixed(2), calor: +(b.warm ?? 0).toFixed(2) }; };
  window.hora = h => { for (let i = 0; i < 6000 && !(S.clock.hour > h && S.clock.hour < h + 0.5); i++) S.simulate(1); };
});
const foto = async (n, z = 4, dx = 0, dy = -2) => { await pag.evaluate(([z, dx, dy]) => { const p = W.get(X, 'Position') ?? L, s = document.querySelector('.stage'), c = __sb.cam; document.querySelector('#toast').hidden = true; c.z = z; c.x = s.clientWidth / 2 - (p.x + dx * (p.face ?? 1)) * 6 * z; c.y = s.clientHeight / 2 - (p.y + dy) * 6 * z; }, [z, dx, dy]); await pag.waitForTimeout(500); await pag.screenshot({ path: `${salida}/${n}.png` }); };
const especie = process.env.ESPECIE ?? 'lizard', a = especie === 'lizard' ? 'atomo' : 'coloso', hay = () => pag.evaluate(() => ({ gente: [...W.query('Person', 'Health')].length, casas: [...W.query('Structure')].filter(e => W.get(e, 'Structure').kind === 'hut').length, grandes: [...W.query('Species', 'Health')].filter(e => !W.has(e, 'Person')).length, chicos: __sb.grid.critters.filter(c => !c.gone && c.mi).length }));
const elegir = () => pag.evaluate(([k, sexo]) => {
  if (k === 'lizard') { const C = __sb.grid.critters.filter(c => c.k === k && !c.gone && !c.young && c.preg == null && c.mi && !c.zv && (!sexo || c.sex === sexo)); window.L = C.find(c => c.mate) ?? C[0]; if (!L) return null; window.X = L.e; window.MI = JSON.stringify([...L.mi]); return [L.e, L.sex, C.length]; }
  const G = [...W.query('Species', 'Health', 'Age')].filter(e => W.get(e, 'Species').id === k && W.get(e, 'Age').ticks > 45 * 3600 && !W.has(e, 'Pregnancy') && !W.get(e, 'Brain').mad && (!sexo || W.get(e, 'Sex').sex === sexo)).sort((a, b) => (W.get(b, 'Sex').sex === 'M') - (W.get(a, 'Sex').sex === 'M')); window.X = G[0]; window.MI = JSON.stringify(W.get(X, 'Genes').mind); return [X, W.get(X, 'Sex').sex, G.length];
}, [especie, process.env.SEXO]);
const mutar = () => pag.evaluate(k => __sb.mutate(k === 'lizard' ? __sb.grid.critters.find(c => c.e === X) : X), especie);
if (parte('aldea')) {
  await pag.evaluate(() => { const g = __sb.grid; let at = null, bd = 1e9; for (let y = 14; y < g.h - 14; y += 2) for (let x = 20; x < g.w - 20; x += 2) { let k = 0; for (let q = 0; q < 63; q++) k += g.passable(x - 12 + (q % 9) * 3, y - 9 + (q / 9 | 0) * 3, false); const d = 63 - k + Math.hypot(x - g.w / 2, y - g.h / 2) * 0.05; if (d < bd) { bd = d; at = [x, y]; } } window.PU = at; for (let i = 0; i < 10; i++) __sb.summon(at[0] + i % 4, at[1] + (i / 4 | 0)); });
  for (let k = 0; k < 50 && (await hay()).casas < 3; k++) await sim(300);
}
await pag.evaluate(() => hora(8)); console.log(especie, await elegir(), await hay());
if (parte('aldea')) await pag.evaluate(() => { const g = __sb.grid, V = [__sb.village, ...(__sb.village.rivals ?? [])].find(v => v?.center)?.center ?? PU, o = W.get(X, 'Critter') ?? W.get(X, 'Position'); for (const [d, q] of [[10, 0], [-10, 0], [9, 4], [-9, 4], [0, 9], [0, -9], [12, 0]]) if (g.passable(Math.floor(V[0] + d), Math.floor(V[1] + q), false)) { o.x = V[0] + d; o.y = V[1] + q; break; } });
ver(await mutar() === 'ok', 'muta'); await pag.evaluate(() => { __sb.select?.(null); });
for (let k = 1; k <= 6; k++) { await sim(29); if (parte('mutar')) await foto(`1-muta-${k}`); }
await sim(20); if (parte('mutar')) await foto('2-ruge'); ver((await st()).sp === a, 'es un gigante', JSON.stringify(await st()));
if (parte('mutar') || parte('aldea')) {
  const antes = await hay(), vio = {}; let ult = '';
  for (let k = 0; k < 230; k++) {
    await sim(4); const s = await st(); if (s === 'murió') break; const c = s.lab + (s.fase ?? ''); if (c !== ult && k % 2 === 0) { ult = c; console.log(k * 4, s.lab, s.fase ?? '', s.hp, s.aliento, JSON.stringify(await hay())); }
    const q = s.job === 'AtomBlast' ? s.fase : s.job === 'Savage' ? (/^(Le )/.test(s.lab) ? 'pega' : null) : s.job === 'Rampage' && /^(Rompe|Tira)/.test(s.lab) ? 'rompe' : null;
    if (q && q !== 'go' && (vio[q] ?? 0) < 2) { vio[q] = (vio[q] ?? 0) + 1; await sim(q === 'charge' ? 14 : q === 'blow' ? 6 : 9); await foto(`3-${q}-${vio[q]}`, 3, q === 'blow' ? 4 : 1, -1); if (q === 'blow') { await sim(26); await foto(`3-despues-${vio[q]}`, 3, 4, -1); } }
  }
  const d = await hay(); console.log(antes, d); if (parte('aldea')) { ver(d.gente < antes.gente, 'ataca a la gente', `${antes.gente} → ${d.gente}`); ver(d.casas < antes.casas, 'rompe casas', `${antes.casas} → ${d.casas}`); }
  await pag.evaluate(() => __sb.select?.(X)); await foto('4-ficha', 3);
}
if (parte('vida')) {
  const cuenta = {}, antes = await hay(), P = 90, eventos = await pag.evaluate(() => 0);
  for (let k = 0; k < dias * D / P; k++) { await sim(P); const s = await st(); if (s === 'murió') { console.log('murió', await pag.evaluate(() => JSON.stringify(W.get(X, 'Carcass')?.cause))); break; } cuenta[s.job] = (cuenta[s.job] ?? 0) + 1; if (k % 5 === 0) console.log((k * P / D).toFixed(2), JSON.stringify(s)); if (['AtomSun', 'MutantRest', 'Hunt', 'Sleep', 'GiantFeed'].includes(s.job) && !cuenta['f' + s.job]) { cuenta['f' + s.job] = 1; await foto(`5-${s.job}`); } }
  const s = await st(); console.log(cuenta, antes, await hay(), await pag.evaluate(() => JSON.stringify(Object.entries(__sb.grid.eth).filter(([k]) => /atomo|coloso|mutante/.test(k))))); ver(s !== 'murió' && s.h > 0.1 && s.sed > 0.1, 'vive y no pasa hambre ni sed', JSON.stringify(s)); ver(s.lugar, 'encontró un lugar para él solo');
}
if (parte('varios')) {
  const n = await pag.evaluate(() => { let n = 0; window.TODOS = [X]; for (const c of [...__sb.grid.critters].filter(c => c.k === 'lizard' && !c.gone && !c.young && c.preg == null).slice(0, 2)) if (__sb.mutate(c) === 'ok') { n++; TODOS.push(c.e); } for (const e of [...W.query('Species', 'Health')].filter(e => W.get(e, 'Species').id === 'gorilla').slice(0, 5)) if (__sb.mutate(e) === 'ok') { n++; TODOS.push(e); } return n; });
  await sim(1800); console.log(n + 1, 'mutantes', await pag.evaluate(() => TODOS.map(e => [W.get(e, 'Species')?.id, W.get(e, 'Sex')?.sex, Math.round(W.get(e, 'Health')?.hp ?? 0), W.get(e, 'Brain')?.label].join(' ')).join('\n')));
}
if (parte('muerto')) {                                                    // el mismo cuerpo según de qué murió y cuánto le comieron
  await pag.evaluate(() => { const g = __sb.grid, p = W.get(X, 'Position'); for (let b = -6; b <= 5; b++) for (let a = -9; a <= 9; a++) { const i = (Math.floor(p.y) + b) * g.w + Math.floor(p.x) + a; g.tree[i] = 0; g.treeCutUntil[i] = 0; } g.treeVersion++; W.get(X, 'Health').hp = 0; W.get(X, 'Health').cause = 'fuego'; W.get(X, 'Health').aflame = __sb.clock.tick + 260; });
  await sim(3); ver(await pag.evaluate(() => W.has(X, 'Carcass')), 'queda el cuerpo', await pag.evaluate(() => JSON.stringify(W.get(X, 'Carcass'))));
  await foto('8-ardiendo', 5, 0, -1); await sim(300); await foto('8-quemado', 5, 0, -1);
  for (const [n, cause, k] of [['viejo', 'vejez', 1], ['cazado', 'flecha', 1], ['comido', 'flecha', 0.5], ['huesos', 'flecha', 0.05], ['quemado-comido', 'fuego', 0.5]]) { await pag.evaluate(([cause, k]) => { const c = W.get(X, 'Carcass'); c.m0 ??= c.meat; c.cause = cause; c.meat = c.m0 * k; }, [cause, k]); await foto(`8-${n}`, 5, 0, -1); }
}
if (parte('caza')) {                                                      // gente con arco contra él, hasta que caiga
  await pag.evaluate(() => { const p = W.get(X, 'Position'), H = W.get(X, 'Health'); H.hp = Math.min(H.hp, H.max * 0.12); for (let i = 0; i < 16; i++) { const e = __sb.summon(Math.floor(p.x) + (i % 2 ? 7 : -7), Math.floor(p.y) - 2 + (i >> 2)); } for (const e of W.query('Person', 'Health')) { __sb.world.add(e, 'Bow', { arrows: 30 }); __sb.world.add(e, 'Soldier', {}); } });
  for (let k = 0; k < 120 && (await st()) !== 'murió'; k++) { await sim(20); if (k === 4) await foto('6-caza', 3); if (k % 10 === 0) console.log(JSON.stringify(await st()), await pag.evaluate(() => [...W.query('Person', 'Health')].slice(0, 4).map(e => W.get(e, 'Brain').label).join(' | '))); }
  ver((await st()) === 'murió', 'lo pueden matar'); await sim(20); await foto('7-cuerpo', 4, 0, -1); console.log(await pag.evaluate(() => JSON.stringify(W.get(X, 'Carcass'))?.slice(0, 200)));
}
if (parte('zombie')) { console.log(await pag.evaluate(() => { __sb.zombify?.(X); return !!__sb.zombify; })); for (let k = 0; k < 30 && !(await pag.evaluate(() => W.get(X, 'Brain')?.mad?.z)); k++) await sim(300); ver(await pag.evaluate(() => !!W.get(X, 'Brain')?.mad?.z), 'se vuelve zombie', JSON.stringify(await st())); await foto('8-zombie', 5); await sim(600); await foto('8-zombie-b', 4); console.log(JSON.stringify(await st())); }
if (parte('guardar')) { const ab = await pag.evaluate(() => { const l = s => { const { job, lab, fase, ...r } = s; return JSON.stringify(r); }, a = l(st()), ok = __sb.load(__sb.snapshot()); return [a, l(st()), ok]; }); ver(ab[0] === ab[1], 'guarda y abre igual', ab.join(' ')); await sim(200); console.log(JSON.stringify(await st())); }
if (parte('vuelve')) {
  await pag.evaluate(() => { __sb.select?.(X); }); ver(await pag.evaluate(() => __sb.mutate(X)) === 'mutante', 'el segundo toque no le hace nada'); ver(await pag.evaluate(() => __sb.antidote({ e: X })) === 'm', 'el Antídoto lo devuelve'); await sim(60); await foto('9-vuelve'); await sim(60);
  if (especie === 'gorilla') { const s = await st(); ver(s.sp === 'gorilla' && s.max < 400, 'es un gorila otra vez', JSON.stringify(s)); }
  else { const r = await pag.evaluate(() => { const c = __sb.grid.critters.filter(c => c.k === 'lizard' && c.mi && JSON.stringify([...c.mi]) === MI); if (c[0]) window.L = c[0]; return [c.length, W.has(X, 'Species'), c[0]?.s, c[0]?.vf, (c[0]?.age / c[0]?.agemax).toFixed(2)]; }); ver(r[0] === 1 && !r[1], 'es la misma lagartija de antes', JSON.stringify(r)); await sim(300); await foto('9-lagartija', 8, 0, 0); console.log(await pag.evaluate(() => [L.gone, L.s, L.home, L.x, L.y])); }
}
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 3000)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
