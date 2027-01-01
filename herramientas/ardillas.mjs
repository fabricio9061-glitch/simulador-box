// Las ardillas de cerca: node herramientas/ardillas.mjs SEMILLA CARPETA
// PARTE=cazan (QUIEN=fox,owl LEJOS=0.3 VECES=20: cuántas veces la agarra cada uno) · ver (una por una, lo que va haciendo, con capturas) · dias (DIAS=2: cuántas quedan, qué hicieron y de qué murieron) · sueltas (en el mar, en la arena, en la nieve)
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const E = process.env, RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dir = process.argv[3] ?? '/tmp/ardillas', partes = (E.PARTE ?? 'ver,dias').split(','), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true }); const nav = await chromium.launch(), malo = [];
for (const parte of partes) {
  const pag = await nav.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: +(E.ESCALA ?? 1), locale: 'es' });
  pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 60000 });
  await pag.evaluate(async () => {
    const S = __sb; S.clock.speed = 0; window.g = S.grid; window.Z = await import('/src/world/squirrels.js'); window.ardi = () => g.critters.filter(c => c.k === 'squirrel' && !c.gone); window.muertes = {};
    const d0 = globalThis.__sbDeath; globalThis.__sbDeath = (c, w) => { if (c.k === 'squirrel') { const k = `${c.young || c.mom ? 'cría' : 'grande'}: ${w}`; muertes[k] = (muertes[k] ?? 0) + 1; } return d0?.(c, w); };
    window.foco = (p, z) => { const s = document.querySelector('.stage'), c = S.cam; document.querySelector('#toast').hidden = true; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y - (p.z ?? 0)) * 6 * z; };
    window.hizo = () => Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => /^ardilla/.test(k)).map(([k, v]) => [k.slice(7), v]));
  });
  const ev = (f, a) => pag.evaluate(f, a), di = (...a) => console.log(`[${parte}]`, ...a), foto = async (n, z = 20) => { await ev(z => { foco(window.O, z); document.querySelector('#help')?.remove(); for (let i = 0; i < 40; i++) __sb.draw(); }, z); await pag.waitForTimeout(+(E.ESPERA ?? 1100)); await ev(() => __sb.draw()); await pag.screenshot({ path: `${dir}/${parte}-${n}.png` }); };
  if (parte === 'ver') {
    di('al empezar', await ev(() => ardi().length));
    const quiero = (E.VER ?? 'climb,bough,leap,ground,eat,dig,hang,twig,drey,scold,hide,suit,court').split(','), vistos = {};
    for (let k = 0; k < +(E.PASOS ?? 3000) && quiero.some(q => !vistos[q]); k++) {
      const q = await ev(([quiero, vistos]) => { for (let n = 0; n < 12; n++) { __sb.simulate(3); for (const c of ardi()) { const s = c.s === 'go' ? (c.act === 'suit' ? 'suit' : ['ground', 'climb', 'bough', 'leap'][c.mode]) : c.s, q = s === 'climb' && c.z < 0.4 ? '' : s === 'drey' && c.drey < 6 ? 'medio' : s; if (quiero.includes(q) && !vistos[q]) { window.O = c; return [q, JSON.stringify({ s: c.s, got: c.got, z: +c.z.toFixed(2), vf: c.vf, drey: c.drey, sexo: c.sex }), Z.squirrelInfo(g, c, __sb.clock.tick)]; } } } return null; }, [quiero, vistos]);
      if (q) { vistos[q[0]] = 1; di(...q); await foto(q[0], +(E.ZOOM ?? 20)); }
    }
    di('hizo', await ev(() => JSON.stringify(hizo())));
  } else if (parte === 'dias') {
    for (let d = 1; d <= +(E.DIAS ?? 2); d++) {
      await ev(() => { window.tiempo = {}; }); for (let h = 0; h < 2; h++) await ev(() => { for (let i = 0; i < 36; i++) { __sb.simulate(50); for (const c of ardi()) { const k = c.s === 'go' ? 'go:' + (c.act ?? '') : c.s; window.tiempo[k] = (window.tiempo[k] ?? 0) + 1; } } });
      di(`día ${d}`, await ev(() => { const L = ardi(), A = L.filter(c => !c.mom); return JSON.stringify({ quedan: L.length, crias: L.length - A.length, hambre: L.filter(c => (c.vf ?? 1) < 0.25).length, panza: +(A.reduce((n, c) => n + (c.vf ?? 0), 0) / A.length).toFixed(2), nido: A.filter(c => c.drey >= 6).length, guardadas: g.nutCaches?.length, hongos: g.hungFungi?.length, hizo: hizo(), muertes, tiempo: window.tiempo }); }));
    }
    await ev(() => { window.O = ardi().find(c => c.drey >= 6) ?? ardi()[0]; }); await foto('fin', 12);
  } else if (parte === 'nido') {                                          // a medio armar, terminado, asomada, con crías, y los hongos colgados
    for (const n of [1, 3, 6]) { di(await ev(n => { window.O = ardi().find(c => c.home >= 0 && !c.mom); O.drey = n; for (let k = 0; k < 400 && (n === 6 ? O.s !== 'drey' : false); k++) __sb.simulate(5); for (let k = 0; k < 13; k++) { __sb.simulate(2); O.drey = n; } return [O.s, O.z]; }, n)); await foto('a' + n, 26); }
    di(await ev(() => { O.sex = 'F'; O.preg = __sb.clock.tick - 1.39 * 3600; let k = 0; for (; k < 400 && !O.kids; k++) __sb.simulate(5); for (const c of ardi()) if (c.mom === O) c.born -= 2 * 3600; for (k = 0; k < 300 && !ardi().some(c => c.mom === O && c.s !== 'pup'); k++) __sb.simulate(10); window.O = ardi().find(c => c.mom && c.s !== 'pup') ?? O; return [O.s, O.z, __sb.clock.tick % 3600 / 150, ardi().filter(c => c.mom).map(c => c.s)]; })); await foto('cria', 26);
    di(await ev(() => { let k = 0; for (; k < 500 && !(g.hungFungi?.length > 1); k++) __sb.simulate(10); if (!g.hungFungi?.length) { for (let j = 0; j < 400 && !(O.on >= 0 && O.s === 'sit'); j++) __sb.simulate(5); (g.hungFungi ??= []).push({ i: O.on, x: O.x, y: O.y, z: O.z - 0.1, at: __sb.clock.tick, by: 0 }, { i: O.on, x: O.x + 0.15, y: O.y, z: O.z - 0.1, at: __sb.clock.tick - 1600, by: 0 }); } const h = g.hungFungi?.[0]; if (h) window.O = { ...h, x: h.x, y: h.y }; return h; })); await foto('hongos', 30);
  } else if (parte === 'cazan') {                                         // una ardilla en el suelo, lejos de los árboles altos, al lado de cada cazador con hambre
    di(await ev(([quien, lejos, veces]) => { const W = __sb.world, out = {}; for (const id of quien) { const R = out[id] = { veces: 0, cazada: 0, trepo: 0 };
      for (let v = 0; v < veces; v++) {
        const big = id === 'owl' || id === 'eagle', hz = big ? g.critters.find(c => c.k === id && !c.gone && !c.young) : [...W.query('Species', 'Brain', 'Needs')].find(e => W.get(e, 'Species').id === id && !W.has(e, 'Carcass')); if (hz == null) { R.no = 1; break; }
        const h = id === 'owl' ? 19.5 : 11; for (let k = 0; k < 90 && Math.abs((__sb.clock.tick % 3600) / 150 - h) > (big ? 0.5 : 3); k++) __sb.simulate(40);
        const P = big ? hz : W.get(hz, 'Position'); if (big) { hz.vf = 0.2; hz.ve = 1; } else { W.get(hz, 'Needs').hunger = 0.2; W.get(hz, 'Needs').energy = 1; W.get(hz, 'Brain').inDen = 0; }
        let at = null; for (let n = 0; n < 200 && !at; n++) { const x = P.x + (Math.random() - 0.5) * (lejos < 0.1 ? 1 : 8), y = P.y + (Math.random() - 0.5) * (lejos < 0.1 ? 1 : 8); if (g.passable(Math.floor(x), Math.floor(y), false) && Math.hypot(x - P.x, y - P.y) > lejos && Math.hypot(x - P.x, y - P.y) < lejos + 3) at = [x, y]; } if (!at) continue;
        const o = Z.newSquirrel('M', at[0], at[1], Math.random, { vf: 0.5, born: __sb.clock.tick - 9000 }); g.critters.push(o); R.veces++; const d0 = globalThis.__sbDeath; let why = null; globalThis.__sbDeath = (c, w) => { if (c === o) why = w; return d0?.(c, w); };
        let cerca = 9; const q0 = () => Math.hypot(P.x - o.x, P.y - o.y), d1 = q0(); for (let k = 0; k < 300 && !o.gone; k++) { __sb.simulate(2); cerca = Math.min(cerca, q0()); const tr = big ? hz.s : W.get(hz, 'Brain').job?.type; (R.haciendo ??= {})[tr] = (R.haciendo[tr] ?? 0) + 1; if (o.z > 0.3 || (lejos < 0.1 && k > 12)) { R.trepo++; break; } } globalThis.__sbDeath = d0; (R.distancias ??= []).push([+d1.toFixed(1), +cerca.toFixed(1)]); if (o.gone) { R.cazada++; R[why] = (R[why] ?? 0) + 1; } o.gone = true;
      } } return JSON.stringify([out, hizo()]); }, [(E.QUIEN ?? 'fox,cat,owl,eagle').split(','), +(E.LEJOS ?? 2.5), +(E.VECES ?? 6)]));
  } else if (parte === 'sueltas') {
    di(await ev(async () => { const out = [], N = g.w * g.h, pick = f => { for (let n = 0; n < 9000; n++) { const i = Math.floor(Math.random() * N); if (f(i)) return i; } return -1; }; for (const [n, f] of [['mar', i => !g.passable(i % g.w, (i / g.w) | 0) && !g.tree[i] && !g.lakeWet[i]], ['sin árboles', i => { if (!g.passable(i % g.w, (i / g.w) | 0)) return false; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (g.tree[i + a + b * g.w]) return false; return true; }]]) { const i = pick(f); if (i < 0) { out.push(n + ': no hay'); continue; } const had = new Set(ardi()); Z.releaseSquirrel(g, i % g.w, (i / g.w) | 0, Math.random, __sb.clock.tick); const c = ardi().find(c => !had.has(c)); let t = 0; if (!c) { out.push(n + ': no salió'); continue; } while (!c.gone && !(c.on >= 0 && c.z > 0.3) && t < 7200) { __sb.simulate(20); t += 20; } out.push(`${n}: ${c.gone ? 'murió' : c.on >= 0 ? 'llegó a un árbol' : 'sigue en ' + c.s} a los ${t}`); } return JSON.stringify([out, muertes]); }));
  }
  await pag.close();
}
console.log(malo.length ? 'ERRORES\n' + [...new Set(malo)].join('\n').slice(0, 2500) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
