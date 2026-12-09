// Íconos pixel art de lo que tiene en la cabeza un animal (recuerdos, peligro, lo que ve y oye).
// Mismo estilo que los animales y el ambiente: sin contorno negro, cada forma con su luz arriba y su sombra abajo.
// 9x9 píxeles; se dibujan escalados sin suavizar.
const PAL = {
  // rojo de peligro
  r: '#e0503f', R: '#a8322b', q: '#ff8a6a', w: '#fff3e0',
  // carne y hueso
  m: '#c9583a', M: '#8f3424', n: '#ec8a5e', b: '#f1ead8', B: '#c9bba0',
  // bayas y hojas
  e: '#c8325a', E: '#86203f', h: '#ff9ab0', l: '#86cc5c', L: '#4d8f37', g: '#b6e486',
  // trigo
  y: '#efc95a', Y: '#c0912f', z: '#fbe7a2',
  // miel
  o: '#f0a830', O: '#b8701c', a: '#ffd77a',
  // agua
  f: '#9fd2ee', F: '#5f9cc6', j: '#e6f6ff', D: '#24384a',
  u: '#5fb4f0', U: '#2f74c0', c: '#c8ecff',
  // flor
  p: '#f6a6c8', P: '#d0679a', k: '#f2c94c',
  // ojo y oído
  s: '#eef3e4', S: '#b9c6ae', i: '#3a5a46', I: '#2a3f33', v: '#e7b35a', V: '#b7852f', x: '#fff2c8',
  // olfato: hocico y el olor que llega
  t: '#d8bdf6', T: '#a585d8', K: '#c49466', J: '#8e6440', Q: '#3e2a22',
};
const ICONS = {
  danger: [          // "!" en una gota de alerta roja
    '...rqr...', '..rqqrr..', '..rqwrr..', '.rrqwrrR.', '.rrrwrrR.', 'rrrrrrrRR', 'rrrrwrrRR', '.RrrrrRR.', '..RRRRR..'],
  watch: [           // un ojo bien abierto
    '.........', '...sss...', '.sSsssSs.', 'sSsiiIsSs', 'ssiixiIss', 'sSsiIIsSs', '.sSsssSs.', '...sss...', '.........'],
  alarm: [           // la campana de una alarma que oyó
    '....V....', '...vxv...', '..vxvvv..', '..vxvvV..', '..vxvvV..', '.vvvvvVV.', 'VVVVVVVVV', '....V....', '.........'],
  meat: [            // una presa: pata con su hueso
    '....nnm..', '...nnmmm.', '..nmmmmmM', '..nmmmmMM', '..mmmmMMM', '...bMMMM.', '..bBb.M..', '.bBb.....', '.BB......'],
  berry: [           // bayas con su hojita
    '.....lL..', '....lLL..', '...hL....', '.heehe...', '.eehEeh..', '.eEeeeE..', '.EEeEeE..', '..EE.EE..', '.........'],
  grass: [           // un buen pasto
    '.........', '....g....', '.g..l..g.', '.l.gl.gl.', '.lLlLglL.', 'glLlLlLl.', 'lLlLlLlLl', 'LLLLLLLLL', '.........'],
  wheat: [           // el campo sembrado
    '...z.z...', '..zyzy...', '..yzyYz..', '...yYzY..', '..zyYy...', '...yY....', '....Y....', '...YY....', '..Y.Y....'],
  honey: [           // una gota de miel
    '....a....', '....a....', '...aoo...', '..aoooo..', '.aoooooO.', '.aooooOO.', '.ooooOOO.', '..oOOOO..', '...OOO...'],
  flower: [          // una flor de néctar
    '...pp....', '..pPpp...', 'pp.pP.pp.', 'pPpkkpPp.', '.ppkkpp..', 'pPp.ppPp.', '.pp.l.pp.', '....lL...', '...LL....'],
  leaf: [            // hojas y brotes
    '.....ggl.', '....glll.', '...gllLl.', '..glllLL.', '..lllLL..', '.llLLL...', '..LL.....', '.L.......', 'L........'],
  bug: [             // un bicho cazado
    '...S.S...', '....S....', '..vvvvv..', '.SvxvVVS.', '..vvVvV..', '.SvVvVVS.', '..vVVVV..', '...VVV...', '.........'],
  fish: [           // un pez (pescó acá)
    '.........', '.........', '...jjj...', '.jffjjf.f', 'jfDffffFF', 'ffffffFFF', '.fFFFFF.F', '...FFF...', '.........'],
  water: [           // una gota de agua
    '....u....', '....u....', '...cuu...', '..cuuuu..', '.cuuuuuU.', '.cuuuuUU.', '.uuuuUUU.', '..uUUUU..', '...UUU...'],
  see: [             // ojo chico (lo que ve)
    '.........', '.........', '..sssss..', '.sSiiISs.', 'ssiixIIss', '.sSiIISs.', '..sssss..', '.........', '.........'],
  nose: [            // un hocico olfateando y el olor que le llega
    't..t.....', '.T..t....', 't..T.....', '....KKK..', '...KKKKQQ', '..KKKKKQQ', '.KKKJJJJ.', 'KKJJJ....', 'KJJ......'],
  hear: [            // una oreja (lo que oye)
    '...SSS...', '..SsssS..', '.Ss..ssS.', '.Ss.S.sS.', '.Ss.Ss.S.', '..S..sS..', '.....Ss..', '...SsS...', '...SS....'],
};

const canvases = new Map();
export function mindIcon(name) {
  if (canvases.has(name)) return canvases.get(name);
  const rows = ICONS[name] ?? ICONS.danger;
  const c = document.createElement('canvas'); c.width = 9; c.height = 9;
  const x = c.getContext('2d');
  rows.forEach((r, y) => { for (let i = 0; i < 9; i++) if (r[i] !== '.') { x.fillStyle = PAL[r[i]]; x.fillRect(i, y, 1, 1); } });
  canvases.set(name, c);
  return c;
}
export const MIND_ICONS = Object.keys(ICONS);
