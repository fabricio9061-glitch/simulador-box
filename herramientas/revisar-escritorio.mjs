// Prueba del programa de escritorio: lo abre, crea un mundo, lo cierra con la cruz, lo vuelve a abrir y mira que la partida
// siga ahí; también una ficha rota y un disco que no deja guardar. Pide Playwright y el programa armado para esta máquina
// (cd escritorio && npm run armar -- --para linux). En una máquina sin pantalla: xvfb-run node herramientas/revisar-escritorio.mjs
// (con un gestor de ventanas, como openbox: sin él no hay pantalla completa)
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { _electron } = createRequire(import.meta.url)('playwright');
const SALIDA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../escritorio/salida');
const programa = process.argv[2] ?? [`Wildmote-win32-x64/Wildmote.exe`, 'Wildmote-linux-x64/Wildmote'].map(f => path.join(SALIDA, f)).find(f => existsSync(f) && f.endsWith('.exe') === (process.platform === 'win32'));
const datos = await mkdtemp(path.join(os.tmpdir(), 'sb-escritorio-')), partidas = path.join(datos, 'partidas'), errores = [];
const ver = (bien, que) => { console.log(bien ? '  bien ' : '  MAL  ', que); if (!bien) errores.push(que); };
async function abrir() {
  const a = await _electron.launch({ executablePath: programa, args: [`--user-data-dir=${datos}`, ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  const p = await a.firstWindow();
  p.on('pageerror', e => errores.push(e.stack)); p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  await p.waitForSelector('[data-screen=home] .mhome', { timeout: 60000 });
  return [a, p];
}
const cerrar = a => Promise.all([a.waitForEvent('close', { timeout: 40000 }), a.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].close(); })]);
const completa = a => a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());

let [a, p] = await abrir();
ver(await completa(a), 'abre en pantalla completa');
ver(await p.evaluate(() => document.fonts.check('600 16px Inter') && document.fonts.check('16px Tiny5')), 'las letras vienen con el programa');
ver((await a.evaluate(({ app }) => app.getPath('userData'))) === datos, 'los datos van a su carpeta');
await p.screenshot({ path: path.join(datos, '..', 'escritorio-menu.png') });
// La tecla va por la ventana: las de Playwright entran directo a la página y el programa no las ve.
await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.sendInputEvent({ type: 'keyDown', keyCode: 'F11' })); await p.waitForTimeout(800); ver(!await completa(a), 'F11 sale de pantalla completa');
await p.click('[data-go=options]'); ver(await p.getAttribute('[data-sw=full]', 'aria-checked') === 'false', 'Opciones sabe que está en ventana');
await p.click('[data-tab=game]'); ver(await p.isVisible('[data-go=folder]'), 'hay botón para abrir la carpeta de partidas');
await p.keyboard.press('Escape');
await p.click('[data-go=new]'); await p.fill('#mname', 'Prueba ñandú'); await p.click('[data-go=create]');
await p.waitForFunction(() => __sb.playing, null, { timeout: 60000 }); await p.waitForTimeout(1500);
const [id] = await readdir(partidas); ver(!!id, 'el mundo nuevo ya tiene su carpeta');
await p.keyboard.press('Control+s'); await p.waitForTimeout(1500);
ver(await p.evaluate(() => __sb.sound.engine.on && !!__sb.sound.engine.worker && __sb.sound.engine.bytes > 0), 'suena, y los sonidos se hacen en su hilo');
await p.evaluate(() => __sb.simulate(600)); const tick = await p.evaluate(() => __sb.clock.tick);
await cerrar(a);
const lee = async f => JSON.parse(await readFile(path.join(partidas, id, f), 'utf8'));
ver((await lee('auto.json')).tick >= tick, 'al cerrar con la cruz se guarda lo último');
ver((await lee('manual.json')).tick < tick, 'la copia hecha a mano queda aparte');
ver((await readdir(path.join(partidas, id))).sort().join() === 'auto.json,ficha.json,manual.json', 'no quedan archivos a medio escribir');

await writeFile(path.join(partidas, id, 'ficha.json'), '{"roto');
[a, p] = await abrir();
ver(!await completa(a), 'recuerda que estaba en ventana');
ver((await p.textContent('.mhome')).includes('Prueba ñandú'), 'con la ficha rota, el mundo sigue en la lista');
await p.click('[data-go=continue]'); await p.waitForFunction(() => __sb.playing, null, { timeout: 60000 });
ver(await p.evaluate(() => __sb.clock.tick) >= tick, 'Continuar sigue donde quedó');
await p.keyboard.press('Escape'); await p.click('[data-go=options]'); await p.click('[data-tab=game]'); await p.fill('#mrename', 'Otro nombre'); await p.waitForTimeout(500);
ver((await lee('ficha.json')).name === 'Otro nombre', 'cambiar el nombre llega al archivo');
// Un disco que no deja escribir: el programa avisa y, si se elige volver, no se cierra.
await a.evaluate(({ dialog }) => { globalThis.avisos = 0; dialog.showMessageBoxSync = (_, o) => { globalThis.avisos++; globalThis.dice = o.message; return 0; }; });
await a.evaluate(() => { const fs = process.getBuiltinModule('node:fs/promises'); globalThis.abre = fs.open; fs.open = async () => { throw Object.assign(new Error('lleno'), { code: 'ENOSPC' }); }; });
await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await p.waitForTimeout(2500);
ver(await a.evaluate(() => globalThis.avisos) === 1 && await p.evaluate(() => __sb.playing), 'si no se puede guardar, avisa y deja volver al juego');
await p.evaluate(() => { document.documentElement.lang = 'zh-CN'; }); await p.waitForTimeout(200); await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await p.waitForTimeout(2500);
ver(await a.evaluate(() => globalThis.dice) === '无法保存游戏。', 'el aviso sale en el idioma del juego');
await a.evaluate(() => { process.getBuiltinModule('node:fs/promises').open = globalThis.abre; });
await p.keyboard.press('Escape'); await p.click('[data-go=exit]'); await p.waitForSelector('.mhome'); await p.click('[data-go=worlds]');
await p.click(`[data-go="sure:${id}"]`); await p.click(`[data-go="delete:${id}"]`); await p.waitForSelector('.mhome');
ver((await readdir(partidas)).length === 0, 'borrar un mundo borra su carpeta');
await Promise.all([a.waitForEvent('close', { timeout: 40000 }), p.click('[data-go=quit]')]); ver(true, 'Salir del juego lo cierra');
await rm(datos, { recursive: true, force: true });
if (errores.length) { console.error(`\n${errores.length} errores:\n` + [...new Set(errores)].join('\n')); process.exit(1); }
console.log('\nSin errores.');
