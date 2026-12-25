// Cuerpo procedural de los aldeanos (como el de los animales y las criaturas chicas): no hay cuadros dibujados de antemano.
// Cada cuadro se arma con un esqueleto simple —cadera, rodillas, tobillos, hombros, codos, manos y cabeza— a partir de:
// · lo que caminó de verdad (el paso avanza con la distancia: los pies no patinan) y si corre (paso largo, inclinado);
// · el terreno (en una cuesta el pie de arriba apoya más alto y el cuerpo se inclina hacia la subida);
// · lo que hace (talar, picar, martillar: el golpe sube lento y baja rápido, con el cuerpo detrás del golpe);
// · cómo está (respira; cansado, con los hombros caídos y la cabeza baja; asustado o tenso, más erguido y alerta);
// · lo que le llama la atención (gira la cabeza hacia eso, aunque esté atrás) y la edad (los chicos con cabeza grande y
//   piernas cortas; los viejos encorvados y con paso corto).
// Todo mira a la derecha (de costado); al dibujar se da vuelta si mira a la izquierda. El dibujo es de 32x32 como antes.
import { R, line, limb, bake, motion, blink as blinkOf, foot, stepOn, frac, clamp, PI, origin } from './rig-kit.js?v=247';
import { hexMix } from './hd.js';

const pals = new Map();
function pal(look) {
  const k = `${look.color}|${look.skin}|${look.hair}`;
  let P = pals.get(k);
  if (P) return P;
  const shirt = look.color ?? '#4f8a3c', skin = look.skin ?? '#e9b48a', hair = look.hair ?? '#5a3620';
  P = { skin, skinD: hexMix(skin, '#000000', 0.18), hair, hairL: hexMix(hair, '#ffffff', 0.2), hairD: hexMix(hair, '#000000', 0.2), shirt, shirtD: hexMix(shirt, '#000000', 0.25), shirtDD: hexMix(shirt, '#000000', 0.42),
    shirtL: hexMix(shirt, '#ffffff', 0.2), pants: '#3d4a78', pantsD: '#2c3658', shoe: '#3a2616', rim: hexMix(hair, '#1a1210', 0.55), shirtB: hexMix(shirt, '#000000', 0.12), eye: '#1a1f2e', white: '#ffffff', mouth: '#a0523a', belt: '#7a5230', blush: '#f0a0a0' };
  pals.set(k, P);
  return P;
}
const HOE = { hoe: ['#7d7f86', '#b4b7bd'], ihoe: ['#6e737c', '#c4c8cf'], bhoe: ['#d8cfb4', '#f2ecd8'], whoe: ['#6b4522', '#9a6a36'] };
for (const k of Object.keys(HOE)) HOE['hoe-' + k] = HOE[k];
const TOOL = { wood: '#8a5a2b', steel: '#c4c8cf', steelD: '#8f939c', iron: '#6e737c', shaft: '#9a6a36', flint: '#7d7f86', flintL: '#b4b7bd' };

// Medidas del cuerpo: adulto, chico, viejo. y: filas desde arriba (el suelo es la fila 31).
function build(young, old) {
  if (young) return { head: 7, headY: 13, sh: 20, hip: 25, ank: 29, leg: 4.4, arm: 4.5, torsoW: 6, stoop: 0 };
  return { head: 8, headY: 8, sh: 16, hip: 23, ank: 29, leg: 6.5, arm: 6.5, torsoW: 8, stoop: old ? 2 : 0 };
}

