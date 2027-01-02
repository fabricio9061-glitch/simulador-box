// Las fichas, Civilizaciones y el árbol genealógico en doce pantallas: que nada se encime, se corte ni se salga, con nombres largos, pensamientos largos, pueblos grandes y familias de muchas generaciones.
//   node herramientas/interfaces.mjs [carpeta de capturas] [tamaños: 375x667,1280x720] [vistas: animal,pueblos]     Medio minuto por grupo; sin tamaños, los doce
//   PUEBLOS=2 (o 1, 3...): con cuántos pueblos. Con dos las banderas van en otra fila: hay que mirarlo aparte
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [, , salida = '/tmp/interfaces', tam, vistas] = process.argv, { chromium } = createRequire(import.meta.url)('playwright');
const TAM = (tam || '320x568,360x640,375x667,390x844,430x932,568x320,667x375,844x390,768x1024,1280x720,1440x900,1902x831').split(',').map(t => t.split('x').map(Number));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], largo = {};

// El mundo: hasta seis pueblos de varias razas (el primero, con 40 personas), dos viajes de comercio y una familia inventada de nueve generaciones.
function mundo() {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h, at = [], all = []; S.clock.speed = 0;
  const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]);
  for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 46)) at.push([x, y]);
  [[undefined, 40], [undefined, 9], ['orc', 6], ['elf', 6], ['dwarf', 6], ['alien', 6]].slice(0, window.PUEBLOS).forEach(([r, n], k) => { if (at[k]) for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 7 - 3, at[k][1] + (i / 7 | 0), r); });
  S.simulate(900);
  const V = [S.village, ...S.village.rivals], id = v => v.id ?? 0, folk = v => [...w.query('Person', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === id(v));
  const set = (x, y, o) => { for (const [a, b] of [[x, y], [y, x]]) Object.assign(((a.relations ??= {})[id(b)] ??= { since: 0 }), { met: true, ...o }); };
  if (V[1]) set(V[0], V[1], { opinion: 0.62, state: 'ally' }); if (V[2]) set(V[0], V[2], { opinion: -0.8, state: 'war' });
  if (V[1]) for (const [v, to, t] of [[V[0], V[1], { phase: 'go', bag: { wood: 6, stone: 4 }, got: {}, food: {} }], [V[1], V[0], { phase: 'back', bag: {}, got: { wheat: 8 }, food: {} }]]) { const e = folk(v).at(-1); v.caravan = { trader: e }; w.get(e, 'Brain').trade = { to: id(to), ...t }; }
  window.VIAJE = V[0]; const largos = folk(V[0]).slice(0, 2); largos.forEach((e, i) => { w.get(e, 'Person').name = ['Maximiliano de los Montes', 'Wenceslaomaximiliano'][i]; }); window.LARGO = largos[0];
  window.BICHO = [...w.query('Species')].find(e => /moose|bear|cow|sheep/.test(w.get(e, 'Species').id));
}
function familia() {                                                      // nueve generaciones, con viudos, primos y nombres largos
  const K = __sb.stats.kin, P = K.p = {}, day = 3600, now = K.now; let id = 1, z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647, N = ['Tomás', 'Lucía', 'Maximiliano de los Montes', 'Ana', 'Bautista', 'Valentín', 'Renata', 'Joaquín', 'Carmen', 'Zoe'];
  const uno = (m, d, b, f) => { const e = id++; P[e] = { n: N[e % 10], f, m, d, b, l: ['#5080c0', ['#3a2620', '#b0662e', '#c8a060'][e % 3], ['#e8b88a', '#c08050', '#8a5a3a'][e % 3]], v: 0 }; if (now - b > 45 * day) { P[e].x = b + 40 * day; P[e].c = ['vejez', 'lobo', 'peste'][e % 3]; } return e; };
  const par = (a, b) => { (P[a].w ??= []).push(b); (P[b].w ??= []).push(a); };
  let b = now - 180 * day, a = uno(null, null, b, 0), c = uno(null, null, b, 1), gen = [[a, c]]; par(a, c); P[a].r = 'king';
  for (let g = 0; g < 8; g++) { b += 20 * day; const next = []; for (const [p, q] of gen.slice(0, 5)) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) { const k = uno(P[p].f ? p : q, P[p].f ? q : p, b + i * day, i & 1), o = uno(null, null, b, 1 - (i & 1)); par(k, o); next.push([k, o]); } gen = next; }
  for (let i = 0; i < 9; i++) { const x = uno(null, null, now - 20 * day, 0), y = uno(null, null, now - 20 * day, 1); par(x, y); }
  window.ULTIMO = gen[0][0];
}
const toca = (p, s) => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 12, clientY: r.y + r.height / 2 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); if (b.isConnected) { b.dispatchEvent(new PointerEvent('pointerup', o)); b.click(); } return true; }, s);
const LARGO_PIENSA = 'Todavía me acuerdo de la noche en que se incendió el almacén y no alcanzó el agua para todos; desde ese día junto un poco más de leña de la que hace falta, por si vuelve a pasar algo así cerca de casa.';
const avisos = async p => { await p.evaluate(() => { const f = document.getElementById('feat'), t = document.getElementById('toast'); for (const e of [f, t]) { e.hidden = false; Object.defineProperty(e, 'hidden', { configurable: true, get: () => false, set() {} }); }   /* que el juego no los saque antes de la foto */ f.innerHTML = '<img alt=""><span><small>Logro ganado</small><b>El primero</b><i>Poné un aldeano en el mundo</i></span>'; t.textContent = 'Meta «Casas para las familias nuevas»: paso 2 de 2, levantar las chozas'; }); };
const VISTAS = {
  animal: p => p.evaluate(() => { __sb.select(BICHO); __sb.ficha(); }), cuadro: async p => { await VISTAS.animal(p); await toca(p, '.jar:nth-child(8)'); }, hoja: async p => { await VISTAS.animal(p); await toca(p, '.cdoors [data-tab]'); }, plegada: async p => { await VISTAS.animal(p); await toca(p, '.cbt [data-fold]'); },
  persona: p => p.evaluate(() => { __sb.select(LARGO); __sb.ficha(); }),
  extremo: async p => { await VISTAS.persona(p); await p.evaluate(async ([piensa, v]) => {   // el peor caso: nombre largo, pensamiento larguísimo y seis estados
    const C = await import(`/src/ui/card.js${v}`), { setPanel: set, tag, tileOf } = C; const t = (k, n, x) => tileOf([k, n, x, '#c69735', () => 'Bien']); window.QUIETO = true;
    const el = document.getElementById('panel'), c = Object.assign(document.createElement('canvas'), { width: 40, height: 34 }), g = c.getContext('2d'); g.fillStyle = '#7a4a2a'; g.fillRect(0, 8, 40, 14); g.fillRect(3, 20, 5, 14); g.fillRect(31, 20, 5, 14); g.fillRect(29, 0, 11, 12); set(el, { being: true, whole: window.CUERPO ??= c, title: 'Maximiliano Wenceslao de los Montes', pen: 'Cambiarle el nombre', sub: 'Hombre · 60 días · generación 12 · rey de Laguna Escondida de los Montes', tags: ['Con mucho frío', 'Herido de gravedad', 'Bendecido', 'Enamorado', 'Con miedo', 'Cansado'].map(x => tag(x, 'red', 'heart')), act: 'Rey<small>Le pide a Wenceslaomaximiliano que ayude a levantar las casas nuevas del otro lado del río antes de que llegue la tormenta</small>',
      tiles: ['hp', 'food', 'nrg', 'sleep', 'wind', 'water', 'pals', 'fun', 'warm', 'life', 'calma'].map((k, i) => t(k, k, i / 10)), secs: ['piensa', 'como', 'fuerza', 'sentidos', 'familia', 'come', 'casa', 'vida'].map(k => C.sec(k, k, '', k === 'piensa' ? `<p class="say">«${piensa}»</p>` : '<p>Algo</p>')) });
  }, [LARGO_PIENSA, await p.evaluate(() => /src\/ui\/card\.js(\?v=\d+)/.exec(performance.getEntriesByType('resource').map(r => r.name).join(' '))?.[1] ?? '')]); },
  arbolito: p => p.evaluate(() => { const S = __sb, e = [...S.world.query('Structure')].find(e => S.world.get(e, 'Structure').kind !== 'site'); S.select(e); S.ficha(); }),
  pueblos: async p => { await civ(p, 'home'); }, avisos: async p => { await civ(p, 'home'); await toca(p, '.calert[data-tab]'); }, pueblo: p => p.evaluate(() => __sb.town(__sb.village.id ?? 0)),
  oficios: async p => { await VISTAS.pueblo(p); await toca(p, '#panel [data-jobs]'); }, persona1: async p => { await VISTAS.oficios(p); await toca(p, '.cfolk .crow'); },
  ...Object.fromEntries(['gov', 'econ', 'faith', 'news', 'chief', 'pray', 'goods', 'realms', 'jobs', 'asks'].map(k => [k, p => civ(p, k)])),
  pedidos: async p => { await VISTAS.pueblo(p); await toca(p, '#panel [data-asks]'); }, reino: async p => { await VISTAS.pueblo(p); await toca(p, '#panel [data-realm]'); }, vecino: async p => { await VISTAS.reino(p); await toca(p, '.ctie'); }, viaje: async p => { await VISTAS.reino(p); await toca(p, '.ctrips .crow'); },
  arbol: p => p.evaluate(() => __sb.kinTree.open()), rama: p => p.evaluate(() => __sb.kinTree.open(ULTIMO)), chica: async p => { await VISTAS.arbol(p); await p.evaluate(() => [...document.querySelectorAll('.kfams [data-fam]')].at(-1).click()); }, familias: async p => { await VISTAS.arbol(p); await p.evaluate(() => { const b = document.querySelector('[data-pickfam]'); if (b.offsetParent) b.click(); }); },
  arbolavisado: async p => { await VISTAS.rama(p); await avisos(p); },
  buscar: async p => { await VISTAS.familias(p); await p.fill('#kinFind', 'maximiliano'); }, avisado: async p => { await VISTAS.persona(p); await avisos(p); },
};
const civ = (p, v) => p.evaluate(v => { __sb.select(null); const d = document.querySelector('.dk[data-c=civ]'); if (document.querySelector('#drawer').hidden || d.getAttribute('aria-selected') !== 'true') d.click(); }, v).then(() => p.waitForTimeout(120)).then(() => toca(p, `#drawer [data-v="${v}"], #drawer [data-id="${v}"], #drawer [data-view="${v}"]`)).then(() => p.waitForTimeout(120)).then(() => p.evaluate(() => { if (!document.querySelector('#drawer').hidden) document.querySelector('.dk[aria-selected=true]')?.click(); }));

