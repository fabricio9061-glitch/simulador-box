// Un charco de una casilla (o la punta de uno) se borraba casi entero al redondear la orilla: quedaba un cuadradito de agua en medio
// del barro. Cuanta más tierra lo rodea, más se abre. s: cuánta tierra hay alrededor, de 0 a 16. Lo usan el dibujo (syncWater, en
// render/water.js) y la cuenta de dónde se ve el agua (waterline.js): tienen que dar lo mismo.
export const openUp = s => s > 8 ? (s / 16 - 0.5) * 2.6 : 0;