// o: { look, sex, dir ('side'|'down'|'up'), act ('chop'|'pick'|'hammer'|null), run, young, old, tired (0..1), tense (0..1),
//      lookAt ({ dx, dy } hacia dónde mira, en casillas; null), slope (inclinación del suelo hacia adelante), t (s), pick, seed }
export function humanRig(key, o) {
  const s = motion(key, o.x, o.y, 0, o.t);
  s.pick = o.pick; s.fps = o.fps ?? 30;
  const P = pal(o.look), B = build(o.young, o.old), long = o.sex === 'F', side = o.dir === 'side' || !!o.act;
  if (o.lie) {                                                        // acostado: dormido (respira) o muerto (quieto, pálido)
    const dead = o.lie === 'dead', breathe = dead ? 0 : Math.sin((o.t + (o.seed ?? 0) * 7) * 1.1) > 0.3 ? 1 : 0;
    const k = ['lie', dead ? 1 : 0, breathe, o.young ? 1 : 0, o.old ? 1 : 0, o.look.color, o.look.hair, o.look.skin, o.sex].join('|');
    return bake(s, k, 32, 32, () => lieView(P, B, long, breathe, dead, o.young), P.rim);
  }
  const moving = s.v > 0.12, run = moving && o.run;
  // el paso: un ciclo cada tantos píxeles caminados (los chicos y los viejos, pasos más cortos)
  const cyc = (o.young ? 11 : o.old ? 12 : 16) * (run ? 1.5 : 1);
  const ph = stepOn(s, cyc, run ? 3.2 : 2.2);
  const breathe = Math.sin((o.t + (o.seed ?? 0) * 7) * (o.tense > 0.5 ? 2.6 : 1.6)) > 0.55 ? 1 : 0;   // el pecho sube al inhalar (más rápido si está tenso)
  const bl = blinkOf(s, o.t, o.tense > 0.5 ? 1.5 : 2.5, 6);
  // el golpe de la herramienta: sube despacio (0..0.55), baja de golpe (0.55..0.7) y se recupera
  const work = o.act ? frac(o.t / (o.act === 'hammer' ? 0.55 : o.act === 'thrust' ? 1.4 : o.act === 'knife' ? 0.6 : 0.9) + (o.seed ?? 0)) : 0;
  const slope = clamp(o.slope ?? 0, -0.35, 0.35);
  const lk = o.lookAt, behind = side && lk && lk.dx < -0.4, lookUp = lk ? clamp(-lk.dy, -1, 1) : 0;
  const ph2 = side ? physics(s, B, o, { moving, run, act: o.act, sneak: o.sneak && !o.act, long, tired: o.tired ?? 0, slope }) : null;
  const k2 = ph2 ? ph2.key : '';
  const k = [side ? 's' : o.dir, Math.round(frac(ph) * 16), moving ? (run ? 2 : 1) : 0, breathe, bl ? 1 : 0, o.act ?? '', Math.round(work * 24), o.young ? 1 : 0, o.old ? 1 : 0,
    Math.round((o.tired ?? 0) * 3), behind ? 1 : 0, Math.round(lookUp * 2), lk && !side ? Math.sign(Math.round(lk.dx * 2)) : 0, Math.round(slope * 10), o.look.color, o.look.hair, o.look.skin, o.sex, o.spear ? 1 : 0, o.sneak ? 1 : 0].join('|') + k2;
  const big = !!o.spear || o.act === 'thrust' || !!o.act?.startsWith('hoe');                       // con lanza: lienzo más grande (la lanza es más larga que la persona)
  return bake(s, k, big ? 48 : 32, big ? 40 : 32, () => (big && origin(8, 8), side) ? sideView(P, B, long, { ph, moving, run, breathe, bl, work, act: o.act, tired: o.tired ?? 0, tense: o.tense ?? 0, behind, lookUp, slope, spear: o.spear, sneak: o.sneak && !o.act, phys: ph2 })
    : frontView(P, B, long, o.dir === 'up', { ph, moving, run, breathe, bl, tired: o.tired ?? 0, lookX: lk ? Math.sign(Math.round(lk.dx * 2)) : 0, lookUp, spear: o.spear }), P.rim);   // el borde: un tono oscuro propio, sin negro (como los animales)
}

