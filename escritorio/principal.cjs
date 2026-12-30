// El programa de escritorio: una ventana propia (Electron) que abre el mismo juego de la página, sin navegador ni internet.
// Acá está lo que la página no puede hacer sola: la ventana, la pantalla completa, las partidas en archivos y el cierre
// ordenado. El juego lo usa a través de `window.escritorio` (puente.cjs); en la web eso no existe y todo sigue como siempre.
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const partidas = require('./partidas.cjs');

// En el programa armado el juego va en la carpeta `juego`; al probarlo desde el repositorio, es la carpeta de arriba.
const JUEGO = fs.existsSync(path.join(__dirname, 'juego')) ? path.join(__dirname, 'juego') : path.resolve(__dirname, '..');
const ORIGEN = 'juego://simuladorbox';
const ESPERA_AL_CERRAR = 15000;                                        // guardar un mundo grande puede tardar unos segundos

app.setName('SimuladorBox');                                           // el nombre viejo, a propósito: de acá sale %APPDATA%\SimuladorBox, donde ya hay mundos guardados
app.commandLine.appendSwitch('force_high_performance_gpu');            // en notebooks con dos placas de video, la buena
// Un origen propio y fijo: con file:// no andan los módulos, y sin origen fijo se perderían las opciones guardadas.
protocol.registerSchemesAsPrivileged([{ scheme: 'juego', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Los avisos los muestra el programa, no la página: van acá, en los mismos idiomas que el juego (docs/IDIOMAS.md).
const AVISOS = {
  es: { corto: 'El juego se cortó.', sigue: 'Se abre de nuevo con el último guardado automático.', abrir: 'Abrir de nuevo', falla: 'No se pudo guardar la partida.', pierde: 'Si cerrás ahora, se pierde lo que pasó desde el último guardado.', volver: 'Volver al juego', cerrar: 'Cerrar igual' },
  en: { corto: 'The game crashed.', sigue: 'It will reopen from the last autosave.', abrir: 'Reopen', falla: "The game couldn't be saved.", pierde: 'If you close now, you will lose everything since the last save.', volver: 'Back to the game', cerrar: 'Close anyway' },
  pt: { corto: 'O jogo travou.', sigue: 'Ele será reaberto a partir do último salvamento automático.', abrir: 'Reabrir', falla: 'Não foi possível salvar o jogo.', pierde: 'Se você fechar agora, perderá o que aconteceu desde o último salvamento.', volver: 'Voltar ao jogo', cerrar: 'Fechar mesmo assim' },
  zh: { corto: '游戏意外中断。', sigue: '将从最近的自动存档重新打开。', abrir: '重新打开', falla: '无法保存游戏。', pierde: '如果现在关闭，上次保存之后的进度将会丢失。', volver: '返回游戏', cerrar: '仍然关闭' },
};
let idioma = null;                                                     // el elegido en Opciones: lo cuenta la página (puente.cjs)
const aviso = () => AVISOS[idioma ?? app.getPreferredSystemLanguages()[0]?.slice(0, 2)] ?? AVISOS[idioma ? 'es' : 'en'];

let ventana = null, cerrando = false, cargado = false;
const archivoVentana = () => path.join(app.getPath('userData'), 'ventana.json');
function leerVentana() {
  try { return JSON.parse(fs.readFileSync(archivoVentana(), 'utf8')) ?? {}; } catch { return {}; }
}
function recordarVentana() {
  try { fs.writeFileSync(archivoVentana(), JSON.stringify({ completa: ventana.isFullScreen(), ...ventana.getNormalBounds() })); } catch {}
}
const pantallaCompleta = () => ventana.setFullScreen(!ventana.isFullScreen());

async function servir(pedido) {
  const ruta = decodeURIComponent(new URL(pedido.url).pathname), archivo = path.join(JUEGO, ruta === '/' ? 'index.html' : ruta);
  if (!archivo.startsWith(JUEGO + path.sep)) return new Response(null, { status: 404 });
  try {
    const r = await net.fetch(pathToFileURL(archivo).href), cabeceras = new Headers(r.headers);
    // Nada de afuera: el programa no se conecta a ningún lado.
    cabeceras.set('content-security-policy', "default-src 'self' 'unsafe-inline' data: blob:; object-src 'none'; frame-src 'none'");
    cabeceras.set('cache-control', 'no-cache');                        // después de actualizar no quedan módulos viejos
    return new Response(r.body, { status: r.status, headers: cabeceras });
  } catch { return new Response(null, { status: 404 }); }
}

function abrir() {
  const v = leerVentana(), medidas = [v.x, v.y, v.width, v.height].every(Number.isFinite) ? { x: v.x, y: v.y, width: v.width, height: v.height } : { width: 1280, height: 800 };
  ventana = new BrowserWindow({
    ...medidas, minWidth: 800, minHeight: 560, fullscreen: v.completa !== false, show: false,
    title: 'Wildmote', backgroundColor: '#0d0f15', icon: path.join(__dirname, 'icono.png'),
    webPreferences: { preload: path.join(__dirname, 'puente.cjs'), spellcheck: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  ventana.once('ready-to-show', () => ventana.show());
  for (const e of ['enter-full-screen', 'leave-full-screen']) ventana.on(e, () => { recordarVentana(); ventana.webContents.send('pantalla', ventana.isFullScreen()); });
  const web = ventana.webContents;
  web.on('did-finish-load', () => { cargado = true; });
  web.setWindowOpenHandler(() => ({ action: 'deny' }));
  web.on('will-navigate', e => e.preventDefault());
  web.on('before-input-event', (e, t) => {
    if (t.type !== 'keyDown' || t.isAutoRepeat || !(t.key === 'F11' || (t.key === 'Enter' && t.alt))) return;
    e.preventDefault(); pantallaCompleta();
  });
  web.on('render-process-gone', (_, d) => {
    if (cerrando || d.reason === 'clean-exit') return;
    const a = aviso();
    dialog.showMessageBoxSync(ventana, { type: 'error', title: 'Wildmote', message: a.corto, detail: a.sigue, buttons: [a.abrir] });
    web.reload();
  });
  // Cerrar: primero se guarda. Si no se pudo, decide quien juega.
  ventana.on('close', async e => {
    if (cerrando === 'listo') return;
    e.preventDefault();
    if (cerrando) return;
    cerrando = true; recordarVentana();
    if (cargado && !await guardarAntes()) {
      const a = aviso(), r = dialog.showMessageBoxSync(ventana, { type: 'warning', title: 'Wildmote', message: a.falla, detail: a.pierde, buttons: [a.volver, a.cerrar], defaultId: 0, cancelId: 0 });
      if (r === 0) { cerrando = false; return; }
    }
    await partidas.terminar();
    cerrando = 'listo'; ventana.destroy();
  });
  // Windows se apaga o cierra la sesión: no se lo frena, pero se alcanza a pedir el guardado.
  ventana.on('query-session-end', () => web.send('guardar', 0));
  ventana.loadURL(ORIGEN + '/');
}

let pedido = 0;
function guardarAntes() {
  if (ventana.webContents.isCrashed()) return Promise.resolve(false);
  return new Promise(ok => {
    const n = ++pedido, reloj = setTimeout(() => terminar(false), ESPERA_AL_CERRAR);
    const oir = (_, cual, bien) => { if (cual === n) terminar(bien); };
    function terminar(bien) { clearTimeout(reloj); ipcMain.off('guardado', oir); ok(bien); }
    ipcMain.on('guardado', oir);
    ventana.webContents.send('guardar', n);
  });
}

if (!app.requestSingleInstanceLock()) app.quit();                      // dos a la vez se pisarían las partidas
else {
  app.on('second-instance', () => { if (ventana?.isMinimized()) ventana.restore(); ventana?.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    partidas.preparar(path.join(app.getPath('userData'), 'partidas'));
    protocol.handle('juego', servir);
    for (const f of ['lista', 'leer', 'guardar', 'ficha', 'borrar']) ipcMain.handle('partidas:' + f, (_, ...datos) => partidas[f](...datos));
    ipcMain.on('pantalla:estado', e => { e.returnValue = ventana.isFullScreen(); });
    ipcMain.on('pantalla:cambiar', pantallaCompleta);
    ipcMain.on('carpeta', () => shell.openPath(partidas.carpeta()));
    ipcMain.on('idioma', (_, id) => { idioma = String(id).slice(0, 2); });
    ipcMain.on('salir', () => ventana.close());
    abrir();
  });
}
