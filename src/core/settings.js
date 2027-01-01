// Opciones de quien juega: valen para todos los mundos y se recuerdan en este navegador.
const KEY = 'simuladorbox.opciones';
export const DEFAULTS = { quality: 'auto', fps: 60, showFps: false, clouds: true, volume: 70, volMusic: 60, volNature: 80, volLife: 80, mute: false, autosave: 2, ui: 100, plans: true, routes: true, borders: true, signs: true, names: true, seeThrough: true, follow: false, onBig: 'go', lang: '' };
// follow: la cámara va sola con el que se toca (render/follow.js).
// seeThrough: árboles, matas, cactus, piedras y minerales se aclaran cuando alguien pasa por detrás (render/entity-render.js).
// onBig: qué hace el mundo cuando pasa algo grande: 'go' sigue, 'slow' baja a x1, 'pause' se frena (world/history.js).
// lang vacío: el idioma del navegador (core/lang.js). Quien ya jugaba antes de que hubiera idiomas sigue en español.
export const settings = { ...DEFAULTS };
try {
  const old = localStorage.getItem(KEY) ?? localStorage.getItem('simuladorbox.logros'), o = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  if (old && typeof o?.lang !== 'string') settings.lang = 'es';
  for (const k in DEFAULTS) if (typeof o?.[k] === typeof DEFAULTS[k]) settings[k] = o[k];
} catch {}
export function setSetting(k, v) {
  settings[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
}
