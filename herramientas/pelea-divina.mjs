// Prueba la Divinidad en el simulador de peleas: node herramientas/pelea-divina.mjs [carpeta de las capturas] [poder,poder o todos] [antes|durante|despues]
// Toca de verdad cada botón de Divinidad antes de que empiece la pelea, en el medio y cuando ya terminó, y cuenta qué cambió.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/pelea-divina', solo = !process.argv[3] || process.argv[3] === 'todos' ? null : process.argv[3].split(','), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'text/plain' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'es' }), malo = []; let aca = '';
pag.on('pageerror', e => malo.push(`[${aca}] ${e.stack ?? e}`)); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(`[${aca}] ${m.text()}`));
await pag.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed: 11 } } }; });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { if (!bien) { malo.push(`[${aca}] ${que} ${dato}`); console.log('  MAL', que, dato); } };
const poderes = await pag.evaluate(async () => { const m = await import('/src/ui/tools.js'); return Object.values(m).filter(Array.isArray).flat().filter(t => t?.cat === 'god' && t.god).map(t => t.id); });
const ids = [...new Set(poderes)].filter(p => !solo || solo.includes(p)); console.log(ids.length, 'poderes:', ids.join(' '));
// Una pelea nueva, en pausa. En «después» ya la ganó el rojo y quedó tirado el conejo.
const armar = async fase => { await pag.evaluate(() => { window.antes = __sb.grid; }); await pag.evaluate(fase => {
  const S = __sb; S.fight({ sides: fase === 'despues' ? [[['gorilla', 1], ['lizard', 1], ['sword', 6]], [['man', 2]]] : [[['gorilla', 1], ['lizard', 1], ['sword', 8]], [['bear', 1], ['man', 14]]], place: 'meadow', mode: 'end' });
}, fase); await pag.waitForFunction(() => __sb.playing && __sb.grid !== antes && __sb.grid.arena, null, { timeout: 60000 }); return pag.evaluate(fase => {
  const S = __sb; S.clock.speed = 0;
  if (fase === 'durante') S.simulate(110); if (fase === 'despues') for (let i = 0; i < 400 && !S.grid.arena.over; i++) S.simulate(20);
  return { over: !!S.grid.arena.over, dead: S.grid.arena.list.filter(f => f.dead).length };
}, fase); };
const foto = () => pag.evaluate(() => { const S = __sb, A = S.grid.arena; let m = 0, el = 0; for (const v of S.map.elev) el += v; for (const f of A.list) if (!f.dead) { const b = f.c ?? S.world.get(f.e, 'Brain'); m += b?.luck ?? 0; }
  return { vivos: A.tally.map(t => t.live).join('/'), hp: Math.round(A.list.reduce((s, f) => s + (f.dead ? 0 : f.c ? f.c.vh * f.max : S.world.get(f.e, 'Health')?.hp ?? 0), 0)), over: !!A.over, z: A.list.filter(f => f.zed && !f.dead).length, peste: A.list.filter(f => f.ill && !f.dead).length, mut: A.list.filter(f => ['coloso', 'atomo'].includes(f.kind)).length, suerte: m, suelo: +el.toFixed(1), muertos: A.list.filter(f => f.dead).length, orden: A.list.filter(f => f.order).length }; });