// ---- el cuerpo físico (de costado) ----
// Como los animales (body.js): cada pie queda clavado en el suelo donde pisó mientras el cuerpo avanza, y cuando quedó
// atrás se levanta y pisa adelante, calculando dónde va a estar el cuerpo; al frenar acomoda los pies de a uno. La
// inclinación y el agacharse van con resorte (no de golpe); la cabeza sigue a los hombros con un poquito de atraso (al
// arrancar queda atrás, al frenar se va adelante); los brazos son péndulos que siguen balanceándose un poco al parar; el
// pelo largo es una cadena con inercia y peso que flamea al correr y se acomoda solo.
const smooth = k => k * k * (3 - 2 * k);
function physics(s, B, o, q) {
  const dt = clamp(s.dt ?? 0, 0, 0.05);
  const stride = q.run ? 10 : q.sneak ? B.leg - 1 : B.leg + 1.5, duty = q.run ? 0.42 : 0.6, lift = q.run ? 3 : q.sneak ? 1 : 1.6, cyc = stride / duty;
  const dtrk = Math.min(s.step ?? 0, dt * stride * 4.5 / duty);
  s.trk = (s.trk ?? 0) + dtrk;
  if (!s.ft) s.ft = [{ plant: s.trk - 1, air: false, x: -1, lift: 0 }, { plant: s.trk + 1, air: false, x: 1, lift: 0 }];
  if (q.moving && !q.act) {
    s.gph = (s.gph ?? 0) + dtrk / cyc;
    s.ft.forEach((F, i) => {
      const u = frac(s.gph + (i ? 0 : 0.5));
      if (u >= duty) {
        const k = (u - duty) / (1 - duty);
        if (!F.air || F.timed) { F.from = F.air ? F.x + s.trk : F.plant; F.air = true; F.timed = false; }
        const land = s.trk + (1 - k) * (1 - duty) * cyc + stride / 2;
        F.x = F.from + (land - F.from) * smooth(k) - s.trk; F.lift = Math.sin(PI * k) * lift;
      } else { if (F.air) { F.air = false; F.plant = F.x + s.trk; } F.x = F.plant - s.trk; F.lift = 0; }
    });
  } else {                                                                 // quieto: los pies que quedaron mal se acomodan, de a uno
    const rest = q.act ? [-2, 2] : [-1, 1];
    let busy = s.ft.some(F => F.air);
    s.ft.forEach((F, i) => {
      if (F.air && !F.timed) { F.timed = true; F.from = F.x + s.trk; F.t = 0; }
      if (F.air) {
        F.t += dt / 0.16; const k = Math.min(1, F.t);
        F.x = F.from + (s.trk + rest[i] - F.from) * smooth(k) - s.trk; F.lift = Math.sin(PI * k) * 1.2;
        if (k >= 1) { F.air = false; F.timed = false; F.plant = F.x + s.trk; F.lift = 0; }
      } else { F.x = F.plant - s.trk; if (Math.abs(F.x - rest[i]) > 1.4 && !busy) { F.air = true; F.timed = true; F.from = F.plant; F.t = 0; busy = true; } }
    });
  }
  // el cuerpo sube en el medio del paso (cuando un pie va por el aire) y baja al apoyar
  const up = Math.max(s.ft[0].lift, s.ft[1].lift) / Math.max(lift, 1);
  const bob = q.moving && !q.act ? -Math.round(up) : 0;
  // inclinación y agachada, con resorte
  const lean = (q.run ? 2 : 0) + q.slope * 4 + (q.tired > 0.66 ? 1 : 0) + (q.sneak ? 2 : 0) + (q.act === 'knife' ? 2 : 0);
  s.ln = (s.ln ?? lean) + (lean - (s.ln ?? lean)) * Math.min(1, dt * 7);
  // la cabeza sigue a los hombros con atraso (resorte)
  const shX = 16 + s.ln, shY = B.sh + bob;
  if (s.hsx == null) { s.hsx = shX; s.hsy = shY; s.hvx = 0; s.hvy = 0; }
  s.hvx += ((shX - s.hsx) * 260 - s.hvx * 20) * dt; s.hvy += ((shY - s.hsy) * 260 - s.hvy * 20) * dt;
  s.hsx += s.hvx * dt; s.hsy += s.hvy * dt;
  const lag = [clamp(s.hsx - shX, -1.5, 1.5), clamp(s.hsy - shY, -1, 1)];
  // los brazos: péndulos que van hacia el balanceo del paso
  const swT = q.moving && !q.act ? Math.sin((s.gph ?? 0) * 2 * PI) * (q.run ? 4 : 2.5) : 0;
  s.sw = s.sw ?? 0; s.swv = s.swv ?? 0;
  s.swv += ((swT - s.sw) * 90 - s.swv * (q.moving ? 14 : 3.5)) * dt; s.sw += s.swv * dt;
  // el pelo largo: una cadena que cuelga de la nuca
  let hair = null;
  if (q.long) {
    const nx = 16 + s.ln - (B.head + 1) / 2 + 0.5 + lag[0], ny = B.headY + 2 + bob + lag[1];
    if (!s.hair) s.hair = [0, 1, 2, 3].map(i => ({ x: nx - i * 0.3, y: ny + i * 2.6, px: nx - i * 0.3, py: ny + i * 2.6 }));
    const H = s.hair, g = 22 * dt * dt * 60;
    H[0].x = nx; H[0].y = ny;
    for (let i = 1; i < H.length; i++) {
      const p = H[i], vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86;
      p.px = p.x - dtrk; p.py = p.y; p.x += vx - dtrk; p.y += vy + g;
    }
    for (let it = 0; it < 3; it++) for (let i = 1; i < H.length; i++) {
      const a = H[i - 1], b = H[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - 2.6) / d;
      if (i === 1) { b.x -= dx * k; b.y -= dy * k; } else { a.x += dx * k / 2; a.y += dy * k / 2; b.x -= dx * k / 2; b.y -= dy * k / 2; }
      if (b.x > nx + 1) b.x = nx + 1;                                      // no le tapa la cara: queda detrás de la cabeza
    }
    hair = H.map(p => [p.x, p.y]);
  }
  const feet = s.ft.map(F => [F.x, F.lift]);
  const key = '|' + feet.map(([x, l]) => Math.round(x) + ',' + Math.round(l)).join(';') + '|' + Math.round(s.ln * 2) + '|' + lag.map(Math.round).join(',') + '|' + Math.round(s.sw) + (hair ? '|' + hair.map(([x, y]) => Math.round(x) + ',' + Math.round(y)).join(';') : '');
  return { feet, bob, lean: s.ln, lag, sw: s.sw, hair, key };
}

