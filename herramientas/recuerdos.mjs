// Los recuerdos personales (ai/kith.js): node herramientas/recuerdos.mjs SEMILLA CARPETA
// PARTE=escenas (arma cada caso y mira qué hacen después) · gente (una persona y ESE animal que la lastimó o la ayudó; saca foto de la ficha) · dias (DIAS=3, GENTE=14 pone aldeanos: cuántas amistades, favores y rencores salen solos, y cuántos animales quedan)
// RAIZ=otra copia del juego, para comparar la cantidad de animales con una versión anterior
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const E = process.env, RAIZ = E.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dir = process.argv[3] ?? '/tmp/recuerdos', partes = (E.PARTE ?? 'escenas').split(','), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true }); const nav = await chromium.launch(), malo = [];
for (const parte of partes) {
  const pag = await nav.newPage({ viewport: { width: 1100, height: 760 }, locale: 'es' }); pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 60000 }).catch(e => { console.log('no arrancó:', [...new Set(malo)].join('\n').slice(0, 1500)); throw e; });
  const ev = (f, a) => pag.evaluate(f, a), di = (...a) => console.log(`[${parte}]`, ...a);
  await ev(async () => { const S = __sb, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; S.clock.speed = 0; window.g = S.grid; window.W = S.world; window.TK = () => S.clock.tick; window.spawnA = (await import('/src/entities/spawn.js' + V)).spawnAnimal; window.azar = Object.assign(() => Math.random(), { gauss: () => 0 }); });
  if (parte === 'dias') {
    const cuenta = () => { const r = {}; for (const e of W.query('Species', 'Health')) if (!W.has(e, 'Carcass')) { const id = W.get(e, 'Species').id; r[id] = (r[id] ?? 0) + 1; } let pals = 0, foes = 0, fav = 0, con = 0; for (const e of W.query('Species', 'Brain')) { const B = W.get(e, 'Brain').eth?.kith ?? W.get(e, 'Brain').hum?.kith; if (!B) continue; let p = 0; for (const k in B) { if (B[k].p > 0.35) p++; if (B[k].g > 0.3) foes++; if (B[k].f > 0.2) fav++; } pals += p; if (p) con++; }
      return JSON.stringify({ animales: r, muertes: __sb.stats.deathsOf?.human ?? null, frente: Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => /^(sePlanta|ayuda|guardia|mata:.*human|caceria)/.test(k))), conAmigos: con, amistades: pals, rencores: foes, favores: fav, hechos: Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => /^(amigos|favor|rencor|devuelveFavor|extraña):|SuAmigo$/.test(k))) }); };
    if (+E.GENTE) await ev(n => { let k = 0; const c = [g.w / 2 | 0, g.h / 2 | 0]; for (let r = 0; r < 60 && k < n; r++) for (let a = 0; a < 6.28 && k < n; a += 0.5) { const x = c[0] + Math.round(Math.cos(a) * r), y = c[1] + Math.round(Math.sin(a) * r), i = y * g.w + x; if (g.inside(x, y) && g.passable(x, y, false) && !g.lakeWet[i] && !g.blocked[i]) { __sb.summon(x, y); k++; } } }, +E.GENTE);
    di('día 0', await ev(cuenta)); for (let d = 1; d <= +(E.DIAS ?? 3); d++) { const t = Date.now(); await ev(() => { for (let i = 0; i < 72; i++) __sb.simulate(50); }); di(`día ${d} (${((Date.now() - t) / 1000).toFixed(0)} s)`, await ev(cuenta)); }
    if (E.FICHA) { await pag.screenshot({ path: `${dir}/isla.png` }); }
  } else if (parte === 'gente') {
    di(await ev(async () => {
      const K = await import('/src/ai/kith.js'), H = await import('/src/world/hunting.js'), ST = await import('/src/ai/stand.js'), senses = await import('/src/ai/senses.js'), { hooks } = await import('/src/world/mad.js'), S = __sb, out = [];
      const libre = (x, y) => { const i = y * g.w + x; return g.passable(x, y, false) && !g.tree[i] && !g.bush[i] && !g.lakeWet[i] && !g.built[i]; }; let at, bd = 1e9;
      for (let y = 8; y < g.h - 8; y++) for (let x = 14; x < g.w - 14; x++) { let ok = true; for (let b = -2; b <= 2 && ok; b++) for (let a = -6; a <= 6 && ok; a++) ok = libre(x + a, y + b); if (ok) { const d = Math.hypot(x - g.w / 2, y - g.h / 2); if (d < bd) { bd = d; at = [x, y]; } } }
      const [X, Y] = at, B = e => W.get(e, 'Brain'), pone = (id, x, y) => { const e = spawnA(W, azar, id, x, y, {}), n = W.get(e, 'Needs'); W.get(e, 'Age').ticks = W.get(e, 'Age').max * 0.4; n.hunger = n.thirst = n.energy = n.sleep = 0.95; return e; };
      while (Math.abs((TK() % 3600) / 150 - 10) > 0.4) S.simulate(40);
      const antes = new Set(W.query('Person')); for (let i = 0; i < 8; i++) S.summon(X - 3 + i % 4 * 2, Y - 1 + (i >> 2) * 2); const P = [...W.query('Person')].filter(e => !antes.has(e)); S.simulate(5);
      for (const p of P) { W.get(p, 'Age').ticks = W.get(p, 'Age').max * 0.4; const n = W.get(p, 'Needs'); n.hunger = n.thirst = n.energy = n.sleep = 0.95; }
      const quita = L => { for (const e of L) W.destroy(e); };
      { // la corneó un jabalí: ¿a cuál le teme después?
        const p = P[0], j = pone('boar', X + 5, Y), o = pone('boar', X + 5, Y + 1); hooks.struck(W, TK(), p, j, 0.2); hooks.struck(W, TK() + 30, p, j, 0.2); const t = TK() + 31;
        out.push(['rencor a ese jabalí', K.grudge(B(p), j, t).toFixed(2), 'a otro', K.grudge(B(p), o, t).toFixed(2), '¿huye de ese a 6 casillas?', senses.reactTo(W, p, { e: j, d: 6, intent: 'quieto' }, 7, t), 'de otro', senses.reactTo(W, p, { e: o, d: 6, intent: 'quieto' }, 7, t), '|', K.kithText(W, p, t)]);
        out.push(['al salir a cazarlo pesa: valiente', K.foeDraw(B(p), j, t, 0.9).toFixed(2), 'miedoso', K.foeDraw(B(p), j, t, 0.1).toFixed(2)]); quita([o]); window.fichaDe = p; }
      { // un lobo la ataca y un perro se lo saca de encima
        const p = P[1], l = pone('wolf', X + 5, Y), d = pone('elephant', X + 5, Y + 2); hooks.struck(W, TK(), p, l, 0.2); hooks.struck(W, TK() + 5, l, d, 0.2); const t = TK() + 6; out.push(['favor a la elefanta', K.favor(B(p), d, t).toFixed(2), 'la caza', !K.spares(B(p), d, t, true), '|', K.kithText(W, p, t)]); quita([l]);
        // atacan a la que la ayudó: ¿sale? (con el favor y sin él)
        for (const [con, fiera] of [[true, 'wolf'], [false, 'wolf'], [true, 'fox'], [true, 'lion']]) { let va = 0, n = 0; for (const q of P.slice(2)) for (let k = 0; k < 4; k++) { const e = pone('cow', X, Y + 1), w2 = pone(fiera, X + 1, Y + 1), h = W.get(q, 'Position'); h.x = X - 1.5; h.y = Y + 1.5; if (con) K.owes(W, q, e, 0.7, TK(), 'defensa'); B(w2).job = { type: 'Hunt', target: e, t: 0 }; W.get(q, 'Health').hp = W.get(q, 'Health').max; B(q).job = null;
            const o = { Flee: 1 }; S.simulate(0); B(w2).job = { type: 'Hunt', target: e, t: 0 }; const s = ST.standScore({ w: W, tick: TK() + 6 * (n + 1), village: null, grid: g }, q, o); n++; if (s > 0) va++; for (const z of [e, w2]) W.destroy(z); } out.push([fiera, con ? 'le deben un favor a la vaca: la defienden' : 'no le deben nada: la defienden', va, 'de', n]); } }
      return out.map(q => q.map(v => (typeof v === 'object' ? JSON.stringify(v) : v)).join(' ')).join('\n');
    }));
    await ev(() => { const p = W.get(fichaDe, 'Position'); __sb.select?.(fichaDe); return !!p; }); di('partida', await ev(() => { return /"kith":\{"\d+":\{"k":"boar"/.test(__sb.snapshot()) ? 'los recuerdos se guardan' : 'NO SE GUARDAN'; })); await pag.waitForTimeout(400); await pag.getByText('Vida', { exact: true }).first().click().catch(() => {}); await pag.waitForTimeout(300); await pag.screenshot({ path: `${dir}/gente.png` });
  } else {
    di(await ev(async () => {
      const K = await import('/src/ai/kith.js'), S = __sb, out = [], libre = (x, y) => { const i = y * g.w + x; return g.passable(x, y, false) && !g.tree[i] && !g.bush[i] && !g.lakeWet[i] && !g.built[i]; }; let at, bd = 1e9;
      for (let y = 8; y < g.h - 8; y++) for (let x = 14; x < g.w - 14; x++) { let ok = true; for (let b = -2; b <= 2 && ok; b++) for (let a = -6; a <= 6 && ok; a++) ok = libre(x + a, y + b); if (ok) { const d = Math.hypot(x - g.w / 2, y - g.h / 2); if (d < bd) { bd = d; at = [x, y]; } } }
      const [X, Y] = at, pone = (id, x, y) => { const e = spawnA(W, azar, id, x, y, {}), n = W.get(e, 'Needs'); W.get(e, 'Age').ticks = W.get(e, 'Age').max * 0.4; n.hunger = n.thirst = n.energy = n.sleep = 0.95; return e; }, B = e => W.get(e, 'Brain'), quita = L => { for (const e of L) if (W.has(e, 'Position')) W.destroy ? W.destroy(e) : W.remove(e); };
      while (Math.abs((TK() % 3600) / 150 - 10) > 0.4) S.simulate(40);
      const { hooks } = await import('/src/world/mad.js'), { runAway } = await import('/src/ai/witness.js'), senses = await import('/src/ai/senses.js'), rel = await import('/src/ai/witness.js');
      { // un favor: un lobo le pega a la vaca y la elefanta le pega al lobo
        const v = pone('cow', X, Y), l = pone('wolf', X + 1, Y), f = pone('elephant', X + 2, Y); S.simulate(1); hooks.struck(W, TK(), v, l, 0.1); hooks.struck(W, TK() + 5, l, f, 0.2);
        const b = B(v), t = TK() + 6; out.push(['favor', K.favor(b, f, t).toFixed(2), 'rencor al lobo', K.grudge(b, l, t).toFixed(2), 'defendería a la elefanta', rel.tieOf(W, v, f).map(q => typeof q === 'number' ? +q.toFixed(2) : q), 'a otra elefanta', (() => { const o = pone('elephant', X + 3, Y + 1), r = rel.tieOf(W, v, o); quita([o]); return r; })(), K.kithText(W, v, t)]);
        const n0 = senses.reactTo(W, v, { e: l, d: 5, intent: 'quieto' }, 7, t), l2 = pone('wolf', X + 1, Y + 1), n1 = senses.reactTo(W, v, { e: l2, d: 5, intent: 'quieto' }, 7, t); out.push(['a 5 casillas, el lobo que la atacó:', n0, 'otro lobo:', n1]); quita([v, l, f, l2]); }
      { // el cazador y la presa que lo lastimó
        const l = pone('wolf', X, Y), c = pone('deer', X + 3, Y), d = pone('deer', X + 5, Y); W.get(l, 'Needs').hunger = 0.4; S.simulate(1); const cual = () => { let r = {}; for (let i = 0; i < 20; i++) { const p = senses.preyNear(W, l, 12, TK() + i * 700); r[p?.e === c ? 'el de cerca' : p?.e === d ? 'el otro' : p ? 'ajeno' : 'nada'] = (r[p?.e === c ? 'el de cerca' : p?.e === d ? 'el otro' : p ? 'ajeno' : 'nada'] ?? 0) + 1; } return r; };
        const antes = cual(); K.harmed(W, TK(), l, c, 0.3); K.harmed(W, TK() + 1, l, c, 0.3); out.push(['presa elegida antes', antes, 'después de que lo pateó', cual()]); quita([l, c, d]); }
      { // dos amigas separadas: ¿la busca?
        let va = 0, n = 8; for (let i = 0; i < n; i++) { const a = pone('cow', X - 5, Y), b = pone('cow', X + 6, Y); B(a).eth = { kith: { [b]: { k: 'cow', me: 'cow', p: 0.8, f: 0, g: 0, at: TK(), x: X + 6, y: Y, seen: TK() } } }; let s = 0; for (let k = 0; k < 500 && !s; k++) { S.simulate(1); if (B(a)?.job?.type === 'SeekPal') s = 1; } va += s; if (!i) out.push(['piensa', K.kithThought(W, a, TK())]); quita([a, b]); } out.push([`la va a buscar ${va} de ${n}`]); }
      { // muere la amiga
        const a = pone('cow', X, Y), b = pone('cow', X + 1, Y); S.simulate(1); B(a).eth = { kith: { [b]: { k: 'cow', me: 'cow', p: 0.8, f: 0, g: 0, at: TK(), x: X, y: Y, seen: TK() } } }; const s0 = W.get(a, 'Vital')?.stress ?? 0; W.get(b, 'Health').hp = 0; W.get(b, 'Health').cause = 'lobo'; S.simulate(130); out.push(['murió la amiga: nervios', s0, '→', W.get(a, 'Vital')?.stress, K.kithText(W, a, TK()), K.kithThought(W, a, TK())]); quita([a]); }
      return out.map(q => q.map(v => (typeof v === 'object' ? JSON.stringify(v) : v)).join(' ')).join('\n');
    }));
  }
  await pag.close();
}
console.log(malo.length ? 'ERRORES\n' + [...new Set(malo)].join('\n').slice(0, 2500) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
