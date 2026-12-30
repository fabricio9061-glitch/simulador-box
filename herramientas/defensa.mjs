// ¿Al que le pegan se ocupa del que le pega? node herramientas/defensa.mjs [carpeta]
// Por cada pareja (el que está en lo suyo < el que lo ataca) arma un claro, pone al primero a cazar, comer, tomar agua o dormir, y le hace pegar. Anota qué hace en los 60 pasos
// siguientes: pelea, se va, o «sigue»: sigue con lo suyo, que es lo que no puede pasar (ai/struck.js). VECES=3. ESCENA=wolf<cow,atomo<coloso. PARTE=0/4 reparte la lista. AGUA=1: los dos en el mar, a unas casillas de la orilla (AGUA=2, en una laguna). NOCHE=1: de noche. GIGANTES=1: solo los dos mutantes, con capturas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/defensa', { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +(process.env.SEMILLA ?? 2026));
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 }).catch(() => { console.log('no arrancó', malo.slice(0, 4)); process.exit(1); });
await pag.evaluate(async ([AGUA, NOCHE]) => {
  const S = __sb, g = S.grid, w = S.world; S.clock.speed = 0; for (let i = 0; i < 4000 && Math.abs(S.clock.hour - (NOCHE ? 22 : 10)) > 0.1; i++) S.simulate(1);
  const sp = await import('/src/entities/spawn.js'), cr = await import('/src/world/critters.js'), T = await import('/src/ai/temper.js'), isle = await import('/src/world/ice-isle.js'), { SPECIES } = await import('/src/data/species.js');
  let best = null, bs = 1e9;
  for (let y = 12; y < g.h - 12; y += 2) for (let x = 14; x < g.w - 14; x += 2) { if (isle.isleAt(g, x, y)) continue; let bad = 0; for (let b = -9; b <= 9; b++) for (let a = -12; a <= 12; a++) { const i = (y + b) * g.w + x + a; bad += !g.passable(x + a, y + b) || g.lakeWet?.[i] || g.built[i] ? 1 : g.tree[i] || g.bush?.[i] ? 0.6 : 0; } if (bad < bs) { bs = bad; best = [x, y]; } }
  const mojado = (x, y) => { const i = y * g.w + x; return g.inside(x, y) && g.lakeWet?.[i] && !!g.lakes[g.lakeId[i]]?.sea === (AGUA === 1); };
  if (AGUA) { bs = 1e9; for (let y = 14; y < g.h - 14; y++) for (let x = 14; x < g.w - 14; x++) { if (!mojado(x, y) || isle.isleAt(g, x, y)) continue; let k = 0, land = 9; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) if (Math.hypot(a, b) < 8) { if (mojado(x + a, y + b)) k++; else if (g.passable(x + a, y + b, false)) land = Math.min(land, Math.hypot(a, b)); } const v = Math.abs(land - (AGUA === 1 ? 5 : 3)) * 20 - k; if (land < 9 && v < bs) { bs = v; best = [x, y]; } } }
  else for (let y = best[1] - 9; y <= best[1] + 9; y++) for (let x = best[0] - 12; x <= best[0] + 12; x++) { const i = y * g.w + x; g.tree[i] = 0; if (g.bush) g.bush[i] = 0; }
  const rng = Object.assign(() => Math.random(), { gauss: () => 0 }), isE = x => typeof x === 'number', B = x => isE(x) ? w.get(x, 'Brain') : x, P = x => isE(x) ? w.get(x, 'Position') : x, [bx, by] = best;
  const vivo = x => isE(x) ? w.has(x, 'Health') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone, hp = x => isE(x) ? w.get(x, 'Health').hp / w.get(x, 'Health').max : x.vh ?? 1;
  const clear = () => { for (const e of [...w.query('Species', 'Position')]) if (Math.hypot(P(e).x - bx, P(e).y - by) < 26) w.destroy(e); for (const c of g.critters) if (Math.hypot(c.x - bx, c.y - by) < 26) c.gone = true; S.simulate(1); };
  const make = (k, x, y, need = {}) => {
    let o; if (k === 'atomo' || k === 'coloso' || k === 'lobizon') {
      if (k === 'lobizon') { o = sp.spawnAnimal(w, rng, 'wolf', x, y, { ageFrac: 0.4, sex: 'M' }); S.mutate(o); }
      else if (k === 'coloso') { o = sp.spawnAnimal(w, rng, 'gorilla', x, y, { ageFrac: 0.4, sex: 'M' }); S.mutate(o); }
      else { const old = new Set(g.critters); cr.releaseHunter(g, 'lizard', x, y, rng, w); const c = [...g.critters].find(q => !old.has(q) && q.k === 'lizard'); if (!c) return null; S.simulate(3); c.young = false; c.preg = null; o = c.e; const r = S.mutate(c); if (r !== 'ok') return null; }
      if (o == null) return null; S.simulate(175); if (!vivo(o)) return null; B(o).eth.roar = false; Object.assign(P(o), { x: x + 0.5, y: y + 0.5 });
    } else if (SPECIES[k]) o = sp.spawnAnimal(w, rng, k, x, y, { ageFrac: 0.45, sex: 'M' });
    else { const old = new Set(g.critters); cr.releaseHunter(g, k, x, y, rng, w); o = [...g.critters].find(q => !old.has(q) && q.k === k); for (const c of g.critters) if (!old.has(c) && c !== o) c.gone = true; if (!o) return null; o.vf = o.vw = o.ve = 0.9; }
    if (AGUA) { P(o).x = x + 0.5; P(o).y = y + 0.5; if (isE(o) && !w.get(o, 'Mover').swim) w.get(o, 'Mover').swim = 1; }
    if (isE(o)) Object.assign(w.get(o, 'Needs'), { hunger: 0.8, thirst: 0.9, energy: 0.9, ...need }); return o;
  };
  const job = o => isE(o) ? B(o).job?.type ?? '-' : o.wrath ? `wrath:${o.wrath.st}` : o.panic ? 'panic' : o.s;
  window.D = { clear, make, vivo, hp, P, B, job, at: best,
    one(a, b, how) {                                                       // how: caza, come, duerme
      clear(); const x = make(a, bx, by, how === 'duerme' ? { energy: 0.12 } : how === 'caza' || how === 'come' ? { hunger: 0.3 } : {}); if (x == null) return 'no salió';
      const prey = how === 'caza' ? make('rabbit', bx + 4, by) : null; if (!isE(x) && how !== 'duerme') x.vf = 0.3;
      for (let i = 0; i < (AGUA ? 6 : 45); i++) S.simulate(1);
      const before = job(x), y = make(b, Math.floor(P(x).x) + (P(x).x > bx ? -1 : 1), Math.floor(P(x).y)); if (y == null || !vivo(x) || !vivo(y)) return 'no salió';
      if (isE(y)) B(y).nextThink = S.clock.tick + 400; const key = isE(y) ? y : y.e; let ans = null, seen = {}, d0 = Math.hypot(P(x).x - P(y).x, P(x).y - P(y).y);
      const h0 = hp(y), eth0 = JSON.stringify(Object.keys(g.eth ?? {}).filter(k => /^contestaNadando|^mutanteAgua/.test(k)).map(k => g.eth[k]));
      T.strike(w, g, rng, S.clock.tick, y, x, { v: 1, fear: 0, why: 'lugar' });
      for (let t = 0; t < 60 && vivo(x) && vivo(y); t++) {
        S.simulate(1); if (isE(y)) B(y).nextThink = S.clock.tick + 400; const j = isE(x) && w.get(x, 'Mover').swim && !B(x).job ? 'nada' : job(x); seen[j] = (seen[j] ?? 0) + 1; const jb = isE(x) ? B(x).job : null, d = Math.hypot(P(x).x - P(y).x, P(x).y - P(y).y);
        if (['Charge', 'Savage', 'AtomBlast', 'StandGround', 'Protect', 'Mob', 'Threaten', 'Contest', 'Stand', 'Defend', 'PetHiss', 'PetScrap', 'FaceOff', 'LoboHunt', 'SobekHunt', 'AraHunt'].includes(j) && (jb?.foe == null || jb.foe === key) || /wrath:(charge|face)/.test(j) || jb?.type === 'Hunt' && jb.target === key || jb?.type === 'MutantSwim' && jb.sea?.id === key || JSON.stringify(Object.keys(g.eth ?? {}).filter(k => /^contestaNadando|^mutanteAgua/.test(k)).map(k => g.eth[k])) !== eth0) { ans = 'pelea'; break; }
        if (['Flee', 'Retreat', 'LeadAway', 'Hide', 'PlayDead', 'DiveAway'].includes(j) || j === 'panic' || x.aw || ['shell', 'curl', 'flee', 'still', 'rear', 'home'].includes(j)) ans = 'se va'; else if (!ans && d > d0 + (AGUA ? 1.2 : 2.5)) ans = 'se va';
      }
      return `${ans ?? (vivo(x) ? 'SIGUE' : 'murió')} [${before} → ${Object.keys(seen).join(',')}]`;
    } };
}, [+(process.env.AGUA ?? 0), !!process.env.NOCHE]);
if (!process.env.GIGANTES) {
  const [parte, partes] = (process.env.PARTE ?? '0/1').split('/').map(Number), L = (process.env.ESCENA?.split(',') ?? ['wolf<cow', 'wolf<bear', 'wolf<elephant', 'bear<wolf', 'bear<lion', 'lion<elephant', 'lion<wolf', 'fox<wolf', 'boar<bear', 'boar<wolf', 'cow<wolf', 'deer<wolf', 'moose<wolf', 'elephant<lion', 'elephant<chicken', 'sheep<fox', 'goat<cow', 'chicken<fox', 'rabbit<chicken', 'mouse<chicken', 'gorilla<lion', 'dog<wolf', 'cat<dog', 'ratel<lion', 'aardvark<lion', 'meerkat<fox', 'otter<fox', 'snake<cow', 'human<cow', 'human<wolf', 'jaguar<bear', 'jaguar<cow', 'polar<bear', 'anteater<wolf', 'monkey<cow', 'caiman<bear', 'hedgehog<cow', 'tortoise<cow', 'crab<fox', 'bigfoot<bear', 'wolf<jaguar', 'atomo<coloso', 'coloso<atomo', 'atomo<elephant', 'coloso<bear']).filter((_, i) => i % partes === parte);
  let bad = 0, n = 0; for (const p of L) for (const how of ['caza', 'come', 'duerme']) { const r = {}; for (let k = 0; k < +(process.env.VECES ?? 3); k++) { const [a, b] = p.split('<'); let s; try { s = await pag.evaluate(([a, b, h]) => D.one(a, b, h), [a, b, how]); } catch (e) { s = `ERROR ${String(e).slice(0, 300)}`; } r[s] = (r[s] ?? 0) + 1; n++; if (/SIGUE|ERROR/.test(s)) bad++; } console.log(`${p} ${how}: ${Object.entries(r).map(([s, c]) => `${c}x ${s}`).join(' | ')}`); }
  console.log(`${bad} de ${n} siguieron con lo suyo o fallaron`);
} else {
  const r = await pag.evaluate(() => { D.clear(); const [x, y] = D.at, a = D.make('atomo', x - 6, y), b = D.make('coloso', x + 7, y); window.X = [a, b]; D.make('rabbit', x - 9, y); D.make('cow', x - 10, y + 2); return X; }); console.log('gigantes', r);
  for (let k = 0; k < 8; k++) {
    const s = await pag.evaluate(() => { __sb.simulate(25); const o = X.map(e => D.vivo(e) ? `${__sb.world.get(e, 'Species').id} ${(D.hp(e) * 100).toFixed(0)}% ${D.job(e)} «${D.B(e).job?.label ?? D.B(e).label ?? ''}» contra ${X.includes(D.B(e).job?.foe) ? 'el otro' : D.B(e).job?.foe ?? '-'}` : 'murió'); const e = X.find(e => D.vivo(e)); if (e != null) { const q = X.filter(D.vivo).map(D.P), p = { x: q.reduce((a, b) => a + b.x, 0) / q.length, y: q.reduce((a, b) => a + b.y, 0) / q.length }, s = document.querySelector('.stage'), c = __sb.cam; document.querySelector('#toast').hidden = true; c.z = 6; c.x = s.clientWidth / 2 - p.x * 36; c.y = s.clientHeight / 2 - (p.y - 1.5) * 36; } return o; }); console.log(k, ...s); await pag.waitForTimeout(250); await pag.screenshot({ path: `${salida}/g${String(k).padStart(2, '0')}.png` });
  }
}
if (malo.length) console.log('ERRORES', malo.slice(0, 5)); await nav.close(); srv.close();