// A quién tocar: a uno vivo de esa clase, o a un muerto. Centra la cámara ahí.
const mirar = q => pag.evaluate(q => {
  const S = __sb, w = S.world, A = S.grid.arena; let p, d = 0;
  if (q === 'muerto') { const f = A.list.find(f => f.dead && (f.body ?? (w.has(f.e, 'Carcass') ? f.e : null)) != null); if (!f) return false; window.Q = f; p = w.get(f.body ?? f.e, 'Position'); }
  else { const f = A.list.find(f => !f.dead && (f.unit === q || q === 'gorilla' && f.kind === 'coloso')) ?? A.list.find(f => !f.dead && f.unit === 'gorilla' ) ?? A.list.find(f => !f.dead); window.Q = f; p = f.c ?? w.get(f.e, 'Position'); d = f.c ? 0 : 0.2; }
  const s = document.querySelector('.stage'), c = S.cam; c.z = 5; c.x = s.clientWidth / 2 - p.x * 30; c.y = s.clientHeight / 2 - (p.y - d) * 30; S.draw();
  // Si otro está parado encima, se corre el dedo hasta dar con el que se busca.
  const cx = s.clientWidth / 2, cy = s.clientHeight / 2 - 3, es = t => t && (t.o != null ? t.o === (Q.dead ? Q.body ?? Q.e : Q.c) : false) || t && (t.e ?? t.o?.e ?? t) === (Q.dead ? Q.body ?? Q.e : Q.e);
  for (let r = 0; r <= 40; r += 4) for (let a = 0; a < 6.28; a += 0.5) { const dx = Math.cos(a) * r, dy = Math.sin(a) * r; if (es(S.pick(cx + dx, cy + dy, false))) return { dx, dy }; }
  return { dx: 0, dy: 0 };
}, q);
const tocar = async (id, q) => {
  if (!await pag.evaluate(id => !!document.querySelector(`.tile[data-t="${id}"]`), id)) await pag.evaluate(() => document.querySelector('.dk[data-c="god"]').click());
  await pag.waitForTimeout(120); const hay = await pag.evaluate(id => { const t = document.querySelector(`.tile[data-t="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); document.getElementById('toast').textContent = ''; return !!t; }, id); ver(hay, 'no está el botón');
  await pag.evaluate(() => { document.querySelectorAll('#duelend, .duelend').forEach(e => { e.style.pointerEvents = 'none'; }); });
  const m = await mirar(q); if (!m) { ver(false, 'no hay a quién tocar'); return ''; }
  const b = await pag.locator('.stage').boundingBox(), x = b.x + b.width / 2 + m.dx, y = b.y + b.height / 2 - 3 + m.dy;
  if (id === 'hand') { await pag.mouse.move(x, y); await pag.mouse.down(); await pag.mouse.move(x + 60, y - 60, { steps: 6 }); await pag.waitForTimeout(150); await pag.mouse.up(); } else await pag.mouse.click(x, y);
  await pag.waitForTimeout(200); return pag.evaluate(() => document.getElementById('toast').textContent ?? '');
};
const DONDE = { mutagen: 'gorilla', antidote: 'gorilla', revive: 'muerto' };
for (const fase of process.argv[4]?.split(',') ?? ['antes', 'durante', 'despues']) {
  console.log(`\n== ${fase}`);
  for (const id of ids) {
    aca = `${fase} ${id}`; const e = await armar(fase); if (fase === 'despues') ver(e.over, 'la pelea no terminó sola');
    if (id === 'antidote') await tocar('mutagen', 'gorilla'), await pag.evaluate(() => __sb.simulate(220));
    const a = await foto(), dice = await tocar(id, id === 'revive' && fase === 'antes' ? 'sword' : DONDE[id] ?? 'sword'); if (id === 'whisper') { await pag.locator('[data-whisper="brave"]').click({ timeout: 3000 }).catch(() => {}); await pag.waitForTimeout(100); }
    const ya = await foto(), q = await pag.evaluate(() => ({ dead: Q.dead, luck: Q.luck }));
    const vio = await pag.evaluate(n => { const S = __sb; let z = 0; for (let i = 0; i < n; i += 10) { S.simulate(10); z = Math.max(z, S.grid.arena.list.filter(f => f.zed && !f.dead).length); } S.draw(); return { z }; }, ['mutagen', 'antidote', 'balance', 'quake'].includes(id) ? 240 : ['ship', 'wave'].includes(id) ? 520 : 130); const b = await foto();
    if (fase === 'durante') await pag.screenshot({ path: `${salida}/${id}.png` });
    if (id === 'zombie') ver(vio.z > 0, 'no hay zombie'); if (id === 'plague') ver(ya.peste + b.peste > 0, 'nadie enfermo'); if (id === 'mutagen') ver(b.mut > 0, 'no mutó'); if (id === 'antidote') ver(a.mut > 0 && b.mut === 0, 'no volvió', JSON.stringify([a.mut, b.mut]));
    if (id === 'revive' && fase !== 'antes') ver(/volvió de la muerte/.test(dice) && ya.muertos < a.muertos, 'no revivió'); if (id === 'whisper') ver(ya.orden > 0 || b.orden > 0, 'no tomó la orden'); if (id === 'bless') ver(ya.suerte > a.suerte, 'no bendijo'); if (id === 'curse') ver(ya.suerte < a.suerte, 'no maldijo');
    if (['bolt', 'bomb', 'dynamite', 'nuke', 'meteor'].includes(id)) ver(b.hp < a.hp, 'no lastimó', `${a.hp} ${b.hp}`);
    const cambio = Object.keys(a).filter(k => a[k] !== b[k]).map(k => `${k} ${a[k]}→${b[k]}`).join(', '); console.log(`${id.padEnd(9)} ${cambio}  «${dice}»`);
  }
}
// La pelea terminada que vuelve a empezar, y termina otra vez
if (solo || process.argv[4]) { console.log(malo.length ? malo.join('\n').slice(0, 3000) : 'Todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0); }
aca = 'sigue'; await armar('despues'); await tocar('revive', 'muerto'); let r = await pag.evaluate(() => { const S = __sb; S.simulate(3); const sigue = !S.grid.arena.over; for (let i = 0; i < 400 && !S.grid.arena.over; i++) S.simulate(20); return [sigue, S.grid.arena.over?.won]; }); console.log('revive y sigue', r); ver(r[0] && r[1] === 0, 'revivir después del final tiene que seguir la pelea', String(r));
await armar('despues'); await tocar('zombie', 'sword'); r = await pag.evaluate(() => { const S = __sb; S.simulate(90); const sigue = !S.grid.arena.over; for (let i = 0; i < 500 && !S.grid.arena.over; i++) S.simulate(20); return [sigue, S.grid.arena.over?.won]; }); console.log('zombie y sigue', r); ver(r[0] && r[1] != null, 'un zombie después del final tiene que seguir la pelea', String(r));
console.log(malo.length ? `\n${malo.length} problemas:\n${malo.join('\n').slice(0, 5000)}` : '\nTodo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
