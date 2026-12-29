// A medias (rama de los orcos): acelera las obras hasta la ciudad que camina, fuerza una mudanza y mira que nada quede encimado. TODOS=1 node herramientas/orcos-mudanza.mjs orc 2026 8 1 /tmp/om
// Prueba cómo crece una raza: node herramientas/etapas.mjs [raza] [semilla] [cuántos] [días] [carpeta de las capturas]
// A la raza le sobran materiales y uno ya sabe todo: así se ve en pocos días si los saberes pasan de uno a otro, si llegan a la última etapa sin encimar nada,
// si al morir quien guía eligen a otro, si un saber perdido se recupera leyéndolo y si guardar y abrir conserva todo. IDIOMA=en (pt, zh) dice qué falta traducir.
// Con TODOS=1 lo saben todos desde el principio: sirve para mirar solo las construcciones, hasta la última etapa; cada obra que empiezan se termina sola a las dos horas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), raza = process.argv[2] ?? 'dwarf', semilla = +(process.argv[3] ?? 2026), cuantos = +(process.argv[4] ?? 8), dias = +(process.argv[5] ?? 3), salida = process.argv[6] ?? '/tmp/etapas', idioma = process.env.IDIOMA;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: idioma ?? 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d${idioma ? '&faltan' : ''}`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(([raza, n]) => {
  const S = __sb, m = S.map, W = m.w ?? m.W, H = m.h ?? m.H, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }); S.clock.speed = 0; let at = null, bd = 1e9;
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza);
  const PLENTY = { dwarf: { stone: 60, wood: 40, iron: 12, coal: 12, gold: 6, shroom: 30 }, elf: { berries: 40, walnut: 30, apple: 20 }, orc: { meat: 60, hide: 30, wood: 40, bones: 30 }, alien: { food: 40 } }[raza];
  window.A = { w,
    town: () => (S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(v => v?.race)),
    folk: () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === raza && !w.has(e, 'Carcass')),
    fill() { const I = w.get(A.town()?.storage, 'Inventory'); if (I) for (const [k, q] of Object.entries(PLENTY)) I.items[k] = Math.max(I.items[k] ?? 0, q); },
    hizo: {}, run(k) { for (let i = 0; i < k; i += 50) { A.fill(); S.simulate(50); if (S.clock.hour > 7 && S.clock.hour < 19) for (const e of A.folk()) { const t = w.get(e, 'Brain').job?.type ?? '-'; A.hizo[t] = (A.hizo[t] ?? 0) + 1; } } },
    until(h) { for (let i = 0; i < 4000 && Math.abs(S.clock.hour - h) > 0.1; i++) S.simulate(1); },
    state() { const v = A.town(), F = A.folk(); return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), son: F.length, etapa: v.stage, guia: v.head, votos: v.votes, saben: Object.fromEntries(Object.entries(v.lore ?? {}).map(([k, L]) => [k, L.n + (L.carved ? 't' : '')])), obra: v.aim?.of, tienen: [...w.query('Structure', 'Position')].map(e => w.get(e, 'Structure')).filter(s => s.folk === raza).map(s => s.name).sort().join(', '), hacen: F.map(e => w.get(e, 'Brain').label) }; },
  };
}, [raza, cuantos]);
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, `${n}.png`), timeout: 120000 }); };
const estado = () => pag.evaluate(() => A.state()), centro = () => pag.evaluate(() => { const v = A.town(), D = [...A.w.query('Structure', 'Position')].find(e => A.w.get(e, 'Structure').deep || A.w.get(e, 'Structure').grove || A.w.get(e, 'Structure').horde || A.w.get(e, 'Structure').of === 'horde1'); const p = D != null ? A.w.get(D, 'Position') : null; return p ? [p.x, p.y] : v.center; });
await pag.evaluate(() => A.run(300));
await pag.evaluate(async ([r, todos]) => { const { LORE } = await import('/src/world/race-lore.js'); const L = LORE; for (const e of A.folk().slice(0, todos ? 99 : 1)) A.w.get(e, 'Brain').lore = Object.fromEntries(Object.keys(L[r]).map(k => [k, { at: 0, own: 1 }])); for (const k of Object.keys(L[r])) (A.town().lore ??= {})[k] = { n: 1, by: 'Prueba', day: 1 }; }, [raza, !!process.env.TODOS]);
const acabar = async raza => {
  const V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], v = A.town(), g = __sb.grid, t = __sb.clock.tick, who = A.folk()[0]; if (raza === 'elf') { const E = await import('/src/world/elf-folk.js'); for (let i = 0; i < 12; i++) { const at = E.sproutOf(A.w, v), U = at != null && E.growAt(A.w.get(at, 'Structure')); if (!U) return; U.seed ??= 'walnut'; U.g = 1; if (E.knot(A.w, g, v, at, who, t)) return; } return; }
  if (raza === 'orc') { const O = await import('/src/world/orc-folk.js' + V), at = O.workOf(A.w, v); if (at == null) return; const U = O.jobAt(A.w.get(at, 'Structure')); U.got = { ...O.COST[U.of] }; for (let i = 0; i < 60; i++) if (O.tiePart(A.w, g, v, at, who, t)) break; return; }
  if (raza !== 'dwarf') return;
  const D = await import('/src/world/dwarf-folk.js'), at = D.workOf(A.w, v); if (at == null) return; const st = A.w.get(at, 'Structure'), U = D.jobAt(st); for (let i = 0; i < 40; i++) { U.have = D.COST[U.of] ?? 99; if (D.layStone(A.w, g, v, at, who, t)) break; }
};

for (let k=0;k<11;k++){ await pag.evaluate(()=>A.run(250)); await pag.evaluate(acabar, raza); const s=await estado(); if (s.tienen.includes('camina')) break; }
console.log((await estado()).tienen);
const m = await pag.evaluate(()=>{ const v=A.town(); for (let i=0;i<3000&&!( __sb.clock.hour>7&&__sb.clock.hour<8);i+=20) A.run(20); const c=v.center; let at=null,bd=1e9; const g=__sb.grid; for(let y=12;y<g.h-12;y++)for(let x=12;x<g.w-12;x++){const d=Math.hypot(x-c[0],y-c[1]);if(d<24||d>=bd)continue;let ok=1;for(let b=-7;b<6;b++)for(let a=-8;a<9;a++)if(!g.terrainPassable(x+a,y+b)){ok=0;}if(ok){bd=d;at=[x,y]}} v.workAt=null; v.move={at,since:__sb.clock.tick,from:[...c]}; return {c,at}; }); console.log(JSON.stringify(m));
let fotoed=0; for(let k=0;k<30;k++){ await pag.evaluate(()=>A.run(100)); const q=await pag.evaluate(()=>{const v=A.town(),E=[...A.w.query('Structure','Position')].filter(e=>A.w.get(e,'Structure').horde),e=E[0],s=A.w.get(e,'Structure'),p=A.w.get(e,'Position');return {mv:!!v.move,h:__sb.clock.hour.toFixed(1),loose:s.loose,cart:s.cart,drag:s.drag,p:[p.x,p.y],enc:__sb.overlaps(),h2:A.folk().map(e=>A.w.get(e,'Brain').label)}}); console.log(JSON.stringify(q)); if(q.drag!=null&&q.loose&&fotoed<2&&Math.hypot(q.p[0]-m.c[0],q.p[1]-m.c[1])>9){fotoed++;await foto('carro'+fotoed,q.p[0],q.p[1],8)} if(!q.mv){await foto('llego',q.p[0],q.p[1]);break;} }
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
