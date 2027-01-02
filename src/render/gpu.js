// El pincel de la placa de video (WebGL2). Tiene los mismos métodos que un lienzo 2D (drawImage, fillRect, translate...),
// así que el resto del dibujo no sabe quién pinta: main.js le pasa este pincel o el ctx de siempre, y la imagen es la misma.
//
// Cómo funciona:
// · Nada se dibuja en el momento. Cada drawImage o fillRect anota un rectángulo (20 números) en una lista, y al terminar el
//   cuadro la placa los dibuja todos juntos, de a miles por llamada.
// · Los sprites chicos se copian una sola vez a una lámina grande (el atlas); los lienzos grandes (terreno, agua, pasto)
//   tienen cada uno su textura. Lo que no cambió no se vuelve a copiar.
// · Un lienzo repintado se copia de nuevo SOLO: mientras el pincel está prendido, los métodos que pintan un lienzo 2D le
//   suman uno a su cuenta (spy). Quien hace un sprite no tiene que avisar nada.
// · Las formas que la placa no sabe hacer (arcos, curvas, polígonos) se pintan en un lienzo aparte y se pegan. Son lentas:
//   sirven para lo elegido o algo suelto, no para lo que se repite por animal.
// · Un cuadro son dos listas: el mundo (de begin a over) y lo de encima, que se rehace siempre (de over a end). El mundo queda anotado: si el
//   aparato no llega, main.js lo arma de a pedazos entre varios cuadros y mientras tanto over() vuelve a mostrar el último, con cada ser
//   (mark) corrido hasta donde está ahora. Ver render/relay.js.
// Si no hay WebGL2, o se pierde la placa, main.js sigue con el lienzo 2D.

const VS = `#version 300 es
in vec2 q; in vec4 side, base, src, col;
uniform vec2 view; uniform float flip; uniform vec3 look;                      // look: corrido (x, y) y agrandado (z) de toda la lista, para seguir a la cámara
out vec2 p; flat out vec4 s, c; flat out vec2 S; flat out ivec2 m; flat out vec2 tie;
void main(){
  vec4 axes = side*look.z;
  tie = vec2(axes.x < 0. ? .002 : -.002, axes.w < 0. ? .002 : -.002);         // empate justo entre dos píxeles del sprite: gana el mismo que en el lienzo 2D
  float det = abs(axes.x*axes.w - axes.y*axes.z);
  S = vec2(det/max(length(axes.zw),1e-6), det/max(length(axes.xy),1e-6));   // ancho y alto en píxeles, medidos derecho
  m = ivec2(base.zw); s = src; c = col;
  p = (m.x & 8) != 0 ? q + (q*2.-1.)/max(S,vec2(1e-4)) : q;                  // con borde suave: un píxel más de cada lado
  vec2 w = base.xy*look.z + look.xy + axes.xy*p.x + axes.zw*p.y;
  gl_Position = vec4((w/view*2.-1.)*vec2(1.,flip), 0., 1.);
}`;
// m.x: 0 color liso, 1 atlas, 2 textura propia, 3 degradé redondo, 4 degradé derecho; +8 borde suave, +16 suma luz,
// +32 recortado en óvalo, +64 textura que se repite, +128 estirado suave. m.y: capa del atlas o fila del degradé.
const FS = `#version 300 es
precision highp float; precision highp int; precision mediump sampler2DArray;
in vec2 p; flat in vec4 s, c; flat in vec2 S; flat in ivec2 m; flat in vec2 tie; out vec4 o;
uniform sampler2DArray atlas; uniform sampler2D one; uniform highp sampler2D ramps;
vec4 sheet(ivec2 t){ return texelFetch(atlas, ivec3(t, m.y), 0); }
vec4 ramp(float t){                                     // degradé: colores sin premultiplicar, como en el lienzo 2D
  vec4 a = texelFetch(ramps, ivec2(0,m.y), 0); float at = texelFetch(ramps, ivec2(1,m.y), 0).r;
  for (int k=1; k<6; k++) {
    vec4 b = texelFetch(ramps, ivec2(k*2,m.y), 0); float bt = texelFetch(ramps, ivec2(k*2+1,m.y), 0).r;
    if (t <= bt) { a = mix(a, b, clamp((t-at)/max(bt-at,1e-5), 0., 1.)); break; }
    a = b; at = bt;
  }
  return vec4(a.rgb*a.a, a.a);
}
void main(){
  int kind = m.x & 7; vec4 k = c;
  if (kind == 1 || kind == 2) {
    vec2 uv = s.xy + p*s.zw, lo = floor(s.xy+.001), hi = max(lo, ceil(s.xy+s.zw-.001)-1.);
    bool soft = (m.x & 128) != 0;
    if (kind == 1) {
      if (soft) {
        vec2 g = clamp(uv, lo+.5, hi+.5)-.5, f = fract(g); ivec2 a = ivec2(g), b = min(a+1, ivec2(hi));
        k *= mix(mix(sheet(a), sheet(ivec2(b.x,a.y)), f.x), mix(sheet(ivec2(a.x,b.y)), sheet(b), f.x), f.y);
      } else k *= sheet(ivec2(clamp(floor(uv+tie), lo, hi)));
    } else {
      vec2 z = vec2(textureSize(one, 0)); bool rep = (m.x & 64) != 0;
      if (soft) k *= texture(one, (rep ? uv : clamp(uv, lo+.5, hi+.5))/z);
      else k *= texelFetch(one, ivec2(rep ? mod(floor(uv+tie), z) : clamp(floor(uv+tie), lo, hi)), 0);
    }
  } else if (kind == 3) k *= ramp(length(s.xy + p*s.zw));
  else if (kind == 4) k *= ramp(s.x + p.x*s.z + p.y*s.w);
  if ((m.x & 8) != 0) { vec2 l = p*S, v = clamp(min(l+.5, S)-max(l-.5, vec2(0.)), 0., 1.); k *= v.x*v.y; }
  if ((m.x & 32) != 0) { vec2 e = p*2.-1.; k *= clamp(.5 - (length(e)-1.)*min(S.x,S.y)*.5, 0., 1.); }
  if ((m.x & 16) != 0) k.a = 0.;                        // sumar luz: el fondo queda entero
  o = k;
}`;