function mirar() {                                                        // en la página: lo que se encima, se corta o se sale
  const out = [], vis = e => e && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', R = e => { const r = e.getBoundingClientRect(), f = e.closest('.flags')?.getBoundingClientRect(); return { x: Math.max(r.left, f?.left ?? -1e9), y: r.top, r: Math.min(r.right, f?.right ?? 1e9), b: r.bottom }; }, cruza = (a, b, m = 1) => Math.min(a.r, b.r) - Math.max(a.x, b.x) > m && Math.min(a.b, b.b) - Math.max(a.y, b.y) > m;
  const di = e => (e.id ? '#' + e.id : '.' + (e.className?.baseVal ?? e.className).toString().split(' ').join('.')) + ' ' + (e.textContent ?? '').trim().slice(0, 18);
  const pares = (L, que) => { for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) if (!L[i].contains?.(L[j]) && !L[j].contains?.(L[i]) && cruza(R(L[i]), R(L[j]))) out.push(`${que}: ${di(L[i])} / ${di(L[j])}`); };
  const P = document.getElementById('panel'), KIN = document.getElementById('kin'), W = innerWidth, H = innerHeight;
  const fuera = [...document.querySelectorAll('#panel, #kin, .top, .pop, .dk, #toast, #feat, #chaser, .side > *')].filter(vis); pares(vis(KIN) && H < 521 ? fuera.filter(e => e.matches('#kin, #toast, #feat')) : fuera, 'pantalla');   // con el celular acostado, el árbol va encima de todo a propósito
  for (const e of fuera) { const r = R(e); if (r.x < -1 || r.y < -1 || r.r > W + 1 || r.b > H + 1) out.push(`se sale de la pantalla: ${di(e)}`); }
  const caja = vis(KIN) ? KIN : vis(P) ? P : null; if (!caja) return { out: [...out, 'no se abrió'], sobra: 0 };
  if (caja.scrollWidth > caja.clientWidth + 1) out.push(`más ancha que su lugar: ${caja.scrollWidth} de ${caja.clientWidth}`);
  pares([...caja.querySelectorAll('.bub, .st, .cbt button, .plate, .plate > *, .cact, .jar, .cdoors button, .cpair button, .flags button, .calert, .ctot button, .ctie, .crow, .crow > *, .cth > *, .cscale > *, .cpeace, .bh, .civh > *, .cback, .cmini > *, .khead > *, .kname > *, .kctl > *, .kfind, .ktowns, .kfams, .kbox, .kinfo, .kwho > *')].filter(e => vis(e) && !e.closest('.cfolk .crow:nth-child(n+14)') && (!e.closest('.leaf, .cpage') || !e.closest('.chead'))).filter(e => !(e.matches('.cback') )), 'ficha');
  const N = [...caja.querySelectorAll('.kn')].map(b => [parseFloat(b.style.left), parseFloat(b.style.top)]); for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) if (N[i][1] === N[j][1] && Math.abs(N[i][0] - N[j][0]) < 97) out.push('dos encima en el árbol');
  for (const b of caja.querySelectorAll('.flags button')) { const q = b.querySelector('span'), r = b.getBoundingClientRect(), s = q?.getBoundingClientRect(); if (!s) continue;   // las banderas: el nombre entero adentro y nunca una letra por renglón
    if (s.left < r.left || s.right > r.right + 1 || s.top < r.top - 1 || s.bottom > r.bottom + 1 || r.width < 60 || s.height > 44) out.push(`bandera aplastada: ${di(b)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
  for (const e of caja.querySelectorAll('*')) { if (!vis(e) || e.closest('.kview, .kkin, .flags, .ktowns, svg')) continue; const s = getComputedStyle(e); if (e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline') out.push(`texto cortado: ${di(e)}`);
    if (e.matches('button, .bub, .calert') ) { const b = R(e), g = document.createRange(); g.selectNodeContents(e); for (const q of g.getClientRects()) if (q.width && (q.left < b.x - 1.5 || q.right > b.r + 1.5 || q.top < b.y - 3 || q.bottom > b.b + 3)) { out.push(`se sale de su botón: ${di(e)}`); break; } } }
  const S = P._scene, c = S?.c; if (caja === P && c?.isConnected && S.at && vis(c)) { const r = c.getBoundingClientRect(), z = r.width / c.offsetWidth || 1, a = S.at, b = { x: r.left + a.x * z, y: r.top + a.y * z, r: r.left + (a.x + a.w) * z, b: r.top + (a.y + a.h) * z }, box = R(P.querySelector('.cscene'));
    for (const e of P.querySelectorAll('.bub, .st, .cbt button')) if (cruza(b, R(e), 0)) out.push(`la criatura toca ${di(e)} ${JSON.stringify([b, R(e)].map(q => Object.values(q).map(Math.round)))} ${S.key.slice(-60)}`); if (b.x < box.x || b.r > box.r || b.y < box.y - 1) out.push('la criatura se corta'); }
  return { out: [...new Set(out)], sobra: caja.scrollHeight - caja.clientHeight };
}
async function grupo(L) {
  const p = await nav.newPage({ viewport: { width: L[0][0], height: L[0][1] }, locale: 'es' }); p.setDefaultTimeout(8000); p.on('pageerror', e => malo.push(`error: ${e.stack}`));
  await p.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 2026 } } }; const raf = window.requestAnimationFrame.bind(window); let antes = 0; window.requestAnimationFrame = f => raf(t => { if (window.QUIETO || (window.LARGO && t - antes < 90)) { window.requestAnimationFrame(f); return; } antes = t; f(t); });   /* lista la isla, dibuja 11 veces por segundo: alcanza y la prueba tarda la mitad */ });
  await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`, { timeout: 60000 }); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
  await p.evaluate(n => { window.PUEBLOS = n; }, +(process.env.PUEBLOS ?? 6)); await p.evaluate(mundo); await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' }); let fam = false;
  for (const v of vistas ? vistas.split(',') : Object.keys(VISTAS)) {
    if (['arbol', 'rama', 'arbolavisado', 'chica', 'familias', 'buscar'].includes(v) && !fam) { fam = true; await p.evaluate(familia); }
    for (const [w, h] of L) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { window.QUIETO = false; delete document.getElementById('feat').hidden; delete document.getElementById('toast').hidden; if (!document.getElementById('kin').hidden) __sb.kinTree.close(); localStorage.removeItem('simuladorbox.folded'); const f = document.querySelector('.cmini [data-fold]'); f?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); __sb.select(null); document.getElementById('feat').hidden = document.getElementById('toast').hidden = true; });
      try { await VISTAS[v](p); await p.waitForTimeout(140); if (!v.includes('avisado')) await p.evaluate(() => { document.getElementById('feat').hidden = document.getElementById('toast').hidden = true; }); await p.waitForTimeout(60); const { out, sobra } = await p.evaluate(mirar); out.forEach(o => malo.push(`${w}x${h} ${v}: ${o}`)); if (sobra > 1) (largo[v] ??= []).push(`${w}x${h} ${sobra}`); await p.screenshot({ path: path.join(salida, `${v}-${w}.png`) }); }
      catch (e) { malo.push(`${w}x${h} ${v}: ${e.message.split('\n')[0]}`); }
    }
  }
  await p.close();
}
const partes = TAM.length < 7 ? [TAM] : [0, 1, 2].map(i => TAM.filter((_, j) => j % 3 === i)); await Promise.all(partes.map(grupo));
await nav.close(); srv.close();
console.log('Se deslizan (cuánto):'); for (const [v, L] of Object.entries(largo)) console.log(` ${v}: ${L.join(', ')}`);
console.log(malo.length ? 'Para mirar:\n' + malo.join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
