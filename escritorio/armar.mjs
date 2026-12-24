// Arma el programa de Windows: junta el juego con Electron y deja una carpeta lista para abrir (y para subir a Steam) y su .zip.
// Anda desde Windows, Mac o Linux.
//
//   cd escritorio && npm install        una sola vez
//   npm run armar                       deja escritorio/salida/SimuladorBox-win32-x64 y SimuladorBox-Windows-vN.zip
//   npm run armar -- --para linux       para probar en Linux
//   npm run jugar                       abre el programa sin armarlo, con el código del repositorio
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const ACA = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(ACA, '..'), SALIDA = path.join(ACA, 'salida');
const i = process.argv.indexOf('--para'), para = i < 0 ? 'win32' : process.argv[i + 1];
const paquete = JSON.parse(await readFile(path.join(ACA, 'package.json'), 'utf8'));
const version = (await readFile(path.join(RAIZ, 'src/main.js'), 'utf8')).match(/VERSION = (\d+)/)[1];

// Solo entra lo que el juego usa: nada de documentos, herramientas ni historia.
const junta = await mkdtemp(path.join(os.tmpdir(), 'simuladorbox-'));
for (const f of ['principal.cjs', 'partidas.cjs', 'puente.cjs', 'icono.png']) await cp(path.join(ACA, f), path.join(junta, f));
for (const f of ['index.html', 'src', 'assets']) await cp(path.join(RAIZ, f), path.join(junta, 'juego', f), { recursive: true });
await writeFile(path.join(junta, 'package.json'), JSON.stringify({ name: paquete.name, productName: paquete.productName, version: `${version}.0.0`, main: paquete.main }));

const [carpeta] = await packager({
  dir: junta, out: SALIDA, overwrite: true, platform: para, arch: 'x64', asar: true, prune: false,
  electronVersion: paquete.devDependencies.electron, icon: path.join(ACA, 'icono'),
  electronZipDir: process.env.ELECTRON_ZIPS || undefined,               // carpeta con el zip de Electron ya bajado
  win32metadata: { CompanyName: 'SimuladorBox', FileDescription: 'SimuladorBox', ProductName: 'SimuladorBox', InternalName: 'SimuladorBox', OriginalFilename: 'SimuladorBox.exe' },
});
await rm(junta, { recursive: true, force: true });
// Electron trae sus carteles en 55 idiomas (40 MB): alcanza con español e inglés.
const idiomas = path.join(carpeta, 'locales');
for (const f of await readdir(idiomas)) if (!/^(es|es-419|en-US)\.pak$/.test(f)) await rm(path.join(idiomas, f));
console.log('Programa:', carpeta);

if (para === 'win32') {
  const zip = path.join(SALIDA, `SimuladorBox-Windows-v${version}.zip`), nombre = path.basename(carpeta);
  await rm(zip, { force: true });
  if (process.platform === 'win32') execFileSync('tar', ['-a', '-cf', zip, nombre], { cwd: SALIDA, stdio: 'inherit' });
  else execFileSync('zip', ['-qr9', zip, nombre], { cwd: SALIDA, stdio: 'inherit' });
  console.log('Para compartir:', zip);
}
