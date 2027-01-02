// Cómo anda el juego en este aparato: el contador de FPS de la esquina y la medición que se copia para mandarla (Opciones → Gráficos).
// Se mide el juego de verdad, en el mundo abierto y con las opciones puestas: main.js avisa de cada cuadro con frame() y presta lo demás en
// `game`. El texto del resultado va siempre en español: es para leerlo comparando aparatos, no para quien juega.
//   · mundo y dibujo: lo que trabaja el procesador en cada cuadro.
//   · placa: lo que falta hasta que la placa de video termina. Se sabe pidiéndole un píxel de vuelta (probe), y eso frena: solo se hace al medir.
//   · temperatura: ningún navegador la da. En la prueba larga se deduce de que el mismo trabajo empiece a tardar más.
const LAST = 'simuladorbox.medicion';
const r1 = v => Math.round(v * 10) / 10, num = v => String(r1(v)).replace('.', ',');
const mean = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const at = (l, q) => { const o = [...l].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(o.length * q))] : 0; };
const VIEWS = { near: 'de cerca', mid: 'a media distancia', far: 'el mundo entero' };
const SAY = { near: v => `Midiendo de cerca, a x${v}`, mid: v => `Midiendo a media distancia, a x${v}`, far: v => `Midiendo el mundo entero, a x${v}` };
const SHORT = [['near', 1], ['mid', 1], ['far', 1], ['mid', 3], ['mid', 10]];
const SETTLE = 1500, STAGE = 6000, MINUTES = 10;
class Stop extends Error {}

// En qué estaba la página durante un salto. El navegador anota sus cuadros largos («long-animation-frame», en Chrome, Brave y Edge; Safari no): si no hay
// ninguno, la página estaba libre y el salto vino de afuera (el navegador, la placa u otro programa). Si lo hay, dice qué función corría y cuánto fue sin código.
let busyList = [], watcher = null;
const canSee = () => globalThis.PerformanceObserver?.supportedEntryTypes?.includes('long-animation-frame');
function spy(on) {
  if (!on) { watcher?.disconnect(); watcher = null; return; }
  busyList = []; if (!canSee()) return;
  watcher = new PerformanceObserver(l => busyList.push(...l.getEntries())); watcher.observe({ type: 'long-animation-frame' });
}
export function blame([gap, , , work, from], list, can = true) {         // from: cuándo empezó el salto
  const out = `trabajo del juego ${num(work)} ms`;
  if (work > gap * 0.6) return `${out}, que explica el salto`;
  if (!can) return `${out}; este navegador no dice más`;
  const over = e => Math.max(0, Math.min(from + gap, e.startTime + e.duration) - Math.max(from, e.startTime)), e = [...list].sort((a, b) => over(b) - over(a))[0];
  if (!e || over(e) < gap * 0.4) return `${out}; la página estaba libre: lo demoró el navegador, la placa u otro programa`;
  const run = e.scripts.reduce((a, q) => a + q.duration, 0), top = [...e.scripts].sort((a, b) => b.duration - a.duration)[0];
  return `${out}; la página estuvo ocupada ${num(e.duration)} ms: código ${num(run)}${top ? ` (${top.sourceFunctionName || top.invoker || 'sin nombre'} ${num(top.duration)})` : ''}, lo demás ${num(Math.max(0, e.duration - run))} (memoria, página o placa)`;
}
// Por qué llegó tarde un cuadro: por el trabajo del anterior, si alcanza para explicarlo; si sobra más de un cuadro, no fue el juego.
export const lateBy = (f, due) => (f.by && f.by.work > due * 0.8 && f.gap - f.by.work < due * 1.5 ? (f.by.sim > f.by.draw ? 'mundo' : 'dibujo') : 'placa');

