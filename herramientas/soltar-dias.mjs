// Unos días con un mutante que atrapa cerca de un pueblo, y qué hacen los suyos con cada uno que queda pegado: node herramientas/soltar-dias.mjs aracne|raigon [semilla] [días] [carpeta]
// Usa la isla con el pueblo hecho que guarda ganas-mutantes.mjs (se arma antes con: node herramientas/ganas-mutantes.mjs pueblo SEMILLA 0 CARPETA). LEJOS=16: a cuántas casillas del pueblo empieza. VER=1: anota cada ida.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { mutante } from './suelta-mutante.mjs';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), QUIEN = process.argv[2] ?? 'aracne', semilla = +(process.argv[3] ?? 11), dias = +(process.argv[4] ?? 2), salida = process.argv[5] ?? '/tmp/soltar-dias', D = 3600;
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 640 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { window.claude = { hot: { data: { seed } } }; const raf = window.requestAnimationFrame.bind(window), q = []; window.quieto = false; window.requestAnimationFrame = f => (window.quieto ? (q.push(f), 0) : raf(f)); window.dibuja = si => { window.quieto = !si; if (si) for (const f of q.splice(0)) raf(f); }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ev = (f, a) => pag.evaluate(f, a), isla = JSON.parse(await readFile(`${salida}/pueblo-${semilla}.json`, 'utf8'));
await ev(o => { const S = window.S = __sb; S.clock.speed = 0; dibuja(false); S.load(o.partida); S.simulate(5); window.PU = o.PU; }, isla);
console.log(QUIEN, await ev(mutante, QUIEN));
await ev(async lejos => {
  const g = S.grid, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; window.nerve = (await import('/src/ai/jobs/unbind-jobs.js' + V)).nerve; window.EP = []; window.IDAS = []; window.ab = new Map(); window.idas = new Map(); let at;
  for (let r = lejos; r < lejos + 12 && !at; r++) for (let k = 0; k < 32 && !at; k++) { const a = k * 0.196, x = Math.round(PU[0] + Math.cos(a) * r), y = Math.round(PU[1] + Math.sin(a) * r); if (g.inside(x, y) && g.passable(x, y, false)) at = [x, y]; }
  if (at) { const p = W.get(X, 'Position'); p.x = at[0] + 0.5; p.y = at[1] + 0.5; W.get(X, 'Mover').path = []; }
  window.quien = e => { const p = W.get(e, 'Person'); return (p ? p.race ?? 'gente' : W.get(e, 'Species')?.id) + ':' + e; };
  window.mira = () => {                                                    // cada 3 pasos: quién está pegado y quién va
    const t = S.clock.tick;
    for (const e of W.query('Brain')) {
      const b = W.get(e, 'Brain'), s = b.silk, vivo = W.has(e, 'Health') && !W.has(e, 'Carcass') && W.get(e, 'Health').hp > 0;
      if (s && vivo && !ab.has(e)) { const L = [...W.query('Brain', 'Health', 'Position', 'Species')].filter(o => o !== e && !W.has(o, 'Carcass') && Math.hypot(W.get(o, 'Position').x - W.get(e, 'Position').x, W.get(o, 'Position').y - W.get(e, 'Position').y) < 22), n = L.map(o => nerve(W, o, e, t)).filter(v => v > 0); const q = { e, k: quien(e), t0: t, tipo: s.root ? 'raíz' : s.q != null ? 'tela' : 'seda', cerca: n.length, seAniman: n.filter(v => v > 0.5).length, fueron: 0 }; ab.set(e, q); EP.push(q); }
      const j = b.job?.type === 'Unbind' ? b.job : null, y = idas.get(e);
      if (y && y.j !== j) { const o = y.j.who, os = o != null && W.has(o, 'Brain') ? W.get(o, 'Brain').silk : null; y.q.dura = t - y.q.t0; y.q.fin = y.j.done ? 'lo soltó' : !vivo ? 'murió el que ayuda' : b.silk ? 'quedó pegado' : !os ? (W.has(o, 'Health') && !W.has(o, 'Carcass') ? 'ya se había soltado' : 'el otro murió') : 'dejó: ' + (b.job?.type ?? '-'); y.q.fase = y.j.phase; idas.delete(e); }
      if (j && (!y || y.j !== j)) { const q = { e, k: quien(e), a: j.who != null ? quien(j.who) : null, t0: t }; IDAS.push(q); idas.set(e, { j, q }); const E = ab.get(j.who); if (E) E.fueron++; }
      if (j) { const q = idas.get(e).q, p = W.get(e, 'Position'), k = `${p.x.toFixed(1)},${p.y.toFixed(1)}`; if (j.phase === 'go' && q.pos === k) q.quieto = (q.quieto ?? 0) + 3; q.pos = k; q.trabajo = j.work ?? 0; }
    }
    if (t % 100 < 3) for (const [e, q] of ab) if (W.has(e, 'Person') && t - q.t0 > 300) { const p = W.get(e, 'Position'), S0 = W.get(e, 'Brain').silk, h = S0?.by != null && W.has(S0.by, 'Position') ? W.get(S0.by, 'Position') : null, L = [...W.query('Person', 'Brain')].filter(o => o !== e && !W.has(o, 'Carcass') && !W.get(o, 'Brain').silk).map(o => ({ o, d: Math.hypot(W.get(o, 'Position').x - p.x, W.get(o, 'Position').y - p.y), v: nerve(W, o, e, t) })).sort((a, b) => b.v - a.v), m = L[0]; (q.espera ??= []).push([t - q.t0, 'ella a ' + (h ? Math.hypot(h.x - p.x, h.y - p.y) | 0 : '-'), 'a 13: ' + L.filter(o => o.d < 13).length, 'a 22: ' + L.filter(o => o.d < 22).length, m && `mejor ${m.v.toFixed(2)} a ${m.d | 0} ${W.get(m.o, 'Brain').asleep ? 'dormido' : W.get(m.o, 'Brain').job?.type}`].join(' · ')); }
    for (const [e, q] of ab) { const v = W.has(e, 'Health') && !W.has(e, 'Carcass') && W.get(e, 'Health').hp > 0; if (!v || !W.get(e, 'Brain').silk) { q.dura = t - q.t0; q.fin = v ? 'libre' : 'murió'; ab.delete(e); } }
  };
}, +(process.env.LEJOS ?? 16));
for (let d = 0; d < dias * 4; d++) {
  for (let k = 0; k < 6; k++) await ev(() => { for (let i = 0; i < 50; i++) { S.simulate(3); mira(); } });
  console.log((d + 1) / 4, 'días', await ev(() => JSON.stringify({ pegados: EP.length, idas: IDAS.length, gente: [...W.query('Person', 'Health')].filter(e => !W.has(e, 'Carcass')).length, el: W.has(X, 'Health') && !W.has(X, 'Carcass') ? W.get(X, 'Brain').job?.type : 'murió' })));
}
const r = await ev(() => ({ EP, IDAS, eth: Object.fromEntries(Object.entries(S.grid.eth ?? {}).filter(([k]) => /olta|sePega|tela|seda|raigon|afloja/i.test(k))) }));
const cuenta = (L, f) => JSON.stringify(L.reduce((o, q) => (o[f(q)] = (o[f(q)] ?? 0) + 1, o), {})), media = L => (L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length) : '-');
console.log('pegados', cuenta(r.EP, q => q.k.split(':')[0] + ' ' + q.fin)); for (const [n, f] of [['con ayuda', q => q.fueron], ['solos', q => !q.fueron]]) { const L = r.EP.filter(q => f(q) && q.dura); console.log(' ', n, L.length, 'duran', media(L.map(q => q.dura)), cuenta(L, q => q.fin)); }
console.log('idas', cuenta(r.IDAS, q => q.fin ?? 'sigue')); console.log('largas', JSON.stringify(r.EP.filter(q => (q.dura ?? 1e9) > 900))); console.log('trabados', JSON.stringify(r.IDAS.filter(q => q.quieto > 60 || q.dura > 500))); console.log(JSON.stringify(r.eth));
if (process.env.VER) { for (const q of r.EP) console.log(JSON.stringify(q)); for (const q of r.IDAS) console.log(JSON.stringify(q)); }
const g = await ev(() => { const l = () => JSON.stringify([...W.query('Brain')].filter(e => W.get(e, 'Brain').silk).length), a = l(); S.load(S.snapshot()); S.simulate(1); window.W = S.world; const b = l(); S.simulate(100); return [a, b]; }); console.log('guardar y abrir, pegados:', g.join(' y '));
console.log(malo.length ? `${malo.length} problemas:\n${[...new Set(malo)].join('\n').slice(0, 3000)}` : 'Sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