const SOLID = 0, ATLAS = 1, OWN = 2, ROUND = 3, LINE = 4, EDGE = 8, ADD = 16, OVAL = 32, TILED = 64, SOFT = 128;
const N = 20, CAP = 8192, TOP = 65536, SIDE = 2048, LAYERS = 3, MOVES = 24, ROWS = 256, IDLE = 600;   // IDLE: cuadros sin usar hasta soltar una textura
// LAYERS: hojas del atlas de sprites, que se llenan por turno. La que sigue es siempre la más vieja, y antes de que le toque, lo que todavía se usa de ella se va copiando
// a la que se está llenando, de a MOVES por dibujo: cuando se vacía ya no le hace falta a nadie. Hasta la v949 se vaciaba todo junto y se copiaba de nuevo en un solo cuadro.
// CAP: con cuántas piezas arranca cada lista; si no alcanza se agranda sola hasta TOP. Pasado eso se pinta por partes y no hay relevos (spilled).

// ---- saber qué lienzo cambió ----
// drawImage y compañía le suman uno a la cuenta del lienzo que pintan; los píxeles de putImageData se guardan para copiarlos
// directo a la placa, sin volver a leer el lienzo: el lienzo entero (gpuPx) o los pedazos que cambiaron (gpuBits: así, retocar
// una casilla del terreno no obliga a copiar el mapa). Un dibujo grande que cambia seguido (water.js) puede dejar además gpuRaw: los mismos
// puntos con el color ya multiplicado por su transparencia, que la placa copia sin tener que convertirlos.
// gpuTwo: cada vez que cambia, muestra otro pedazo del mundo (el agua sigue a la cámara). Lleva dos texturas que se turnan: mientras se arma el dibujo
// que viene, el último se sigue mostrando (relay.js) y tiene anotado qué pedazo de la suya va en cada lugar. Con una sola, la espuma se corría de la orilla.
const PAINT = ['drawImage', 'fillRect', 'clearRect', 'strokeRect', 'fill', 'stroke', 'fillText', 'strokeText'];
let spying = false;
function spy() {
  if (spying) return;
  spying = true;
  // Los dibujos sueltos (los que no están en la página) se guardan en la memoria común. Si no, el navegador los pinta con la placa, y pasar uno
  // al atlas la hace esperar a que termine todo lo anterior: cada flor o hierba que aparecía por primera vez costaba un cuadro (v510).
  const H = HTMLCanvasElement.prototype, get = H.getContext;
  H.getContext = function (kind, how) { return get.call(this, kind, kind === '2d' && !this.isConnected ? { willReadFrequently: true, ...how } : how); };
  const C = CanvasRenderingContext2D.prototype, put = C.putImageData;
  for (const k of PAINT) { const f = C[k]; C[k] = function (...a) { const c = this.canvas; c.gpuV = (c.gpuV | 0) + 1; c.gpuPx = c.gpuBits = c.gpuRaw = null; return f.apply(this, a); }; }
  C.putImageData = function (img, x, y, ...r) {
    const c = this.canvas, all = !x && !y && !r.length && img.width === c.width && img.height === c.height;
    if (all) { c.gpuPx = img; c.gpuBits = null; }
    else {
      const bits = c.gpuAt?.tex && c.gpuAt.v === (c.gpuV | 0) ? [] : c.gpuBits;   // la placa estaba al día: alcanza con los pedazos nuevos
      c.gpuBits = bits && bits.length < 64 && !r.length && x >= 0 && y >= 0 && x + img.width <= c.width && y + img.height <= c.height && !bits.some(b => b[0] === img) ? [...bits, [img, x, y]] : null;
      c.gpuPx = null;
    }
    c.gpuV = (c.gpuV | 0) + 1; c.gpuRaw = null;
    return put.call(this, img, x, y, ...r);
  };
}

