// La suerte de cada uno, y dónde pesa. La marca quien juega con la bendición o la maldición (world/bless.js): 1, bendecido; -1, maldito; 0, como
// todos. Vive en el Brain de la gente y los animales grandes y en la misma criatura si es chica (luck), así que se guarda sola y no se hereda.
// Es un módulo suelto, sin nada importado, para que lo pueda usar cualquiera: enfermarse, curarse, pegar, pescar, envejecer.
// Una regla nueva de azar que le pase a un ser vivo usa good() o bad() en vez de comparar la chance pelada.
export const luckOf = (w, x) => (typeof x === 'number' ? w.get(x, 'Brain')?.luck ?? w.get(x, 'Critter')?.luck : x?.luck) ?? 0;
// La chance de algo bueno (acertar, que piquen, salvarse) y de algo malo (contagiarse, quedar rengo).
export const good = (v, p) => (v > 0 ? p + (1 - p) * 0.45 : v < 0 ? p * 0.55 : p);
export const bad = (v, p) => (v > 0 ? p * 0.25 : v < 0 ? Math.min(1, p * 2.5) : p);
export const noCure = v => Math.min(0, v);                                    // para sanar de una enfermedad: la bendición no ayuda (30 dic), la maldición sí complica
export const times = (v, up, down) => (v > 0 ? up : v < 0 ? down : 1);    // cuánto multiplica: al bendecido por up, al maldito por down

// Salvarse de milagro: al bendecido, una vez por día, lo que lo iba a matar lo deja herido. De la vejez, el hambre y la sed no se salva nadie, ni
// de quedarse sin nido o fuera del agua: ahí no hay suerte que alcance.
// Se le terminó la vida: de viejo, o de un órgano que ya no daba más (world/lifespan.js).
export const SPENT = new Set(['vejez', 'edad', 'corazón', 'pulmones', 'branquias', 'panza', 'riñones']);
const NEVER = new Set([...SPENT, 'hambre', 'sed', 'balanza', 'nave nodriza', 'zombie', 'huérfano', 'viaje al sur', 'vuelo nupcial', 'sin nido', 'sin colmena', 'sin hormiguero', 'sin termitero', 'sin agua', 'sequía', 'fuera del agua', 'agua dulce', 'agua salada', 'varada', 'ahogado', 'ahogada', 'intemperie']);
// Las enfermedades. La bendición no las cura ni las afloja: ni salva de milagro ni ablanda lo que quitan. De la zombie se cura con el Antídoto.
export const ILL = new Set(['peste', 'mutágeno', 'infección zombie', 'gripe', 'infección', 'radiación', 'enfermedad', 'botulismo', 'fiebre amarilla', 'gripe aviar', 'hongo de la piel (quitridio)', 'mixomatosis', 'nariz blanca', 'punto blanco', 'sarna', 'tos y fiebre']);
const clock = { now: 0, day: 3600 };
export const luckTime = (tick, day) => { clock.now = tick; clock.day = day; };   // la hora, una vez por paso (bless.js)
// h: el Brain o la criatura. Devuelve si esta vez se salva.
export function escapes(h, cause) {
  if (!(h?.luck > 0) || NEVER.has(cause) || ILL.has(cause) || clock.now < (h.luckNext ?? 0)) return false;
  h.luckNext = clock.now + clock.day; h.luckShow = clock.now; h.luckSaves = (h.luckSaves ?? 0) + 1; return true;
}