// ---- acostado, de costado: boca arriba, la cabeza a la izquierda (al dibujar se da vuelta según hacia dónde mira) ----
// El pecho sube y baja despacio al dormir; el brazo de adelante descansa sobre la panza; los pies con la punta arriba.
function lieView(P, B, long, breathe, dead, young) {
  const G = 29, H = B.head, th = young ? 5 : 6;                             // G: el suelo; th: el grosor del cuerpo acostado
  const skin = dead ? hexMix(P.skin, '#9aa4a0', 0.35) : P.skin, skinD = dead ? hexMix(P.skinD, '#7a8480', 0.35) : P.skinD;
  const hx = 2, hy = G - H;                                                 // la cabeza: el pelo abajo-izquierda, la cara mira arriba
  R(hx + 1, hy, H - 1, H, skin); R(hx, hy + 1, H + 1, H - 2, skin);
  R(hx, hy + 1, 3, H - 2, P.hair); R(hx + 1, hy + H - 2, H - 2, 2, P.hair); R(hx, hy + 2, 1, H - 4, P.hairD);   // la nuca sobre el suelo
  if (long) { R(hx - 1, hy + 3, 2, H - 2, P.hair); R(hx + H - 1, G - 1, 5, 1, P.hairD); }                         // el pelo largo, desparramado
  R(hx + Math.round(H * 0.5), hy - 1, 2, 1, skin);                          // la nariz, arriba
  R(hx + 3, hy + 2, 2, 1, P.eye);                                           // el ojo cerrado
  R(hx + H - 2, hy + 2, 1, 1, P.mouth); R(hx + H - 1, hy + 3, 1, H - 4, skinD);   // la boca y la sombra del mentón
  const t0 = hx + H + 1, tl = B.hip - B.sh + 2, top = G - th - breathe;     // el torso, acostado
  for (let j = top; j < G; j++) R(t0, j, tl, 1, j === top ? P.shirtL : j >= G - 2 ? P.shirtD : P.shirt);
  R(t0 + tl - 1, top + 1, 1, G - top - 1, P.belt);
  const l0 = t0 + tl, ll = Math.round(B.leg * 1.35), lt = th - 2;          // las piernas, estiradas
  for (let j = G - lt; j < G; j++) R(l0, j, ll, 1, j === G - lt ? P.pants : j === G - 1 ? P.pantsD : P.pants);
  R(l0, G - lt, ll, 1, hexMix(P.pants, '#ffffff', 0.15));
  R(l0 + ll, G - lt - 2, 2, lt + 2, P.shoe); R(l0 + ll, G - lt - 2, 1, 1, hexMix(P.shoe, '#ffffff', 0.25));   // los pies, con la punta arriba
  R(t0 + 1, top + 2, tl - 2, 2, P.shirtD); R(t0 + tl - 2, top + 2, 2, 2, skin);   // el brazo sobre la panza y la mano
}

