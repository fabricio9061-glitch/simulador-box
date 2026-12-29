// Lo que vivió cada uno que murió de hambre, leído de lo que escribe medir-reinos.mjs.   node herramientas/comercio/hambre.mjs salida.json [otra.json ...]
import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8')), dead = d.muertos.filter(m => m[3] === 'hambre');
  console.log(`## ${f}: día ${d.D.at(-1).day}, quedan ${d.D.at(-1).v.reduce((a, v) => a + v.p, 0)}, murieron ${d.muertos.length}, de hambre ${dead.length}`);
  for (const [day, town, name] of dead) {
    console.log(`  ${name}, pueblo ${town}, día ${day}`); let last = '';
    for (const x of Object.values(d.hambre ?? {}).flat()) {
      if (x[1] !== name || x[2] !== town || x[0] > day || x[0] < day - 1.5 || x[4] === last) continue; last = x[4];
      console.log(`     ${x[0]} comida ${x[3]} · ${x[4]}${x[8] ? ' · enfermo' : ''}${x[9] ? ' · en crisis' : ''}${x[10] ? ' · de viaje' : ''} · a ${x[7]} casillas · almacén: ${x[5] || 'vacío'} · lleva: ${x[6] || 'nada'}`);
    }
  }
}
