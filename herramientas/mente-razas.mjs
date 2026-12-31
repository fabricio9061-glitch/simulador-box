// Prueba que cada uno de una raza sea distinto: node herramientas/mente-razas.mjs [semilla] [días] [carpeta]    Con PARTE=raza (o dias) hace solo esa parte.
// raza: pone la misma fiera delante de un cobarde y de uno de carácter fuerte, con los suyos al lado, y cuenta qué hace cada uno (ai/own-way.js).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/mente-razas', parte = q => !process.env.PARTE || process.env.PARTE.split(',').includes(q);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [];
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
async function abrir() {
  const pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' });
  pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  await pag.evaluate(() => {
    const S = __sb, w = S.world, m = S.grid, W = m.w ?? m.W, H = m.h ?? m.H; S.clock.speed = 0; let at = null, bd = 1e9;
    for (let y = 9; y < H - 9; y++) for (let x = 9; x < W - 9; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (d >= bd) continue; let ok = true; for (let j = -4; j <= 4 && ok; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) { ok = false; break; } if (ok) { bd = d; at = [x, y]; } }
    window.A = { at, w, folk: r => [...w.query('Person', 'Health')].filter(e => (w.get(e, 'Person').race ?? null) === r && !w.has(e, 'Carcass')), job: e => w.get(e, 'Brain')?.job?.type ?? '-', name: e => w.get(e, 'Person')?.name };
  });
  return pag;
}
const foto = async (pag, n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, n + '.png') }); };

