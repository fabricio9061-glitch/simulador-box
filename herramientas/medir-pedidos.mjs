// Mide los pedidos a los pueblos (world/plea.js): quién dice que sí, por qué, y si se nota en lo que hacen y en el almacén.
//
//   node herramientas/medir-pedidos.mjs preparar 11 1.5 10,6 base.json        juega 1,5 días con grupos de 10 y 6 y guarda la partida
//   node herramientas/medir-pedidos.mjs preparar 11 3 10 base.json tranquilo   sin leones, lobos, osos ni jaguares: un pueblo que puede trabajar
//   node herramientas/medir-pedidos.mjs medir base.json comida 1.5 [fotos]    la abre, pide eso a todos y juega 1,5 días; «nada» para comparar sin pedir
//   node herramientas/medir-pedidos.mjs medir base.json todo 4                pide una cosa distinta por día, guardando y abriendo en el medio
//
// Con «fotos» (una carpeta) toca los botones de verdad y saca capturas de la ficha en la compu y en el celular.
import http from 'node:http';
import path from 'node:path';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [modo, ...A] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const servidor = http.createServer(async (req, res) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const nav = await chromium.launch(), errores = [];
const abrir = async (semilla, celular) => {
  const p = await nav.newPage(celular ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: A[3] || A[4] ? 2 : 1 });
  p.on('pageerror', e => errores.push(e.stack ?? String(e))); await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla);
  await p.goto(`http://127.0.0.1:${servidor.address().port}/?jugar&sprites=2d`, { waitUntil: 'commit', timeout: 120000 }); p.setDefaultTimeout(120000); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  await p.evaluate(dibuja => { __sb.clock.speed = 0; if (!dibuja) window.requestAnimationFrame = () => 0; }, !!(modo === 'medir' && A[3])); return p;   // sin capturas no hace falta dibujar: tarda mucho menos
};
const pasar = async (p, dias) => { for (let n = Math.round(dias * 3600); n > 0; n -= 300) await p.evaluate(k => {                    // cada 30 pasos anota en qué anda cada adulto: así se ve si el pedido cambió el trabajo
  const { world: w } = __sb, C = (window.__trabajo ??= {});
  for (; k > 0; k -= 30) { __sb.simulate(Math.min(k, 30)); for (const e of w.query('Person', 'Brain', 'Home')) { const j = w.get(e, 'Brain').job?.type ?? 'nada', v = w.get(e, 'Home').village ?? 0; (C[v] ??= {})[j] = (C[v][j] ?? 0) + 1; } }
}, Math.min(n, 300)); };
const trabajo = p => p.evaluate(() => Object.fromEntries(Object.entries(window.__trabajo ?? {}).map(([v, C]) => { const n = Object.values(C).reduce((a, b) => a + b, 0); return [v, Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, x]) => `${k} ${(x / n * 100).toFixed(1)}%`).join(', ')]; })));
const mirar = p => p.evaluate(() => {
  const { world: w, village: r, clock } = __sb, out = [];
  for (const v of r ? [r, ...(r.rivals ?? [])] : []) {
    const inv = v.storage != null ? w.get(v.storage, 'Inventory')?.items ?? {} : {}, gente = [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0));
    const comida = ['berries', 'wheat', 'bread', 'meat', 'fish', 'milk', 'egg', 'honey', 'apple', 'orange', 'cherry', 'banana', 'date', 'coconut', 'olive'].reduce((a, k) => a + (inv[k] ?? 0), 0);
    out.push({ pueblo: v.faction?.name, dia: +(clock.tick / 3600).toFixed(2), gente: gente.length, casas: v.huts?.length ?? 0, comida, madera: inv.wood ?? 0, piedra: inv.stone ?? 0, campo: __sb.grid.farmList.filter(i => (__sb.grid.maker[i] || 1) - 1 === (v.id ?? 0)).length,
      sembrado: __sb.grid.farmList.filter(i => (__sb.grid.maker[i] || 1) - 1 === (v.id ?? 0) && __sb.grid.farm[i] >= 3).length, hambre: +(gente.reduce((a, e) => a + w.get(e, 'Needs').hunger, 0) / Math.max(1, gente.length)).toFixed(2),
      pedido: v.plea && { que: v.plea.what, hacia_falta: v.plea.need, quienes: Object.entries(v.plea.who).map(([e, q]) => `${w.get(+e, 'Person')?.name}: ${q.out ?? (q.yes == null ? 'lo piensa' : q.yes ? 'SÍ' : 'NO')}${q.why ? `, ${q.why}` : ''}${q.yes ? ` (${q.did}${v.plea.over ? q.kept ? ' cumplió' : ' no cumplió' : ''})` : ''}${q.end ? ` · ${q.end}` : ''}`) }, diario: (v.log ?? []).filter(l => /pediste|Cumpli|Nadie llegó/.test(l.text)).map(l => l.text) });
  }
  return out;
});
if (modo === 'preparar') {
  const [semilla, dias, grupos, sal, calma] = A, p = await abrir(semilla);
  await p.evaluate(gs => {
    const S = __sb, g = S.grid, W = g.w, c = [], out = [];
    for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 150) c.push([n, x, y]); }
    c.sort((a, b) => b[0] - a[0]);
    for (const min of [50, 42, 36, 30]) for (const [, x, y] of c) if (out.length < gs.length && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]);
    out.forEach(([x, y], k) => { for (let i = 0; i < gs[k]; i++) S.summon(x + i % 3, y + (i / 3 | 0)); });
  }, grupos.split(',').map(Number));
  if (calma) await p.evaluate(() => { __sb.simulate(10); const S = __sb, w = S.world, F = new Set(['lion', 'wolf', 'bear', 'gorilla', 'elephant', 'boar']); for (const e of [...w.query('Species')]) if (F.has(w.get(e, 'Species').id)) w.destroy(e); S.grid.critters = S.grid.critters.filter(c => !['jaguar', 'caiman'].includes(c.k)); });
  await pasar(p, +dias); await writeFile(sal, JSON.stringify({ semilla, partida: await p.evaluate(() => __sb.snapshot()) })); console.log(JSON.stringify(await mirar(p)));
} else {
  const [base, que, dias, fotos] = A, { semilla, partida } = JSON.parse(await readFile(base, 'utf8')), p = await abrir(semilla), TODO = ['comida', 'lena', 'casa', 'siembra', 'piedra'];
  const cargar = (q, s) => q.evaluate(t => { __sb.load(t); __sb.clock.speed = 0; }, s), pedir = async (q, k) => q.evaluate(async k => {
    const url = Object.values(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports).find(u => /world\/plea\.js/.test(u)) ?? 'src/world/plea.js', M = await import(new URL(url, location.href)), S = __sb;
    return [S.village, ...(S.village.rivals ?? [])].filter(v => v.center).map(v => M.askTown(S.world, S.grid, v, k, S.clock.tick));
  }, k);
  await cargar(p, partida); console.log('antes', que, JSON.stringify(await mirar(p)));
  if (fotos) {
    await mkdir(fotos, { recursive: true });
    for (const cel of [false, true]) {
      const q = cel ? await abrir(semilla, true) : p; if (cel) await cargar(q, partida);
      await q.evaluate(() => { __sb.select(null, { k: 'town', id: __sb.village.id ?? 0 }); }); await q.waitForTimeout(900); await q.screenshot({ path: path.join(fotos, `pueblo-${cel ? 'cel' : 'pc'}.png`) });
      await q.evaluate(() => { __sb.select(null, { k: 'asks', id: __sb.village.id ?? 0 }); }); await q.waitForTimeout(900); await q.screenshot({ path: path.join(fotos, `sin-pedir-${cel ? 'cel' : 'pc'}.png`) });
      await q.locator(`[data-ask="${que}"]`).first()[cel ? 'tap' : 'click'](); await q.evaluate(() => __sb.simulate(300)); await q.waitForTimeout(900); await q.screenshot({ path: path.join(fotos, `pensando-${cel ? 'cel' : 'pc'}.png`) });
      await q.evaluate(() => __sb.simulate(400)); await q.waitForTimeout(900); await q.screenshot({ path: path.join(fotos, `contestaron-${cel ? 'cel' : 'pc'}.png`) });
      if (cel) await q.close();
    }
    await p.locator('#toolbar').screenshot({ path: path.join(fotos, 'barra.png') }).catch(() => {});
  } else if (que !== 'nada' && que !== 'todo') console.log(JSON.stringify(await pedir(p, que)));
  if (que === 'todo') for (let d = 0; d < +dias; d++) {
    console.log(TODO[d % 5], JSON.stringify(await pedir(p, TODO[d % 5]))); await pasar(p, 0.3); const s = await p.evaluate(() => __sb.snapshot()); await cargar(p, s); await pasar(p, 0.7);
    for (const v of await mirar(p)) console.log(JSON.stringify(v));
  } else { await pasar(p, 0.5); console.log('a medio día', JSON.stringify(await mirar(p), null, 1)); await pasar(p, +dias - 0.5); }
  console.log('en qué trabajaron', que, JSON.stringify(await trabajo(p), null, 1));
  console.log('después', que, JSON.stringify(await mirar(p), null, 1));
  if (fotos) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(fotos, 'final-pc.png') }); }
}
console.log(errores.length ? errores.slice(0, 5) : 'Sin errores');
await nav.close(); servidor.close();
