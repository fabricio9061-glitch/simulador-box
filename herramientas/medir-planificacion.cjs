// Uso desde la raíz de Wildmote con Node y Playwright instalados
// node herramientas/medir-planificacion.cjs . 45 2026 2500
// Si se agrega otra carpeta, compara ambas sin cronómetros desde que nace la isla.
// node herramientas/medir-planificacion.cjs /ruta/v941 45 2026 7200 .
// El juego se sirve en memoria. Los cronómetros solo existen en el navegador de prueba.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const [folder = '.', people = '45', seed = '2026', steps = '2500', other] = process.argv.slice(2);
const root = path.resolve(folder);
const { chromium } = require('playwright');
// Acepta tanto la v941 como la nueva. Cada fila incluye el tiempo de sus hijos, no sumarlos.
// maxVillage es el tramo más largo entre dos oportunidades de ceder el cuadro. No son FPS.
const marks = {
  '/src/main.js': ['villageSystems'],
  '/src/world/housing.js': ['housingSystem'],
  '/src/world/townplan.js': ['landField', 'toBarrier', 'chooseSite']
};
const urlBase = 'http://localhost';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
function insert(text, needle, replacement) {
  if (text.split(needle).length !== 2) throw Error('Revisar la instrumentación en ' + needle);
  return text.replace(needle, replacement);
}
function instrument(file, text) {
  for (const name of marks[file]) {
    const generator = 'function* ' + name + '(', parts = name + '.parts = function* (';
    if (text.includes(generator) || text.includes(parts)) {
      const sig = text.includes(generator) ? generator : parts;
      text = insert(text, sig, sig + '...args) { return yield* window.__probe.steps("' + name +
        '", __orig_' + name + '(...args), args); }\nfunction* __orig_' + name + '(');
      continue;
    }
    const sig = 'function ' + name + '(';
    const wrapped = sig + '...args) { return window.__probe.callTimed("' + name + '", __orig_' +
      name + ', args); }\nfunction __orig_' + name + '(';
    text = insert(text, sig, wrapped);
  }
  if (file.endsWith('/townplan.js')) {
    const done = 'if (!out.length) return count > 1 ? [] : null;';
    text = insert(text, done, 'window.__probe.options = out.length; ' + done);
  }
  return text;
}

async function island(browser, root, errors, source = {}) {
  const page = await browser.newPage({ viewport: {width: 600, height: 400}, serviceWorkers: 'block' });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const u = new URL(route.request().url());
    const file = u.pathname === '/' ? '/index.html' : u.pathname;
    if (u.origin !== urlBase || !/^\/(index\.html|manifest\.webmanifest|(src|assets)\/[^\\]+)$/.test(file)) return route.abort();
    const ext = path.extname(file);
    const f = path.join(root, file);
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status:404, body:''});
    await route.fulfill({body: source[file] ?? fs.readFileSync(f), contentType: mime[ext] ?? 'application/octet-stream'});
  });
  await page.addInitScript(sd => {
    window.requestAnimationFrame = () => 0;
    let a = 777, draws = 0;
    window.randCalls = () => draws;
    Math.random = () => {
      draws++;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    window.claude = {hot: {data: {seed: sd, size: 1, start: 'god'}}};
    localStorage.setItem('simuladorbox.shaders','0');
    localStorage.setItem('simuladorbox.opciones', JSON.stringify({autosave:0, mute:true}));
    window.__probe = {
      rows: null, options: 0,
      log(name, args, answer, ms, longest) {
        const r = this.rows;
        r[name] = (r[name] || 0) + ms;
        if (name === 'villageSystems') r.maxVillage = longest;
        if (name === 'chooseSite') r.calls.push({kind:args[2], options:this.options, chosen:answer, ms});
        return answer;
      },
      callTimed(name, fn, args) {
        if (!this.rows) return fn(...args);
        const t = performance.now(), answer = fn(...args), ms = performance.now() - t;
        return this.log(name, args, answer, ms, ms);
      },
      *steps(name, it, args) {
        if (!this.rows) return yield* it;
        let total = 0, longest = 0, pending = 0;
        for (;;) {
          const start = performance.now(), step = it.next(), ms = performance.now() - start;
          total += ms;
          pending += ms;
          const g = window.__sb.grid;
          if (step.done || name !== 'villageSystems' || g.buildVersion === g.apartVersion) {
            longest = Math.max(longest, pending);
            pending = 0;
          }
          if (step.done) return this.log(name, args, step.value, total, longest);
          yield step.value;
        }
      }
    };
  }, +seed);
  await page.goto(urlBase + '/?jugar&sprites=2d');
  await page.waitForFunction(() => window.__sb?.playing, null, {timeout:120000, polling:100});
  const start = await page.evaluate(vil => {
    const S = __sb, G = S.grid;
    S.clock.speed = G.speed = 10;
    let at, best = -1;
    for (let y = 10; y < G.h - 10; y += 2) for (let x = 10; x < G.w - 10; x += 2) {
      let v = 0;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (G.passable(x+i,y+j)) v++;
      v -= Math.hypot(x - G.w/2, y - G.h/2)/100;
      if (v > best) { best = v; at = [x,y]; }
    }
    for (let i = 0; i < vil; i++) S.summon(at[0]+i%5-2, at[1]+Math.floor(i/5)-1);
    const start = {w:G.w, h:G.h, at, tick:S.clock.tick, villagers:[...S.world.query('Person','Health')].length};
    return start;
  }, +people);
  return {page, start};
}

