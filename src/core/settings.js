// Opciones de quien juega: valen para todos los mundos y se recuerdan en este navegador.
const KEY = 'simuladorbox.opciones';
export const DEFAULTS = { quality: 'auto', fps: 60, clouds: true, volume: 70, volMusic: 60, volNature: 80, volLife: 80, mute: false, autosave: 2, ui: 100, plans: true, signs: true, lang: '' };
// lang vacío: el idioma del navegador (core/lang.js).
export const settings = { ...DEFAULTS };
try {
  const o = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  for (const k in DEFAULTS) if (typeof o?.[k] === typeof DEFAULTS[k]) settings[k] = o[k];
} catch {}
export function setSetting(k, v) {
  settings[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
}
