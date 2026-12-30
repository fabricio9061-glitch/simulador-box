// El Mutágeno en los que no pueden mutar: node herramientas/mutageno-enferma.mjs [semilla] [carpeta de las capturas]
// PARTE=fotos: una tira por especie (sano, cuatro momentos del ataque, débil, salvado con su marca). QUE=cow,owl: solo esos.
// PARTE=todos: enferma a uno de cada especie de la isla y mira que caiga, que se retuerza y que se le pase (no al que puede estar todo el tiempo metido en su cueva). PARTE=fuerza: muchas vacas bien comidas, gente y conejos flacos: el fuerte se salva siempre.
// PARTE=curso: el Antídoto, la bendición, los que sí mutan, guardar y cargar. Sin PARTE hace todas.
// PARTE=botones (solo si se la pide): toca los botones de verdad en el mundo y en una pelea, y guarda las capturas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/mutageno-enferma', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
setTimeout(() => { console.log('tardó demasiado'); process.exit(1); }, 900000).unref();
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: process.env.PARTE === 'botones' ? { width: 1200, height: 760 } : { width: 1500, height: 260 }, deviceScaleFactor: process.env.PARTE === 'botones' ? 2 : 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: +(process.env.ESPERA ?? 60) * 1000 }).catch(e => { console.log('no arrancó:', malo.slice(0, 5).join('\n') || e.message); process.exit(1); });
const parte = p => !process.env.PARTE || process.env.PARTE === p, que = process.env.QUE?.split(',');
await pag.evaluate(async () => {
  const S = __sb, g = S.grid; S.clock.speed = 0; for (let i = 0; i < 4000 && Math.abs(S.clock.hour - 11) > 0.1; i++) S.simulate(1);
  const z = await import('/src/world/zombie.js'), sp = await import('/src/entities/spawn.js'), cr = await import('/src/world/critters.js'), { B } = await import('/src/world/biomes.js'), { SPECIES } = await import('/src/data/species.js'), liso = new Set([B.meadow, B.savanna]);
  let best = null, bs = 1e9;
  for (let y = 6; y < g.h - 6; y += 2) for (let x = 4; x < g.w - 26; x += 2) { let bad = 0; for (let b = -3; b < 3; b++) for (let a = 0; a < 22; a++) { const i = (y + b) * g.w + x + a; bad += !g.passable(x + a, y + b) || g.lakeWet?.[i] || g.built[i] || !liso.has(g.map.bio[i]) ? 20 : g.tree[i] || g.bush?.[i] ? 3 : 0; } if (bad < bs) { bs = bad; best = [x, y]; } }
  for (let y = best[1] - 4; y < best[1] + 6; y++) for (let x = best[0] - 2; x < best[0] + 34; x++) if (g.inside(x, y)) { const i = y * g.w + x; g.tree[i] = 0; if (g.bush) g.bush[i] = 0; }   // despejado, para que se vea
  const rng = Object.assign(() => Math.random(), { gauss: () => 0 }), w = S.world;
  const Q = window.Q = { best, rng, z, all: [],
    clear() { for (const o of Q.all) if (typeof o === 'number') { if (w.has(o, 'Position')) w.destroy(o); } else o.gone = true; Q.all = []; const cerca = p => p && p.x > best[0] - 3 && p.x < best[0] + 32 && Math.abs(p.y - best[1]) < 6; for (const e of [...w.query('Species', 'Position')]) if (cerca(w.get(e, 'Position'))) w.destroy(e); for (const c of [...g.critters]) if (cerca(c)) c.gone = true; for (const c of [...(g.bugs ?? [])]) if (cerca(c)) c.gone = true; S.simulate(1); },
    make(k, x, y) { if (['human', 'alien', 'orc', 'dwarf', 'elf'].includes(k)) { const n0 = new Set(w.query('Person')); S.summon(Math.floor(x), Math.floor(y), k === 'human' ? undefined : k); const e = [...w.query('Person')].find(e => !n0.has(e)); const p = w.get(e, 'Position'); p.x = p.rx = x; p.y = p.ry = y; Q.all.push(e); return e; }
      const antes = new Set(g.critters), e = SPECIES[k] ? sp.spawnAnimal(w, rng, k, x, y, { ageFrac: 0.4 }) : null;
      if (e != null) { Q.all.push(e); return e; } ['duck', 'frog'].includes(k) ? cr.releaseCritters(g, k, Math.floor(x), Math.floor(y), rng) : k === 'pfish' ? cr.releaseFish(g, Math.floor(x), Math.floor(y), rng) : cr.releaseHunter(g, k, Math.floor(x), Math.floor(y), rng, w); const c = [...g.critters].find(c => !antes.has(c) && c.k === k); if (!c) return null; for (const o of [...g.critters]) if (!antes.has(o) && o !== c) o.gone = true; c.nb = c.deep = c.lab = c.sit = null; c.swim = false; c.x = x; c.y = y; c.z = 0; c.young = false; c.sz = 1; Q.all.push(c); return c; } };
});
await pag.addStyleTag({ content: process.env.PARTE === 'botones' ? 'x{}' : 'body>*:not(.stage){visibility:hidden} .stage *:not(canvas){visibility:hidden!important}' });
await pag.evaluate(async () => { window.M = await import('/src/world/mutagen-sick.js'); window.BR = x => typeof x === 'number' ? __sb.world.get(x, 'Brain') : x; window.OB = x => typeof x === 'number' ? { e: x } : (__sb.grid.bugs ?? []).includes(x) ? { b: x } : { c: x }; window.VIVO = x => typeof x === 'number' ? __sb.world.has(x, 'Brain') && !__sb.world.has(x, 'Carcass') : !x.gone; });
const mal = [], ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) mal.push(`${que} ${dato}`); };
const TODOS = ['human', 'alien', 'orc', 'dwarf', 'elf', 'wolf', 'bear', 'lion', 'elephant', 'cow', 'sheep', 'goat', 'pig', 'deer', 'moose', 'boar', 'fox', 'dog', 'cat', 'rabbit', 'mouse', 'chicken', 'meerkat', 'ratel', 'aardvark', 'otter', 'snake', 'cobra', 'boa', 'viper', 'jaguar', 'polar', 'caiman', 'anteater', 'monkey', 'crab', 'scorpion', 'tortoise', 'turtle', 'hedgehog', 'chameleon', 'mole', 'frog', 'duck', 'owl', 'eagle', 'vulture', 'heron', 'parrot', 'toucan', 'swallow', 'bat', 'seal', 'penguin', 'sloth', 'dragon', 'octopus', 'seaotter', 'pfish'];
// sano, cuatro momentos del ataque, débil de pie, y salvado con su marca
if (parte('fotos')) for (const k of que ?? TODOS) {
  const ok = await pag.evaluate(async k => {
    const S = __sb, w = S.world, g = S.grid, [x0, y0] = Q.best; Q.clear(); const T = S.clock.tick, big = k === 'dragon' ? 4.2 : k === 'elephant' ? 3.2 : 2.9;
    for (const [i, u] of ['sano', 6, 16, 27, 45, 'debil', 'marca'].entries()) {
      const x = x0 + 1.2 + i * big, o = Q.make(k, x, y0); if (o == null) return 'no salió'; const b = BR(o); for (const q of ['canoe', 'job', 'perched']) if (typeof o === 'number') b[q] = null; o.nb = null;
      if (typeof o === 'number') { const P = w.get(o, 'Position'); P.face = 1; P.dir = 'side'; P.x = P.rx = x; P.y = P.ry = y0; w.get(o, 'Mover').path.length = 0; } else { o.x = x; o.y = y0; o.rx = null; o.face = 1; }
      if (u === 'sano') continue; if (u === 'marca') { b.stain = 1; continue; }
      const r = M.poison(w, g, OB(o), T); if (r !== 'enferma') return 'no enferma: ' + r; b.tox.sev = 0.7; b.tox.from = T - (u === 'debil' ? 200 : u); b.tox.fit = u === 'debil' ? T - 100 : T + 60; if (typeof o === 'number' && u !== 'debil') b.job = { type: 'Writhe' };
    }
    const s = document.querySelector('.stage'), c = S.cam, z = k === 'dragon' || k === 'elephant' ? 7.5 : 11; c.z = z; c.x = s.clientWidth / 2 - (x0 + 1.7 + 3 * big) * 6 * z; c.y = s.clientHeight / 2 - (y0 - 0.3) * 6 * z; return true;
  }, k);
  if (ok !== true) { ver(false, k, ok); continue; }
  await pag.waitForTimeout(1200); await pag.screenshot({ path: `${salida}/${k}.png` }); console.log('foto', k);
}
// uno de cada especie que haya en la isla, con el juego andando
if (parte('todos')) {
  const r = await pag.evaluate(que => {
    const S = __sb, w = S.world, g = S.grid, T0 = S.clock.tick, uno = window.UNO = new Map(), out = {}; Q.clear();
    const put = (k, x) => { if (!['gorilla', 'lizard'].includes(k) && !uno.has(k) && (!que || que.includes(k))) uno.set(k, x); };
    for (const e of w.query('Species', 'Brain', 'Position')) if (!w.has(e, 'Carcass') && !w.has(e, 'Critter') && w.get(e, 'Age')?.ticks > 30 * 3600) put(w.get(e, 'Species').id, e);
    for (const c of [...g.critters]) if (!c.gone && !c.young && !c.away) put(c.k, c); for (const b of [...(g.bugs ?? [])]) if (!b.gone) put(b.k, b);
    for (const [k, x] of uno) { const r = S.mutate(typeof x === 'number' ? x : x); out[k] = { r, fit: 0 }; Object.defineProperty(out[k], 'H', { value: typeof x === 'number' ? w.get(x, 'Health') : x._H ?? x }); if (r === 'nada') out[k].z = x.s; }
    window.OUT = out; window.PASO = n => { for (let i = 0; i < n; i++) { S.simulate(10); for (const [k, x] of uno) { const o = out[k]; if (o.r !== 'enferma' || o.fin) continue; if (!VIVO(x)) { o.fin = 'murió a los ' + ((S.clock.tick - T0) / 3600).toFixed(1) + ' (' + (o.c = o.H.cause ?? x.why ?? '?') + ')'; continue; } const b = BR(x); if (b.tox) { if (b.tox.won == null) o.l = M.lethalNow(w, x); if (M.fitting(b, S.clock.tick)) { o.fit++; if (typeof x === 'number' && b.job?.type !== 'Writhe') o.raro = b.job?.type; } } else o.fin = b.stain ? 'se salvó' : 'sin marca'; } } };
    return Object.fromEntries(Object.entries(out).map(([k, o]) => [k, o.r + (o.z ? '/' + o.z : '')]));
  }, que); console.log(JSON.stringify(r));
  for (let i = 0; i < 32; i++) await pag.evaluate(() => PASO(30));          // 2,7 días
  const o = await pag.evaluate(() => { for (const [k, x] of UNO) if (!OUT[k].fin && OUT[k].r === 'enferma') { OUT[k].tox = BR(x).tox; if (OUT[k].tox?.won) OUT[k].fin = 'se salvó (reponiéndose)'; } return OUT; });
  for (const [k, q] of Object.entries(o)) if (q.r === 'enferma') ver((q.fit > 0 || ['clam', 'coral', 'urchin', 'scorpion', 'hedgehog', 'mole', 'maggot', 'isoca', 'worm', 'octopus', 'crab', 'bee'].includes(k) || q.fin?.startsWith('murió')) && q.fin && q.fin !== 'sin marca' && !(q.l === 0 && q.c === 'mutágeno'), k.padEnd(10), `ataque ${q.fit * 10} ticks, riesgo ${q.l?.toFixed(2)}, ${q.fin ?? 'sigue ' + JSON.stringify(q.tox)}${q.raro ? ', en el ataque hacía ' + q.raro : ''}`);
}
// muchos a la vez: al fuerte no lo mata nunca; al débil, a veces
if (parte('fuerza')) {
  await pag.evaluate(() => { const S = __sb, w = S.world, [bx, by] = Q.best; Q.clear(); window.XS = []; const put = (k, n, flaco, y) => { for (let i = 0; i < n; i++) { const x = Q.make(k, bx + 1 + i * 1.7, by + y); if (x == null) continue; const H = w.get(x, 'Health'); w.get(x, 'Needs').hunger = flaco ? 0.15 : 0.95; if (flaco) H.hp = H.max * 0.55; S.mutate(x); XS.push({ k, x, H, l: M.lethalNow(w, x) }); } }; put('cow', 12, false, -2); put('human', 12, true, 0); put('rabbit', 14, true, 2); });
  for (let i = 0; i < 32; i++) await pag.evaluate(() => { for (let t = 0; t < 30; t++) { __sb.simulate(10); for (const o of XS) if (VIVO(o.x) && BR(o.x).tox?.won == null && BR(o.x).tox) o.l = M.lethalNow(__sb.world, o.x); } });
  const r = await pag.evaluate(() => { const R = {}; for (const { k, x, H, l } of XS) { const o = R[k] ??= { n: 0, salvados: 0, veneno: 0, fuertesMuertos: 0, otros: [], riesgo: 0 }; o.n++; o.riesgo += l; if (VIVO(x)) (BR(x).stain || BR(x).tox?.won) && o.salvados++; else if (H.cause === 'mutágeno') { o.veneno++; if (!l) o.fuertesMuertos++; } else o.otros.push(H.cause); } for (const o of Object.values(R)) o.riesgo = +(o.riesgo / o.n).toFixed(2); return R; });
  for (const [k, o] of Object.entries(r)) ver(!o.fuertesMuertos && (k === 'cow' ? !o.veneno && o.salvados : o.veneno > 0), k, JSON.stringify(o));
}
// el Antídoto, la bendición, los que sí mutan, y guardar y cargar
if (parte('curso')) {
  const r = await pag.evaluate(async () => {
    const S = __sb, w = S.world, g = S.grid, [bx, by] = Q.best, out = [], ok = (b, q, d = '') => out.push([!!b, q, d]), tk = () => S.clock.tick, hp = x => typeof x === 'number' ? w.get(x, 'Health').hp / w.get(x, 'Health').max : x.vh; Q.clear();
    // el Antídoto
    for (const k of ['cow', 'alien', 'owl', 'tortoise']) { const x = Q.make(k, bx + 6, by), o = OB(x); const r1 = S.mutate(x), r2 = S.mutate(x); S.simulate(60); const f = M.fitting(BR(x), tk()); const z = S.antidote(o), b = BR(x); S.simulate(30); ok(r1 === 'enferma' && r2 === 'enfermo' && f && z === 't' && !b.tox && !b.stain && !w.has(x, 'Sick') && b.job?.type !== 'Writhe', `Antídoto: ${k}`, `${r1} ${r2} ataque ${f} cura ${z}`); if (k === 'cow') { b.stain = 1; ok(S.antidote(o) !== 't', 'el Antídoto no cura a un sano con marca', S.antidote(o)); } }
    // un chico de la gente, y la bendición, que no cura
    const p = Q.make('alien', bx + 9, by); S.mutate(p); S.bless({ e: p }, 1); S.simulate(20); ok(BR(p).tox, 'la bendición no lo cura');
    // los que sí mutan
    const gor = [...w.query('Species')].find(e => w.get(e, 'Species').id === 'gorilla'), liz = g.critters.find(c => c.k === 'lizard' && !c.gone && !c.young && c.preg == null);
    if (gor != null) { const r = S.mutate(gor); ok(!BR(gor).tox && r !== 'enferma', 'el gorila muta, no se enferma', r); S.antidote({ e: gor }); } if (liz) { const e = liz.e, r = S.mutate(liz); ok(!liz.tox && r === 'ok', 'la lagartija muta, no se enferma', r); }
    // guardar y cargar
    const v = Q.make('sheep', bx + 12, by), c = Q.make('tortoise', bx + 14, by); S.mutate(v); S.mutate(c); S.simulate(60); const n0 = g.tox?.n, a = JSON.stringify([BR(v).tox?.end, c.tox?.end]), uid = c.uid; BR(p).stain = 1; let j; try { j = S.snapshot(); if (typeof j !== 'string') j = JSON.stringify(j); S.load(typeof S.snapshot() === 'string' ? j : JSON.parse(j)); } catch (e) { ok(false, 'guardar y cargar', String(e.stack ?? e)); return out; }
    const w2 = __sb.world, g2 = __sb.grid, ends = [...w2.query('Brain')].map(e => w2.get(e, 'Brain').tox?.end).concat(g2.critters.map(c => c.tox?.end)).filter(Boolean), [e1, e2] = JSON.parse(a); __sb.clock.speed = 0; __sb.simulate(600);
    ok(ends.includes(e1) && ends.includes(e2) && g2.tox && [...w2.query('Brain')].some(e => w2.get(e, 'Brain').stain), 'guardar y cargar conserva la enfermedad y la marca', `${n0} enfermos, ${ends.length} al cargar`);
    return out;
  }); for (const [b, q, d] of r) ver(b, q, d);
}
if (process.env.PARTE === 'botones') {
  const centrar = z => pag.evaluate(z => { const S = __sb, o = window.W1, f = o?.kind ? o : null, x = f ? f.c ?? f.e : o, p = typeof x === 'number' ? S.world.get(x, 'Position') : x, s = document.querySelector('.stage'), c = S.cam; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y - 0.4) * 6 * z; S.draw(); }, z);
  const tocar = async id => { if (!await pag.evaluate(id => !!document.querySelector(`.tile[data-t="${id}"]`), id)) await pag.evaluate(() => document.querySelector('.dk[data-c="god"]').click()); await pag.waitForTimeout(200); await pag.evaluate(id => { const t = document.querySelector(`.tile[data-t="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id); await centrar(8); const b = await pag.locator('.stage').boundingBox(); const m = await pag.evaluate(() => { const S = __sb, o = window.W1, q = o?.kind ? o.c ?? o.e : o, s = document.querySelector('.stage'), X = s.clientWidth / 2, Y = s.clientHeight / 2, es = t => t != null && (t === q || t.o === q || t.e === q || typeof q !== 'number' && (t.e ?? t.o?.e) === q.e); for (let r = 0; r <= 60; r += 5) for (let a = 0; a < 6.28; a += 0.5) { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (es(S.pick(X + x, Y + y, false))) return [x, y]; } return [0, 0]; }); await pag.mouse.click(b.x + b.width / 2 + m[0], b.y + b.height / 2 + m[1]); await pag.waitForTimeout(250); return pag.evaluate(() => document.getElementById('toast').textContent ?? ''); };
  const foto = async (n, z = 10) => { await centrar(z); await pag.waitForTimeout(300); await pag.screenshot({ path: `${salida}/b-${n}.png` }); };
  await pag.evaluate(() => { const [x, y] = Q.best; Q.clear(); window.V = ['cow', 'alien', 'lion', 'wolf', 'pig'].map((k, i) => Q.make(k, x + 5 + (i % 3) * 3, y - 1 + Math.floor(i / 3) * 2)); });
  for (const i of [0, 2, 3, 4, 1]) { await pag.evaluate(i => { window.W1 = V[i]; }, i); console.log(await tocar('mutagen')); }
  await pag.evaluate(() => __sb.simulate(24)); await foto('retuerce', 9); console.log(await tocar('mutagen'));
  await pag.keyboard.press('Escape'); await pag.evaluate(() => { __sb.simulate(130); __sb.select(V[1]); }); await foto('ficha-persona', 8); console.log(await pag.evaluate(() => [...document.querySelectorAll('.card, #card, .side')].map(e => e.innerText).join('\n').slice(0, 1800)));
  console.log(await tocar('antidote')); ver(await pag.evaluate(() => !BR(V[1]).tox), 'el botón del Antídoto cura');
  for (const [i, sides] of [[['lion', 2], ['man', 3]], [['rabbit', 2], ['owl', 2]]].entries()) {
    await pag.evaluate(s => { window.antes = __sb.grid; __sb.fight({ sides: [[s[0]], [s[1]]], place: 'meadow', mode: 'end' }); }, sides); await pag.waitForFunction(() => __sb.playing && __sb.grid !== antes && __sb.grid.arena, null, { timeout: 60000 });
    await pag.evaluate(() => { __sb.clock.speed = 0; window.W1 = __sb.grid.arena.list[0]; window.W0 = W1; }); console.log(await tocar('mutagen')); await pag.evaluate(() => __sb.simulate(25)); await foto('pelea' + i, 9); const t = await pag.evaluate(() => !!W1.tox); await pag.evaluate(() => { window.W1 = __sb.grid.arena.list.at(-1); }); console.log(await tocar('mutagen')); const u = await pag.evaluate(() => !!W1.tox); console.log(await tocar('antidote')); ver(t && u && await pag.evaluate(() => !W1.tox), 'en la pelea enferma y el Antídoto cura');
    ver(true, 'sigue la pelea', await pag.evaluate(() => { for (let i = 0; i < 400 && !__sb.grid.arena.over; i++) __sb.simulate(10); return JSON.stringify(__sb.grid.arena.list.map(f => [f.kind, f.dead ? 'murió' : 'vive', !!f.tox, !!(f.c ?? __sb.world.get(f.e, 'Brain'))?.stain])); }));
  }
}
console.log(malo.length || mal.length ? `\nERRORES\n${[...malo, ...mal].slice(0, 20).join('\n')}` : '\ntodo bien'); await nav.close(); srv.close(); process.exit(malo.length || mal.length ? 1 : 0);
