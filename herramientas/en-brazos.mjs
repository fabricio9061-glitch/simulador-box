// Cómo se ve el que lleva a un muerto, en la gente y en cada raza: node herramientas/en-brazos.mjs [semilla] [carpeta] [razas, con comas]
// Muere uno de cada grupo y mira que otro lo lleve en brazos hasta la tumba (nada de cuerpos en el aire). Hace una hoja con todos los cuerpos y todas las direcciones.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), salida = process.argv[3] ?? '/tmp/en-brazos';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const V = (await readFile(path.join(RAIZ, 'index.html'), 'utf8')).match(/main\.js\?v=(\d+)/)[1];
const nav = await chromium.launch(), malo = [], ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(que); };
const una = async raza => {
  const pag = await nav.newPage({ viewport: { width: 760, height: 520 }, deviceScaleFactor: 1, locale: 'es' }); pag.on('pageerror', e => malo.push(e.stack ?? String(e)));
  await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  if (raza === 'human') await hoja(pag);
  const muerto = await pag.evaluate(async raza => {
    const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H, w = S.world; S.clock.speed = 0; const { treeAt } = await import('/src/world/trees.js');
    let at = null, bd = 1e9; for (let y = 8; y < H - 8; y++) for (let x = 8; x < W - 8; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (d >= bd || !S.grid.passable(x, y)) continue; let ok = true; for (let b = -3; b <= 4 && ok; b++) for (let a = -4; a <= 4; a++) if (treeAt(S.grid, (y + b) * W + x + a)) ok = false; if (ok) { bd = d; at = [x, y]; } }
    for (let i = 0; i < 4; i++) S.summon(at[0] + i % 2, at[1] + (i >> 1), raza === 'human' ? undefined : raza); for (const v of [S.village, ...(S.village.rivals ?? [])]) if (v) v.fleeAt = 1e12; S.simulate(200);   // (sin mudanzas en el medio)
   
    const g = [...w.query('Person', 'Health')], e = g.at(-1); w.get(e, 'Health').hp = 0; for (let k = 0; k < 40 && !w.get(e, 'Carcass')?.who; k++) S.simulate(1); for (const o of g) if (o !== e) w.get(e, 'Carcass').who.ties[o] = ['hermano', 1]; return e;   // hermanos, para que alguno se ocupe seguro
  }, raza);
  let vio = 0, mal = 0; const dirs = {};
  for (let k = 0; k < 500; k++) {
    const r = await pag.evaluate(muerto => { const w = __sb.world; for (let n = 0; n < 4; n++) { __sb.simulate(1); for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'Bury' && j.arms) { const p = w.get(e, 'Position'), q = w.has(muerto, 'Position') ? w.get(muerto, 'Position') : p; return { e, dir: p.dir, x: p.x, y: p.y, lejos: Math.hypot(p.x - q.x, p.y - q.y) }; } } } return w.has(muerto, 'Carcass') ? null : { fin: true }; }, muerto);
    if (r?.fin) break; if (!r) { if (vio && ++mal > 40) break; continue; } vio++; if (r.lejos > 0.4) malo.push('el cuerpo va aparte');
    if (!dirs[r.dir]) { dirs[r.dir] = 1; await pag.evaluate(([x, y]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = 9; c.x = s.clientWidth / 2 - x * 54; c.y = s.clientHeight / 2 - y * 54; }, [r.x, r.y]); await pag.waitForTimeout(700); await pag.screenshot({ path: path.join(salida, `${raza}-${r.dir}.png`), clip: { x: 230, y: 90, width: 300, height: 260 } }); }
  }
  ver(vio > 0, `${raza}: lo llevan en brazos`, `${vio} veces, hacia ${Object.keys(dirs).join(', ')}`); await pag.close();
};
async function hoja(pag) {
  const url = await pag.evaluate(async V => {
    const { humanFrame } = await import(`/src/render/rig-human.js?v=${V}`);
    const c = document.createElement('canvas'); c.width = 5 * 6 * 48; c.height = 3 * 56; const x = c.getContext('2d'); x.fillStyle = '#6a9a4a'; x.fillRect(0, 0, c.width, c.height);
    const SK = { human: '#d9a27a', orc: '#7a9a58', dwarf: '#d8a078', elf: '#ecc8a8', alien: '#8cc8a0' }; let k = 0;
    for (const race of Object.keys(SK)) for (const [sex, young] of [['M', 0], ['F', 0]]) for (const kid of [0, 1, 2]) { ['down', 'side', 'up'].forEach((dir, j) => { const f = humanFrame({ color: '#c23a3a', hair: '#5a3a20', skin: SK[race], race: race === 'human' ? undefined : race, lamp: '#7cf0c0' }, sex, { dir, young, load: 'dead', shroud: kid === 2 ? ['#d23a4a', 0] : ['#a68a5c', kid], pose: 'stepA' }); x.drawImage(f, k * 48, j * 56); }); k++; }
    return c.toDataURL();
  }, V);
  const p = await nav.newPage({ viewport: { width: 1440, height: 340 }, deviceScaleFactor: 1 }); await p.setContent(`<body style="margin:0"><img src="${url}" style="width:2880px;image-rendering:pixelated">`); await p.setViewportSize({ width: 2880, height: 336 }); await p.screenshot({ path: path.join(salida, 'hoja.png') }); await p.close();
}
await Promise.all((process.argv[4] ?? 'human,orc,dwarf,elf,alien').split(',').map(una));
ver(!malo.length, 'sin errores', [...new Set(malo)].slice(0, 3).join(' | ')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