// El guardado ignora solo la fecha real y el identificador que se asignó a la partida al crearla.
// Los planos y la población se revisan en cada paso. Basta registrar los cambios y el paso en que ocurren.
function advance(n) {
  const S = __sb, G = S.grid, changes = [];
  let last = null;
  function record() {
    const plans = [];
    for (const i of G.planList) if (G.plan[i]) plans.push([i % G.w, (i / G.w) | 0, G.plan[i], G.planOwner[i]]);
    const population = [...S.world.query('Person', 'Health')];
    const state = JSON.stringify([plans, population]);
    if (state !== last) changes.push({tick:S.clock.tick, plans, population});
    last = state;
  }
  record();
  for (let i = 0; i < n; i++) { S.simulate(1); record(); }
  const saved = JSON.parse(S.snapshot());
  delete saved.savedAt;
  delete saved.params.id;
  return {saved:JSON.stringify(saved), changes, draws:window.randCalls(), tick:S.clock.tick};
}

function difference(a, b, key) {
  if (a === b) return;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const result = difference(a[k], b[k], key + '.' + k);
      if (result) return result;
    }
    return;
  }
  return key + ' difiere';
}

async function compare(browser, errors) {
  const pair = await Promise.all([root, path.resolve(other)].map(dir => island(browser, dir, errors)));
  const start = pair[0].start;
  assert.deepEqual(start, pair[1].start);
  assert.equal(start.villagers, +people);
  console.log('Semilla', seed, start);
  for (let done = 0, n = 0;;) {
    const [a, b] = await Promise.all(pair.map(({page}) => page.evaluate(advance, n)));
    assert.deepEqual(errors, []);
    assert.equal(a.tick, start.tick + done);
    assert.equal(b.tick, a.tick);
    const diff = difference(a.changes, b.changes, 'obras o población') ??
      (a.saved === b.saved ? undefined : difference(JSON.parse(a.saved), JSON.parse(b.saved), 'guardado')) ??
      difference(a.draws, b.draws, 'cantidad de llamadas a Math.random');
    if (diff) throw Error('Primer control distinto en el paso ' + a.tick + '. ' + diff);
    console.log('Igual en el paso', a.tick, 'con', a.draws, 'llamadas a Math.random');
    if (done === +steps) break;
    n = Math.min(600, +steps - done);
    done += n;
  }
}

async function run() {
  if (![+people, +steps, +seed].every(Number.isSafeInteger) || +steps < 1 || +people < 1)
    throw Error('Usá cantidades enteras y positivas.');
  const system = fs.existsSync('/usr/bin/chromium') && !fs.existsSync(chromium.executablePath());
  const browser = await chromium.launch({executablePath: process.env.CHROME || (system ? '/usr/bin/chromium' : undefined)});
  try {
    const errors = [];
    if (other) return await compare(browser, errors);
    const source = Object.fromEntries(Object.keys(marks).map(f => [f, instrument(f, fs.readFileSync(path.join(root, f), 'utf8'))]));
    const {page, start} = await island(browser, root, errors, source);
    const data = await page.evaluate(([n, start]) => {
      const S = __sb;
      const rows = [];
      for (let i = 0; i < n; i++) {
        const row = window.__probe.rows = {calls:[]};
        const t = performance.now(); S.simulate(1); row.ms = performance.now() - t;
        row.tick = S.clock.tick;
        rows.push(row);
      }
      window.__probe.rows = null;
      return {start, rows};
    }, [+steps, start]);
    if (errors.length) throw Error(errors.join('\n'));
    if (!data.rows.some(r => r.maxVillage != null)) throw Error('No se pudo instrumentar el pueblo.');
    console.log(JSON.stringify({chromium:browser.version(), seed:+seed, ...data}, (k, v) =>
      typeof v === 'number' ? Math.round(v*1000)/1000 : v));
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
