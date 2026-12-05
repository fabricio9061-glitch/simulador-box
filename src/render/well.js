// Pozo de la aldea: brocal de piedra con agua oscura, dos postes, techito de tejas, rodillo con soga y balde.
// 20x26 píxeles a la escala de todo el arte (16 píxeles por casilla).
let sprite = null;
export function wellFrame() {
  if (sprite) return sprite;
  const W = 20, H = 26, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  // techo a dos aguas: tejas en hileras, más claras a la izquierda (luz de arriba a la izquierda)
  for (let r = 0; r < 7; r++) {
    const half = 2 + r * 1.35, a = Math.round(10 - half), b = Math.round(10 + half);
    for (let px = a; px < b; px++) R(px, r, 1, 1, r === 6 ? '#6a2a1a' : px < 10 ? (r % 2 ? '#c8643c' : '#b85434') : (r % 2 ? '#a0482e' : '#8e3e26'));
  }
  R(9, 0, 2, 1, '#e08a5a');                                                   // cumbrera
  // postes
  R(3, 7, 2, 11, '#7a5230'); R(4, 7, 1, 11, '#5a3a20'); R(15, 7, 2, 11, '#7a5230'); R(16, 7, 1, 11, '#5a3a20');
  // rodillo con la soga enrollada y la manija
  R(5, 9, 10, 2, '#8a6038'); R(5, 10, 10, 1, '#6a4628'); R(8, 9, 4, 2, '#d8c08a'); R(9, 10, 2, 1, '#b8a070');
  R(17, 9, 2, 1, '#6a4628'); R(18, 9, 1, 3, '#6a4628');
  R(10, 11, 1, 3, '#d8c08a');                                                 // soga
  // brocal: aro de piedra con el agua oscura adentro
  R(3, 15, 14, 1, '#c4c2ba'); R(2, 16, 16, 2, '#a8a69e'); R(4, 16, 12, 2, '#1e3a52'); R(5, 16, 3, 1, '#3a6a8a');
  for (const px of [5, 9, 13]) R(px, 15, 1, 1, '#7a7872');
  // balde colgando sobre la boca
  R(8, 13, 5, 1, '#b08a58'); R(8, 14, 5, 3, '#8a6a40'); R(8, 15, 5, 1, '#4a4a4a'); R(12, 14, 1, 3, '#6a4e30');
  // pared de piedra: hileras trabadas, más claras a la izquierda
  for (let r = 18; r < 25; r++) {
    const off = (r % 2) * 2;
    for (let px = 2; px < 18; px++) {
      const joint = (px + off) % 4 === 0 || r === 18;
      const side = px < 6 ? '#aeaca4' : px > 13 ? '#76746e' : '#97958d';
      R(px, r, 1, 1, joint ? '#5f5d57' : side);
    }
  }
  R(2, 25, 16, 1, '#4a4843');
  R(4, 19, 2, 1, '#5f8f3c'); R(13, 22, 2, 1, '#5f8f3c');                     // un poco de musgo
  return (sprite = c);
}