if (parte('raza')) {
  const dist = {};
  for (const [raza, fiera] of [['orc', 'bear'], ['elf', 'wolf'], ['alien', 'wolf'], ['dwarf', 'bear'], ['neander', 'bear']].filter(q => !process.env.RAZA || q[0] === process.env.RAZA)) {
    const pag = await abrir();
    const r = await pag.evaluate(async ([raza, fiera]) => {
      const S = __sb, { w, at } = A, { spawnAnimal } = await import('/src/entities/spawn.js'), rnd = Object.assign(() => Math.random(), { gauss: () => 0 });
      for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza);
      const F = A.folk(raza), nacen = F.map(e => w.get(e, 'Genes').mind.bold), out = {};
      S.simulate(300); for (let i = 0; i < 9 && (S.clock.hour < 9 || S.clock.hour > 15); i++) S.simulate(600);
      const uno = F[0];
      for (const [tipo, bold, nervous] of [['cobarde', 0.08, 0.8], ['normal', null, 0.5], ['fuerte', 0.95, 0.2]]) {
        const N = {}; let largo = 0;
        for (let v = 0; v < 3; v++) {
          F.forEach((e, i) => { const p = w.get(e, 'Position'), h = w.get(e, 'Health'), n = w.get(e, 'Needs'), M = w.get(e, 'Genes').mind, b = w.get(e, 'Brain'); if (!p) return; p.x = at[0] + (i % 3) * 1.2 + 0.5; p.y = at[1] + (i / 3 | 0) * 1.2 + 0.5; h.hp = h.max; Object.assign(n, { hunger: 0.9, thirst: 0.9, energy: 0.9 }); b.asleep = false; b.inside = null; b.job = null; b.nextThink = 0; b.fears = {}; b.cooldown = {}; w.get(e, 'Mover').path = []; if (M) { M.bold = e === uno ? bold ?? (raza === 'orc' ? 0.7 : 0.5) : raza === 'orc' ? 0.75 : 0.5; M.nervous = e === uno ? nervous : 0.5; } });
          const p = w.get(uno, 'Position'), x = spawnAnimal(w, rnd, fiera, Math.floor(p.x) - 3, Math.floor(p.y)); w.get(x, 'Needs').hunger = 0.05;
          for (let t = 0; t < 40; t++) { S.simulate(3); if (!w.has(uno, 'Health') || !w.has(x, 'Health') || w.has(x, 'Carcass')) break; const h = w.get(uno, 'Health'); h.hp = Math.max(h.hp, h.max * 0.9); w.get(x, 'Brain').job = { type: 'Hunt', target: uno, ...(w.get(x, 'Brain').job?.type === 'Hunt' ? w.get(x, 'Brain').job : {}) }; const j = A.job(uno); N[j] = (N[j] ?? 0) + 1; largo++; }
          if (w.has(x, 'Health')) w.destroy?.(x) ?? w.remove(x, 'Position');
        }
        out[tipo] = N;
      }
      return { nacen, out };
    }, [raza, fiera]);
    dist[raza] = r; console.log(raza, 'coraje al llegar', r.nacen.join(' '), '\n  ', JSON.stringify(r.out)); await pag.close();
  }
}
if (parte('foto')) {                                                        // una osa contra seis orcos: el más cobarde corre y los demás la esperan
  const pag = await abrir();
  const e = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, { spawnAnimal } = await import('/src/entities/spawn.js'), rnd = Object.assign(() => 0.5, { gauss: () => 0 }); for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'orc'); for (let i = 0; i < 9; i++) S.simulate(100);
    const F = A.folk('orc'); F.forEach((e, i) => { const M = w.get(e, 'Genes').mind, p = w.get(e, 'Position'), b = w.get(e, 'Brain'); M.bold = i ? 0.8 : 0.08; M.nervous = i ? 0.4 : 0.8; p.x = at[0] + i % 3 + 0.5; p.y = at[1] + (i / 3 | 0) + 0.5; w.get(e, 'Mover').path = []; b.job = null; b.nextThink = 0; });
    const x = spawnAnimal(w, rnd, 'bear', at[0] - 3, at[1]); w.get(x, 'Needs').hunger = 0.05; for (let i = 0; i < 24; i++) { w.get(x, 'Brain').job = { type: 'Hunt', target: F[0] }; S.simulate(1); } S.select(F[0]); return { ...w.get(F[0], 'Position'), hacen: F.map(A.job), n: A.name(F[0]) };
  });
  console.log(JSON.stringify(e)); ver(e.hacen[0] === 'Flee', 'el orco cobarde corre con cinco al lado', e.hacen.join(' ')); await foto(pag, 'orco', e.x, e.y, 5); await pag.locator('button:has-text("Carácter")').first().click().catch(() => {}); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(salida, 'orco-ficha.png') }); await pag.close();
}
if (parte('enano')) {
  const pag = await abrir();
  const r = await pag.evaluate(async () => {
    const S = __sb, { w, at } = A, { spawnAnimal } = await import('/src/entities/spawn.js'), O = await import(performance.getEntriesByType('resource').map(q => q.name).find(n => /own-way/.test(n))), rnd = Object.assign(() => Math.random(), { gauss: () => 0 });
    for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'dwarf'); for (let k = 0; k < 12; k++) S.simulate(300);
    const F = A.folk('dwarf'), v = S.village.race ? S.village : S.village.rivals.find(q => q?.race === 'dwarf'); F.forEach((e, i) => { const M = w.get(e, 'Genes').mind; M.social = i < 3 ? 0.9 : 0.15; M.nervous = i < 3 ? 0.2 : 0.8; });
    const x = spawnAnimal(w, rnd, 'bear', Math.floor(v.center[0]) + 25, Math.floor(v.center[1])), t = S.clock.tick; w.get(x, 'Brain').job = null;
    v.grudges = [{ foe: x, beast: 'el oso', hurt: [A.name(F[4])], e: F[4], kin: [], at: t, day: 1 }]; const L = [];
    for (let d = 1; d <= 8; d++) L.push(F.map(e => O.sore(w, e, v.grudges[0], t + d * 3600) ? 1 : 0).join('')); for (let k = 0; k < 10; k++) S.simulate(300);
    return { L, paid: v.grudges[0].paid ?? 0, agravios: v.grudges.map(g => [g.beast, g.at - t, g.paid ?? 0]), t: S.clock.tick - t, sigue: F.map(e => O.owedBy(w, e, v.grudges[0])), owed: F.map(e => w.get(e, 'Brain')?.owed ?? 0), dejan: F.map(e => Object.keys(w.get(e, 'Brain')?.hum?.let ?? {}).length) };
  });
  const e = await pag.evaluate(() => { const e = A.folk('dwarf')[0]; __sb.select(e); return A.w.get(e, 'Position'); }); await foto(pag, 'enano', e.x, e.y); await pag.locator('text=Cómo es').first().click().catch(() => {}); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(salida, 'enano-ficha.png') });
  console.log('enano', JSON.stringify(r)); ver(r.dejan.slice(0, 3).some(n => n) || r.paid > 0, 'los que perdonan fácil lo dejan ir'); ver(!r.dejan[4], 'el herido rencoroso no'); await pag.close();
}
if (parte('dias')) {
  const pag = await abrir();
  await pag.evaluate(() => { const S = __sb, { at } = A; let k = 0; for (const r of ['orc', 'elf', 'dwarf', 'alien', 'neander']) { const a = k++ / 5 * 6.283, m = S.grid; let x = at[0] + Math.round(Math.cos(a) * 34), y = at[1] + Math.round(Math.sin(a) * 26); for (let t = 0; t < 40 && !(m.inside(x, y) && m.passable(x, y)); t++) { x += Math.sign(at[0] - x); y += Math.sign(at[1] - y); } for (let i = 0; i < 6; i++) S.summon(x + i % 3, y + (i / 3 | 0), r); } });
  const t0 = await pag.evaluate(() => Object.fromEntries(['orc', 'elf', 'dwarf', 'alien', 'neander'].map(r => [r, A.folk(r).length]))); console.log('llegan', JSON.stringify(t0));
  const N = {};
  for (let f = dias * 3600; f > 0; f -= 60) { await pag.evaluate(() => __sb.simulate(60)); const q = await pag.evaluate(() => ['orc', 'elf', 'dwarf', 'alien', 'neander'].flatMap(r => A.folk(r).map(e => r + ':' + A.job(e)))); for (const k of q) N[k] = (N[k] ?? 0) + 1; }
  for (const r of Object.keys(t0)) console.log(r, Object.entries(N).filter(([k]) => k.startsWith(r + ':')).sort((a, b) => b[1] - a[1]).map(([k, n]) => k.split(':')[1] + ' ' + n).join(', '));
  console.log('quedan', JSON.stringify(await pag.evaluate(() => Object.fromEntries(['orc', 'elf', 'dwarf', 'alien', 'neander'].map(r => [r, A.folk(r).length])))), JSON.stringify(await pag.evaluate(() => __sb.map.eth?.seAgarran ?? 0)));
  await pag.close();
}
await nav.close(); srv.close(); console.log(malo.length ? 'ERRORES ' + malo.slice(0, 5).join('\n') : 'sin errores'); process.exit(malo.length ? 1 : 0);
