// Los gestos generales (render/gestures.js): node herramientas/gestos.mjs [carpeta]
// Una lámina por gesto (morder, empujar, agarrar): cada fila es un cuerpo contra otro, y cada columna un momento del golpe.
// Al final, un animal y una raza INVENTADOS acá mismo, sin escribirles ningún gesto: si un cuerpo nuevo no sabe morder, empujar o agarrar, se ve acá.
// Avisa si alguno no llega a tocar al otro, si se estira de más o si algún número sale roto. QUE=fox,cat: solo esos.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/gestos', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); try { if (/vacia/.test(f)) return r.writeHead(200, { 'content-type': 'text/html' }).end('<body>'); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage(), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && malo.push(m.text()));
await pag.goto(`http://127.0.0.1:${srv.address().port}/vacia`);
const r = await pag.evaluate(async que => {
  const v = (await (await fetch('/src/main.js')).text()).match(/const VERSION = '?v?(\d+)/)?.[1] ?? (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], I = p => import(`${p}?v=${v}`);
  const { SPECIES } = await import('/src/data/species.js'), M = await I('/src/render/beasts.js'), G = await I('/src/render/gestures.js'), H = await I('/src/render/rig-human.js'), mind = await import('/src/ai/mind.js');
  for (const f of ['src/data/cerdoli.js', 'src/data/diggers.js', 'src/data/gorilla.js', 'src/data/lion.js', 'src/data/moose.js', 'src/data/otters.js', 'src/data/pets.js', 'src/data/snakes.js']) await import('/' + f + (f.includes('species') ? '' : '?v=' + v)).catch(() => 0);   // las especies que se suman aparte
  // ---- el animal inventado: bajo y larguísimo, de brazos largos y hocico fino. Solo medidas y colores. ----
  const Z = M.BEASTS.wolf;
  M.BEASTS.inventado = { ...Z, W: 60, H: 34, hipX: -8, shX: 7, hipH: 8, shH: 10.5, r: [3.2, 3, 3.4, 4], legs: Z.legs.map(L => ({ ...L, x: L.front ? L.x + 1.5 : L.x - 2, a: L.front ? 4.6 : 2.8, b: L.front ? 4.4 : 2.8, c: L.front ? 3 : 2, w: 3, w2: 2, paw: 3 })), head: M.makeHead({ sk: [2.7, 2.5], sn: [1.6, 0.8, 6.2, 2.4, 1.3], tip: 0.4, nose: '#1a1618', ear: ['round', 1.5], earAt: [-1.6, -2.2], eye: [1.2, -0.4], iris: '#8fe0c0' }), pal: Z.pal };
  SPECIES.inventado = { ...SPECIES.wolf, scale: 1 };
  // ---- la raza inventada: cuerpo cortito, brazos enormes ----
  H.BUILDS.inventada = { adult: { head: 8, headY: 8, sh: 18, hip: 24.5, ank: 29, leg: 5, arm: 9.5, torsoW: 9, stoop: 1 } };
  const col = { fox: '#d0722e', cat: '#8a6a4a', dog: '#b08850', ratel: '#2a2422', otter: '#7a5a40', meerkat: '#c8a070', aardvark: '#b09a88', chicken: '#e8d8b8', rabbit: '#9a8468', cow: '#e8e0d4', sheep: '#e8e2d4', mouse: '#8a7460', wolf: '#8a8a8c', bear: '#6a4a34', elephant: '#8f9098', deer: '#b07a48', inventado: '#5a7a8a' };
  const ALTO = 16, PARES = [['fox', 'chicken'], ['cat', 'mouse'], ['cat', 'dog'], ['dog', 'fox'], ['dog', 'cow'], ['ratel', 'sheep'], ['otter', 'otter'], ['meerkat', 'meerkat'], ['aardvark', 'fox'], ['aardvark', 'cow'], ['chicken', 'chicken'], ['rabbit', 'rabbit'], ['cow', 'dog'], ['elephant', 'cow'], ['inventado', 'rabbit'], ['inventado', 'sheep'], ['inventado', 'cow']].filter(p => !que || que.includes(p[0]));
  const UM = [-8, -3, -1, 0, 2, 4, 6], out = [], hojas = {}, kOf = s => SPECIES[s].scale ?? 1;
  const still = (sp, k) => M.beastFrame(sp, { color: col[sp], shrink: k }), alto = (sp, k) => G.anatomyOf(M.BEASTS[sp]).tall * k;
  const sheet = (rows, cw, ch) => { const c = document.createElement('canvas'); c.width = cw * (UM.length); c.height = ch * rows; const x = c.getContext('2d'); x.fillStyle = '#6fa04c'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false; return [c, x]; };
  for (const way of G.WAYS) {
    const [c, x] = sheet(PARES.length, 120, 62);
    PARES.forEach(([a, b], row) => {
      const ka = kOf(a), kb = kOf(b), D = G.anatomyOf(M.BEASTS[b]), half = (M.BEASTS[b].shX - M.BEASTS[b].hipX) * kb / 2 + 3 * kb, P = M.BEASTS[a], d = (P.shX + 5) * ka + half + 2 * ka, foe = { d, half, tall: alto(b, kb), kin: a === b };
      UM.forEach((u, i) => {
        M.forceWay(way); const id = 1000 + G.WAYS.indexOf(way) * 1000 + row * 10 + i, br = { job: { type: 'Arena', hitAt: mind.tickNow() - u, next: 1e9 }, eth: {} }; let img; for (let f = 0; f < 40; f++) img = M.beastBody(id, { species: a, color: col[a], sex: 'F', shrink: ka, x: 0, y: 0, run: false, brain: br, mover: { path: [] }, t: 1000 + f * 45, face: 1, fps: 60, foe, alpha: 0 });
        const st = M.bodyState(id), ox = i * 120 + 42, oy = row * 62 + 56, q = still(b, kb); x.save(); x.translate(Math.round(ox + d), oy); x.scale(-1, 1); x.drawImage(q, -Math.round(q.width / 2), -q.height + 1); x.restore(); x.drawImage(img, ox - Math.round(img.width / 2), oy - img.height + 1);
        if (u === 0) { const An = G.anatomyOf(st.P), hx = st.head[0] + Math.cos(st.ha) * An.tip, hands = st.legs.filter((L, n) => st.P.legs[n].front && L.hand != null).map(L => L.fx), tip = Math.max(hx, st.head[0] + An.headR, ...hands), chest = st.spine[3][0] + An.girth, gap = d - half - Math.max(tip, chest), neck = Math.hypot(st.head[0] - st.nb[0], st.head[1] - st.nb[1]); out.push([way, a, b, +gap.toFixed(1), +neck.toFixed(1), +(An.nx).toFixed(1)]); if (![gap, neck].every(Number.isFinite)) out.push(['ROTO', way, a, b]); }
      });
    });
    hojas[way] = c.toDataURL();
  }
  M.forceWay(null);
  // ---- los medianos y grandes que tienen golpes propios, contra uno bajito, uno parecido y uno enorme: tienen que acomodarlos igual ----
  const PROPIOS = { wolf: ['nip', 'grip'], bear: ['maul', 'gnaw'], lion: ['swat', 'snap', 'clinch'], gorilla: ['swing', 'slam', 'clinch'], elephant: ['gore', 'ram'], cow: ['ram', 'hook'], sheep: ['ram'], goat: ['ram', 'crash', 'hook'], deer: ['ram', 'hook', 'stomp'], moose: ['stomp', 'hook'], boar: ['slash', 'nip'], pig: ['nip', 'slash'] }, OTROS = ['rabbit', 'sheep', 'moose', 'elephant'];
  const FIL = Object.entries(PROPIOS).filter(([a]) => !que || que.includes(a)).flatMap(([a, L]) => L.map(m => [a, m])), MOM = [-4, 0, 2], cc = document.createElement('canvas'), cx = cc.getContext('2d'); cc.width = OTROS.length * MOM.length * 130; cc.height = FIL.length * 76; cx.fillStyle = '#6fa04c'; cx.fillRect(0, 0, cc.width, cc.height); cx.imageSmoothingEnabled = false;
  FIL.forEach(([a, m], row) => OTROS.forEach((b, bi) => MOM.forEach((u, i) => {
    const ka = kOf(a), kb = kOf(b), half = (M.BEASTS[b].shX - M.BEASTS[b].hipX) * kb / 2 + 3 * kb, P = M.BEASTS[a], d = (P.shX + 5) * ka + half + 2 * ka, foe = { d, half, tall: alto(b, kb), kin: false }, id = 9000 + row * 100 + bi * 10 + i, now = mind.tickNow(), br = { job: u < 0 ? { type: 'Protect', move: m, next: now - u, hitAt: -99 } : { type: 'Protect', did: m, move: m, hitAt: now - u, next: 1e9 }, eth: {} };
    let img; for (let f = 0; f < 50; f++) img = M.beastBody(id, { species: a, act: m, color: col[a], sex: 'M', shrink: ka, x: 0, y: 0, run: false, brain: br, mover: { path: [] }, t: 1000 + f * 45, face: 1, fps: 60, foe, alpha: 0 });
    const st = M.bodyState(id), ox = (bi * MOM.length + i) * 130 + 42, oy = row * 76 + 70, q = still(b, kb); cx.save(); cx.translate(Math.round(ox + d), oy); cx.scale(-1, 1); cx.drawImage(q, -Math.round(q.width / 2), -q.height + 1); cx.restore(); cx.drawImage(img, ox - Math.round(img.width / 2), oy - img.height + 1);
    if (u === 0) { const An = G.anatomyOf(st.P), H = [[st.head[0] + An.headR, st.head[1]], ...(An.trunk ? [[st.head[0] + 14 * st.P.k ** 2 / 2, st.head[1] + 9 * st.P.k ** 2 / 2]] : []), [st.head[0] + Math.cos(st.ha) * An.tip, st.head[1] + Math.sin(st.ha) * An.tip], ...(['cow', 'sheep', 'goat', 'deer', 'moose'].includes(a) ? [[st.head[0] + An.headR + 4 * ka, st.head[1]]] : []), ...st.legs.filter((L, n) => st.P.legs[n].front && L.fy < -0.6).map(L => [L.fx, L.fy])], x0 = d - half, over = Math.min(...H.map(([hx, hy]) => Math.max(-hy - foe.tall, 0, foe.tall * 0.2 + hy) + Math.max(0, x0 - hx))), neck = Math.hypot(st.head[0] - st.nb[0], st.head[1] - st.nb[1]); out.push(['propio', a + ' ' + m, b, +over.toFixed(1), +neck.toFixed(1)]); }
  }))); hojas.propios = cc.toDataURL();
  // ---- las criaturas medianas y grandes de cuerpo entero (bodies.js, cold-bodies.js) ----
  const C = await I('/src/render/critter-rig.js'), K = await I('/src/render/critters.js'), kit = await I('/src/render/rig-kit.js'), CRI = { jaguar: ['swat', 'crunch'], polar: ['maul', 'slam', 'gnaw'], caiman: ['bite', 'grab'], anteater: ['grab', 'shove', null] };
  const FC = Object.entries(CRI).filter(([a]) => !que || que.includes(a)).flatMap(([a, L]) => L.map(m => [a, m])), c3 = document.createElement('canvas'), x3 = c3.getContext('2d'); c3.width = OTROS.length * MOM.length * 130; c3.height = Math.max(1, FC.length * 76); x3.fillStyle = '#6fa04c'; x3.fillRect(0, 0, c3.width, c3.height); x3.imageSmoothingEnabled = false;
  FC.forEach(([a, m], row) => OTROS.forEach((b, bi) => MOM.forEach((u, i) => {
    const sc = K.SIZE[a] ?? 1, kb = kOf(b), halfW = (M.BEASTS[b].shX - M.BEASTS[b].hipX) * kb / 2 + 3 * kb, front = { jaguar: 13, polar: 15, caiman: 20, anteater: 14 }[a] * sc, d = front * 0.92 + halfW, foe = { d: d / sc, half: halfW / sc, tall: alto(b, kb) / sc, kin: false }, T0 = mind.tickNow(), limb = a === 'caiman' || a === 'anteater';
    const c = { k: a, s: 'walk', x: 0, y: 0, z: 0, ph: 0.37, face: 1, sex: 'M', sz: 1, spo: m == null ? { st: 'me' } : { st: 'fight', move: m, did: u < 0 ? null : m, next: u < 0 ? T0 - u : 1e9, hitAt: u < 0 ? -99 : T0 - u, foe: { d: d / 32, half: halfW / 32, kin: false } } }, o = { fps: 60, size: 32 * sc / 32, tick: T0, alpha: 0, foe, blow: m == null ? null : u, way: limb ? m : undefined }; let r; for (let f = 0; f < 50; f++) r = C.critterRig(c, 0, 0, 0, 1000 + f * 45, o);
    const ox = (bi * MOM.length + i) * 130 + 42, oy = row * 76 + 70, q = still(b, kb); x3.save(); x3.translate(Math.round(ox + d), oy); x3.scale(-1, 1); x3.drawImage(q, -Math.round(q.width / 2), -q.height + 1); x3.restore(); x3.drawImage(r.img, Math.round(ox - (r.ax + 1) * sc), Math.round(oy - (r.ay + 1) * sc), r.img.width * sc, r.img.height * sc);
    if (u === 0 && m) { const B = kit.recall(c).body, tip = { jaguar: 4.2, polar: 4.8, caiman: 8.2, anteater: 2 }[a], H = [[B.head[0] + Math.cos(B.ha) * tip, B.head[1] + Math.sin(B.ha) * tip], [B.head[0], B.head[1]], ...B.legs.slice(2).filter(L => L.fy < -0.6).map(L => [L.fx, L.fy])], x0 = foe.d - foe.half, over = Math.min(...H.map(([hx, hy]) => Math.max(-hy - foe.tall, 0) + Math.max(0, x0 - hx))); out.push(['propio', a + ' ' + m, b, +over.toFixed(1), +Math.hypot(B.head[0] - B.nb[0], B.head[1] - B.nb[1]).toFixed(1)]); }
  }))); hojas.criaturas = c3.toDataURL();
  const RAZAS = [['human', undefined], ['orc', 'orc'], ['dwarf', 'dwarf'], ['elf', 'elf'], ['alien', 'alien'], ['inventada', 'inventada']], piel = { orc: '#7a9a5a', elf: '#e8c8a8', alien: '#9ab8a8', dwarf: '#d09a78', inventada: '#8a78b0' };
  const look = r => ({ color: '#a05a3a', skin: piel[r] ?? '#e0a880', hair: '#4a3020', race: r, lamp: '#8fe0ff' }), CONTRA = [['persona', 21], ['oveja', 13], ['gallina', 7]];
  for (const way of [...G.PEOPLE, 'bite']) {
    const UU = way === 'bite' ? [-8, -3, -1, 0, 3, 6, 10] : [-4.4, -2.5, -1, 0, 1.5, 3, 4.2], [c, x] = sheet(RAZAS.length * CONTRA.length, 90, 50);
    RAZAS.forEach(([n, race], ri) => CONTRA.forEach(([m, tall], ci) => UU.forEach((u, i) => {
      const id = `${way}${n}${m}${i}`, half = m === 'persona' ? 5 : m === 'oveja' ? 10 : 5, d = 10 + half; let img; const key = { id }, L = look(race); if (way === 'bite') L.z = 1;
      for (let f = 0; f < 6; f++) img = H.humanRig(key, { x: 0, y: 0, t: 1 + f * 0.05, look: L, sex: 'M', dir: 'side', seed: 0.37, fps: 60, ...(way === 'bite' ? { zombie: { u, gap: d - half, low: Math.max(0, 1 - tall / 18), tall, foe: true, rise: 9 } } : { gesture: { way, u, pre: 4.5, end: 4.5, gap: d - half, tall } }) });
      const ox = i * 90 + 30, oy = (ri * CONTRA.length + ci) * 50 + 46, q = m === 'persona' ? H.humanFrame(look(undefined), 'F', { dir: 'side' }) : still(m === 'oveja' ? 'sheep' : 'chicken', kOf(m === 'oveja' ? 'sheep' : 'chicken')); x.save(); x.translate(ox + d, oy); x.scale(-1, 1); x.drawImage(q, -Math.round(q.width / 2), -q.height + (m === 'persona' ? 3 : 1)); x.restore(); x.drawImage(img, ox - Math.round(img.width / 2), oy - img.height + 3);
    }))); hojas['gente-' + way] = c.toDataURL();
  }
  return { out, hojas };
}, process.env.QUE?.split(','));
for (const [k, d] of Object.entries(r.hojas)) await writeFile(`${salida}/${k}.png`, Buffer.from(d.split(',')[1], 'base64'));
for (const f of r.out) { if (f[0] === 'ROTO') malo.push('números rotos: ' + f.slice(1).join(' ')); else { console.log(`${f[0].padEnd(6)} ${f[1].padEnd(10)} a ${f[2].padEnd(8)} le faltan ${f[3]} puntos, cuello ${f[4]}`); if (f[3] > (f[0] === 'propio' ? 3.2 : 2.5)) malo.push(`${f[1]} no llega a ${f[2]} al ${f[0]}: le faltan ${f[3]} puntos`); } }
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