// ---- de costado ----
function sideView(P, B, long, q) {
  const { ph, moving, run, work, act } = q;
  const strike = act && work > 0.55 && work < 0.8 ? 1 : 0;
  // inclinación del cuerpo: al correr, al subir una cuesta, al golpear; cansado se dobla un poco; el viejo, encorvado
  const sneak = q.sneak ? 1 : 0, kneel = act === 'knife' ? 1 : 0;           // acechando: agachado; carneando: en cuclillas
  const Ph = q.phys;
  const lean = Math.round(Ph.lean) + strike + B.stoop;
  const bob = Ph.bob;                                                       // sube en el medio del paso
  const crouch = (act && strike ? 1 : 0) + sneak * 3 + kneel * 5;          // flexiona las rodillas al pegar, al acechar y al carnear
  const hipX = 16, hipY = B.hip + bob + crouch;
  const shY = B.sh + bob + crouch + (q.tired > 0.66 ? 1 : 0), shX = hipX + lean;
  // piernas: el pie apoyado queda atrás mientras el cuerpo avanza; el otro se adelanta levantándose
  const legs = Ph.feet.map(([fx, fy]) => {                                  // cada pie donde quedó clavado (o en el aire, pisando adelante)
    const ax = hipX + fx, ay = B.ank - fy - Math.round(fx * q.slope);       // en la cuesta, el pie de arriba apoya más alto
    return [ax, ay];
  });
  const arm = (far) => {                                                    // brazos (péndulos) que se balancean al revés que las piernas
    const sw = (far ? -1 : 1) * Ph.sw;
    const hx = shX + 0.5 + sw + (run ? 1 : 0), hy = shY + B.arm - (run ? 2 : 0) - Math.abs(sw) * 0.25;
    return [hx, hy];
  };
  // brazo y pierna de atrás (más oscuros)
  const [fl, nl] = [legs[0], legs[1]];
  if (!act) { const [hx, hy] = arm(true); limb(shX, shY + 1, hx, hy, B.arm + 0.5, -1, P.shirtDD, 2); R(hx - 1, hy, 2, 2, P.skinD); }
  leg(P, hipX - 0.5, hipY, fl[0], fl[1], B.leg, P.pantsD);
  torso(P, B, hipX, hipY, shX, shY, q.breathe);
  leg(P, hipX + 0.5, hipY, nl[0], nl[1], B.leg, P.pants);
  // cabeza: sobre los hombros, adelante si está encorvado o inclinado; gacha si está cansado; mira lo que le llama la atención
  const hx = shX - Math.floor((B.head + 1) / 2) + 1 + (q.tired > 0.66 ? 1 : 0) + Math.min(1, B.stoop) + Math.round(Ph.lag[0]), hy = B.headY + bob + crouch + (q.tired > 0.66 ? 1 : 0) + (B.stoop ? 1 : 0) + Math.round(Ph.lag[1]);
  if (Ph.hair) for (let i = 1; i < Ph.hair.length; i++) { const [x0, y0] = Ph.hair[i - 1], [x1, y1] = Ph.hair[i]; line(x0, y0 + crouch, x1, y1 + crouch, i === Ph.hair.length - 1 ? P.hairD : P.hair, 3); }   // el pelo largo, detrás
  head(P, B, long && !Ph.hair, hx, hy, q.bl, q.behind, q.lookUp - (q.tired > 0.66 ? 0.5 : 0));
  if (act === 'thrust') thrust(P, B, shX, shY, work);
  else if (act === 'knife') knife(P, B, shX, shY, work);
  else if (act) tool(P, B, shX, shY, work, act);
  else if (q.spear) { const [hx2, hy2] = arm(false), sx = sneak ? hx2 + 1 : hx2, sy = sneak ? shY + 3 : hy2; limb(shX, shY + 1, sx, sy, B.arm + 0.5, -1, P.shirtD, 2); spearAt(sx, sy, sneak ? 0.12 : -0.85, sneak ? 11 : 13, sneak ? 7 : 6); R(sx - 1, sy - 1, 2, 2, P.skin); }
  else { const [hx2, hy2] = arm(false); limb(shX, shY + 1, hx2, hy2, B.arm + 0.5, -1, P.shirtD, 2); R(hx2 - 1, hy2, 2, 2, P.skin); }
}
function leg(P, x0, y0, ax, ay, len, c) {
  limb(x0, y0, ax, ay, len, 1, c, 3);                                      // la rodilla dobla hacia adelante
  R(ax - 1, ay, 4, 2, P.shoe);                                              // el zapato, con la punta adelante
}
function torso(P, B, hipX, hipY, shX, shY, breathe) {
  const top = shY - 1 - breathe, h = hipY - top, w = B.torsoW;
  for (let j = 0; j <= h; j++) {                                            // cada fila corrida según la inclinación
    const f = 1 - j / Math.max(1, h), x = Math.round(hipX - w / 2 + (shX - hipX) * f), y = top + j;
    R(x, y, w, 1, j > h * 0.6 ? P.shirtB : P.shirt); R(x, y, 2, 1, P.shirtD); R(x + w - 1, y, 1, 1, P.shirtD);   // la espalda en sombra
    if (j < 2) R(x + 2, y, w - 4, 1, P.shirtL);                                      // los hombros, con luz
    if (j === h - 1) R(x, y, w, 1, P.belt);
  }
}
// La cabeza de costado (la misma cara de siempre); de espaldas al que mira: la cara para el otro lado.
function head(P, B, long, x0, y0, bl, flip, up) {
  const H = B.head, W = H + 1;                                              // cabeza de proporción real (no cabezona)
  const X = (a, w = 1) => flip ? x0 + (W - a - w) : x0 + a;
  const r = (a, b, w, h, c) => R(X(a, w), y0 + b, w, h, c);
  r(1, 0, W - 2, H, P.skin); r(0, 1, W, H - 2, P.skin);                     // el cráneo, con las esquinas redondeadas
  r(1, H - 1, W - 3, 1, P.skinD); r(W - 1, H - 3, 1, 1, P.skinD);           // la sombra de la mandíbula
  r(W, Math.round(H * 0.5), 1, 2, P.skin);                                  // la nariz
  r(0, -1, W - 1, 3, P.hair); r(1, -1, W - 4, 1, P.hairL);                  // el pelo de arriba
  r(0, 2, 3, long ? H + 3 : H - 3, P.hair); r(0, 2, 1, long ? H + 3 : H - 3, P.hairD);   // la nuca (y el pelo largo)
  r(3, Math.round(H * 0.35), 1, 2, P.skinD);                                // la oreja
  const ey = Math.round(H * 0.42) - Math.round(up);
  if (bl) r(W - 3, ey + 1, 2, 1, P.eye);
  else { r(W - 3, ey, 1, 2, P.eye); r(W - 2, ey, 1, 1, P.white); }
  r(W - 4, Math.round(H * 0.68), 1, 1, P.blush); r(W - 2, Math.round(H * 0.8), 2, 1, P.mouth);
}
// La herramienta en las dos manos: el ángulo sigue al golpe; la cabeza (hacha, pico o martillo) en la punta.
function tool(P, B, shX, shY, work, act) {
  let a;
  if (work < 0.55) { const u = work / 0.55; a = 0.4 - (u * u * (3 - 2 * u)) * 2.9; }          // levanta hasta atrás de la cabeza
  else if (work < 0.68) { const u = (work - 0.55) / 0.13; a = -2.5 + u * u * 3.2; }           // baja de golpe (acelera)
  else a = 0.7 - (work - 0.68) / 0.32 * 0.3;                                                    // y se queda un momento abajo
  const reach = B.arm, gx = shX + 1 + Math.cos(a) * reach * 0.8, gy = shY + 2 + Math.sin(a) * reach * 0.8;
  limb(shX, shY + 1, gx, gy, B.arm + 0.5, -1, P.shirtDD, 2);               // brazo de atrás
  const hoe = act.startsWith('hoe'), L = act === 'hammer' ? 7 : act === 'rock' ? 2 : hoe ? 12 : 10, ex = gx + Math.cos(a) * L, ey = gy + Math.sin(a) * L, nx = -Math.sin(a), ny = Math.cos(a);
  if (act !== 'rock') line(gx - Math.cos(a) * 2, gy - Math.sin(a) * 2, ex, ey, TOOL.wood, 2);   // el mango
  if (hoe) {                                                                // la hoja, atravesada en la punta y mirando hacia el que trabaja
    const [c, l] = HOE[act] ?? HOE.hoe;
    line(ex, ey, ex + nx * 5, ey + ny * 5, c, 3); line(ex + nx * 4, ey + ny * 4, ex + nx * 5.5, ey + ny * 5.5, l, 2); R(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2, TOOL.shaft);
  } else if (act === 'rock') { R(Math.round(ex) - 1, Math.round(ey) - 1, 4, 3, TOOL.flint); R(Math.round(ex) - 1, Math.round(ey) - 1, 3, 1, TOOL.flintL); }   // sin hacha ni pico: a golpes de piedra
  else if (act === 'chop') { line(ex - nx * 0.5, ey - ny * 0.5, ex - nx * 4, ey - ny * 4, TOOL.steel, 3); line(ex - nx * 3.5, ey - ny * 3.5, ex - nx * 4, ey - ny * 4, TOOL.steelD, 3); }
  else if (act === 'pick') { line(ex + nx * 4, ey + ny * 4, ex - nx * 4, ey - ny * 4, TOOL.iron, 2); line(ex - nx * 3, ey - ny * 3, ex - nx * 4.5, ey - ny * 4.5, TOOL.steel, 1); }
  else { line(ex + nx * 2, ey + ny * 2, ex - nx * 2.5, ey - ny * 2.5, TOOL.iron, 3); }
  limb(shX, shY + 1, gx + Math.cos(a) * 2, gy + Math.sin(a) * 2, B.arm + 0.5, -1, P.shirtD, 2);   // brazo de adelante
  R(gx - 1, gy - 1, 2, 2, P.skin); R(gx + Math.cos(a) * 2 - 1, gy + Math.sin(a) * 2 - 1, 2, 2, P.skin);
}

