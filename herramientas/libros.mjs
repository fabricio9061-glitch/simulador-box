// Los Logros, el Historial y el árbol genealógico con algo adentro: medallas ganadas, sucesos de varios días y una familia inventada de seis generaciones.
// Fotografía cada uno y avisa de lo que se sale o no responde.   node herramientas/libros.mjs [carpeta] [pc|parado|acostado]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [sale = '/tmp/libros', cual = 'pc'] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(sale, { recursive: true });
const nav = await chromium.launch(), malo = [], url = `http://127.0.0.1:${srv.address().port}/`;
const CASOS = { pc: { viewport: { width: 1280, height: 720 } }, parado: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, acostado: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } };
const p = await nav.newPage({ ...CASOS[cual], deviceScaleFactor: 1, locale: 'es' }); p.on('pageerror', e => malo.push(e.stack));
await p.addInitScript(() => { const at = '2026-12-31', g = (world, day) => ({ at, world, day }); localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.logros', JSON.stringify({ got: { tortuga: g('Isla del Roble', 3), pez: g('Isla del Roble', 5) }, best: {}, did: { tortuga: 1, pez: 1 }, freed: [] })); });
const foto = async n => { await p.waitForTimeout(250); const L = await p.evaluate(() => [...document.querySelectorAll('#annals,#annalList,#annalChips button,#kin,#kinWho,.mbody,.mfeats li,.fgs button span')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => `${e.id || e.className || e.tagName} ${e.textContent.slice(0, 20)}`)); if (L.length) malo.push(`${n}: se sale ${L}`); await p.screenshot({ path: path.join(sale, `${cual}-${n}.png`) }); };
const toca = async s => { if (!await p.evaluate(s => { const b = document.querySelector(s); b?.click(); return !!b; }, s)) malo.push('no está ' + s); };
await p.goto(url + '?jugar&sprites=2d', { timeout: 90000 }); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
await p.evaluate(() => { const S = __sb, m = S.map; S.clock.speed = 0; let b, d0 = 1e9; for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) { const d = Math.hypot(x - m.W / 2, y - m.H / 2); if (m.bio[y * m.W + x] === 5 && d < d0) { d0 = d; b = [x, y]; } } for (let i = 0; i < 8; i++) S.summon(b[0] + i % 4, b[1] + (i >> 2)); S.simulate(2500); });
const abre = async (c, id) => { await p.evaluate(c => { const d = document.querySelector(`.dk[data-c=${c}]`); if (document.querySelector('#drawer').hidden || d.getAttribute('aria-selected') !== 'true') d.click(); }, c); await p.waitForTimeout(150); await toca(`#drawer [data-v="${id}"]`); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.dk[aria-selected=true]')?.click()); };
await abre('view', 'annals'); await foto('historial'); await p.evaluate(() => { for (const q of ['#annals', '#annalList']) document.querySelector(q).scrollTop = 1e6; }); await foto('historial-abajo');
for (const c of await p.evaluate(() => [...document.querySelectorAll('#annalChips button')].map(b => b.dataset.c))) { await toca(`#annalChips [data-c="${c}"]`); if (await p.locator('#annalChips [aria-pressed=true]').count() !== 1) malo.push('filtro ' + c); } await foto('historial-naturaleza');
await toca('#annalBig button:nth-child(2)'); if (await p.locator('#annalBig button:nth-child(2)[aria-pressed=true]').count() !== 1) malo.push('la velocidad no cambia'); await toca('#annals [data-close]');
await abre('civ', 'kin'); await foto('arbol-chico'); await toca('#kin [data-close]');
await p.evaluate(() => {
    const K = __sb.stats.kin, P = K.p = {}; let id = 1, z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647, N = ['Tomás', 'Lucía', 'Mateo', 'Ana', 'Bautista', 'Valentín', 'Renata', 'Joaquín', 'Carmen', 'Zoe'], now = K.now, day = 3600;
    const col = ['#e8b88a', '#c08050', '#8a5a3a'], uno = (m, d, b, f) => { const e = id++; P[e] = { n: N[e % 10], f, m, d, b, l: ['#5080c0', ['#3a2620', '#b0662e', '#c8a060'][e % 3], col[e % 3]], v: 0 }; if (b + 45 * day < now) { P[e].x = b + (20 + r() * 25) * day; P[e].c = ['vejez', 'lobo', 'peste'][e % 3]; } else if (now - b < 8 * day) P[e].st = 'young'; return e; };
    const par = (a, b) => { (P[a].w ??= []).push(b); (P[b].w ??= []).push(a); };
    let b = now - 105 * day, a = uno(null, null, b, 0), c = uno(null, null, b, 1); par(a, c); P[a].r = 'king'; let gen = [[a, c]];
    for (let g = 0; g < 5; g++) { b += 20 * day; const kids = [], next = []; for (const [p, q] of gen) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) kids.push(uno(P[p].f ? p : q, P[p].f ? q : p, b + i * day, i & 1));
      if (g < 4) kids.forEach((k, i) => { if (r() < 0.25) return; const primo = kids.find(o => o > k && !P[o].w && P[o].m !== P[k].m && P[o].f !== P[k].f && !P[k].w); const q = primo && r() < 0.4 ? primo : P[k].w ? null : uno(null, null, b, 1 - P[k].f); if (q == null) return; par(k, q); next.push([k, q]); if (i % 4 === 1) { const s = uno(null, null, b, 1 - P[k].f); par(k, s); next.push([k, s]); } }); gen = next; }
    if (id > 9) P[7].r = 'king';
    
});
await abre('civ', 'kin'); await foto('arbol-grande'); await toca('.kn:nth-of-type(9)'); await foto('arbol-elegido'); await toca('#kin [data-close]');
await toca('#worldBtn'); await p.waitForTimeout(300); await toca('.menu [data-go=feats]'); await foto('logros'); for (const k of await p.evaluate(() => [...document.querySelectorAll('.fgs button')].map(b => b.dataset.fg))) { await toca(`.fgs [data-fg="${k}"]`); await foto('logros-' + k); }
await nav.close(); srv.close(); console.log(malo.length ? 'Para mirar:\n' + malo.join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
