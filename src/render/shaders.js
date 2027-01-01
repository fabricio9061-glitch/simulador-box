// Shaders (WebGL2): el juego se dibuja igual que siempre en su lienzo 2D y la placa de video le pasa por encima
// la luz del sol, el agua, las sombras de las nubes y la noche con luces. Si no hay WebGL2, el juego queda como estaba.
// Todo se calcula por «píxel de arte» (16 por casilla de cerca, 6 de lejos), para que las luces sigan siendo pixel art.
import { lampLit } from '../world/lamps.js?v=904';
import { torchLights } from './torch.js?v=904';
import { alienLights } from '../world/alien-folk.js?v=904';
import { neanderLights } from '../world/neander-folk.js?v=904';
import { orcLights } from '../world/orc-folk.js?v=904';
import { elfLights } from '../world/elf-folk.js?v=904';
import { fairyLights } from './fairy-body.js?v=904';
import { dwarfLights } from '../world/dwarf-folk.js?v=904';
import { shipLights } from './mothership.js?v=904';
import { moonlight } from './weather.js?v=904';
import { TILE } from './terrain-render.js?v=904';
import { HD_Z } from './hd.js';
import { FIRST_LAND } from '../world/biomes.js';
import { hash } from '../core/rng.js';
import { LAVA_COOL } from '../world/volcano.js';

const QUAD = `#version 300 es
in vec2 p; out vec2 uv; uniform float flip;
void main(){ uv = p; gl_Position = vec4(p.x*2.-1., (p.y*2.-1.)*flip, 0., 1.); }`;

// Una luz: mancha redonda que se suma a las demás. En alfa va el calor (fuego y lava), que hace temblar el aire.
const LIGHT_VS = `#version 300 es
in vec2 p; in vec4 geo; in vec4 col; out vec2 q; out vec4 c;
void main(){ q = p*2.-1.; c = col; vec2 s = geo.xy + q*geo.zw; gl_Position = vec4(s*2.-1., 0., 1.); }`;
const LIGHT_FS = `#version 300 es
precision mediump float; in vec2 q; in vec4 c; out vec4 o;
void main(){ float f = max(0., 1.-dot(q,q)); o = c*f*f; }`;

// Lo que brilla solo (llamas, lava, ventanas): lo encendido que además está dentro de una luz.
const GLOW_FS = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D src, lit; uniform float dark;
void main(){ vec3 s = texture(src, uv).rgb; vec4 l = texture(lit, uv);
  float hot = smoothstep(.62,.95,s.r)*smoothstep(.22,.55,s.r-s.b);
  o = vec4(s*hot*min(1., l.r*1.6)*(.35+.65*dark), 1.); }`;
const BLUR_FS = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 d;
void main(){ vec3 c = texture(src,uv).rgb*.227;
  c += (texture(src,uv+d*1.385).rgb+texture(src,uv-d*1.385).rgb)*.316;
  c += (texture(src,uv+d*3.231).rgb+texture(src,uv-d*3.231).rgb)*.0703; o = vec4(c,1.); }`;

const MAIN_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src, lit, glow, data, noise;
uniform vec2 view, cam, mapS;              // pantalla en px CSS, cámara y tamaño del mapa en casillas
uniform float tile, art, t, dark, moon, gold, mist, rain, near;
uniform vec3 sun;                          // hacia dónde está el sol, o de noche la luna (x, y), y cuánto alza
uniform vec2 drift;                        // cuánto corrió el viento a las nubes

