// La locura y la paz que deja una voz (world/whisper.js), para que cualquiera pueda preguntar sin traer el resto.
// Viven en el Brain de los grandes y la gente, y en la misma criatura si es chica:
//   mad:  { at, until, style, n, hits, foe, last, over }   fuera de sí. over: cuándo se le pasó. Lo que hace: world/frenzy.js
//   ease: { at, until }                                     en paz: no ataca a nadie, salvo que cace por hambre
export const madOf = (b, tick) => (b?.mad && b.mad.over == null && tick < b.mad.until ? b.mad : null);
export const calmOf = (b, tick) => (b?.ease && tick < b.ease.until ? b.ease : null);
export const hooks = { flee: null, saw: null, bolt: null, undead: null, landed: null };                        // cómo se escapa cada criatura chica (lo pone critters.js) y cómo anda la que es zombie (zombie.js); landed: retoma su vida en un lugar nuevo (powers.js)
// Cuánto se le nota la infección zombie (world/zombie.js), para dibujarlo: { k: 'zombie', sev: 0 a 1 } o null. ill: su otra enfermedad, si no tiene ésta.
export const zombieLook = b => (b?.mad?.z ? { k: 'zombie', sev: 1 } : b?.zv ? { k: 'zombie', sev: 0.55 * b.zv.sev } : null);
export const illLook = (b, ill) => (b?.mad?.z || b?.zv ? zombieLook(b) : (b?.tox || b?.warp?.lumps) && ill?.k !== 'peste' ? { k: 'mutageno', sev: Math.max(b.tox?.sev ?? 0, b.warp?.lumps ? 0.3 : 0) } : ill);
export const FED = 0.35;                                                  // con menos comida que esto en la panza, el que está en paz igual sale a cazar
// ¿Hay alguno fuera de sí en este momento? Si no, nadie gasta tiempo en buscarlo.
let seen = -1e9;
export const madAbout = tick => { seen = tick; };
export const anyMad = tick => tick >= seen && tick - seen < 30;