// Lanza: un palo largo con punta de piedra. (x, y) es la mano; a: ángulo; fwd/back: largo hacia adelante y hacia atrás.
function spearAt(x, y, a, fwd, back) {
  const c = Math.cos(a), s = Math.sin(a), tx = x + c * fwd, ty = y + s * fwd;
  line(x - c * back, y - s * back, tx, ty, TOOL.shaft, 1);
  line(tx, ty, tx + c * 3, ty + s * 3, TOOL.flint, 2); R(Math.round(tx + c * 3), Math.round(ty + s * 3), 1, 1, TOOL.flintL);
}
// Lanzazo: lleva la lanza atrás a la altura del hombro (despacio) y la clava hacia adelante de golpe.
function thrust(P, B, shX, shY, work) {
  const u = work < 0.6 ? -(work / 0.6) * 3 : work < 0.72 ? -3 + ((work - 0.6) / 0.12) * 9 : 6 - (work - 0.72) / 0.28 * 6;
  const hx = shX + 3 + u, hy = shY + 2;
  limb(shX, shY + 1, hx - 4, hy + 1, B.arm + 0.5, -1, P.shirtDD, 2);      // brazo de atrás, sosteniendo
  spearAt(hx, hy, 0.08, 11, 9);
  limb(shX, shY + 1, hx, hy, B.arm + 0.5, -1, P.shirtD, 2);
  R(hx - 1, hy - 1, 2, 2, P.skin); R(hx - 5, hy, 2, 2, P.skin);
}
// Carnear: en cuclillas, el cuchillo de piedra va y viene cerca del suelo.
function knife(P, B, shX, shY, work) {
  const k = Math.sin(work * 2 * PI) * 2, hx = shX + 4, hy = shY + B.arm + 1 + k;
  limb(shX, shY + 1, hx - 2, hy + 1, B.arm + 0.5, -1, P.shirtDD, 2); R(hx - 3, hy, 2, 2, P.skinD);
  limb(shX, shY + 1, hx, hy, B.arm + 0.5, -1, P.shirtD, 2);
  line(hx + 1, hy + 1, hx + 4, hy + 2, TOOL.flint, 1); R(hx - 1, hy - 1, 2, 2, P.skin);
}

