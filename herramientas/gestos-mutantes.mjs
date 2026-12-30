// Los gestos generales en los mutantes (render/gestures.js, render/tall-gestures.js): node herramientas/gestos-mutantes.mjs [carpeta]
// Una lámina por mutante: cada fila es un gesto contra uno (persona, vaca, elefante), y cada columna un momento. Al final, recibir el golpe. QUE=lobizon,sobek: solo esos.
// Un mutante nuevo se suma en COLOR. Avisa si un gesto no llega a tocar al otro o si algún número sale roto.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/gestos-mutantes', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage(), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && malo.push(m.text()));
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
const r = await pag.evaluate(async que => {
  __sb.clock.speed = 0; const v = document.querySelector('script[src*="main.js"]').src.match(/v=(\d+)/)[1], I = p => import(`${p}?v=${v}`);
  const { SPECIES } = await import('/src/data/species.js'), M = await I('/src/render/beasts.js'), G = await I('/src/render/gestures.js'), H = await I('/src/render/rig-human.js'), mind = await import('/src/ai/mind.js'), { KIND } = await I('/src/ai/mutant-kinds.js');
  const COLOR = { coloso: '#3a3438', atomo: '#8a7a4a', sobek: '#6f7a4a', aracne: '#a8683a', lobizon: '#7a7a7e', engendro: '#d8a888', raigon: '#e2b48c', amasijo: '#a797da', encono: '#8a9a5e', socavon: '#c98a68' }, UM = [-8, -5, -1, 0, 2, 4, 6], out = [], hojas = {};
  const kOf = s => SPECIES[s].scale ?? 1, still = sp => M.beastFrame(sp, { color: { cow: '#e8e0d4', elephant: '#8f9098' }[sp], shrink: kOf(sp) }), half = b => (M.BEASTS[b].shX - M.BEASTS[b].hipX) * kOf(b) / 2 + 3 * kOf(b);
  const FOES = { persona: { half: 5, tall: 21 }, vaca: { half: half('cow'), tall: G.anatomyOf(M.BEASTS.cow).tall * kOf('cow') }, elefante: { half: half('elephant'), tall: G.anatomyOf(M.BEASTS.elephant).tall * kOf('elephant') } };
  const pic = { persona: H.humanFrame({ color: '#a05a3a', skin: '#e0a880', hair: '#4a3020' }, 'M', { dir: 'side' }), vaca: still('cow'), elefante: still('elephant') };
  for (const a of Object.keys(COLOR).filter(a => !que || que.includes(a))) {
    const ka = kOf(a), P0 = M.BEASTS[a], filas = [...['bite', 'shove', 'grab', ...(G.anatomyOf(M.BEASTS[a]).jaws ? [] : ['kick']), ...(G.anatomyOf(M.BEASTS[a]).lash ? ['tail'] : [])].flatMap(w => Object.keys(FOES).map(b => [w, b])), ['hurt', 1, 0.5], ['hurt', 1, 1], ['hurt', -1, 0.5], ['hurt', -1, 1]];
    let c, x, cw, ch; filas.forEach(([way, b, k], row) => UM.forEach((u, i) => {
      const rec = way === 'hurt', foe = rec ? null : { ...FOES[b], kin: false, id: 1 }, id = 5000 + Object.keys(COLOR).indexOf(a) * 1000 + row * 10 + i, reach = (KIND?.[a]?.reach?.[0] ?? 0.5) * 32; if (foe) foe.d = (P0.shX + 4) * ka + foe.half + reach * 0.25;
      M.forceWay(rec ? null : way); const br = { job: { type: 'Prueba', hitAt: rec ? -99 : mind.tickNow() - u, next: 1e9 }, eth: {} }, hurt = rec ? { u: Math.max(0, u + 2), front: b, k, high: 0, tall: 20 } : null; let img;
      for (let f = 0; f < 40; f++) img = M.beastBody(id, { species: a, act: rec ? 'alert' : { coloso: 'swing', atomo: 'snap', sobek: 'snap', aracne: 'lunge', lobizon: 'claw', engendro: 'smash', raigon: 'smash', amasijo: 'smash', encono: 'smash', socavon: 'smash' }[a], color: COLOR[a], sex: 'M', shrink: ka, x: 0, y: 0, run: false, brain: br, mover: { path: [] }, t: 1000 + f * 45, face: 1, fps: 60, foe, hurt, alpha: 0 });
      if (!c) { cw = Math.round(img.width * 0.62 + 90); ch = Math.round(img.height * 0.92 + 6); c = document.createElement('canvas'); c.width = cw * UM.length; c.height = ch * filas.length; x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#6fa04c'; x.fillRect(0, 0, c.width, c.height); }
      const ox = i * cw + Math.round(img.width * 0.34), oy = row * ch + ch - 5; x.save(); x.beginPath(); x.rect(i * cw, row * ch, cw, ch); x.clip();
      const yo = im => x.drawImage(im, ox - Math.round(img.width / 2), oy - img.height + 1), F = img.front; if (F) yo(img);   // el abrazado queda en el medio (render/embrace.js)
      if (foe) { const q = pic[b]; const g = F?.hang, m = foe.tall / 2; x.save(); if (g) { x.translate(Math.round(ox + foe.d + (g[0] - foe.d) * g[2]), Math.round(oy - m + (g[1] + g[4] + m) * g[2])); x.scale(-1, 1); x.rotate(-g[3] * g[2]); x.translate(0, Math.round(m)); } else { x.translate(Math.round(ox + foe.d), oy); x.scale(-1, 1); } x.drawImage(q, -Math.round(q.width / 2), -q.height + (b === 'persona' ? 3 : 1)); x.restore(); }   // al que levantó, colgado de la boca o del puño
      yo(F ? F.cv : img); x.fillStyle = '#fff'; x.font = '9px sans-serif'; if (!i) x.fillText(rec ? `recibe ${b > 0 ? 'de frente' : 'de atrás'} ${k}` : `${way} ${b}`, 2, row * ch + 9); x.restore();
      const st = M.bodyState(id); if (![...st.head, ...st.spine.flat(), ...st.legs.flatMap(L => [L.fx, L.fy])].every(Number.isFinite)) out.push(['ROTO', way, a, b]);
      if (u === 0 && foe) { const An = G.anatomyOf(st.P), pts = way === 'tail' ? st.tail.map(q => [-q.x + 2, q.y]) : way === 'kick' ? st.legs.map(L => [L.fx + 2 * ka, L.fy]) : [[st.head[0] + An.headR, st.head[1]], [st.head[0] + Math.cos(st.ha) * An.tip, st.head[1]], ...st.legs.filter((L, n) => st.P.legs[n].front).map(L => [L.fx + 2 * ka, L.fy]), [st.spine[3][0] + An.girth, st.spine[3][1]]], gap = Math.min(...pts.map(([px, py]) => Math.max(0, foe.d - foe.half - px) + Math.max(0, -py - foe.tall * 1.1))); out.push([way, a, b, +gap.toFixed(1), +Math.hypot(st.head[0] - st.nb[0], st.head[1] - st.nb[1]).toFixed(1)]); }
    })); hojas[a] = c.toDataURL();
  }
  M.forceWay(null); return { out, hojas };
}, process.env.QUE?.split(','));
for (const [k, d] of Object.entries(r.hojas)) await writeFile(`${salida}/${k}.png`, Buffer.from(d.split(',')[1], 'base64'));
for (const f of r.out) { if (f[0] === 'ROTO') malo.push('números rotos: ' + f.slice(1).join(' ')); else { console.log(`${f[1].padEnd(9)} ${f[0].padEnd(6)} a ${f[2].padEnd(9)} le faltan ${f[3]} puntos, cuello ${f[4]}`); if (f[3] > 3) malo.push(`${f[1]} no llega a ${f[2]} (${f[0]}): le faltan ${f[3]} puntos`); } }
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
