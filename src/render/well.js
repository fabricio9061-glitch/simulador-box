// Pozo de la aldea: brocal redondo de piedra con agua oscura, dos postes, techito de tejas, rodillo con soga y balde.
// 20x26 píxeles a la escala de todo el arte (16 píxeles por casilla). Con volumen: el brocal es un cilindro (luz a la
// izquierda, sombra a la derecha), cada piedra con su canto claro, tejas con su borde y el pie oscuro sobre el suelo.
let sprite = null;
const h2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mix = (a, b, t) => { const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
export function wellFrame() {
  if (sprite) return sprite;
  const W = 20, H = 26, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  // techo a dos aguas: tejas en hileras, cada una con el canto de abajo oscuro y el de la izquierda con luz
  for (let r = 0; r < 7; r++) {
    const half = 2 + r * 1.35, a = Math.round(10 - half), b = Math.round(10 + half);
    for (let px = a; px < b; px++) {
      const left = px < 10, k = Math.floor((px + (r & 1)) / 2), t = h2(k, r);
      let col = left ? (t < 0.3 ? '#b85434' : '#c8643c') : (t < 0.3 ? '#8e3e26' : '#a0482e');
      if (r === 6) col = left ? '#7a3220' : '#6a2a1a';
      else if ((px + (r & 1)) % 2 === 0) col = mix(col, '#fff0d8', left ? 0.18 : 0.08);
      if (r === 0 || px === a) col = mix(col, '#fff0d8', 0.12);
      R(px, r, 1, 1, col);
    }
  }
  R(9, 0, 2, 1, '#e08a5a'); R(10, 0, 1, 1, '#c8643c');                         // cumbrera
  // postes redondos: canto con luz, sombra a la derecha, la sombra del techo arriba
  for (const px of [3, 15]) { R(px, 7, 1, 11, '#9a6a3e'); R(px + 1, 7, 1, 11, '#6a4628'); R(px, 7, 2, 2, '#4a301c'); }
  // rodillo con la soga enrollada y la manija
  R(5, 9, 10, 1, '#a07040'); R(5, 10, 10, 1, '#6a4628'); R(8, 9, 4, 1, '#e8d09a'); R(8, 10, 4, 1, '#b8a070'); R(9, 9, 1, 2, '#c8b07a');
  R(17, 9, 2, 1, '#6a4628'); R(18, 9, 1, 3, '#6a4628'); R(18, 11, 1, 1, '#8a6038');
  R(10, 11, 1, 3, '#d8c08a');                                                  // soga
  // la boca: borde de arriba del brocal (elipse) con el agua honda adentro y un brillo
  for (let j = 0; j < 4; j++) for (let px = 2; px < 18; px++) {
    const u = (px + 0.5 - 10) / 8, v = (j + 0.5 - 2) / 2; if (u * u + v * v > 1.05) continue;
    const inner = (u * u) / 0.72 + ((j + 0.5 - 2.2) / 1.3) ** 2 < 1;
    R(px, 14 + j, 1, 1, inner ? (j === 1 && px > 4 && px < 8 ? '#3a6a8a' : j === 1 ? '#16304a' : '#1e3a52') : (v < 0 ? (u < 0 ? '#cfcdc5' : '#b4b2aa') : u < 0 ? '#aaa89f' : '#8e8c85'));
  }
  // balde colgando sobre la boca
  R(8, 12, 5, 1, '#b08a58'); R(8, 13, 5, 3, '#8a6a40'); R(8, 13, 1, 3, '#a8804c'); R(8, 14, 5, 1, '#5a5a5a'); R(12, 13, 1, 3, '#6a4e30');
  // pared redonda de piedras trabadas
  for (let r = 17; r < 25; r++) {
    const row = r - 17, off = (row & 1) * 2;
    for (let px = 2; px < 18; px++) {
      const u = (px + 0.5 - 10) / 8, fu = (px + off) % 4, id = h2(Math.floor((px + off) / 4), row >> 1);
      const shade = 0.5 - u * 0.55 - (r - 17) * 0.03;                          // cilindro: luz a la izquierda
      let col = shade > 0.8 ? '#c6c4bc' : shade > 0.45 ? '#aeaca4' : shade > 0.1 ? '#94928a' : '#787670';
      if (id < 0.3) col = mix(col, '#8a8578', 0.35);
      if (fu === 0 || row % 2 === 1 && false) col = mix(col, '#4e4c47', 0.6);  // junta
      else if ((row & 1) === 0 && r > 17) col = mix(col, '#ffffff', 0.1);       // canto de arriba de cada piedra
      else if (fu === 3) col = mix(col, '#4e4c47', 0.2);
      if (row === 0) col = mix(col, '#3e3c38', 0.35);                          // sombra del borde de la boca
      if (r >= 23) col = mix(col, '#2e2c28', (r - 22) * 0.16);                 // humedad y pie oscuro
      if (r > 19 && h2(px, r * 7) < 0.07) col = '#6f8a40';                     // musgo
      R(px, r, 1, 1, col);
    }
  }
  R(3, 25, 14, 1, '#3e3c38');
  return (sprite = c);
}