// ---- de frente o de espaldas ----
function frontView(P, B, long, back, q) {
  const { ph, moving, run } = q;
  const sw = moving ? Math.sin(ph * 2 * PI) : 0, bob = moving && Math.abs(sw) < 0.4 ? -1 : 0;
  const sway = moving ? Math.round(sw * 0.6) : 0;                          // la cadera se corre sobre el pie que apoya
  const cx = 16 + sway, hipY = B.hip + bob, tw = B.torsoW, x0 = cx - tw / 2;
  const liftL = moving && sw > 0.2 ? Math.round(sw * (run ? 3 : 2)) : 0, liftR = moving && sw < -0.2 ? Math.round(-sw * (run ? 3 : 2)) : 0;
  const legH = B.ank - hipY;
  R(x0 + 1, hipY - liftL, 3, legH, P.pants); R(x0 + tw - 4, hipY - liftR, 3, legH, P.pants); R(cx - 1, hipY, 2, 2, P.pantsD);
  R(x0 + 1, B.ank - liftL, 3, 2, P.shoe); R(x0 + tw - 4, B.ank - liftR, 3, 2, P.shoe);
  const top = B.sh - 1 + bob - q.breathe + (q.tired > 0.66 ? 1 : 0);
  R(x0, top, tw, hipY - top, P.shirt); R(x0, top, 2, hipY - top, P.shirtD); R(x0 + tw - 2, top, 2, hipY - top, P.shirtD);
  if (!back) R(cx - 2, top, 4, 2, P.shirtL);
  R(x0, hipY - 1, tw, 1, P.belt);
  const aL = moving ? Math.round(-sw * (run ? 2 : 1)) : 0, aH = B.arm - 0.5 - (q.tired > 0.66 ? 0 : 0);
  R(x0 - 2, top + 1 + aL, 2, aH, P.shirtD); R(x0 + tw, top + 1 - aL, 2, aH, P.shirtD);
  R(x0 - 2, top + 1 + aL + aH, 2, 2, P.skin); R(x0 + tw, top + 1 - aL + aH, 2, 2, P.skin);
  if (q.spear) { const sx = x0 + tw + 1, sy = top + 1 - aL + aH; line(sx, sy + 4, sx, sy - 22, TOOL.shaft, 1); R(sx - 1, sy - 25, 2, 3, TOOL.flint); R(sx, sy - 25, 1, 1, TOOL.flintL); }
  const H = B.head, W = H, hx = Math.round(cx - W / 2), hy = B.headY + bob + (q.tired > 0.66 ? 1 : 0) + B.stoop;
  R(hx + 1, hy, W - 2, H, P.skin); R(hx, hy + 1, W, H - 2, P.skin); R(hx + 1, hy + H - 1, W - 2, 1, P.skinD);
  if (back) { R(hx, hy - 1, W, long ? H + 3 : H - 1, P.hair); R(hx + 1, hy - 1, W - 3, 1, P.hairL); R(hx, hy, 1, long ? H + 2 : H - 2, P.hairD); return; }
  R(hx, hy - 1, W, 3, P.hair); R(hx + 1, hy - 1, W - 3, 1, P.hairL);
  R(hx - 1, hy + 1, 1, long ? H + 2 : 3, P.hair); R(hx + W, hy + 1, 1, long ? H + 2 : 3, P.hair);   // a los costados (largo, sobre los hombros)
  const ex = q.lookX, ey = Math.round(H * 0.45) - Math.round(q.lookUp);   // los ojos miran para donde está lo que le llama la atención
  const e1 = hx + Math.round(W * 0.25) + ex, e2 = hx + W - 1 - Math.round(W * 0.25) - 1 + ex;
  if (q.bl) { R(e1, hy + ey + 1, 2, 1, P.eye); R(e2, hy + ey + 1, 2, 1, P.eye); }
  else { R(e1, hy + ey, 1, 2, P.eye); R(e2 + 1, hy + ey, 1, 2, P.eye); R(e1 + 1, hy + ey, 1, 1, P.white); R(e2, hy + ey, 1, 1, P.white); }
  R(hx, hy + Math.round(H * 0.68), 1, 1, P.blush); R(hx + W - 1, hy + Math.round(H * 0.68), 1, 1, P.blush); R(hx + Math.round(W / 2) - 1, hy + Math.round(H * 0.8), 2, 1, P.mouth);
}
