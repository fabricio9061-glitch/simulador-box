// A quién le está pegando el que nada (foca, tiburón, orca, ballena, cocodrilo): lo anotan el que caza y el que pelea en el agua, y lo lee el dibujo
// (render/swim-gestures.js) para que tuerza el cuerpo hacia ese y no hacia cualquier lado. No va en la criatura ni se guarda con la partida.
const B = new WeakMap();
const spot = q => ({ x: q.x, y: q.y });
// Llegó el golpe. who: a quién (una criatura o el número de un animal o persona) · q: dónde estaba · way: con qué ('bite', 'grab', 'shove', 'tail'); si no se dice, lo elige el cuerpo.
export const swimBlow = (c, who, q, tick, way = null) => { B.set(c, { who, q: spot(q), at: tick, way, aim: -99 }); };
// Lo tiene casi a tiro: se arquea y abre la boca. Se llama en cada paso mientras se le acerca.
export const swimAim = (c, who, q, tick, way = null) => { const b = B.get(c); if (b && tick - b.at < 9 && tick >= b.at) return; B.set(c, { who, q: spot(q), at: -99, way, aim: tick, from: b && b.who === who && tick - b.aim < 3 ? b.from : tick }); };
export const swimBlowOf = c => B.get(c) ?? null;
