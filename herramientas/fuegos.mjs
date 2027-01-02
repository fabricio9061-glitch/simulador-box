// ¿Queda alguien echado encima de un fuego? Arma cada fuego (plaza, campamento, castillo, hogar neandertal, asador y ahumadero orco) y deja dormir o morir a uno por vez en cada lugar de alrededor.
//   node herramientas/fuegos.mjs [semilla=2026] [carpeta]     RAIZ=otra copia del juego (para comparar). SOLO=plaza,camp   QUIEN=human,cow   FOTOS=1
// Cuenta los pasos en que se vio a alguien echado sobre las piedras. Las medidas de cada ronda están acá aparte, tomadas del dibujo, para no preguntarle al mismo código que se prueba.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '2026', sale = '/tmp/fuegos'] = process.argv.slice(2), { SOLO, QUIEN, FOTOS } = process.env;
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }; let mal = 0;
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), p = await nav.newPage({ viewport: { width: 640, height: 440 }, deviceScaleFactor: 2, locale: 'es' }); p.on('pageerror', e => { mal++; console.log('ERROR', String(e.stack ?? e).slice(0, 600)); });
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
await p.evaluate(async () => {
  const V = document.querySelector('script[src*="main.js"]').src.split('?v=')[1], S = __sb, w = S.world, g = S.grid, res = performance.getEntriesByType('resource').map(r => r.name); S.clock.speed = 0; S.simulate(1);
  window.M = f => import(res.find(r => r.includes(`/src/${f}.js`)) ?? `/src/${f}.js?v=${V}`);
  for (const e of [...w.query('Species')]) w.destroy(e); for (const c of g.critters) c.gone = true;
  let best = null, bs = -1; for (let y = 14; y < g.h - 14; y += 2) for (let x = 14; x < g.w - 14; x += 2) { let n = 0; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const i = (y + b) * g.w + x + a; if (g.passable(x + a, y + b) && !g.tree[i] && !g.ore?.[i] && !(g.height?.cliff[i])) n++; } if (n > bs) { bs = n; best = [x, y]; } }
  const [X, Y] = best; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const i = (Y + b) * g.w + X + a; g.tree[i] = g.bush[i] = 0; if (g.ore) g.ore[i] = 0; if (g.herb) g.herb[i] = 0; }
  window.X = X; window.Y = Y; const own = S.summon(X, Y); S.simulate(2); w.destroy(own); window.Spawn = await M('entities/spawn'); window.Rng = await M('core/rng'); window.Fire = await M('world/camp-fire'); const Tor = await M('world/tortoises'), Eri = await M('world/hedgehog'), Jag = await M('world/jaguars'), Rem = await M('world/remains');
  const C = { plaza: [0, 0, 0.85, 0.42], camp: [-1.25, 0.52, 0.7, 0.36], hall: [0, -0.28, 0.66, 0.32], hearth: [0, 0.57, 0.78, 0.36], pit: [0, 0.6, 0.78, 0.34], smoker: [0, 0.66, 0.75, 0.22] };
  window.armar = k => { for (const e of [...w.query('Structure')]) w.destroy(e); const e = w.create(); w.add(e, 'Position', { x: X + 0.5, y: Y + 0.5, face: 1 });
    w.add(e, 'Structure', { owners: [], beds: 0, village: 0, name: k, lit: true, heat: 1, kind: k === 'hall' ? 'camp' : k === 'hearth' ? 'stash' : k, ...(k === 'hall' && { hall: true }), ...(k === 'hearth' && { folk: 'neander', hearth: true }), ...((k === 'pit' || k === 'smoker') && { folk: 'orc', meat: 2, hung: 4, ready: 1 }) }); w.add(e, 'Inventory', { items: { wood: 50 } });
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) g.blocked[(Y + b) * g.w + X + a] = 0; g.blocked[Y * g.w + X] = 1; g.buildVersion = (g.buildVersion ?? 0) + 1; if (S.village) { S.village.storage = e; S.village.plaza = null; }
    const q = w.get(e, 'Position'), [fx, fy] = k === 'hall' ? Fire.fireSpot(g, q) : [q.x, q.y], [dx, dy, rx, ry] = C[k]; window.R = { k, x: fx + dx, y: fy + dy, rx, ry }; };
  const LARGO = { human: 0.5, cow: 0.48, lion: 0.5, fox: 0.28, elephant: 0.95, tortoise: 0.17, hedgehog: 0.09, jaguar: 0.48 };
  const sobre = (x, y, h) => { const gx = Math.max(0, Math.abs(x - R.x) - h * 0.85), t = y - 0.3, gy = Math.max(0, t - R.y, R.y - y); return (gx / R.rx) ** 2 + (gy / R.ry) ** 2 < 0.9; };
  window.probar = (id, dx, dy, pasos = 45) => {
    for (const e of [...w.query('Species')]) w.destroy(e); for (const e of [...w.query('Carcass')]) w.destroy(e); for (const c of g.critters) c.gone = true;
    const [, muerto, quien] = id.match(/^(x?)(.*)$/), chico = ['tortoise', 'hedgehog', 'jaguar'].includes(quien); let n = 0, echado = 0, e = null, c = null; const px = R.x + dx, py = R.y + dy; S.clock.tick = Math.floor(S.clock.tick / 3600) * 3600 + 3300;
    if (chico) { const R1 = Rng.makeRng(7); c = quien === 'tortoise' ? Tor.newTortoise(R1, px, py, 'M', { born: -40000 }) : quien === 'hedgehog' ? Eri.newHedgehog('M', px, py, R1, { born: -40000 }) : Jag.newJaguar(R1, px, py, { born: -40000, sex: 'M' }); if (muerto) { c.cause = 'vejez'; e = Rem.leaveRemains(w, g, c, S.clock.tick); c = null; if (e == null) return null; } else g.critters.push(c); }
    else { e = quien === 'human' ? S.summon(X + 5, Y + 5) : Spawn.spawnAnimal(w, Rng.makeRng(5), quien, X + 5, Y + 5, { ageFrac: 0.4 }); const q = w.get(e, 'Position'), m = w.get(e, 'Mover'); q.x = px; q.y = py - 0.35; m.path.length = 0; m.aloft = null; const N = w.get(e, 'Needs'); Object.assign(N, { hunger: 0.95, thirst: 0.95, energy: 0.03, sleep: 0.02 }); const B = w.get(e, 'Brain'); B.job = { type: quien === 'human' ? 'Rest' : 'Loaf' }; B.nextThink = S.clock.tick + 20; if (quien === 'human') w.get(e, 'Home').hut = null; if (!muerto && quien !== 'human') { B.job = null; B.nextThink = 0; } }
    if (muerto && !chico) { const H = w.get(e, 'Health'); H.hp = 0; H.cause = 'vejez'; }
    window.E = e; window.C0 = c; let fin = false;
    for (let t = 0; t < pasos; t++) { S.simulate(1); if (c) { if (c.gone) break; const L = ['sleep', 'rest', 'still'].includes(c.s); if (t < 2) { c.s = 'sleep'; c.t = 900; c.x = px; c.y = py; } echado += L; fin = L && sobre(c.x, c.y, LARGO[quien]); n += fin; continue; }
      if (!w.has(e, 'Position')) break; const q = w.get(e, 'Position'), b = w.get(e, 'Brain'), L = w.has(e, 'Carcass') || ((b?.asleep || b?.resting) && !b.inside); echado += !!L; fin = !!L && sobre(q.x, q.y + (chico ? 0 : 0.35), LARGO[quien]); n += fin; }
    return { n, echado, fin };
  };
  window.mirar = (z = 13) => { const c = S.cam, s = document.querySelector('.stage'); c.z = z; c.x = s.clientWidth / 2 - R.x * 6 * z; c.y = s.clientHeight / 2 - R.y * 6 * z; };
});
const FUEGOS = (SOLO ?? 'plaza,camp,hall,hearth,pit,smoker').split(','), QUIENES = (QUIEN ?? 'human,cow,lion,fox,elephant,tortoise,hedgehog,jaguar,xhuman,xcow,xelephant,xjaguar').split(',');
if (FOTOS) await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
let total = 0;
for (const k of FUEGOS) for (const id of QUIENES) {
  const r = await p.evaluate(([k, id]) => { armar(k); let casos = 0, mal = 0, pasos = 0, quedo = 0, echados = 0; const ej = []; for (const dy of [-0.5, 0, 0.3, 0.7]) for (const dx of [-0.8, 0, 0.8]) { const q = probar(id, dx, dy); if (!q) continue; casos++; if (q.echado) echados++; if (q.n) { mal++; pasos += q.n; ej.push([dx, dy, q.n]); } if (q.fin) quedo++; } return { casos, echados, mal, pasos, quedo, ej: ej.slice(0, 4) }; }, [k, id]);
  total += r.quedo; console.log(k.padEnd(7), id.padEnd(9), `lugares ${r.casos}, se echó en ${r.echados}, sobre el fuego en ${r.mal} (${r.pasos} pasos), al final seguía en ${r.quedo}`, r.mal ? JSON.stringify(r.ej) : '');
  if (FOTOS) { await p.evaluate(([id]) => { probar(id, 0.1, id[0] === 'x' ? 0.1 : 0.35, 60); mirar(); }, [id]); await p.waitForTimeout(500); await p.screenshot({ path: path.join(sale, `${k}-${id}.png`) }); }
}
console.log('quedaron sobre un fuego:', total); await nav.close(); srv.close(); process.exit(mal || total ? 1 : 0);
