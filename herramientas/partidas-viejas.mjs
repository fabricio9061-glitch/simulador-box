// ¿Se abren las partidas guardadas con otra versión del juego? Juega con la versión vieja, guarda como guarda el juego, y en el mismo navegador abre ese
// mundo desde el menú con la versión de esta carpeta. Compara la gente, sus casas y los animales, sigue jugando, vuelve a guardar y vuelve a abrir.
//
//   git worktree add --detach /tmp/v534 COMMIT
//   node herramientas/partidas-viejas.mjs /tmp/v534 [--semilla 2026] [--dias 3] [--aldeanos 14] [--razas] [--rota /tmp/v539] [--salida carpeta] [--obra skycity]
//
// --razas: en vez de aldeanos, pone de las cuatro razas.
// --obra: además pone aliens con esa obra ya hecha (una de RACE_WORKS; la versión vieja la tiene que tener), y saca su captura en cada versión.
// --castillo: el campamento del centro ya es castillo, como hasta la v919: tiene que seguir en su lugar y contar como el del pueblo.
// --rota: otra carpeta en la que la partida NO tiene que abrir (para ver el error y que el intento no estropea lo guardado).
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ACA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), VIEJA = path.resolve(process.argv[2]);
const arg = (n, def) => { const i = process.argv.indexOf('--' + n); return i < 0 ? def : process.argv[i + 1]; };
const semilla = +arg('semilla', 2026), dias = +arg('dias', 3), aldeanos = +arg('aldeanos', 14), rota = arg('rota', null), obra = arg('obra', null), salida = path.resolve(arg('salida', path.join(os.tmpdir(), 'partidas-viejas')));
const { chromium } = createRequire(import.meta.url)('playwright');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
let raiz = VIEJA;                                                      // la misma dirección sirve una versión u otra, como la página publicada: así comparten lo guardado
const servidor = http.createServer(async (req, res) => {
  const f = path.join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { if (!f.startsWith(raiz + path.sep)) throw 0; const d = await readFile(f); res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(d); } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}/`, nav = await chromium.launch(), errores = [];
const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });

const abrir = async (carpeta, url, antes) => {
  raiz = carpeta;
  const p = await ctx.newPage(); p.fallas = [];
  p.on('pageerror', e => p.fallas.push(e.stack ?? String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) p.fallas.push(m.text()); });
  if (antes) await p.addInitScript(antes, semilla);
  await p.goto(base + url); return p;
};
const jugando = p => p.waitForFunction(() => window.__sb?.playing, null, { timeout: 180000 }).then(() => p.evaluate(() => { __sb.clock.speed = 0; }));
const mirar = p => p.evaluate(() => {
  const { world: w, grid: g, village: v, clock } = __sb, gente = [], especies = {}, obras = {};
  for (const e of w.query('Person')) { const q = w.get(e, 'Person'), h = w.get(e, 'Home'); gente.push([e, q.name ?? '', Math.round((w.get(e, 'Health')?.hp ?? 0) / 5), JSON.stringify(h ?? null), w.has?.(e, 'Soldier') ? 'soldado' : ''].join('|')); }
  for (const e of w.query('Species')) if (!w.get(e, 'Critter')) { const id = w.get(e, 'Species').id; especies[id] = (especies[id] ?? 0) + 1; }
  for (const c of g.critters) if (!c.gone) especies[c.k] = (especies[c.k] ?? 0) + 1;
  for (const e of w.query('Structure')) { const k = w.get(e, 'Structure').kind ?? w.get(e, 'Structure').type; obras[k] = (obras[k] ?? 0) + 1; }
  return { tick: clock.tick, gente: gente.sort(), especies, obras, pueblos: v ? [v, ...(v.rivals ?? [])].map(x => x.faction?.name ?? '') : [], noticias: v?.log?.length ?? 0 };
});
const pasar = async (p, d) => { for (let n = Math.round(d * 3600); n > 0; n -= 200) await p.evaluate(k => __sb.simulate(k), Math.min(n, 200)); };
const guardar = async p => {                                           // el camino del juego: al esconder la página se guarda sola
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(4000);
};
const entrar = async (p, id) => { await p.click('[data-go=worlds]', { timeout: 120000 }); await p.click(`[data-go="open:${id}"]`); };
const iguales = (a, b, que) => {
  if (JSON.stringify(a.gente) !== JSON.stringify(b.gente)) errores.push(`${que}: cambió la gente\n  ${a.gente.filter(x => !b.gente.includes(x)).slice(0, 3).join('\n  ')}\n  por\n  ${b.gente.filter(x => !a.gente.includes(x)).slice(0, 3).join('\n  ')}`);
  if (Math.abs(a.tick - b.tick) > 20) errores.push(`${que}: el reloj pasó de ${a.tick} a ${b.tick}`);   // al entrar el juego ya corre unos pasos
  for (const k of ['pueblos', 'obras', 'noticias']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) errores.push(`${que}: ${k} ${JSON.stringify(a[k])} pasó a ${JSON.stringify(b[k])}`);
  const dif = Object.keys({ ...a.especies, ...b.especies }).filter(k => k !== 'ring' && a.especies[k] !== b.especies[k]).map(k => `${k} ${a.especies[k] ?? 0}→${b.especies[k] ?? 0}`);
  console.log(`${que}: especies que cambiaron de cantidad:`, dif.join(', ') || 'ninguna');
};

let p = await abrir(VIEJA, '?jugar&sprites=2d', seed => { window.claude = { hot: { data: { seed } } }; });
await jugando(p);
await p.evaluate(([n, razas]) => {
  const m = __sb.map, W = m.W, H = m.H, tierra = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.bio[y * W + x] === 5) tierra.push([x, y]);
  const cerca = (cx, cy) => tierra.reduce((a, b) => (Math.hypot(b[0] - cx, b[1] - cy) < Math.hypot(a[0] - cx, a[1] - cy) ? b : a));
  const A = cerca(W / 2, H / 2), B = tierra.reduce((a, b) => (Math.hypot(b[0] - A[0], b[1] - A[1]) > Math.hypot(a[0] - A[0], a[1] - A[1]) ? b : a));   // dos grupos lejos: dos reinos
  for (let i = 0; i < n; i++) { const [x, y] = i % 2 ? A : B; __sb.summon(x + (i >> 1) % 3, y + ((i >> 1) / 3 | 0), razas ? ['dwarf', 'orc', 'elf', 'alien'][(i % 2) * 2 + (i >> 1) % 2] : undefined); }
}, [aldeanos, process.argv.includes('--razas')]);
const retrato = async n => { const at = await p.evaluate(of => { const w = __sb.world; for (const e of w.query('Structure', 'Position')) if (w.get(e, 'Structure').spire) { const q = w.get(e, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = 8; c.x = s.clientWidth / 2 - q.x * 48; c.y = s.clientHeight / 2 - (q.y - 1) * 48; return w.get(e, 'Structure').name; } return null; }, obra); await p.waitForTimeout(1500); await mkdir(salida, { recursive: true }); await p.screenshot({ path: path.join(salida, `obra-${n}.png`) }); console.log(`La obra, ${n}: ${at}`); if (!at) errores.push(`La obra no está (${n})`); };
if (obra) await p.evaluate(async of => {
  const V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], S = __sb, g = S.grid, w = S.world, m = S.map; let at = null, bd = 1e9;
  for (let y = 5; y < g.h - 5; y++) for (let x = 5; x < g.w - 5; x++) { const d = Math.hypot(x - g.w / 2, y - g.h / 2); if (m.bio[y * g.w + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < 6; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'alien'); S.simulate(300);
  const { raceFits, raiseRace } = await import('/src/world/race-works.js' + V), { RACE_WORKS } = await import('/src/data/race-works.js' + V), work = RACE_WORKS.find(q => q.of === of), v = S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(q => q?.race === work.race); let b = null; bd = 1e9;
  for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < g.w - 12; x++) { const d = Math.hypot(x - v.center[0], y - v.center[1]); if (d > 5 && d < bd && raceFits(w, g, work, x, y)) { bd = d; b = [x, y]; } }
  raiseRace(w, g, v, work, b[0], b[1], S.clock.tick);
}, obra);
const castillo = process.argv.includes('--castillo');
if (castillo) await p.evaluate(() => { __sb.simulate(200); const S = __sb, w = S.world, v = S.village, st = w.get(v.storage, 'Structure'); Object.assign(st, { kind: 'camp', hall: true, name: 'Ayuntamiento' }); S.grid.blocked[v.center[1] * S.grid.w + v.center[0]] = 1; S.grid.buildVersion++; });
await pasar(p, dias); if (obra) await retrato('vieja'); await guardar(p);
const viejo = await mirar(p);
const { id, v } = await p.evaluate(() => { const s = JSON.parse(__sb.snapshot()); return { id: s.params.id, v: s.v }; });
console.log(`Guardada con ${path.basename(VIEJA)} (formato ${v}), semilla ${semilla}: ${viejo.gente.length} personas, pueblos ${viejo.pueblos.join(' y ')}, obras ${JSON.stringify(viejo.obras)}`);
await p.close();

if (rota) {
  p = await abrir(path.resolve(rota), ''); await entrar(p, id); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ playing: __sb.playing, aviso: document.getElementById('toast').textContent }));
  console.log(`Con ${path.basename(rota)}: ${r.playing ? 'ABRE' : 'no abre'} («${r.aviso}»)`);
  if (r.playing) errores.push(`Con ${path.basename(rota)} sí abre`);
  await p.close();
}
await mkdir(salida, { recursive: true });
p = await abrir(ACA, ''); await entrar(p, id); await jugando(p);
const nuevo = await mirar(p); iguales(viejo, nuevo, 'Al abrirla');
await p.waitForTimeout(2500); await p.screenshot({ path: path.join(salida, `${path.basename(VIEJA)}-${semilla}.png`) });
const enc = await p.evaluate(() => { __sb.simulate(120); return Object.keys(__sb.overlaps()); }); if (enc.length) console.log('Encimado:', enc.join(', '));
if (castillo) {
  const r = await p.evaluate(() => { const S = __sb, w = S.world, v = S.village, st = w.get(v.storage, 'Structure'), c = S.cam, s = document.querySelector('.stage'); c.z = 6; c.x = s.clientWidth / 2 - v.center[0] * 36; c.y = s.clientHeight / 2 - v.center[1] * 36; S.select(v.storage); return { centro: st.hall === true && st.kind === 'camp', nombre: st.name, otros: [...w.query('Structure')].filter(e => e !== v.storage && w.get(e, 'Structure').hall).length, planos: S.grid.planList.filter(i => S.grid.plan[i] === 21).length }; });
  console.log('Castillo del centro:', JSON.stringify(r)); if (!r.centro || r.otros) errores.push('el castillo viejo no quedó en su lugar'); await p.waitForTimeout(900); await p.screenshot({ path: path.join(salida, `castillo-viejo-${semilla}.png`) });
}
if (obra) await retrato('nueva'); await pasar(p, 0.5); await guardar(p); const luego = await mirar(p);
console.log(`Medio día después: ${luego.gente.length} personas, obras ${JSON.stringify(luego.obras)}`);
errores.push(...p.fallas); await p.close();
p = await abrir(ACA, ''); await entrar(p, id); await jugando(p); iguales(luego, await mirar(p), 'Al volver a abrirla'); errores.push(...p.fallas);
await nav.close(); servidor.close();
if (errores.length) { console.error(`\n${errores.length} errores:\n` + errores.join('\n')); process.exit(1); }
console.log('\nSin errores.');