float N(vec2 p){ return texture(noise, p/64.).r; }
float fbm(vec2 p){ return N(p)*.55 + N(p*2.1+17.)*.3 + N(p*4.3+5.)*.15; }
float h2(vec2 p){ p = fract(p*vec2(.1031,.1130)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float blue(vec3 c){ return smoothstep(.09,.20,c.b-c.r)*smoothstep(-.30,-.16,c.b-c.g); }   // color de agua: así no brilla un pato ni un barco

void main(){
  vec2 w = (uv*view - cam)/tile;            // punto del mapa, en casillas
  vec2 a = (floor(w*art)+.5)/art;           // el mismo, clavado al píxel de arte
  vec2 auv = (a*tile + cam)/view;
  bool sea = a.x<0. || a.y<0. || a.x>mapS.x || a.y>mapS.y;
  vec4 d = texture(data, a/mapS);           // r agua, g altura, b hondura
  if (sea) { d.r = 1.; d.b = 1.; }
  vec4 l = texture(lit, clamp(auv,0.,1.));
  vec3 c = texture(src, uv).rgb;
  float wat = d.r > .02 ? smoothstep(.15,.5,d.r)*blue(c) : 0.;
  vec2 px = vec2(tile/art)/view;            // un píxel de arte en pantalla

  // --- el agua ondula y el aire caliente tiembla: corren la imagen un píxel de arte
  if (wat > .3) {
    float s = sin(a.y*4.2 + t*1.5 + N(a*1.7)*7.) + .6*sin(a.y*9.1 - t*2.1 + a.x*1.3);
    vec3 k = texture(src, uv + vec2(floor(s*.75+.5)*px.x, 0.)).rgb;
    if (blue(k) > .5) c = k;                // solo agua con agua: ni la orilla ni los animales se deforman
  } else if (l.a > .22) {
    float s = sin(a.y*11. + t*9.) * smoothstep(.22,.7,l.a);
    c = texture(src, uv + vec2(floor(s*.8+.5)*px.x, 0.)).rgb;
  }
  vec3 base = c;
  float day = 1.-dark;
  float sky1 = dark < .5 ? 1.-dark*2. : (dark*2.-1.)*moon*.55;   // la fuerza del sol o de la luna: a las 20 y a las 6 se cruzan, en cero

  // --- sol y luna: laderas iluminadas y sombra larga de los cerros
  float shade = 0.;
  if (!sea && d.r < .5 && sky1 > .02) {
    vec2 e = vec2(1.,0.)/mapS;
    vec2 m = a/mapS;
    vec2 g = vec2(texture(data,m+e.xy).g-texture(data,m-e.xy).g, texture(data,m+vec2(0.,1./mapS.y)).g-texture(data,m-vec2(0.,1./mapS.y)).g);
    c *= 1. + clamp(dot(g,-sun.xy)*-1.6, -.16, .16)*sky1;
    for (float i=1.; i<8.; i++) {
      float r = i*.85, hgt = texture(data, (a+sun.xy*r)/mapS).g;
      shade = max(shade, smoothstep(0., .05, hgt - d.g - r*sun.z)*(1.-i/9.));
    }
  }
  // --- sombras de nubes que cruzan el mapa (de lejos ya están las nubes dibujadas)
  float cl = smoothstep(.53,.63, fbm((a+drift)*.55)) * near;
  float sh = max(shade*.42, cl*.24)*sky1;
  c = mix(c, c*vec3(.50,.58,.86), sh*1.3);

  // --- agua: luz que baila en lo bajito, destellos del sol o la luna y el cielo reflejado
  if (wat > .01) {
    vec2 q = a*2.6;
    float r1 = N(q*1.9+vec2(t*.55,t*.3)), r2 = N(q*2.3-vec2(t*.42,-t*.36)+9.);
    float ca = pow(1.-min(1.,abs(r1-r2)*3.2), 5.);
    float low = 1.-smoothstep(0.,.55,d.b);
    vec3 sky = mix(vec3(.75,.92,1.), vec3(1.,.70,.42), gold);
    c = mix(c, c*vec3(1.30,.82,.96)+vec3(.09,.015,.03), wat*gold*.8);
    c += wat*ca*.05*(1.-.6*low)*sky*day*(1.-sh);   // la red de luz del fondo ya viene dibujada (water.js)
    float swell = N(a*vec2(.45,1.3)+vec2(t*.16,t*.10));
    vec2 dash = floor(a*art/vec2(3.,1.));    // destellos en rayitas acostadas, no puntos sueltos
    float gl = step(mix(.990,.982,near), h2(dash+floor(t*2.2+h2(dash)*3.)*7.))*smoothstep(.54,.74,swell)*(1.-.7*rain);
    c += wat*gl*mix(sky*.42*(1.-sh), vec3(.34,.38,.46)*(1.+.5*moon), dark)*mix(.55,1.,near);
    if (rain > .01) {                       // anillos de las gotas
      vec2 cell = floor(a*1.1), f = fract(a*1.1)-.5; float hh = h2(cell), ph = fract(t*.9+hh*5.);
      f -= (vec2(h2(cell+3.),h2(cell+floor(t*.9+hh*5.)))-.5)*.5;
      float R = length(f*vec2(1.,1.7));
      c += wat*rain*.20*(1.-ph)*smoothstep(.055,.0,abs(R-ph*.38));
    }
  } else if (rain > .01) c = mix(c, c*c*(1.5-.5*c)+.02, rain*.35);      // tierra mojada: colores más hondos

  // --- amanecer y atardecer
  c = mix(c, c*vec3(1.13,.97,.80)+vec3(.03,.012,0.), gold*(1.-wat*.6));
  // --- noche azul con luces de verdad: la fogata muestra los colores de lo que tiene cerca
  float wn = max(wat, smoothstep(.15,.6,d.r)*smoothstep(.45,.7,min(c.r,c.b)));   // la espuma también es agua: de noche azulada, no violeta
  float g0 = dot(c, vec3(.3,.59,.11));
  vec3 night = mix(vec3(g0), c, mix(.72,.50,wn))*mix(vec3(.38,.48,.76), vec3(.34,.46,.58), wn)+vec3(.004,.010,.026);
  vec3 lunar = mix(vec3(g0), c, mix(.80,.62,wn))*mix(vec3(.58,.70,.95), vec3(.50,.65,.79), wn)+vec3(.008,.016,.034);   // con luna: plateada y azul, se distingue todo
  night = mix(night, lunar, moon);
  c = mix(c, night, dark);
  vec3 L = l.rgb*2.;
  c = min(c + base*L*(.10+.72*dark), max(c, base*1.06+.02)) + L*L*.014*dark;   // la luz devuelve los colores del día, no los quema
  // --- bruma del amanecer, sobre todo en el agua y lo bajo
  if (mist > .01) {
    float m = smoothstep(.42,.72, fbm(a*vec2(.35,.75)*mix(.35,1.,near)+vec2(t*.05,0.)))*(.35+.65*max(d.r, 1.-smoothstep(.45,.62,d.g)));
    c = mix(c, vec3(.80,.84,.88)*(1.-.55*dark), m*mist*mix(.20,.42,near));
  }
  // lo que arde (lava, llamas) brilla por sí mismo: ni la noche lo apaga ni su propia luz lo quema hasta dejarlo amarillo
  float hot = smoothstep(.50,.80,base.r)*smoothstep(.22,.50,base.r-base.b)*min(1., l.r*2.2);
  c = mix(c, base*(1.+.08*dark), hot);
  c += texture(glow, uv).rgb*mix(.85,.16,hot);
  // --- terminación: un poco más de color y las esquinas apenas más oscuras
  float y = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(y), c, 1.07);
  vec2 v = uv-.5; c *= 1.-dot(v,v)*.30;
  o = vec4(c, 1.);
}`;

const MAX = 384, GLOW = { hut: 1, storage: 1.3, camp: 1.6, barracks: 1, healer: 1, smithy: 1.3, mill: 0.8, dock: 0.6, tavern: 1.4, press: 1 };
const bump = (h, at, w) => Math.exp(-(((h - at) / w) ** 2));

export class Shaders {
  ok = false; #gl; #cv; #p = {}; #tex = {}; #fb = {}; #inst; #lights = new Float32Array(MAX * 8); #n = 0; #dataKey = ''; #dataAt = -1e9; #size = ''; #vaoQ; #vaoL;

  constructor(canvas) {
    this.#cv = canvas;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; });
    canvas.addEventListener('webglcontextrestored', () => this.#init());
    this.#init();
  }

  #init() {
    try {
      const gl = this.#gl ??= this.#cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) return;
      this.#p = { light: this.#prog(LIGHT_VS, LIGHT_FS), glow: this.#prog(QUAD, GLOW_FS), blur: this.#prog(QUAD, BLUR_FS), main: this.#prog(QUAD, MAIN_FS) };
      const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      this.#vaoQ = gl.createVertexArray(); gl.bindVertexArray(this.#vaoQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.#vaoL = gl.createVertexArray(); gl.bindVertexArray(this.#vaoL); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.#inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.#inst); gl.bufferData(gl.ARRAY_BUFFER, this.#lights.byteLength, gl.DYNAMIC_DRAW);
      for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 1) * 16); gl.vertexAttribDivisor(k, 1); }
      gl.bindVertexArray(null);
      this.#tex = { src: this.#texture(gl.LINEAR), data: this.#texture(gl.LINEAR), noise: this.#texture(gl.LINEAR, gl.REPEAT), lit: this.#texture(gl.LINEAR), a: this.#texture(gl.LINEAR), b: this.#texture(gl.LINEAR) };
      this.#fb = {}; this.#size = ''; this.#dataKey = '';
      const S = 64, px = new Uint8Array(S * S * 4);                  // ruido que se repite sin costura
      for (let i = 0; i < S * S; i++) px[i * 4] = hash(i % S, (i / S) | 0, 4242) * 255;
      gl.bindTexture(gl.TEXTURE_2D, this.#tex.noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
      this.ok = true;
    } catch (err) { console.warn('Sin shaders:', err); this.ok = false; }
  }

  #prog(vs, fs) {
    const gl = this.#gl, p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    ['p', 'geo', 'col'].forEach((n, k) => gl.bindAttribLocation(p, k, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
    for (let k = 0; k < n; k++) { const { name } = gl.getActiveUniform(p, k); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  #texture(filter, wrap = this.#gl.CLAMP_TO_EDGE) {
    const gl = this.#gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }
  #bind(unit, tex, loc) { const gl = this.#gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); }

  // Mapa chico (un punto por casilla): dónde hay agua, la altura y la hondura. Se revisa cada 2 s por los lagos que suben y bajan.
  #data(map, grid, sea, now) {
    const key = `${map.seed}|${map.W}|${map.H}|${map.version ?? 0}`;
    if (key === this.#dataKey && now - this.#dataAt < 2000) return;
    this.#dataKey = key; this.#dataAt = now;
    const gl = this.#gl, N = map.W * map.H, d = new Uint8Array(N * 4), id = grid.lakeId, wet = grid.lakeWet;
    for (let i = 0; i < N; i++) {
      d[i * 4] = map.bio[i] < FIRST_LAND && !(id && id[i] >= 0 && !wet[i]) ? 255 : 0;
      d[i * 4 + 1] = Math.max(0, Math.min(255, map.elev[i] * 255));
      d[i * 4 + 2] = Math.max(0, Math.min(255, (sea - map.elev[i]) / 0.22 * 255));
      d[i * 4 + 3] = 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.#tex.data); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, map.W, map.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  }

  #light(x, y, r, R, G, B, heat, v) {                               // x, y, r en casillas
    if (this.#n >= MAX) return;
    const sx = (v.cx + x * v.s) / v.vw, sy = (v.cy + y * v.s) / v.vh, rx = r * v.s / v.vw, ry = r * v.s / v.vh;
    if (sx < -rx || sy < -ry || sx > 1 + rx || sy > 1 + ry) return;
    this.#lights.set([sx, sy, rx, ry, R, G, B, heat], this.#n++ * 8);
  }
  #collect(world, grid, v, now, dark) {
    this.#n = 0;
    for (const p of grid.volcanoes ?? []) if (p.state === 'erupting' || p.state === 'rumbling') { const k = p.state === 'erupting' ? 1 : 0.5; this.#light(p.x + 0.5, p.y, 9 * k, 0.7 * k, 0.26 * k, 0.07 * k, 0.8 * k, v); }
    if (dark > 0.02) for (const e of world.query('Structure', 'Position')) {
      const st = world.get(e, 'Structure'), k = st.alien || st.folk ? 0 : st.hall ? 1.8 : st.igloo ? (st.lit ? 0.55 : 0) : st.kind === 'plaza' ? (st.lit ? 2 : 0) : (GLOW[st.kind] ?? 0) * (lampLit(st, grid.tickNow ?? 0) ? 1.55 : 1);
      if (!k) continue;
      const p = world.get(e, 'Position'), f = 1 + Math.sin(now / 300 + e) * 0.03 + Math.sin(now / 97 + e * 3) * 0.02;
      this.#light(p.x, p.y + 0.3, 3.6 * k * f, 0.62, 0.39, 0.17, 0, v);
    }
    if (dark > 0.02) for (const t of torchLights(world, grid.tickNow ?? 0, now)) this.#light(t.x, t.y, 3.3 * t.k, 0.47, 0.28, 0.11, 0, v);   // el que está de guardia
    if (dark > 0.02 && grid.coalMines?.length) for (const e of world.query('Person', 'Brain')) {   // el farol de la mina con gente adentro
      const b = world.get(e, 'Brain'), m = b.inside && b.job?.type === 'MineCoal' && grid.coalMines.find(q => q.id === b.job.mine);
      if (m) this.#light(m.x + 0.5, m.y + 0.7, 2.2, 0.4, 0.25, 0.11, 0, v);
    }
    if (dark > 0.02) for (const [x, y, r, k] of shipLights(grid)) this.#light(x, y, r, 0.42 * k, 0.55 * k, 0.6 * k, 0, v);   // la nave nodriza y su luz
    if (dark > 0.02) for (const [x, y, r, k, c] of [...alienLights(world, grid.tickNow ?? 0), ...dwarfLights(world), ...orcLights(world), ...neanderLights(world), ...elfLights(world), ...fairyLights(grid, now, 0.24)]) this.#light(x, y, r, c[0] * k, c[1] * k, c[2] * k, 0, v);   // lo de los aliens y sus antenas
    for (const i of grid.fireList ?? []) { const f = 0.85 + 0.15 * Math.sin(now / 70 + i * 1.7); this.#light(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.2, 3.6 * f, 0.5 * f, 0.17 * f, 0.07 * f, 0.5, v); }
    const seen = new Set();                                          // lava: una luz cada 2x2 casillas
    for (const i of grid.lavaList ?? []) {
      const x = i % grid.w, y = (i / grid.w) | 0, k = (y >> 1) * grid.w + (x >> 1);
      if (seen.has(k) || !(grid.lavaHeat[i] > 0)) continue;
      const h = Math.min(1, 0.35 + grid.lavaHeat[i] / LAVA_COOL * 0.8);
      seen.add(k); this.#light(x + 0.5, y + 0.5, 3.4, 0.3 * h, 0.11 * h, 0.025 * h, 0.3 * h, v);
    }
  }

  get gl() { return this.#gl; }                                       // la misma placa la usa el pincel de los sprites (gpu.js)
  // src: el cuadro ya dibujado (sin noche): el lienzo 2D, o { tex, width, height } si lo dibujó gpu.js. s: { cam, vw, vh, map, grid, world, sea, now, clock, wind }
  render(src, s) {
    if (!this.ok || !src.width || !src.height) return false;
    const gl = this.#gl, { cam, vw, vh, map, grid, now, clock } = s, W = src.width, H = src.height, w4 = Math.max(1, Math.ceil(vw / 3)), h4 = Math.max(1, Math.ceil(vh / 3));
    if (this.#size !== `${W}|${H}|${w4}|${h4}`) {
      this.#size = `${W}|${H}|${w4}|${h4}`; if (this.#cv.width !== W || this.#cv.height !== H) { this.#cv.width = W; this.#cv.height = H; }
      for (const k of ['lit', 'a', 'b']) {
        gl.bindTexture(gl.TEXTURE_2D, this.#tex[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w4, h4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fb[k] ??= gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#tex[k], 0);
      }
    }
    const tile = TILE * cam.z, dark = clock.darkness(), hour = clock.hour, v = { cx: cam.x, cy: cam.y, s: tile, vw, vh };
    gl.activeTexture(gl.TEXTURE0);
    this.#data(map, grid, s.sea, now);
    const seen = src.tex ?? this.#tex.src;
    if (!src.tex) { gl.bindTexture(gl.TEXTURE_2D, seen); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
    this.#collect(s.world, grid, v, now, dark);

    // 1) luces
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fb.lit); gl.viewport(0, 0, w4, h4); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.#n) {
      gl.useProgram(this.#p.light.p); gl.bindVertexArray(this.#vaoL); gl.bindBuffer(gl.ARRAY_BUFFER, this.#inst);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.#lights, 0, this.#n * 8);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.#n); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(this.#vaoQ);
    // 2) resplandor de lo encendido, desenfocado (solo si hay algo encendido)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fb.a);
    if (!this.#n) gl.clear(gl.COLOR_BUFFER_BIT);
    else {
      const g = this.#p.glow, b = this.#p.blur;
      gl.useProgram(g.p); gl.uniform1f(g.u.flip, 1); gl.uniform1f(g.u.dark, dark); this.#bind(0, seen, g.u.src); this.#bind(1, this.#tex.lit, g.u.lit); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(b.p); gl.uniform1f(b.u.flip, 1);
      for (const k of [1, 2]) for (const [from, to, dx, dy] of [['a', 'b', k / w4, 0], ['b', 'a', 0, k / h4]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fb[to]); this.#bind(0, this.#tex[from], b.u.src); gl.uniform2f(b.u.d, dx, dy); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    // 3) todo junto, a la pantalla
    const m = this.#p.main, u = m.u, a = Math.PI * (dark < 0.5 ? Math.max(0, Math.min(1, (hour - 5.5) / 14)) : ((hour + 4) % 24) / 10),   // de noche, la luna: sale a las 20 y se pone a las 6
       wet = grid.weather === 'rain', grey = wet || grid.weather === 'snow' ? 0.35 : 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(m.p); gl.uniform1f(u.flip, -1);
    this.#bind(0, seen, u.src); this.#bind(1, this.#tex.lit, u.lit); this.#bind(2, this.#tex.a, u.glow); this.#bind(3, this.#tex.data, u.data); this.#bind(4, this.#tex.noise, u.noise);
    gl.uniform2f(u.view, vw, vh); gl.uniform2f(u.cam, cam.x, cam.y); gl.uniform2f(u.mapS, map.W, map.H);
    gl.uniform1f(u.tile, tile); gl.uniform1f(u.art, cam.z >= HD_Z * 0.8 ? 16 : TILE); gl.uniform1f(u.t, (now / 1000) % 3600);
    gl.uniform1f(u.dark, dark); gl.uniform1f(u.moon, moonlight(grid, dark, now, clock.tick)); gl.uniform1f(u.gold, Math.min(1, bump(hour, 6.6, 0.9) * 0.8 + bump(hour, 18.7, 1.1)) * grey);
    gl.uniform1f(u.mist, bump(hour, 6.2, 1.3)); gl.uniform1f(u.rain, wet ? 1 : 0); gl.uniform1f(u.near, 1 - Math.max(0, Math.min(1, (3.2 - cam.z) / 1.6)));
    gl.uniform3f(u.sun, Math.cos(a), -0.45, 0.012 + 0.05 * Math.sin(a));
    const t = clock.tick / 10 + (clock.alpha ?? 0) / 10; gl.uniform2f(u.drift, (t * 0.10) % 6400, (t * 0.035) % 6400);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}
