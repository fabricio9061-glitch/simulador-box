// Las hadas de cerca: node herramientas/hadas.mjs SEMILLA CARPETA
// MUNDO=archivo: el pueblo armado se guarda ahí y la próxima vez se abre (tarda mucho menos). PUEBLO=1.5: días que vive el pueblo antes de soltar las hadas
// PARTE=solas (DIAS=1: que no aparezca ninguna si nadie las pone) · ver (varias sueltas: cada cosa que hacen, con captura) · ronda y ofrenda (arma la escena: gente al lado de la ronda, y uno curado con leche en la mano; qué hacen) · dias (DIAS=2 CUANTAS=5: qué hicieron ellas y la gente) · guardar (guarda y abre: siguen igual) · ficha (menú, tarjeta y logros; CEL=1 de celular)
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const E = process.env, RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dir = process.argv[3] ?? '/tmp/hadas', partes = (E.PARTE ?? 'solas,ver').split(','), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true }); const nav = await chromium.launch(), malo = [];
for (const parte of partes) {
  const pag = await nav.newPage({ viewport: E.CEL ? { width: 390, height: 844 } : parte === 'ficha' ? { width: 1280, height: 800 } : { width: 640, height: 480 }, deviceScaleFactor: +(E.ESCALA ?? 1), locale: 'es' });
  pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
  const V = (await readFile(path.join(RAIZ, 'src/main.js'), 'utf8')).match(/fairy-folk\.js(\?v=\d+)/)[1];
  await pag.evaluate(async V => {
    const S = __sb; S.clock.speed = 0; window.g = S.grid; window.W = S.world; window.H = await import('/src/world/fairies.js' + V); window.hadas = () => S.grid.critters.filter(c => c.k === 'fairy' && !c.gone); window.murio = [];
    const d0 = globalThis.__sbDeath; globalThis.__sbDeath = (c, w) => { if (c.k === 'fairy') murio.push(w); return d0?.(c, w); };
    window.foco = (p, z) => { const s = document.querySelector('.stage'), c = S.cam; document.querySelector('#toast').hidden = true; c.z = z; c.x = s.clientWidth / 2 - p.x * 6 * z; c.y = s.clientHeight / 2 - (p.y - (p.z ?? 0)) * 6 * z; };
    window.hizo = () => Object.fromEntries(Object.entries(S.grid.eth ?? {}).filter(([k]) => /^hada/.test(k)).map(([k, v]) => [k.slice(4), v]));
    window.gente = () => [...W.query('Person', 'Brain', 'Position')].filter(e => W.has(e, 'Health') && !W.has(e, 'Carcass'));
    window.soltar = (n, junto) => { const P = junto ? W.get(gente()[0], 'Position') : { x: g.w / 2, y: g.h / 2 }, out = []; for (let k = 0, v = 0; k < n && v < 5000; v++) { const r = 6 + v * 0.02, x = Math.floor(P.x + (Math.random() - 0.5) * 2 * r), y = Math.floor(P.y + (Math.random() - 0.5) * 2 * r); if (!g.inside(x, y) || !g.passable(x, y, false) || g.built[y * g.w + x]) continue; out.push(H.releaseFairy(g, x, y, Math.random, S.clock.tick)); k++; } return out; };
  }, V);
  const ev = (f, a) => pag.evaluate(f, a), di = (...a) => console.log(`[${parte}]`, ...a), foto = async (n, z = 20) => { await ev(z => { foco(window.O, z); document.querySelector('#help')?.remove(); for (let i = 0; i < 40; i++) __sb.draw(); }, z); await pag.screenshot({ path: `${dir}/${n}.png` }); };
  const pueblo = async () => {
    const M = E.MUNDO, old = M ? await readFile(M, 'utf8').catch(() => null) : null; if (old) { await ev(t => { __sb.load(t); window.g = __sb.grid; window.W = __sb.world; __sb.clock.speed = 0; }, old); return; }
    await ev(() => { const S = __sb; let best = null, bs = -1; for (let y = 12; y < g.h - 12; y += 3) for (let x = 12; x < g.w - 12; x += 3) { let k = 0, t = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (g.passable(x + u, y + v, false)) k++; if (k < 66) continue; for (let v = -14; v <= 14; v++) for (let u = -14; u <= 14; u++) if (g.inside(x + u, y + v) && g.tree[(y + v) * g.w + x + u]) t++; if (t > bs) { bs = t; best = [x, y]; } } for (let i = 0; i < 10; i++) S.summon(best[0] + i % 4, best[1] + (i / 4 | 0)); });
    for (let k = 0; k < 72 * +(E.PUEBLO ?? 1.5); k++) await ev(() => __sb.simulate(50)); if (M) await writeFile(M, await ev(() => __sb.snapshot()));
  };
  if (parte !== 'solas' && !E.SIN) await pueblo();
  if (parte === 'solas') {
    for (let k = 0; k < 72 * +(E.DIAS ?? 1); k++) await ev(() => __sb.simulate(50)); di('sin poner ninguna hay', await ev(() => hadas().length));
  } else if (parte === 'ver') {
    di(await ev(() => soltar(5, true).join('\n')));
    if (E.DESDE) for (let k = 0; k < 24; k++) await ev(h => { for (let n = 0; n < 15 && Math.abs(__sb.clock.hour - h) > 0.2; n++) __sb.simulate(10); }, +E.DESDE);
    const quiero = (E.VER ?? 'fly,stand,hover,sit,sleep,sip,bite,dance,gift,mend,tangle,hush,RingDance,GiftFairy,WatchFairy').split(','), vistos = {};
    for (let k = 0; k < +(E.PASOS ?? 2400) && quiero.some(q => !vistos[q]); k++) {
      const q = await ev(([quiero, vistos]) => { for (let n = 0; n < 12; n++) { __sb.simulate(3); for (const e of gente()) { const j = W.get(e, 'Brain').job, t = j?.type; if (quiero.includes(t) && !vistos[t] && (t !== 'RingDance' || j.in && j.t > 30) && (t !== 'GiftFairy' || j.stay > 20)) { const p = W.get(e, 'Position'); window.O = { x: p.x, y: p.y }; return [t, j.label, ((__sb.clock.tick % 3600) / 150).toFixed(1)]; } }
        for (const c of hadas()) { const s = H.veiled(c, __sb.clock.tick) && !vistos.hush ? 'hush' : c.s; if (quiero.includes(s) && !vistos[s] && (s !== 'dance' || g.fairyRings?.some(r => H.dancersAt(g, r).length > 2 && r.d > 60))) { window.O = c; return [s, H.fairyDoing(c), H.fairyThought(c, __sb.clock.tick), ((__sb.clock.tick % 3600) / 150).toFixed(1)]; } } } return null; }, [quiero, vistos]);
      if (q) { vistos[q[0]] = 1; di(...q); await foto(q[0], +(E.ZOOM ?? 20)); }
    }
    di('no se vio', quiero.filter(q => !vistos[q]).join()); di('hizo', await ev(() => JSON.stringify(hizo())));
  } else if (parte === 'ronda') {
    await ev(async () => { soltar(6, true); window.M = await import('/src/ai/mind.js'); }); for (let k = 0; k < 24; k++) await ev(() => { for (let n = 0; n < 15 && Math.abs(__sb.clock.hour - 20.6) > 0.2; n++) __sb.simulate(10); });
    let ok = false; for (let k = 0; k < 30 && !ok; k++) ok = await ev(() => { g.weather = 'clear'; __sb.simulate(40); window.R0 = (g.fairyRings ?? []).find(r => H.dancersAt(g, r).length > 2); if (R0) window.O = { x: R0.x, y: R0.y }; return !!R0; });
    di('bailan tres', ok, await ev(() => __sb.clock.hour.toFixed(1))); if (!ok) { di(await ev(() => JSON.stringify([g.weather, hadas().map(c => [c.s, c.next, c.want]), g.fairyRings, hizo()]))); await pag.close(); continue; } await ev(() => __sb.simulate(60)); await foto('ronda', 16);
    di('les pongo gente al lado', await ev(() => { const L = gente().filter(e => { const m = M.mindOf(W, e); return !W.has(e, 'Soldier') && m.curious + m.social > 0.9; }).slice(0, 4); L.forEach((e, k) => { const p = W.get(e, 'Position'), b = W.get(e, 'Brain'); b.asleep = false; b.inside = undefined; b.job = null; W.get(e, 'Needs').energy = 1; W.get(e, 'Mover').path = []; p.x = R0.x + (k % 2 ? 5 : -5); p.y = R0.y + (k > 1 ? 2 : 0); b.fairy = null; }); return L.length; }));
    const J = {}; let sacada = false; for (let k = 0; k < 40; k++) { const q = await ev(() => { __sb.simulate(8); return gente().map(e => [W.get(e, 'Brain').job?.type, W.get(e, 'Brain').job?.in]).filter(q => /Fairy|RingDance/.test(q[0])); }); for (const [t, i] of q) { J[t + (i ? ' adentro' : '')] = 1; if (i && !sacada && k > 5) { sacada = true; await foto('ronda-con-gente', 16); } } } di(Object.keys(J).join(', '), await ev(() => JSON.stringify([gente().map(e => W.get(e, 'Brain').fairy?.st), hizo(), g.fairyRings]))); await foto('ronda-despues', 16);
  } else if (parte === 'ofrenda') {
    await ev(() => { soltar(5, true); }); for (let k = 0; k < 12; k++) await ev(() => { for (let n = 0; n < 15 && Math.abs(__sb.clock.hour - 8) > 0.2; n++) __sb.simulate(10); });
    di(await ev(() => { window.P0 = gente().filter(e => !W.has(e, 'Soldier') && W.get(e, 'Needs').hunger > 0.3).slice(0, 4); const c = hadas()[0]; for (const [k, e] of P0.entries()) { W.get(e, 'Inventory').items[['milk', 'honey', 'bread', 'berries'][k]] = 2; W.get(e, 'Needs').hunger = 0.9; W.get(e, 'Brain').job = null; W.get(e, 'Brain').fairy = { st: 'healed', at: __sb.clock.tick, x: c.x, y: c.y, n: 1, believe: true, giftAt: 0 }; } return P0.length + ' con algo en la mano'; }));
    let sacada = false, comida = false; for (let k = 0; k < 80 && !comida; k++) { const q = await ev(() => { __sb.simulate(25); for (const e of gente()) { const j = W.get(e, 'Brain').job; if (j?.type === 'GiftFairy' && j.stay) { const p = W.get(e, 'Position'); window.O = { x: p.x, y: p.y }; return 'deja'; } } const c = hadas().find(c => c.s === 'gift'); if (c) { window.O = c; return 'come'; } }); if (q === 'deja' && !sacada) { sacada = true; await foto('ofrenda', 20); } if (q === 'come') { comida = true; await foto('ofrenda-comen', 20); } }
    di(await ev(() => JSON.stringify([(g.fairyGifts ?? []).map(q => [q.k, q.n]), hizo(), gente().filter(e => W.get(e, 'Brain').luck).length, hadas().map(c => c.favor ?? 0)])));
  } else if (parte === 'dias') {
    await ev(n => soltar(n, true), +(E.CUANTAS ?? 5));
    for (let d = 1; d <= +(E.DIAS ?? 2); d++) {
      await ev(() => { window.tiempo = {}; }); for (let h = 0; h < 12; h++) await ev(() => { for (let i = 0; i < 30; i++) { __sb.simulate(10); for (const c of hadas()) tiempo[c.s] = (tiempo[c.s] ?? 0) + 1; for (const e of gente()) { const t = W.get(e, 'Brain').job?.type; if (/Fairy|RingDance/.test(t)) tiempo[t] = (tiempo[t] ?? 0) + 1; } } });
      di(`día ${d}`, await ev(() => { const L = hadas(), G = gente().map(e => W.get(e, 'Brain')); return JSON.stringify({ quedan: L.length, murio, panza: L.map(c => +(c.vf ?? 1).toFixed(2)), fuerza: L.map(c => +(c.ve ?? 1).toFixed(2)), arbol: L.filter(c => c.home >= 0).length, rondas: (g.fairyRings ?? []).map(r => [r.d, r.n]), ofrendas: (g.fairyGifts ?? []).map(q => q.k + q.n), gente: G.length, saben: G.filter(b => b.fairy).map(b => b.fairy.st + (b.fairy.believe ? '+' : '-')).reduce((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {}), suerte: G.filter(b => b.luck).length, tiempo, hizo: hizo() }); }));
    }
    await ev(() => { window.O = hadas()[0]; }); await foto('fin', 12);
  } else if (parte === 'guardar') {
    di(await ev(async () => { soltar(4, true); for (let k = 0; k < 40; k++) __sb.simulate(50); (g.fairyGifts ??= []).push({ x: 5, y: 5, k: 'milk', n: 2, by: 1, at: __sb.clock.tick }); hadas()[0].favor = [3, 0.5]; const ver = () => JSON.stringify(hadas().map(c => [c.sex, c.tint, c.coat, c.home, c.s, c.favor ?? 0, Math.round((c.vf ?? 1) * 100)])) + JSON.stringify([__sb.grid.fairyGifts, __sb.grid.fairyRings]); const a = ver(); __sb.load(__sb.snapshot()); window.g = __sb.grid; const b = ver(); __sb.simulate(300); return (a.replace(/"(fly|hover|dance|sip|bite|gift|mend|tangle)"/g, '"*"') === b.replace(/"hover"/g, '"*"') ? 'igual' : `CAMBIÓ\n${a}\n${b}`) + ' y después quedan ' + hadas().length; }));
  } else if (parte === 'ficha') {
    await ev(() => soltar(3, !!gente().length)); for (let k = 0; k < 3; k++) await ev(() => __sb.simulate(50)); const q = pag.viewportSize();
    await ev(() => { window.O = hadas()[0]; }); await foto('mundo', 20);
    const [X, Y] = await ev(([x, y, touch]) => { for (let r = 0; r < 90; r += 6) for (let a = 0; a < 6.28; a += 0.5) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, t = __sb.pick(X, Y, touch); if (t && Object.values(t).includes(O)) return [X, Y]; } return [x, y]; }, [q.width / 2, q.height / 2, !!E.CEL]);   // dónde tocar para darle a ella y no a la mata de al lado
    await pag.mouse.click(X, Y); await pag.waitForTimeout(500);
    await ev(() => { for (let i = 0; i < 10; i++) __sb.draw(); }); await pag.screenshot({ path: `${dir}/ficha${E.CEL ? '-cel' : ''}.png` });
    // «Invisible» va arriba, con los estados: el renglón dice solo lo que hace, y nada de la ficha se corre (v925)
    const mira = () => pag.evaluate(() => { const C = document.querySelector('.cscene').closest('.chead').parentElement, r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(); }; return { estados: [...C.querySelectorAll('.states .st')].map(e => e.title), texto: C.querySelector('.cact')?.innerText, lugares: [...C.querySelectorAll('.cdoors button, .jar, [data-close], h2, h3')].map(r).join(' ') }; });
    const pinta = () => ev(() => { for (let i = 0; i < 10; i++) __sb.draw(); }); await ev(() => { O.hush = 0; }); await pag.waitForTimeout(700); await pinta(); const a = await mira();
    await ev(() => { O.hush = __sb.clock.tick + 900; O.s = 'fly'; O.v = 99; }); await pag.waitForTimeout(700); await pinta(); const b = await mira(); await pag.screenshot({ path: `${dir}/invisible${E.CEL ? '-cel' : ''}.png` });
    di('a la vista', JSON.stringify(a)); di('invisible', JSON.stringify(b)); di(a.lugares === b.lugares ? 'nada se corrió' : 'SE CORRIÓ ALGO'); if (/invisible/i.test(b.texto)) malo.push('«invisible» sigue en el renglón');
    const t = pag.locator('.states .st[title="Invisible"]'); if (await t.count()) { await t.click(); await pag.waitForTimeout(400); await pinta(); await pag.screenshot({ path: `${dir}/invisible-tocado${E.CEL ? '-cel' : ''}.png` }); } else malo.push('falta el estado «Invisible»');
  }
  await pag.close();
}
console.log(malo.length ? 'ERRORES\n' + [...new Set(malo)].join('\n').slice(0, 2500) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