// ---- colores ----
const colors = new Map();
let probe = null;
function parse(str) {
  if (str[0] === '#') {
    const h = str.length < 6 ? [...str.slice(1)].map(q => q + q).join('') : str.slice(1), n = k => parseInt(h.slice(k, k + 2), 16) / 255;
    return [n(0), n(2), n(4), h.length > 6 ? n(6) : 1];
  }
  const v = /^rgba?\(([^%]*)\)$/.exec(str)?.[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (v && v.length >= 3 && !v.some(Number.isNaN)) return [...v.slice(0, 3).map(q => Math.max(0, Math.min(255, q)) / 255), Math.max(0, Math.min(1, v[3] ?? 1))];
  probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = str; probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
}
function color(str) {
  let c = colors.get(str);
  if (!c) { if (colors.size > 4000) colors.clear(); colors.set(str, c = parse(str)); }
  return c;
}
class Gradient {
  stops = [];
  constructor(round, g) { this.round = round; this.g = g; }
  addColorStop(at, col) { this.stops.push([at, color(col), col]); }
  on2d(ctx) { const g = this.round ? ctx.createRadialGradient(...this.g) : ctx.createLinearGradient(...this.g); for (const [at, , col] of this.stops) g.addColorStop(at, col); return g; }
}
class Pattern { m = null; constructor(cv) { this.cv = cv; } setTransform(m) { this.m = m; } on2d(ctx) { const p = ctx.createPattern(this.cv, 'repeat'); if (this.m) p.setTransform(this.m); return p; } }
const on2d = (style, ctx) => (typeof style === 'string' ? style : style.on2d(ctx));

const DEFAULT = { m: [1, 0, 0, 1, 0, 0], fill: '#000000', stroke: '#000000', alpha: 1, comp: 'source-over', soft: false, quality: 'low', filter: 'none', lw: 1, cap: 'butt', join: 'miter', dash: [], shift: 0, font: '10px sans-serif', align: 'start', base: 'alphabetic', clip: null };

const NONE = [0, 0, 0, 0], STILL = { x: 0, y: 0, k: 1 };
// Lo anotado de un dibujo. W, H: lo que mide, con su margen; X, Y: el margen de la izquierda y el de arriba. marks: de quién es cada tramo, y dónde estaba al dibujarlo.
const newList = () => ({ data: new Float32Array(CAP * N), rampPx: new Float32Array(ROWS * 12 * 4), n: 0, rows: 0, segs: [], own: null, segClip: null, marks: [], start: 0, key: '', W: 0, H: 0, X: 0, Y: 0, s: { ...DEFAULT }, stack: [], path: [], straight: true });

export class GpuPainter {
  ok = false; canvas = { width: 0, height: 0, clientWidth: 0, clientHeight: 0 };
  calls = 0; quads = 0; uploads = 0;                                    // lo que costó el último cuadro (para medir)
  #gl; #p; #u; #vao; #buf; #atlas; #ramps; #rampPx; #rows = 0;
  #data; #n = 0; #segs; #own = null; #segClip = null;
  #world = newList(); #shown = newList(); #over = newList(); #cur = null; #open = null; #drawn = false; #trash = [];   // el que se está armando, el que se ve, lo de encima
  where = null;                                                         // (tipo, quién, al dibujarlo) => dónde está ahora, en casillas, o null si no se mueve (la pone main.js)
  view = { x: 0, y: 0, k: 1 };                                           // dónde cae en la pantalla el dibujo del mundo que se está mostrando, en píxeles del aparato (la pone main.js con look)
  #dpr = 1; #W = 0; #H = 0;                                                        // la pantalla
  spilled = false; ready = false;                                       // spilled: el que se arma no entró en una lista y ya se pintó una parte; ready: hay uno entero para volver a mostrar
  #turn = 0; #gen = 0; #shelves = []; #tops = []; #fill = 0; #wipes = [0, 0, 0]; #seen = [0, 0, 0]; #moves = 0; #texs = new Set(); #frame = 0; #target = null; #flip = 1; #fb = null; #tex = null; #texSize = '';
  #s = { ...DEFAULT }; #stack = []; #path = []; #straight = true; #forms = []; #formAdd = false; #pads = new Map(); #texts = new Map(); #pen;

  constructor(gl) {
    this.#gl = gl; this.#use(this.#world);
    this.#pen = document.createElement('canvas').getContext('2d');
    const cv = gl.canvas;
    cv.addEventListener('webglcontextlost', () => { this.ok = false; });
    cv.addEventListener('webglcontextrestored', () => this.#init());
    document.fonts?.addEventListener?.('loadingdone', () => this.#texts.clear());   // la letra del juego llega después: rehacer los carteles
    this.#init();
  }
  // ¿Hay placa de verdad? Sin ella el navegador la imita con el procesador, y ahí conviene el lienzo 2D.
  static real(gl) {
    const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  }
  #init() {
    const gl = this.#gl;
    try {
      const p = this.#p = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'sin placa');
        gl.attachShader(p, s);
      }
      ['q', 'side', 'base', 'src', 'col'].forEach((n, k) => gl.bindAttribLocation(p, k, n));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'sin placa');
      this.#u = Object.fromEntries(['view', 'flip', 'look', 'atlas', 'one', 'ramps'].map(n => [n, gl.getUniformLocation(p, n)]));
      const quad = gl.createBuffer(); this.#buf = gl.createBuffer(); this.#vao = gl.createVertexArray();
      gl.bindVertexArray(this.#vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (let k = 1; k <= 4; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); }
      gl.bindVertexArray(null);
      this.#atlas = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#atlas);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, SIDE, SIDE, LAYERS);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
      this.#ramps = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.#ramps); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 12, ROWS);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      if (gl.getError()) throw new Error('la placa no tiene lugar');
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      this.#gen = ++GEN; this.ready = false; this.#trash.length = 0; this.#empty(); this.#texs.clear(); this.#fb = this.#tex = null; this.#texSize = '';
      spy(); this.ok = true;
    } catch (err) { console.warn('Los sprites van sin placa de video:', err); this.ok = false; }
  }

  // ---- cuadro ----
  // toTexture: el cuadro queda en una textura para los shaders (la devuelve end); si no, va directo a la pantalla.
  // pad: cuánto de más dibujar de cada lado (izquierda, arriba, derecha, abajo), en píxeles de la página, para cuando la cámara se mueve.
  begin(W, H, toTexture, dpr = 1, [l, t, r, b] = NONE) {
    const gl = this.#gl;
    if (!this.ok || gl.isContextLost() || !W || !H) return false;
    const key = `${W}|${H}|${toTexture}`; if (key !== this.#shown.key) this.ready = false;
    if (gl.canvas.width !== W || gl.canvas.height !== H) { gl.canvas.width = W; gl.canvas.height = H; }
    this.#W = W; this.#H = H; this.#over.W = W; this.#over.H = H; this.#dpr = dpr; const w = this.#world; w.X = Math.round(l * dpr); w.Y = Math.round(t * dpr); w.W = W + w.X + Math.round(r * dpr); w.H = H + w.Y + Math.round(b * dpr);
    if (toTexture && this.#texSize !== `${W}|${H}`) {
      this.#texSize = `${W}|${H}`; gl.deleteTexture(this.#tex); this.#tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.#tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fb ??= gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#tex, 0);
    }
    this.#target = toTexture ? this.#fb : null; this.#flip = toTexture ? 1 : -1;   // en la textura la fila 0 es la de arriba, como en un lienzo
    this.#frame++; this.calls = this.quads = this.uploads = this.sent = 0; this.spilled = this.#drawn = false;
    this.#moves = MOVES; this.#world.start = this.#frame;
    this.#use(this.#world); this.#fresh(); this.#world.key = key; this.#world.marks.length = 0;
    if (this.#frame % 120 === 0) for (const t of this.#texs) if (this.#frame - t.used > IDLE) { gl.deleteTexture(t.tex); t.gen = -1; this.#texs.delete(t); }
    return true;
  }
  #fresh() { this.#s = { ...DEFAULT }; this.#stack = []; this.#path = []; this.#straight = true; this.#n = 0; this.#rows = 0; this.#segs.length = 0; this.#own = this.#segClip = null; this.#forms.length = 0; }
  // Cambia de lista: guarda por dónde iba la otra (se puede seguir después con back()).
  #use(l) {
    const c = this.#cur;
    if (c) { this.#stamp(); this.#close(); c.n = this.#n; c.rows = this.#rows; c.own = this.#own; c.segClip = this.#segClip; c.s = this.#s; c.stack = this.#stack; c.path = this.#path; c.straight = this.#straight; }
    this.#cur = l; this.canvas.width = l.W; this.canvas.height = l.H; this.canvas.clientWidth = l.W / this.#dpr; this.canvas.clientHeight = l.H / this.#dpr; this.#data = l.data; this.#rampPx = l.rampPx; this.#n = l.n; this.#rows = l.rows; this.#segs = l.segs; this.#own = l.own; this.#segClip = l.segClip; this.#s = l.s; this.#stack = l.stack; this.#path = l.path; this.#straight = l.straight;
  }
  // De quién es lo que se dibuja desde acá.
  mark(kind, o) {
    if (!this.where || this.#cur !== this.#world) return;
    if (this.#forms.length) this.#stamp();
    this.#close(); if (o != null) this.#open = { kind, o, from: this.#n, to: 0, x: 0, y: 0, dx: 0, dy: 0 };
  }
  #close() {
    const m = this.#open; if (!m) return; this.#open = null;
    if (m.from >= this.#n) return;                                       // no llegó a dibujarse nada
    const at = this.where?.(m.kind, m.o, true); if (!at) return;
    m.to = this.#n; m.x = at[0]; m.y = at[1]; this.#cur.marks.push(m);
  }
  back() { this.#use(this.#world); }                                     // sigue con el mundo que quedó a medias
  // El mundo ya está anotado entero (done), o a medias y se vuelve a mostrar el último. tile: lo que mide una casilla en la página; dpr: puntos del aparato
  // por cada uno de la página. Desde acá, lo que se dibuja va encima.
  // Hacia dónde mira ahora quien lo ve. cam: la cámara; from: la que había cuando se armó ese dibujo (con su margen).
  look(cam, from, dpr) { const k = cam.z / from.z; this.view = { k, x: (cam.x - from.x * k) * dpr, y: (cam.y - from.y * k) * dpr }; }
  // ¿Alcanza ese dibujo (el que se ve, o el que se está armando) para llenar la pantalla desde ahí?
  covers(shown) { const l = shown ? this.#shown : this.#world, { k, x, y } = this.view; return k > 0.8 && k < 1.3 && x < 0.6 && y < 0.6 && l.W * k + x > this.#W - 0.6 && l.H * k + y > this.#H - 0.6; }
  over(done, tile = 0, dpr = 1) {
    this.#use(this.#over); this.#fresh();
    if (done) { const w = this.#world; this.#world = this.#shown; this.#shown = w; this.ready = !this.spilled; this.#toss(); }
    const l = this.#shown, v = this.view, still = v.k === 1, px = (v.x + l.X) / dpr, py = (v.y + l.Y) / dpr;   // px, py: cuánto corrió la cámara desde ese dibujo
    if (still) { v.x = Math.round(v.x); v.y = Math.round(v.y); }
    const step = (d, p, off) => (!d ? 0 : still ? Math.trunc(d * tile + p) * dpr - off : d * tile * dpr);   // el que se mueve con la cámara (lo está siguiendo) queda quieto en la pantalla
    const turns = l.marks.length > 6000 ? 3 : 1;                         // con miles a la vista (y por eso muy chicos) se corre a un tercio en cada cuadro: en ese rato no andan ni un punto
    if (this.ready && this.where) for (let j = this.#turn++ % turns; j < l.marks.length; j += turns) { const m = l.marks[j];             // cada uno, hasta donde está ahora. Se corta para abajo: así nunca retrocede cuando llega el dibujo nuevo, que redondea
      const at = this.where(m.kind, m.o); if (!at) continue;
      const dx = step(at[0] - m.x, px, v.x + l.X), dy = step(at[1] - m.y, py, v.y + l.Y);
      if ((dx === m.dx && dy === m.dy) || Math.abs(dx) + Math.abs(dy) > 6 * tile * dpr) continue;   // (apareció en otro lado: lo muestra el dibujo que viene)
      for (let i = m.from; i < m.to; i++) { l.data[i * N + 4] += dx - m.dx; l.data[i * N + 5] += dy - m.dy; }
      m.dx = dx; m.dy = dy;
    }
    this.#paintList(l.data, l.n, l.segs, l.rampPx, l.rows, v);
  }
  #toss() { for (const t of this.#trash) this.#gl.deleteTexture(t); this.#trash.length = 0; }
  end() {
    this.#stamp(); this.#flush(); this.#use(this.#world); this.#drawn = false;
    return this.#target ? { tex: this.#tex, width: this.#W, height: this.#H } : null;
  }
  // No entra más, o hay que cambiar una textura que ya se usó: se pinta lo que hay y la lista empieza de nuevo.
  #flush() {
    if (this.#cur === this.#world && this.#n) { this.spilled = true; this.#open = null; this.#world.marks.length = 0; }
    this.#paintList(this.#data, this.#n, this.#segs, this.#rampPx, this.#rows, this.#cur === this.#over ? STILL : this.view);
    this.#n = 0; this.#rows = 0; this.#segs.length = 0; this.#own = null; this.#segClip = null;
  }
  #paintList(data, n, segs, rampPx, rows, at) {
    const gl = this.#gl, u = this.#u, W = this.#W, H = this.#H;
    if (!this.#drawn) { this.#drawn = true; gl.bindFramebuffer(gl.FRAMEBUFFER, this.#target); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (!n) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#target); gl.viewport(0, 0, W, H);
    gl.useProgram(this.#p); gl.uniform2f(u.view, W, H); gl.uniform1f(u.flip, this.#flip); gl.uniform3f(u.look, at.x, at.y, at.k);
    gl.uniform1i(u.atlas, 0); gl.uniform1i(u.one, 1); gl.uniform1i(u.ramps, 2);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.#ramps);
    if (rows) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 12, rows, gl.RGBA, gl.FLOAT, rampPx);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#atlas);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindVertexArray(this.#vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.#buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.length * 4, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * N);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    segs.forEach((g, k) => {
      const to = segs[k + 1]?.from ?? n;
      if (to === g.from) return;
      if (g.own) gl.bindTexture(gl.TEXTURE_2D, g.own.tex);
      if (g.clip) { const x = Math.round(g.clip[0] * at.k + at.x), y = Math.round(g.clip[1] * at.k + at.y), w = Math.round(g.clip[2] * at.k), h = Math.round(g.clip[3] * at.k); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, this.#flip > 0 ? y : H - y - h, w, h); } else gl.disable(gl.SCISSOR_TEST);
      for (let a = 1; a <= 4; a++) gl.vertexAttribPointer(a, 4, gl.FLOAT, false, N * 4, g.from * N * 4 + (a - 1) * 16);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - g.from); this.calls++;
    });
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    this.quads += n;
  }
  // Un rectángulo más: esquina (x, y) y sus dos lados, en píxeles del aparato.
  #push(ax, ay, bx, by, x, y, mode, layer, u, v, w, h, r, g, b, a, own = null) {
    if (this.#n * N === this.#data.length) { if (this.#n < TOP) { const more = new Float32Array(this.#data.length * 2); more.set(this.#data); this.#data = this.#cur.data = more; } else this.#flush(); }
    const clip = this.#s.clip;
    if (!this.#segs.length || (own && own !== this.#own) || clip !== this.#segClip) {
      this.#own = own ?? this.#own; this.#segClip = clip; this.#segs.push({ from: this.#n, own: this.#own, clip });
    }
    const d = this.#data; let o = this.#n++ * N;
    d[o++] = ax; d[o++] = ay; d[o++] = bx; d[o++] = by; d[o++] = x; d[o++] = y; d[o++] = mode; d[o++] = layer;
    d[o++] = u; d[o++] = v; d[o++] = w; d[o++] = h; d[o++] = r; d[o++] = g; d[o++] = b; d[o] = a;
  }

  // ---- texturas ----
  #upload(target, x, y, layer, w, h, cv, bits = null) {
    const gl = this.#gl, from = cv.gpuPx ?? cv;
    if (cv.gpuRaw && !cv.gpuBits && target === gl.TEXTURE_2D) { gl.texSubImage2D(target, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, cv.gpuRaw); this.uploads++; return; }   // ya vienen listos (color por transparencia): se copian de un tirón
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (target === gl.TEXTURE_2D_ARRAY) gl.texSubImage3D(target, 0, x, y, layer, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, from);
    else if (bits) for (const [img, a, b] of bits) gl.texSubImage2D(target, 0, a, b, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else gl.texSubImage2D(target, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, from);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.uploads++;
  }
  // Lugar en el atlas: estantes del mismo alto (de a 8 píxeles), que se llenan de izquierda a derecha.
  #place(w, h) {
    const H = (h + 7) & ~7;
    let s = this.#shelves.find(q => q.h === H && q.x + w <= SIDE);
    if (!s) {
      if (this.#tops[this.#fill] + H > SIDE) {                           // esta hoja se llenó: sigue la más vieja
        const next = this.#next;
        if (this.#tops[next] && this.#seen[next] >= Math.min(this.#shown.start, this.#world.start)) return null;   // algo de lo que se ve, o del que se está armando, todavía sale de ahí
        this.#wipes[next]++; this.#tops[next] = 0; this.#fill = next; this.#shelves = [];
      }
      this.#shelves.push(s = { h: H, x: 0, y: this.#tops[this.#fill], layer: this.#fill }); this.#tops[this.#fill] += H;
    }
    const at = { x: s.x, y: s.y, layer: s.layer, wipe: this.#wipes[s.layer] }; s.x += w;
    return at;
  }
  get #next() { return (this.#fill + 1) % LAYERS; }
  #empty() { this.#shelves = []; this.#tops = Array(LAYERS).fill(0); this.#seen = Array(LAYERS).fill(0); this.#fill = 0; }
  #entry(cv, big = false) {
    const gl = this.#gl, w = cv.width, h = cv.height, v = cv.gpuV | 0;
    let e = cv.gpuAt, twin = null, old = null;
    if (e && e.gen === this.#gen && (e.tex || e.wipe === this.#wipes[e.layer]) && e.w === w && e.h === h && (e.tex || !big)) {
      if (e.v === v) {
        if (e.tex || e.layer !== this.#next || e.used === this.#frame || this.#moves <= 0) return this.#mark(e);
        this.#moves--; old = e; e = null;                                // está en la hoja que se va a vaciar: se muda
      } else if (e.used === this.#frame) {                                      // ya se usó en este cuadro con el dibujo anterior
        if (e.tex) this.#flush(); else e = null;                         // (en el atlas toma otro lugar)
      } else if (cv.gpuTwo && e.tex) { const o = e.twin; if (o?.gen === this.#gen) { o.twin = e; e = cv.gpuAt = o; } else { twin = e; e = null; } }   // la otra: esta puede estar en el dibujo que se ve
    } else e = null;
    const bits = e?.tex ? cv.gpuBits : null;                              // una textura nueva se copia entera
    if (!e) {
      const small = !big && w <= 200 && h <= 200 && w * h <= 20000;
      if (small) {
        let at = this.#place(w, h);
        if (!at && old) return this.#mark(old);
        if (!at) { this.#flush(); this.ready = false; this.#gen = ++GEN; this.#empty(); this.#regen(); at = this.#place(w, h); }   // no alcanzó a mudarse lo que se usa (cambió toda la vista): se empieza de nuevo
        e = { ...at, w, h, tex: null };
      } else {
        const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (!twin) for (const t of [cv.gpuAt, cv.gpuAt?.twin]) if (t?.tex && this.#texs.delete(t)) this.#trash.push(t.tex);   // (puede estar en el dibujo que se sigue mostrando)
        e = { w, h, tex, x: 0, y: 0, layer: 0, mip: -1, twin }; this.#texs.add(e);
      }
      e.gen = this.#gen; cv.gpuAt = e;
    }
    const t0 = performance.now();
    if (e.tex) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.tex); this.#upload(gl.TEXTURE_2D, 0, 0, 0, w, h, cv, bits); }
    else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#atlas); this.#upload(gl.TEXTURE_2D_ARRAY, e.x, e.y, e.layer, w, h, cv); }
    this.sent += performance.now() - t0;                                  // ms de este cuadro copiando dibujos a la placa (para medir)
    e.v = v; this.#mark(e); cv.gpuPx = cv.gpuBits = cv.gpuRaw = null;          // ya copiado: no retener esos píxeles
    return e;
  }
  #mark(e) { e.used = this.#frame; if (!e.tex) this.#seen[e.layer] = this.#frame; return e; }
  #regen() { for (const t of this.#texs) t.gen = this.#gen; }            // las texturas propias siguen sirviendo
  // Achicado suave: hacen falta las copias más chicas de la textura.
  #mips(e) {
    if (e.mip === e.v) return;
    const gl = this.#gl; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); e.mip = e.v;
  }

  // ---- lo mismo que un lienzo 2D ----
  drawImage(img, a, b, c, d, e2, f, g, i) {                              // (se llama miles de veces por cuadro: sin juntar los números en una lista)
    let sx = 0, sy = 0, sw = img.width, sh = img.height, x = a, y = b, w = sw, h = sh;
    if (i !== undefined) { sx = a; sy = b; sw = c; sh = d; x = e2; y = f; w = g; h = i; } else if (d !== undefined) { w = c; h = d; }
    if (this.#forms.length) this.#stamp();
    const s = this.#s, al = s.alpha;
    if (!(w && h && sw > 0 && sh > 0 && al > 0)) return;
    const m = s.m, X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5], ax = m[0] * w, ay = m[1] * w, bx = m[2] * h, by = m[3] * h;
    if (this.#out(X, Y, ax, ay, bx, by)) return;                         // fuera de la pantalla: ni se copia
    const e = this.#entry(img), small = Math.abs(ax) < sw && s.soft, k = s.filter === 'none' ? al : 0;
    if (e.tex && small) this.#mips(e);
    const turned = ay || bx, thin = Math.abs(ax) < 1 && !ay || Math.abs(by) < 1 && !bx;   // derecho: bordes duros; girado o finito: suaves
    this.#push(ax, ay, bx, by, X, Y, (e.tex ? OWN : ATLAS) | (turned || thin ? EDGE : 0) | (s.comp === 'lighter' ? ADD : 0) | (s.soft ? SOFT : 0), e.layer, e.x + sx, e.y + sy, sw, sh, k, k, k, al, e.tex ? e : null);
  }
  #out(x, y, ax, ay, bx, by) {
    const x0 = x + Math.min(0, ax) + Math.min(0, bx), x1 = x + Math.max(0, ax) + Math.max(0, bx), y0 = y + Math.min(0, ay) + Math.min(0, by), y1 = y + Math.max(0, ay) + Math.max(0, by);
    return !(x1 > 0 && y1 > 0 && x0 < this.canvas.width && y0 < this.canvas.height);
  }
  fillRect(x, y, w, h) {
    if (this.#forms.length) this.#stamp();
    if (!w || !h) return;
    const m = this.#s.m;
    this.#paint(this.#s.fill, x, y, w, h, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], m[0] * w, m[1] * w, m[2] * h, m[3] * h, EDGE);
  }
  // Un rectángulo (o paralelogramo) con el color, degradé o dibujo repetido que toque.
  #paint(style, x, y, w, h, X, Y, ax, ay, bx, by, mode) {
    const s = this.#s, al = s.alpha;
    if (!(al > 0) || this.#out(X, Y, ax, ay, bx, by)) return;
    if (s.comp === 'lighter') mode |= ADD;
    if (typeof style === 'string') {
      const c = color(style), a = c[3] * al;
      if (a > 0) this.#push(ax, ay, bx, by, X, Y, SOLID | mode, 0, 0, 0, 0, 0, c[0] * a, c[1] * a, c[2] * a, a);
    } else if (style instanceof Pattern) {
      const e = this.#entry(style.cv, true), p = style.m, a = p?.a ?? 1, d = p?.d ?? 1;
      if (!e.tiled) { const gl = this.#gl; e.tiled = true; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
      if (s.soft) this.#mips(e);
      this.#push(ax, ay, bx, by, X, Y, OWN | TILED | (s.soft ? SOFT : 0) | mode, 0, (x - (p?.e ?? 0)) / a, (y - (p?.f ?? 0)) / d, w / a, h / d, al, al, al, al, e);
    } else {
      const g = style.g, st = style.stops.slice(0, 6);
      if (!st.length) return;
      if (this.#rows === ROWS || this.#n === TOP) this.#flush();
      const row = this.#rows++, P = this.#rampPx;
      for (let k = 0; k < 6; k++) { const [at, c] = st[Math.min(k, st.length - 1)], o = (row * 12 + k * 2) * 4; P.set(c, o); P[o + 4] = at; }
      if (style.round) this.#push(ax, ay, bx, by, X, Y, ROUND | mode, row, (x - g[0]) / g[5], (y - g[1]) / g[5], w / g[5], h / g[5], al, al, al, al);
      else { const dx = g[2] - g[0], dy = g[3] - g[1], q = dx * dx + dy * dy || 1; this.#push(ax, ay, bx, by, X, Y, LINE | mode, row, ((x - g[0]) * dx + (y - g[1]) * dy) / q, 0, w * dx / q, h * dy / q, al, al, al, al); }
    }
  }
  strokeRect(x, y, w, h) { this.beginPath(); this.rect(x, y, w, h); this.stroke(); }
  clearRect() {}                                                         // begin ya deja el cuadro limpio

  // ---- formas ----
  beginPath() { this.#path = []; this.#straight = true; }
  moveTo(x, y) { this.#path.push(['moveTo', x, y]); }
  lineTo(x, y) { this.#path.push(['lineTo', x, y]); }
  closePath() { this.#path.push(['closePath']); }
  rect(x, y, w, h) { this.#path.push(['moveTo', x, y], ['lineTo', x + w, y], ['lineTo', x + w, y + h], ['lineTo', x, y + h], ['closePath']); }
  arc(...a) { this.#path.push(['arc', ...a]); this.#straight = false; }
  ellipse(...a) { this.#path.push(['ellipse', ...a]); this.#straight = false; }
  quadraticCurveTo(...a) { this.#path.push(['quadraticCurveTo', ...a]); this.#straight = false; }
  bezierCurveTo(...a) { this.#path.push(['bezierCurveTo', ...a]); this.#straight = false; }
  roundRect(...a) { this.#path.push(['roundRect', ...a]); this.#straight = false; }
  clip() {                                                               // solo recortes rectangulares y derechos
    this.#stamp();
    const m = this.#s.m, P = this.#path.filter(c => c.length === 3).map(([, x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
    if (!P.length) return;
    const X = P.map(q => q[0]), Y = P.map(q => q[1]), old = this.#s.clip ?? [0, 0, this.canvas.width, this.canvas.height];
    const x0 = Math.max(old[0], Math.round(Math.min(...X))), y0 = Math.max(old[1], Math.round(Math.min(...Y)));
    this.#s.clip = [x0, y0, Math.max(0, Math.min(old[0] + old[2], Math.round(Math.max(...X))) - x0), Math.max(0, Math.min(old[1] + old[3], Math.round(Math.max(...Y))) - y0)];
  }
  fill() {
    const P = this.#path, m = this.#s.m;
    if (!P.length) return;
    if (!this.#forms.length) {
      const pts = P.filter(c => c.length === 3), e = P[0];
      if (this.#straight && pts.length === 4 && P.length <= 5 && typeof this.#s.fill === 'string' && Math.abs(pts[0][1] + pts[2][1] - pts[1][1] - pts[3][1]) < 1e-3 && Math.abs(pts[0][2] + pts[2][2] - pts[1][2] - pts[3][2]) < 1e-3) {
        const [a, b, , d] = pts, wx = b[1] - a[1], wy = b[2] - a[2], hx = d[1] - a[1], hy = d[2] - a[2];   // paralelogramo (la sombra de una casa)
        this.#paint(this.#s.fill, 0, 0, 1, 1, m[0] * a[1] + m[2] * a[2] + m[4], m[1] * a[1] + m[3] * a[2] + m[5], m[0] * wx + m[2] * wy, m[1] * wx + m[3] * wy, m[0] * hx + m[2] * hy, m[1] * hx + m[3] * hy, EDGE);
        return;
      }
      if (P.length === 1 && (e[0] === 'arc' || (e[0] === 'ellipse' && !e[5]))) {   // círculo u óvalo entero
        const [, x, y, r] = e, r2 = e[0] === 'arc' ? r : e[4], from = e[0] === 'arc' ? e[4] : e[6], to = e[0] === 'arc' ? e[5] : e[7];
        if (Math.abs(to - from) > 6.28) { const x0 = x - r, y0 = y - r2; this.#paint(this.#s.fill, x0, y0, 2 * r, 2 * r2, m[0] * x0 + m[2] * y0 + m[4], m[1] * x0 + m[3] * y0 + m[5], m[0] * 2 * r, m[1] * 2 * r, m[2] * 2 * r2, m[3] * 2 * r2, OVAL); return; }
      }
    }
    this.#form('fill');
  }
  stroke() {
    const s = this.#s;
    if (!this.#path.length) return;
    if (this.#straight && !this.#forms.length && typeof s.stroke === 'string' && s.cap === 'butt') this.#lines(); else this.#form('stroke');
  }
  // Líneas rectas (lluvia, planos, marcos), enteras o cortadas: cada tramo es un rectángulo finito.
  #lines() {
    const s = this.#s, m = s.m, scale = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), wide = s.lw * scale, c = color(s.stroke), a = c[3] * s.alpha, add = s.comp === 'lighter' ? ADD : 0;
    const dash = (s.dash.length % 2 ? [...s.dash, ...s.dash] : s.dash).map(v => v * scale), total = dash.reduce((p, q) => p + q, 0);
    if (!(a > 0)) return;
    const quad = (x, y, ux, uy, from, to) => {
      const X = x + ux * from + uy * wide / 2, Y = y + uy * from - ux * wide / 2, L = to - from;
      if (!this.#out(X, Y, ux * L, uy * L, -uy * wide, ux * wide)) this.#push(ux * L, uy * L, -uy * wide, ux * wide, X, Y, SOLID | EDGE | add, 0, 0, 0, 0, 0, c[0] * a, c[1] * a, c[2] * a, a);
    };
    let px = 0, py = 0, sx = 0, sy = 0, run = 0;
    const seg = (x1, y1, first, last) => {
      const dx = x1 - px, dy = y1 - py, L = Math.hypot(dx, dy);
      if (L > 1e-6) {
        const ux = dx / L, uy = dy / L;
        if (!(total > 0)) quad(px, py, ux, uy, first ? 0 : -wide / 2, L + (last ? 0 : wide / 2));   // en las esquinas se pisan medio grosor
        else {
          let at = 0;
          while (at < L) {
            let r = (run + at) % total, k = 0; while (r >= dash[k] && k < dash.length - 1) r -= dash[k++];
            const to = Math.min(L, at + Math.max(1e-3, dash[k] - r)); if (!(k & 1)) quad(px, py, ux, uy, at, to); at = to;
          }
          run += L;
        }
      }
      px = x1; py = y1;
    };
    const P = this.#path;
    for (let k = 0; k < P.length; k++) {
      const [op, x, y] = P[k];
      if (op === 'closePath') { seg(sx, sy, false, false); continue; }
      const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5];
      if (op === 'moveTo' || !k) { px = sx = X; py = sy = Y; run = s.shift * scale; }
      else { const nx = P[k + 1]?.[0]; seg(X, Y, P[k - 1][0] === 'moveTo' && total >= 0 && !this.#closes(k), nx !== 'lineTo' && nx !== 'closePath'); }
    }
  }
  #closes(k) { const P = this.#path; while (k < P.length && P[k][0] === 'lineTo') k++; return P[k]?.[0] === 'closePath'; }
  // Lo demás se junta (varias formas seguidas) y se pinta con un lienzo 2D del tamaño justo.
  #form(op) {
    const s = this.#s, add = s.comp === 'lighter';
    if (this.#forms.length && (this.#formAdd !== add || this.#forms[0].clip !== s.clip)) this.#stamp();
    this.#formAdd = add; this.#forms.push({ op, path: this.#path, ...s, m: [...s.m] });
  }
  #stamp() {
    const F = this.#forms;
    if (!F.length) return;
    this.#forms = [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const f of F) {
      const m = f.m, grow = f.op === 'stroke' ? f.lw * 2 : 0, put = (x, y, r) => {
        for (const X of [x - r, x + r]) for (const Y of [y - r, y + r]) { const p = m[0] * X + m[2] * Y + m[4], q = m[1] * X + m[3] * Y + m[5]; x0 = Math.min(x0, p); x1 = Math.max(x1, p); y0 = Math.min(y0, q); y1 = Math.max(y1, q); }
      };
      for (const [k, ...a] of f.path) {
        if (k === 'arc') put(a[0], a[1], a[2] + grow); else if (k === 'ellipse') put(a[0], a[1], Math.max(a[2], a[3]) + grow);
        else if (k === 'roundRect') { put(a[0], a[1], grow); put(a[0] + a[2], a[1] + a[3], grow); }
        else for (let i = 0; i + 1 < a.length; i += 2) put(a[i], a[i + 1], grow);
      }
    }
    x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(this.canvas.width, Math.ceil(x1) + 1); y1 = Math.min(this.canvas.height, Math.ceil(y1) + 1);
    if (!(x1 > x0 && y1 > y0)) return;
    const up = v => (v <= 64 ? 64 : 1 << Math.ceil(Math.log2(v))), W = up(x1 - x0), H = up(y1 - y0), key = W * 65536 + H;
    let pad = this.#pads.get(key);
    if (!pad) this.#pads.set(key, pad = Object.assign(document.createElement('canvas'), { width: W, height: H }));
    const c = pad.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    for (const f of F) {
      const p = new Path2D(); for (const [k, ...a] of f.path) p[k](...a);
      c.setTransform(f.m[0], f.m[1], f.m[2], f.m[3], f.m[4] - x0, f.m[5] - y0); c.globalAlpha = f.alpha;
      if (f.op === 'fill') { c.fillStyle = on2d(f.fill, c); c.fill(p); }
      else { c.strokeStyle = on2d(f.stroke, c); c.lineWidth = f.lw; c.lineCap = f.cap; c.lineJoin = f.join; c.setLineDash(f.dash); c.lineDashOffset = f.shift; c.stroke(p); }
    }
    const old = this.#s; this.#s = { ...DEFAULT, clip: F[0].clip, comp: F[0].comp };
    this.drawImage(pad, 0, 0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); this.#s = old;
  }

  // ---- letras: cada texto se pinta una vez y queda guardado como un sprite ----
  measureText(t) { this.#pen.font = this.#s.font; return this.#pen.measureText(t); }
  fillText(text, x, y) {
    if (this.#forms.length) this.#stamp();
    const s = this.#s, m = s.m, k = Math.hypot(m[0], m[1]) || 1, style = typeof s.fill === 'string' ? s.fill : '#fff', key = `${s.font}|${s.base}|${style}|${k}|${text}`;
    let t = this.#texts.get(key);
    if (!t) {
      if (this.#texts.size > 500) this.#texts.clear();
      const pen = this.#pen; pen.font = s.font; pen.textBaseline = s.base;
      const q = pen.measureText(text), up = Math.ceil(q.actualBoundingBoxAscent * k) + 2, down = Math.ceil(q.actualBoundingBoxDescent * k) + 2, left = Math.ceil(q.actualBoundingBoxLeft * k) + 2, right = Math.ceil(q.actualBoundingBoxRight * k) + 2;
      const cv = Object.assign(document.createElement('canvas'), { width: Math.max(1, left + right), height: Math.max(1, up + down) }), c = cv.getContext('2d');
      c.setTransform(k, 0, 0, k, left, up); c.font = s.font; c.textBaseline = s.base; c.fillStyle = style; c.fillText(text, 0, 0);
      this.#texts.set(key, t = { cv, left, up, w: q.width });
    }
    x -= s.align === 'center' ? t.w / 2 : s.align === 'right' || s.align === 'end' ? t.w : 0;
    const X = Math.round(m[0] * x + m[2] * y + m[4]) - t.left, Y = Math.round(m[1] * x + m[3] * y + m[5]) - t.up;
    s.m = [1, 0, 0, 1, 0, 0]; this.drawImage(t.cv, X, Y); s.m = m;
  }
  strokeText(text, x, y) {                                               // contorno: el mismo texto corrido alrededor
    const s = this.#s, f = s.fill, r = s.lw / 2; s.fill = s.stroke;
    for (const [a, b] of [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, -r], [-r, r], [r, r]]) this.fillText(text, x + a, y + b);
    s.fill = f;
  }

  // ---- estado ----
  save() { const s = this.#s; this.#stack.push({ ...s }); }
  restore() { const s = this.#stack.pop(); if (s) { if (s.clip !== this.#s.clip) this.#stamp(); this.#s = s; } }
  setTransform(a, b, c, d, e, f) { this.#s.m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }
  resetTransform() { this.#s.m = [1, 0, 0, 1, 0, 0]; }
  getTransform() { const [a, b, c, d, e, f] = this.#s.m; return { a, b, c, d, e, f }; }
  transform(a, b, c, d, e, f) { const m = this.#s.m; this.#s.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
  createRadialGradient(...g) { return new Gradient(true, g); }           // concéntricos y desde el centro, los únicos que usa el juego
  createLinearGradient(...g) { return new Gradient(false, g); }
  createPattern(cv) { return new Pattern(cv); }
  setLineDash(d) { this.#s.dash = d; }
  getLineDash() { return this.#s.dash; }
  get fillStyle() { return this.#s.fill; } set fillStyle(v) { if (v) this.#s.fill = v; }
  get strokeStyle() { return this.#s.stroke; } set strokeStyle(v) { if (v) this.#s.stroke = v; }
  get globalAlpha() { return this.#s.alpha; } set globalAlpha(v) { if (v >= 0 && v <= 1) this.#s.alpha = v; }
  get globalCompositeOperation() { return this.#s.comp; } set globalCompositeOperation(v) { this.#s.comp = v; }   // source-over o lighter
  get imageSmoothingEnabled() { return this.#s.soft; } set imageSmoothingEnabled(v) { this.#s.soft = v; }
  get imageSmoothingQuality() { return this.#s.quality; } set imageSmoothingQuality(v) { this.#s.quality = v; }
  get filter() { return this.#s.filter; } set filter(v) { this.#s.filter = v; }   // 'none' o 'brightness(0)' (sombra negra)
  get lineWidth() { return this.#s.lw; } set lineWidth(v) { if (v > 0) this.#s.lw = v; }
  get lineCap() { return this.#s.cap; } set lineCap(v) { this.#s.cap = v; }
  get lineJoin() { return this.#s.join; } set lineJoin(v) { this.#s.join = v; }
  get lineDashOffset() { return this.#s.shift; } set lineDashOffset(v) { this.#s.shift = v; }
  get font() { return this.#s.font; } set font(v) { this.#s.font = v; }
  get textAlign() { return this.#s.align; } set textAlign(v) { this.#s.align = v; }
  get textBaseline() { return this.#s.base; } set textBaseline(v) { this.#s.base = v; }
}
let GEN = 0;
