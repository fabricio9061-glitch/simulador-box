// Lugares guardados (v883): el pueblo grande elige dónde va a ir el molino apenas tiene campo. Todavía no es una obra ni gasta madera, pero nadie pone otra cosa ahí:
// cuando por fin llegaba el trigo ya no quedaba un claro, y se lo comían en grano para siempre.
// grid.kept: [{ v, x, y }]. Lo arma keepMill (workshops.js) con village.millAt, que se guarda con la partida.
export const KEPT = [-2, 2, -3, 1];                                         // lo que tapa el dibujo alrededor del pie, y la casilla de la puerta
export const keptAt = (grid, x, y, pad = 0) => !!grid.kept?.some(k => x >= k.x + KEPT[0] - pad && x <= k.x + KEPT[1] + pad && y >= k.y + KEPT[2] - pad && y <= k.y + KEPT[3] + pad);
