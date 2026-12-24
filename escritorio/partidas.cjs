// Las partidas en la compu: una carpeta por mundo dentro de %APPDATA%\SimuladorBox\partidas, con ficha.json (lo que muestra
// la lista) y una o dos copias, auto.json y manual.json. Son el mismo archivo que da «Descargar una copia», así que se
// pueden abrir también desde la web. La carpeta no tiene nada más: es la que va a subir a la nube de Steam.
const fs = require('node:fs/promises');
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const COPIAS = ['auto', 'manual'];
let raiz = '', cola = Promise.resolve();
const deUna = f => { const p = cola.then(f); cola = p.catch(() => {}); return p; };   // de a una escritura: dos guardados seguidos no se mezclan
function lugar(id) {
  if (typeof id !== 'string' || !/^[\w-]{1,64}$/.test(id)) throw new Error('mundo no válido');
  return path.join(raiz, id);
}
function copia(id, cual) {
  if (!COPIAS.includes(cual)) throw new Error('copia no válida');
  return path.join(lugar(id), cual + '.json');
}
// Se escribe aparte y se cambia el nombre al final: si se corta la luz a la mitad, queda entera la copia anterior.
async function escribir(archivo, texto) {
  const nuevo = archivo + '.nuevo';
  await fs.mkdir(path.dirname(archivo), { recursive: true });
  const f = await fs.open(nuevo, 'w');
  try { await f.writeFile(texto); await f.sync(); } finally { await f.close(); }
  for (let i = 0; ; i++) {
    try { return await fs.rename(nuevo, archivo); } catch (e) {         // en Windows, el antivirus puede tener el archivo tomado un instante
      if (i >= 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
      await new Promise(ok => setTimeout(ok, 60 * 2 ** i));
    }
  }
}
// La ficha se perdió o se rompió: se rehace con lo que hay en las copias.
async function rehacer(id) {
  let ficha = null;
  for (const cual of COPIAS) {
    try {
      const d = JSON.parse(await fs.readFile(copia(id, cual), 'utf8')), p = d.params;
      ficha = { id, name: p.name, seed: p.seed, size: p.size, start: p.start, ...ficha, [cual]: { day: Math.floor(d.tick / 3600) + 1, savedAt: d.savedAt } };
    } catch {}
  }
  return ficha;
}

module.exports = {
  preparar(carpeta) { raiz = carpeta; mkdirSync(raiz, { recursive: true }); },
  carpeta: () => raiz,
  terminar: () => cola,
  async lista() {
    const todas = await Promise.all((await fs.readdir(raiz, { withFileTypes: true })).filter(d => d.isDirectory()).map(async ({ name: id }) => {
      try {
        const f = JSON.parse(await fs.readFile(path.join(lugar(id), 'ficha.json'), 'utf8'));
        if (f?.id === id && (f.auto || f.manual)) return f;
      } catch {}
      return rehacer(id).catch(() => null);
    }));
    return todas.filter(Boolean);
  },
  leer: (id, cual) => deUna(() => fs.readFile(copia(id, cual), 'utf8')),
  guardar: (ficha, cual, json) => deUna(async () => {
    await escribir(copia(ficha.id, cual), json);
    await escribir(path.join(lugar(ficha.id), 'ficha.json'), JSON.stringify(ficha));
  }),
  ficha: ficha => deUna(() => escribir(path.join(lugar(ficha.id), 'ficha.json'), JSON.stringify(ficha))),
  borrar: id => deUna(() => fs.rm(lugar(id), { recursive: true, force: true })),
};
