// El saqueo de las casas (src/world/sack-homes.js): dos pueblos en guerra con casas y comida guardada. Solo se arma la situación; quién entra, dónde, qué se lleva y quién se le planta sale de cada uno.
//   node herramientas/saqueo-casas.mjs [semilla=777] [carpeta] [quién ataca: human, orc o dwarf] [veces=3]     VACIO=1: el almacén atacado está vacío. BUENOS=1: los que atacan son valientes y de buen corazón. DIAS=2: después deja correr esos días.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', sale = '/tmp/saqueo', raza = 'human', veces = '3'] = process.argv.slice(2), { VACIO, DIAS = '0', BUENOS } = process.env;
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, malo = new Map(), mal = (k, d = '') => malo.set(k, malo.get(k) ?? d);
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }); p.on('pageerror', e => mal(`error: ${String(e.stack ?? e).slice(0, 500)}`));
p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text() + m.location().url) && mal(`consola: ${m.text().slice(0, 400)}`));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 40000 }).catch(() => { console.log('no abre', [...malo.keys()].join('\n')); process.exit(1); });
console.log(await p.evaluate(async raza => {
  const V = document.querySelector('script[src*="main.js"]').src.split('?v=')[1], S = __sb, w = S.world, g = S.grid; window.M = f => import(`/src/${f}.js?v=${V}`); S.clock.speed = 0; S.simulate(1);   // termina el paso que estaba a medio hacer: si no, al sacar las fieras se corta
  for (const e of [...w.query('Species')]) if (['wolf', 'lion', 'bear', 'croc', 'crocodile'].includes(w.get(e, 'Species').id)) w.destroy?.(e);   // sin fieras: acá se mira el saqueo
  let best = null, bs = -1; const lib = (x, y) => { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && !g.tree[(y + b) * g.w + x + a]) n++; return n; };
  for (let y = 12; y < g.h - 12; y += 3) for (let x = 12; x < g.w - 44; x += 3) { const n = Math.min(lib(x, y), lib(x + 30, y)); if (n > bs) { bs = n; best = [x, y]; } } const [x, y] = best;
  for (let i = 0; i < 10; i++) S.summon(x + i % 4, y + (i / 4 | 0), raza === 'human' ? undefined : raza); for (let i = 0; i < 12; i++) S.summon(x + 30 + i % 4, y + (i / 4 | 0), 'human' === raza ? undefined : undefined);
  window.pueblos = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean); window.de = v => [...w.query('Person', 'Home', 'Health')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass')); S.simulate(200);
  const H = await M('world/housing'), N = await M('world/pantry'); const [A, B] = pueblos(); if (!B) return 'se juntaron en un solo pueblo';
  for (const v of [A, B]) { if (v.race) continue; const [cx, cy] = v.center; let k = 0; for (let r = 4; r < 14 && k < 5; r++) for (let a = 0; a < 16 && k < 5; a++) { const X = Math.round(cx + r * Math.cos(a / 16 * 6.283)), Y = Math.round(cy + r * Math.sin(a / 16 * 6.283)); if (H.canHut(g, X, Y) && v.huts.every(h => Math.hypot(w.get(h, 'Position').x - X, w.get(h, 'Position').y - Y) > 4)) { H.makeHut(w, g, v, X, Y); k++; } } }
  S.simulate(200); window.A = A; window.B = B; window.N = N; return `${A.faction?.name ?? 'Valdoro'} (${A.race ?? 'gente'}) ataca a ${B.faction?.name}, con ${B.huts.length} casas: ${B.huts.map(h => w.get(h, 'Structure').owners.length)} habitantes`;
}, raza));
const foto = async (n, x, y, z = 7) => { await p.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await p.waitForTimeout(500); await p.screenshot({ path: path.join(sale, `${n}.png`) }); };
let fotos = 0;
for (let vez = 1; vez <= +veces; vez++) {
  await p.evaluate(async ([vacio, bueno]) => {
    const MM = bueno ? await M('ai/mind') : null, buenos = bueno ? (w, e) => { const m = MM.mindOf(w, e); m.social = 0.75; m.bold = 0.9; } : null;
    const S = __sb, w = S.world, t0 = S.clock.tick, h0 = t0 % 3600; S.clock.tick += (h0 < 1700 ? 1700 : 5300) - h0; const t = S.clock.tick, ia = A.id ?? 0, ib = B.id ?? 0;
    for (const [a, b] of [[A, ib], [B, ia]]) Object.assign((a.relations ??= {})[b] ??= {}, { opinion: -0.8, state: 'war', since: t, met: t - 99, taken: {}, sated: undefined });
    for (const h of B.huts) { const st = w.get(h, 'Structure'); st.sacked = undefined; const I = w.get(h, 'Inventory'); if (I) I.items = {}; N.stow(w, h, 'bread', 5); N.stow(w, h, 'apple', 4); } const I = w.get(B.storage, 'Inventory'); I.items = vacio ? {} : { bread: 20, berries: 20, wood: 20 };
    const L = de(A).filter(e => w.has(e, 'Brain')).slice(0, 5); for (const e of [...de(A), ...de(B)]) { const n = w.get(e, 'Needs'), H = w.get(e, 'Health'); n.hunger = n.energy = 0.95; if (n.thirst != null) n.thirst = 0.95; if (n.sleep != null) n.sleep = 0.95; H.hp = H.max; w.get(e, 'Brain').yielded = null; }
    window.V0 = { tell: [], van: L, com: null }; for (const e of L) { const b = w.get(e, 'Brain'); w.get(e, 'Inventory').items = {}; if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { xp: 40, weapon: A.race === 'orc' ? 'garrote' : A.race === 'dwarf' ? 'martillo' : 'espada', kills: 0, since: t }); b.shyRaid = null; if (buenos) { w.get(e, 'Person').temper = 'generoso'; buenos(w, e); } if (A.race) b.march = { from: ia, to: ib, what: 'raid', phase: 'go', at: t, food: {} }; else b.raidSay = { until: t + 3600, go: true, was: [] }; b.nextThink = t; }
    if (!A.race) A.raid = { target: ib, until: t + 3600, n: L.length };
    window.cuanta = () => [...de(A), ...de(B)].map(e => w.get(e, 'Inventory')).concat([A.storage, B.storage].map(s => w.get(s, 'Inventory')), B.huts.map(h => w.get(h, 'Inventory'))).reduce((n, I) => n + (I?.items.bread ?? 0) + (I?.items.apple ?? 0), 0);
  }, [VACIO, BUENOS]);
  const visto = new Map();
  for (let i = 0; i < 260; i++) {
    const r = await p.evaluate(() => { const S = __sb, w = S.world, out = []; S.simulate(6); for (const e of V0.van) { if (!w.has(e, 'Brain') || w.has(e, 'Carcass')) continue; const b = w.get(e, 'Brain'), q = w.get(e, 'Position'), j = b.job; out.push({ e, n: w.get(e, 'Person').name, l: j?.label ?? b.label, ph: b.march?.phase ?? (j?.type === 'Raid' ? j.phase : null), x: q.x, y: q.y, sill: !!b.sill, lleva: JSON.stringify(Object.fromEntries(Object.entries(w.get(e, 'Inventory').items).filter(q => q[1]))) }); }
      const rep = de(B).filter(e => ['Repel', 'Defend'].includes(w.get(e, 'Brain')?.job?.type)).length; return { out, rep }; });
    for (const q of r.out) if (q.ph) { const L = visto.get(q.n) ?? []; if (L.at(-1)?.[0] !== q.l) L.push([q.l, q.lleva]); visto.set(q.n, L); }
    if (r.rep) visto.set('(defensores)', [[`hasta ${Math.max(r.rep, +(visto.get('(defensores)')?.[0][0].match(/\d+/)?.[0] ?? 0))}`, '']]);
    const q = r.out.find(q => q.ph === 'homes' && q.sill); if (q && fotos < 4) await foto(`puerta-${++fotos}`, q.x, q.y, 9);
    if (i > 20 && r.out.every(q => !q.ph)) break;
  }
  console.log(`— salida ${vez}`); for (const [n, L] of visto) console.log(`  ${n}: ${L.map(([l, c]) => `${l} ${c}`).join(' → ')}`);
  console.log('  ', await p.evaluate(() => { const w = __sb.world; return JSON.stringify({ casas: B.huts.map(h => [w.get(h, 'Structure').sacked?.n ?? '-', w.get(h, 'Inventory')?.items]), eth: [__sb.grid.eth?.saqueaCasa, __sb.grid.eth?.seApiada], cuenta: B.log.filter(l => l.homes || /saque|entró/.test(l.text)).slice(-3).map(l => l.text), siente: de(B).map(e => w.get(e, 'Brain').emo?.why).filter(q => /casa/.test(q ?? '')) }); }));
}
const igual = await p.evaluate(async () => { const S = __sb, w = S.world, q = () => JSON.stringify(B.huts.map(h => S.world.get(h, 'Structure').sacked ?? null)), a = q(); S.load(S.snapshot()); S.simulate(50); const v = [S.village, ...(S.village.rivals ?? [])].find(v => (v.id ?? 0) === (B.id ?? 0)); const b = JSON.stringify(v.huts.map(h => S.world.get(h, 'Structure').sacked ?? null)); return a.replace(/"seen":\[[^\]]*\]/g, '') === b.replace(/"seen":\[[^\]]*\]/g, '') || [a, b]; }); if (igual !== true) mal(`guardar y abrir: ${igual}`);
const casa = await p.evaluate(() => { const S = __sb, v = [S.village, ...(S.village.rivals ?? [])].find(v => (v.id ?? 0) === (B.id ?? 0)); return v.huts.find(h => S.world.get(h, 'Structure').sacked?.n) ?? null; });
if (casa != null) { await p.evaluate(h => { __sb.select(null); __sb.select(h); }, casa); await p.waitForTimeout(500); await p.screenshot({ path: path.join(sale, 'ficha.png') }); const t = await p.locator('#panel').evaluate(n => n.textContent); if (!/saquearon/.test(t)) mal('la ficha no dice que la saquearon'); if (/undefined|NaN/.test(t)) mal('la ficha dice algo roto'); }
for (let d = 0; d < +DIAS * 36; d++) { await p.evaluate(() => __sb.simulate(100)); if (d % 36 === 35) console.log('día', (d + 1) / 36, await p.evaluate(() => JSON.stringify([__sb.grid.eth?.saqueaCasa, __sb.stats?.deathsOf?.human]))); }
await nav.close(); srv.close(); console.log(malo.size ? 'Para mirar:\n' + [...malo].map(m => m.join('  ')).join('\n') : 'Todo bien'); process.exit(malo.size ? 1 : 0);
