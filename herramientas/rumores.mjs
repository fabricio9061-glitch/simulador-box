// Cuánto se habla, cuánto cambia y cuánto se miente en una partida que va sola: node herramientas/rumores.mjs [semilla] [días] [repo] [razas: gente,gente,orc]
// Pone un pueblo de doce por cada raza, deja pasar los días y cada dos horas mira qué sabe cada uno: qué pasó, quién cree otra cosa, quién miente o se lo calla.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 3), RAIZ = path.resolve(process.argv[4] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), razas = (process.argv[5] ?? 'gente,gente,orc').split(',');
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(s => { performance.setResourceTimingBufferSize(5000); window.claude = { hot: { data: { seed: s } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async razas => {
  const S = __sb, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; window.requestAnimationFrame = () => 0; let at = null, bd = 1e9;
  for (let y = 9; y < H - 9; y++) for (let x = 9; x < W - 9; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (d >= bd) continue; let ok = true; for (let j = -4; j <= 4 && ok; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) { ok = false; break; } if (ok) { bd = d; at = [x, y]; } }
  razas.forEach((r, k) => { const a = k / razas.length * 6.283; let x = at[0] + Math.round(Math.cos(a) * 38), y = at[1] + Math.round(Math.sin(a) * 28); for (let t = 0; t < 40 && !(m.inside(x, y) && m.passable(x, y)); t++) { x += Math.sign(at[0] - x); y += Math.sign(at[1] - y); } for (let i = 0; i < 12; i++) S.summon(x + i % 4, y + (i / 4 | 0), r === 'gente' ? undefined : r); });
  window.N = await import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/tidings.js'))); window.R = { hubo: {}, cambio: {}, miente: {}, calla: {}, descubre: {}, sabe: {}, frases: new Set(), van: {} };
  window.mirar = () => {
    const { world: w, village: v } = S, towns = [v, ...(v.rivals ?? []), ...(v.colonies ?? [])].filter(q => q?.center), F = {}; for (const q of towns) for (const f of q.talk ?? []) { F[f.id] = f; R.hubo[f.id] = f.k; }
    for (const e of w.query('Person', 'Brain')) for (const q of N.newsOf(w, e)) {
      const k = `${e}|${q.id}`, t = F[q.id]; R.sabe[k] = q.k; if (q.lied) R.miente[k] = `${q.k}: ${q.lied.why}`; if (q.mum) R.calla[k] = `${q.k}: ${q.mum}`; if (q.k === 'liar' && q.saw === 1) R.descubre[k] = q.d.what;
      if (t && N.differs(q.d, { ...t.d, hero: null, boss: null }).length || t?.d.did && q.d.hero != null && !t.d.did.includes(q.d.hero) || t?.d.made && !q.lied || t?.d.no) R.cambio[k] = q.k;
      if (q.lied || R.cambio[k]) { const s = N.newsRows(w, e, v).find(r => /Miente|En realidad/.test(r[1])); if (s) R.frases.add(`${w.get(e, 'Person').name}: ${s[2]} ${s[1]}`); }
    }
  };
}, razas);
const t0 = Date.now(); for (let f = dias * 12; f > 0; f--) await pag.evaluate(() => { __sb.simulate(300); mirar(); });
const r = await pag.evaluate(() => { const { world: w, grid: g } = __sb, cu = o => { const n = {}; for (const k of Object.values(o)) n[k] = (n[k] ?? 0) + 1; return n; }, L = [...R.frases]; return { vivos: [...w.query('Person', 'Health')].filter(e => !w.has(e, 'Carcass')).length, noticias: cu(R.hubo), laSaben: cu(R.sabe), creenOtraCosa: cu(R.cambio), mienten: cu(R.miente), callan: cu(R.calla), descubren: cu(R.descubre), charlas: g.eth?.cuenta, cuentan: g.eth?.cuentaNoticia, peleas: g.eth?.seAgarran, inventan: g.eth?.inventa, seQuieren: (() => { let n = 0, s = 0, mal = 0; for (const e of w.query('Person', 'Bonds')) for (const v of Object.values(w.get(e, 'Bonds').of)) { n++; s += v; mal += v <= -0.3; } return { media: +(s / n).toFixed(2), mal, de: n }; })(), frases: L.filter((_, i) => i % Math.ceil(L.length / 14) === 0), pueblo: N.talkRows(w, __sb.village, [...w.query('Person', 'Health', 'Home')].filter(e => !w.has(e, 'Carcass') && w.get(e, 'Home').village === (__sb.village.id ?? 0)), __sb.clock.tick)?.rows }; });
console.log(semilla, dias, 'días', ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(r, null, 1)); console.log(malo.length ? 'ERRORES ' + [...new Set(malo)].slice(0, 5).join('\n') : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
