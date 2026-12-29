// Qué hacen los demás cuando uno enloquece (ai/temper.js, ai/witness.js): node herramientas/locura.mjs [carpeta]
// Arma grupos en un claro, enloquece a uno y anota, por cada golpe, qué hizo el golpeado y qué hicieron los que lo vieron en los 90 pasos siguientes.
// Las doce tardan unos 5 minutos seguidas: conviene partirlas en tres con ESCENA y correrlas a la vez.
// ESCENA=osos-polares,manada: solo esas. VECES=3. FOTOS=1: además una captura de cada una cuando la madre o los suyos llegan al loco, que va por la cría.
// «nada» es lo que no puede pasar: ni pelea, ni se va, ni se pone en guardia. Dice también cuánto lastimaron al loco.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/locura', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +(process.env.SEMILLA ?? 2026));
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 }).catch(() => { console.log('no arrancó', malo.slice(0, 4)); process.exit(1); });
await pag.evaluate(async () => {
  const S = __sb, g = S.grid, w = S.world; S.clock.speed = 0; for (let i = 0; i < 4000 && Math.abs(S.clock.hour - 11) > 0.1; i++) S.simulate(1);
  const F = await import('/src/world/frenzy.js'), mad = await import('/src/world/mad.js'), sp = await import('/src/entities/spawn.js'), cr = await import('/src/world/critters.js'), { SPECIES } = await import('/src/data/species.js');
  let best = null, bs = 1e9;
  for (let y = 12; y < g.h - 12; y += 2) for (let x = 14; x < g.w - 14; x += 2) { let bad = 0; for (let b = -9; b <= 9; b++) for (let a = -12; a <= 12; a++) { const i = (y + b) * g.w + x + a; bad += !g.passable(x + a, y + b) || g.lakeWet?.[i] || g.built[i] ? 1 : g.tree[i] || g.bush?.[i] ? 0.6 : 0; } if (bad < bs) { bs = bad; best = [x, y]; } }
  for (let y = best[1] - 9; y <= best[1] + 9; y++) for (let x = best[0] - 12; x <= best[0] + 12; x++) { const i = y * g.w + x; g.tree[i] = 0; if (g.bush) g.bush[i] = 0; }
  const rng = Object.assign(() => Math.random(), { gauss: () => 0 }), isE = x => typeof x === 'number', B = x => isE(x) ? w.get(x, 'Brain') : x, P = x => isE(x) ? w.get(x, 'Position') : x;
  const vivo = x => isE(x) ? w.has(x, 'Health') && w.has(x, 'Position') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone, hp = x => !vivo(x) ? 0 : isE(x) ? w.get(x, 'Health').hp / w.get(x, 'Health').max : x.vh ?? 1;
  const kind = x => isE(x) ? w.get(x, 'Species')?.id ?? '?' : x.k;
  window.Q = { all: [], bs,
    clear() { for (const e of [...w.query('Species', 'Position')]) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - best[0], p.y - best[1]) < 22) w.destroy(e); } for (const e of [...w.query('Carcass', 'Position')]) w.destroy(e); for (const c of g.critters) if (Math.hypot(c.x - best[0], c.y - best[1]) < 22) c.gone = true; S.simulate(1); Q.all = []; },
    make(s, x, y, mom, dad) {                                             // 'cow', 'cow:M', 'cow:cria'
      const [k, t] = s.split(':'), kid = t === 'cria', sex = t === 'M' || t === 'F' ? t : undefined; let o;
      if (SPECIES[k]) { o = sp.spawnAnimal(w, rng, k, x, y, { ageFrac: kid ? 0.01 : 0.4, sex: kid ? undefined : sex, mother: kid ? mom : null }); const f = w.get(o, 'Family'); if (kid && dad != null) f.father = dad; Object.assign(w.get(o, 'Needs'), { hunger: 0.9, thirst: 0.9, energy: 0.9 }); }
      else { const old = new Set(g.critters); if (k === 'duck' || k === 'frog') cr.releaseCritters(g, k, x, y, rng); else cr.releaseHunter(g, k, x, y, rng, w); const N = [...g.critters].filter(c => !old.has(c) && c.k === k); o = N[0]; for (const c of N.slice(1)) c.gone = true; if (!o) return null; o.vf = o.vw = o.ve = 0.9; if (sex) o.sex = sex; if (kid) { o.young = true; o.mom = mom; o.born = S.clock.tick; o.sz = 0.4; } }
      Q.all.push(o); return o; },
    async run(names, madName, sims, shot, atKid) {
      Q.clear(); const [bx, by] = best, objs = []; let mom = null, dad = null;
      names.forEach((s, i) => { const a = i * 2.4, r = 2.2 + 0.55 * i ** 0.8, x = Math.round(bx + Math.cos(a) * r * 1.3), y = Math.round(by + Math.sin(a) * r), kid = /:cria/.test(s), q = kid && mom != null ? P(mom) : null, o = Q.make(s, q ? Math.floor(q.x) + 1 : x, q ? Math.floor(q.y) : y, mom, dad); if (o == null) return; objs.push(o); if (/:F/.test(s)) mom = o; if (/:M/.test(s)) dad = o; });
      const x = Q.make(madName, bx, by); S.simulate(30); F.goMad(w, isE(x) ? { e: x } : { c: x }, S.clock.tick); mad.madAbout(S.clock.tick); Q.x = x;
      const kids = objs.filter(o => isE(o) ? w.get(o, 'Family')?.mother != null : o.young), mum = {}; for (const i of objs) if (!kids.includes(i)) mum[kind(i)] = { pelea: 0, huye: 0, guardia: 0, id: i };
      const st = new Map(objs.map(o => [o, { hp: hp(o), id: kind(o), kid: isE(o) ? sp.lifeStage(w, o) === 'young' : !!o.young, acts: [] }])), ev = [], h0 = hp(x), res = {};
      const act = o => { if (!vivo(o)) return null; const b = B(o); if (isE(o)) { const j = b.job?.type; return ['Charge', 'Protect', 'Defend', 'Stand', 'StandGround', 'Mob'].includes(j) ? 'pelea' : ['Flee', 'Retreat', 'LeadAway', 'Hide', 'DiveAway', 'TreeHide'].includes(j) ? 'huye' : j === 'Threaten' || j === 'Alert' ? 'guardia' : null; } return b.wrath?.st === 'charge' ? 'pelea' : b.panic || b.run || b.bolt > S.clock.tick || ['fly', 'under', 'home', 'climb', 'hunted', 'dive'].includes(b.s) ? 'huye' : b.wrath?.st === 'face' || b.s === 'shell' ? 'guardia' : null; };
      for (let t = 0; t < sims && vivo(x); t++) {
        if (atKid && kids[0] != null && vivo(kids[0]) && B(x).mad) { B(x).mad.foe = F.keyOf(kids[0]); B(x).mad.hits = 0; }
        S.simulate(1); mad.madAbout(S.clock.tick); const px = P(x); for (const k in mum) { const a = act(mum[k].id); if (a) mum[k][a]++; }
        for (const [o, s] of st) { if (s.dead) continue; const h = hp(o), d = vivo(o) ? Math.hypot(P(o).x - px.x, P(o).y - px.y) : 0;
          for (const E of ev) if (t - E.t <= 90) for (const r of E.who) if (r.o === o) { const a = act(o); if (a === 'pelea' || a && r.a !== 'pelea') r.a = a === 'guardia' && r.a === 'huye' ? 'huye' : a; if (!isE(o) && d > r.d + 2 && r.a !== 'pelea') r.a = 'huye'; if (h < s.hp && r.rol !== 'golpeado') r.hit = 1; }
          if (h < s.hp - 0.004 && B(x).mad && (Math.hypot((P(o)?.x ?? px.x) - px.x, (P(o)?.y ?? px.y) - px.y) < 3 || !vivo(o))) { const q = vivo(o) ? P(o) : px, E = { t, v: s.id, kid: s.kid, dead: !vivo(o), who: [] };
            for (const [k, z] of st) if (vivo(k)) { const p = P(k), dd = Math.hypot(p.x - q.x, p.y - q.y), m = (isE(o) ? w.get(o, 'Family')?.mother : o.mom) === k; if (k === o || dd < 7) E.who.push({ o: k, id: z.id, kid: z.kid, d: Math.hypot(p.x - px.x, p.y - px.y), rol: k === o ? 'golpeado' : m ? 'madre' : z.id === s.id ? 'de los suyos' : 'testigo', a: null }); }
            ev.push(E);
          }
          s.hp = h; if (!vivo(o)) s.dead = 1; }
        if (shot) Q.stop = Object.values(mum).some(m => ['pelea'].includes(act(m.id)) && vivo(m.id) && Math.hypot(P(m.id).x - px.x, P(m.id).y - px.y) < 2.1);
        if (Q.stop) { Q.stop = 0; S.simulate(shot); break; }
      }
      for (const E of ev) for (const r of E.who) { const k = `${r.rol}: ${r.id}${r.kid ? ' (cría)' : ''}`, R = res[k] ??= { pelea: 0, huye: 0, guardia: 0, murió: 0, nada: 0 }; R[r.a ?? (vivo(r.o) ? 'nada' : 'murió')]++; }
      if (shot) { const s = document.querySelector('.stage'), c = S.cam, p = P(x); c.z = 8; c.x = s.clientWidth / 2 - p.x * 6 * c.z; c.y = s.clientHeight / 2 - p.y * 6 * c.z; }
      return { mum: Object.fromEntries(Object.entries(mum).map(([k, m]) => [k, [m.pelea, m.huye, m.guardia, vivo(m.id) ? 1 : 0]])), cria: kids.filter(vivo).length, golpes: ev.length, muertos: [...st.values()].filter(s => s.dead).length, de: st.size, loco: +(h0 - hp(x)).toFixed(2), res };
    } };
});
const E = { 'osos-polares': [['polar:M', 'polar:F', 'polar:cria'], 'elephant:M'], 'elefantes': [['elephant:F', 'elephant:cria', 'elephant:F', 'elephant:F'], 'elephant:M'], 'osos': [['bear:F', 'bear:cria', 'bear:M'], 'elephant:M'], 'manada': [['cow:F', 'cow:cria', 'cow:F', 'cow:M', 'deer:F', 'deer:cria'], 'elephant:M'],
  'cazadores': [['lion:F', 'lion:cria', 'lion:M', 'wolf:F', 'wolf:cria', 'wolf:M'], 'elephant:M'], 'jaguar-loco': [['cow:F', 'cow:cria', 'deer:F', 'sheep:F', 'boar:F', 'boar:cria'], 'jaguar'], 'polar-loco': [['polar:F', 'polar:cria', 'cow:F', 'wolf:M', 'fox:F'], 'polar:M'], 'lobo-loco': [['wolf:F', 'wolf:cria', 'wolf:M', 'sheep:F', 'sheep:cria', 'goat:F'], 'wolf:M'],
  'chicos': [['jaguar:F', 'jaguar:cria', 'anteater:F', 'tortoise', 'penguin', 'monkey', 'duck', 'seal', 'hedgehog', 'caiman'], 'elephant:M'], 'gorilas': [['gorilla:F', 'gorilla:cria', 'gorilla:F', 'gorilla:M', 'pig:F', 'pig:cria'], 'bear:M'], 'gallina-loca': [['chicken:F', 'chicken:cria', 'cow:F', 'rabbit', 'fox:F'], 'chicken:M'], 'jabali-loco': [['boar:F', 'boar:cria', 'moose:F', 'moose:cria', 'goat:F', 'goat:cria', 'dog:F'], 'boar:M'] };