export function buildMeter(box, corner, game) {
  let shown = false, busy = false, stop = null, rec = null, ring = [], beats = [], lastBeat = 0, lastDraw = 0, prev = null, writeAt = 0, cuts = null, cutAt = 0;

  // ---- lo que avisa main.js ----
  function beat(now) { if (!busy) return; if (lastBeat) beats.push(now - lastBeat); lastBeat = now; }   // cada vez que la pantalla ofrece un cuadro
  function frame(now, sim, draw, work) {                                  // draw 0: este cuadro no se dibujó
    if (!shown && !rec) { lastDraw = 0; return; }
    if (!draw) { if (prev) { prev.sim += sim; prev.work += work; } return; }
    const f = { at: now, gap: lastDraw ? now - lastDraw : 0, sim, draw, work, by: prev }; lastDraw = now; prev = { sim, draw, work };
    if (!f.gap) return;
    rec?.push(f);
    if (!shown) return;
    ring.push(f); let all = 0; for (const x of ring) all += x.gap;
    while (ring.length > 2 && all - ring[0].gap > 1000) all -= ring.shift().gap;
    if (now - writeAt < 500) return;
    writeAt = now;
    const fps = Math.round(ring.length * 1000 / all);
    corner.firstChild.textContent = fps; corner.lastChild.textContent = `${num(mean(ring.map(x => x.work)))} ms`;
    corner.dataset.how = fps < 30 ? 'bad' : fps < 50 ? 'so' : '';
  }
  function show(on) { shown = on; corner.hidden = !on; ring = []; if (on && !corner.firstChild) corner.innerHTML = '<b>–</b> FPS <i></i>'; }

  // Cuánto se lleva cada parte del dibujo. main.js avisa al terminar cada una; sin nombre, empieza un cuadro. Fuera de la medición no hace nada.
  function part(name, ms) {
    if (!cuts) return;
    if (ms !== undefined) { cuts[name] = (cuts[name] ?? 0) + ms; return; }   // lo que ya vino medido (está adentro de las otras)
    const t = performance.now();
    if (name) cuts[name] = (cuts[name] ?? 0) + t - cutAt; else cuts.n++;
    cutAt = t;
  }

  // ---- medir ----
  const wait = ms => new Promise((ok, no) => { const t = setTimeout(ok, ms); stop = () => { clearTimeout(t); no(new Stop()); }; });
  function probe(n = 10) {                                                // cuadros completos, hasta que la placa termina
    const cpu = [], all = []; game.draw(); game.settle();
    const t0 = performance.now();
    for (let i = 0; i < n && (i < 4 || performance.now() - t0 < 900); i++) { const a = performance.now(); game.draw(); const b = performance.now(); game.settle(); cpu.push(b - a); all.push(performance.now() - a); }
    lastDraw = 0;
    return { all: at(all, 0.5), gpu: Math.max(0, at(all, 0.5) - at(cpu, 0.5)) };
  }
  async function record(ms) {
    await wait(400);                                                      // que pase el tirón de la sonda anterior
    rec = []; cuts = { n: 0 }; prev = null; lastDraw = 0; beats = []; lastBeat = 0; const tick = game.tick(), t0 = performance.now();
    try { await wait(ms); } finally { var l = rec, parts = cuts; rec = cuts = null; }
    const secs = (performance.now() - t0) / 1000, gaps = l.map(f => f.gap), hz = 1000 / (at(beats, 0.3) || 16.7), due = 1000 / Math.min(Math.max(hz, 60), game.cap() || Infinity);   // un aparato que no llega a 60 cuenta como tarde, no como pantalla lenta
    const late = l.filter(f => f.gap > due * 1.4), why = { mundo: 0, dibujo: 0, placa: 0 };
    for (const f of late) why[lateBy(f, due)]++;
    return { hz, parts, fps: gaps.length / (gaps.reduce((a, b) => a + b, 0) / 1000 || 1), low: 1000 / (at(gaps, 0.99) || 1000), worst: Math.max(0, ...gaps), late: late.length / (l.length || 1) * 100, why,
      sim: mean(l.map(f => f.sim)), draw: mean(l.map(f => f.draw)), work: mean(l.map(f => f.work)), top: at(l.map(f => f.work), 0.99), speed: (game.tick() - tick) / secs / 10,
      jams: l.filter(f => f.gap > 60).map(f => [f.gap, f.by?.sim ?? 0, f.by?.draw ?? 0, f.by?.work ?? 0, f.at - f.gap, f.at - t0]) };
  }
  // Siempre la misma cuenta, ajena al juego: si tarda más, lo que cambió es el aparato y no la isla.
  let rest = 0;
  function sum() { const a = performance.now(); let x = 1; for (let i = 0; i < 2e6; i++) x = (x * 1103515245 + 12345) & 0x7fffffff; rest ^= x; return performance.now() - a; }

  const row = r => `${num(r.fps)} FPS (peor 1 %: ${num(r.low)}) · tarde ${num(r.late)} % [mundo ${r.why.mundo}, dibujo ${r.why.dibujo}, placa u otro ${r.why.placa}] · trabajo ${num(r.work)} ms (mundo ${num(r.sim)}, dibujo ${num(r.draw)}; peor 1 %: ${num(r.top)}) · salto más largo ${num(r.worst)} ms`;
  const full = p => `cuadro completo ${num(p.all)} ms (placa ${num(p.gpu)})`;
  const split = ({ n, ...p }) => (n ? `  dibujo por partes: ${Object.entries(p).sort((a, b) => (a[0][0] === '(') - (b[0][0] === '(') || b[1] - a[1]).map(([k, v]) => `${k} ${num(v / n)}`).join(' · ')}` : '');
  const say = (text, part) => { box.querySelector('p').textContent = text; box.querySelector('i').style.width = `${Math.round(part * 100)}%`; };

  async function short(out) {
    const jams = []; let hz = 0; spy(true);
    for (const [i, [view, speed]] of SHORT.entries()) {
      say(SAY[view](speed), i / (SHORT.length + 1));
      game.view(view); game.speed(speed); await wait(SETTLE);
      const r = await record(STAGE); hz = Math.max(hz, r.hz); for (const j of r.jams) jams.push([...j, `${VIEWS[view]} x${speed}`]);
      out.push(`${VIEWS[view]}, x${speed}${r.speed < speed * 0.93 ? ` (llega a x${num(r.speed)})` : ''}: ${row(r)}${speed === 1 ? ` · ${full(probe())}` : ''}`, ...[split(r.parts)].filter(Boolean));
    }
    say('Probando las calidades de dibujo', SHORT.length / (SHORT.length + 1));
    game.view('mid'); game.speed(1); out.push('', 'Por calidad (a media distancia):');
    for (const [name, on] of game.qualities()) { on(); await wait(500); out.push(`${name}: ${full(probe(6))}`); }
    out.push('', `Ritmo de la pantalla: ${Math.round(hz)} por segundo${hz < 50 ? ' (el aparato no llega a más)' : ''}`);
    if (jams.length) out.push(`Saltos de más de 60 ms: ${jams.length}`, ...jams.sort((a, b) => b[0] - a[0]).slice(0, 5).flatMap(j => [`  ${num(j[0])} ms (mundo ${num(j[1])}, dibujo ${num(j[2])}), ${j.at(-1)}, a los ${num(j[5] / 1000)} s`, `    ${blame(j, busyList, canSee())}`]));
  }
  async function long(out) {
    const rows = []; let slow = 0;
    game.view('mid'); game.speed(1); await wait(SETTLE);
    const say1 = m => (slow ? `Se frenó al minuto ${slow}` : `No se frenó en ${m} min`), head = out.push('') - 1;
    for (let m = 1; m <= MINUTES; m++) {
      say(`Minuto ${m} de ${MINUTES}. Dejá la pantalla prendida.`, (m - 1) / MINUTES);
      const r = await record(57000), p = probe(8), c = at([sum(), sum(), sum()], 0.5); rows.push({ p: p.all, c });
      if (!slow && m > 1 && (p.all > rows[0].p * 1.25 || c > rows[0].c * 1.25)) slow = m;
      out[head] = say1(m); out.push(`min ${m}: ${row(r)} · ${full(p)} · cuenta fija ${num(c)} ms`);
      if (r.jams.length) out.push(`  saltos de más de 60 ms: ${r.jams.length} · ${r.jams.sort((a, b) => b[0] - a[0]).slice(0, 3).map(j => `${num(j[0])} ms (mundo ${num(j[1])}, dibujo ${num(j[2])})`).join(' · ')}`);
    }
  }

  async function run(kind) {
    if (busy) return;
    busy = true; const back = game.begin(), out = [], bat = await navigator.getBattery?.().catch(() => null), b0 = bat?.level, about = game.about(); let lock = null, cut = '';
    box.hidden = false; box.dataset.how = 'run';
    box.innerHTML = `<section class="mcard"><h2>Midiendo</h2><p></p><span class="mbar"><i></i></span><small>El mundo sigue andando y la cámara se mueve sola. Al terminar, la vista y la velocidad vuelven a como estaban.</small><button class="mb">Terminar ahora</button></section>`;
    box.querySelector('button').onclick = () => stop?.();
    const hide = () => { if (document.hidden) { cut = 'se cambió de ventana o se apagó la pantalla'; stop?.(); } };
    document.addEventListener('visibilitychange', hide);
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    try { await (kind === 'long' ? long : short)(out); } catch (e) { cut ||= e instanceof Stop ? 'la terminó quien juega' : 'error: ' + e.message; }
    document.removeEventListener('visibilitychange', hide); lock?.release?.(); spy(false); about.push(game.crowd()); back(); busy = false; stop = null;
    const n = navigator, mem = performance.memory;
    const text = [`Wildmote v${game.version} · ${kind === 'long' ? `prueba de calor, ${MINUTES} min` : 'prueba corta'}${cut ? ` · CORTADA: ${cut}` : ''}`, ...about,
      `Aparato: ${n.hardwareConcurrency ?? '?'} núcleos · ${n.deviceMemory ? `${n.deviceMemory} GB o más` : 'memoria sin dato'}${mem ? ` · el juego usa ${Math.round(mem.usedJSHeapSize / 1048576)} MB` : ''} · ${matchMedia('(pointer:coarse)').matches ? 'táctil' : 'con mouse'}`,
      `Batería: ${bat ? `${Math.round(b0 * 100)} % a ${Math.round(bat.level * 100)} %${bat.charging ? ', enchufado' : ''}` : 'sin dato'}`, `Navegador: ${n.userAgent}`, '', ...out].join('\n');
    try { localStorage.setItem(LAST, text); } catch {}
    result(text);
  }
  function result(text = saved()) {
    box.hidden = false; box.dataset.how = 'end';
    box.innerHTML = '<section class="mcard" role="dialog" aria-label="Resultado"><h2>Resultado</h2><small>Copialo y pegalo donde quieras mandarlo. No lleva nombres ni datos tuyos.</small><pre data-nolang tabindex="0"></pre><div class="mrow"><button class="mb main">Copiar</button><button class="mb">Cerrar</button></div></section>';
    const pre = box.querySelector('pre'), [copy, close] = box.querySelectorAll('button'); pre.textContent = text;
    copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copiado'; } catch { getSelection().selectAllChildren(pre); if (document.execCommand?.('copy')) copy.textContent = 'Copiado'; } };
    close.onclick = shut; copy.focus({ focusVisible: false, preventScroll: true });
  }
  const shut = () => { box.hidden = true; box.innerHTML = ''; };
  const saved = () => { try { return localStorage.getItem(LAST) ?? ''; } catch { return ''; } };
  addEventListener('keydown', e => {                                      // mientras mide no se toca nada; Esc termina o cierra
    if (box.hidden) return;
    if (e.key === 'Escape') { if (busy) stop?.(); else shut(); }
    if (busy || e.key === 'Escape' || !box.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  return { beat, frame, part, show, run, result, get busy() { return busy; }, get saved() { return !!saved(); } };
}
