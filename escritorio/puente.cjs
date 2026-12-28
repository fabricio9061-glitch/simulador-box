// Lo único que el juego puede pedirle a la compu. Lo usan src/core/worlds.js, src/main.js y src/ui/menu.js.
const { contextBridge, ipcRenderer } = require('electron');

let completa = ipcRenderer.sendSync('pantalla:estado');
// El idioma elegido (lang.js lo escribe en <html lang>): los avisos del programa van en el mismo.
addEventListener('DOMContentLoaded', () => {
  const html = document.documentElement, contar = () => ipcRenderer.send('idioma', html.lang);
  new MutationObserver(contar).observe(html, { attributes: true, attributeFilter: ['lang'] });
});
ipcRenderer.on('pantalla', (_, si) => { completa = si; });
contextBridge.exposeInMainWorld('escritorio', {
  partidas: Object.fromEntries(['lista', 'leer', 'guardar', 'ficha', 'borrar'].map(f => [f, (...datos) => ipcRenderer.invoke('partidas:' + f, ...datos)])),
  abrirCarpeta: () => ipcRenderer.send('carpeta'),
  pantallaCompleta: () => completa,
  cambiarPantalla: () => ipcRenderer.send('pantalla:cambiar'),
  alCambiarPantalla: f => ipcRenderer.on('pantalla', () => f()),
  // guardar: función que guarda la partida en curso y dice si salió bien. El programa la espera antes de cerrarse.
  alCerrar: guardar => ipcRenderer.on('guardar', async (_, n) => { let bien = false; try { bien = await guardar(); } catch {} ipcRenderer.send('guardado', n, !!bien); }),
  salir: () => ipcRenderer.send('salir'),
});