const veces = +(process.env.VECES ?? 3), sum = {};
// PARTE=crias: el loco va derecho a la cría. Por cada madre, cuántas veces de VECES peleó, cuántas solo escapó y cuántas no hizo nada. LOCO=elephant:M,bear:M y MADRES=polar,cow para elegir.
if (process.env.PARTE === 'crias') {
  for (const loco of (process.env.LOCO ?? 'elephant:M,bear:M').split(',')) for (const k of (process.env.MADRES ?? 'polar,bear,elephant,cow,deer,wolf,lion,jaguar,gorilla,chicken,boar,moose,sheep,goat,anteater,pig').split(',')) {
    const n = { pelea: 0, huye: 0, guardia: 0, nada: 0 }; let kid = 0, mad = 0, die = 0;
    for (let i = 0; i < veces; i++) { const r = await pag.evaluate(([a, b]) => Q.run(a, b, 500, 0, true), [[`${k}:F`, `${k}:cria`], loco]), m = r.mum[k]; if (!m) continue; n[m[0] ? 'pelea' : m[1] ? 'huye' : m[2] ? 'guardia' : 'nada']++; kid += r.cria; mad += r.loco; die += !m[3]; }
    console.log(`${loco.padEnd(11)} ${k.padEnd(9)} pelea ${n.pelea}  huye ${n.huye}  guardia ${n.guardia}  nada ${n.nada}  | crías vivas ${kid}/${veces}, madres muertas ${die}, al loco ${(mad / veces * 100).toFixed(0)}%`);
  }
  await nav.close(); console.log(malo.length ? [...new Set(malo)].slice(0, 6).join('\n') : 'Sin errores'); process.exit(malo.length ? 1 : 0);
}
for (const k of process.env.ESCENA?.split(',') ?? Object.keys(E)) {
  const A = {}; let g = 0, m = 0, l = 0, n = 0;
  for (let i = 0; i < veces; i++) { const r = await pag.evaluate(([a, b]) => Q.run(a, b, 1500), E[k]); g += r.golpes; m += r.muertos; l += r.loco; n += r.de; for (const q in r.res) for (const z in r.res[q]) (A[q] ??= {})[z] = (A[q][z] ?? 0) + r.res[q][z]; }
  console.log(`\n== ${k}: ${g} golpes, ${m} muertos de ${n}, al loco le sacaron ${(l / veces * 100).toFixed(0)}% de vida`);
  for (const q of Object.keys(A).sort()) { console.log('  ' + q.padEnd(32) + Object.entries(A[q]).filter(([, v]) => v).map(([a, b]) => `${a} ${b}`).join(', ')); const rol = q.split(':')[0]; for (const z in A[q]) (sum[rol] ??= {})[z] = (sum[rol][z] ?? 0) + A[q][z]; }
  if (process.env.FOTOS) for (const [i, d] of [14, 50].entries()) { await pag.evaluate(([a, b, d]) => Q.run(a, b, 1500, d, true), [...E[k], d]); await pag.waitForTimeout(700); await pag.addStyleTag({ content: 'body>*:not(.stage){visibility:hidden} .stage *:not(canvas){visibility:hidden!important}' }); await pag.screenshot({ path: `${salida}/${k}-${i + 1}.png` }); }
}
console.log('\nTotal'); for (const r in sum) console.log('  ' + r.padEnd(14) + JSON.stringify(sum[r]));
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} errores:\n${[...new Set(malo)].slice(0, 6).join('\n')}` : '\nSin errores'); process.exit(malo.length ? 1 : 0);
