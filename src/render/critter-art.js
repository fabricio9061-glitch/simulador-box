// Sprites del mapa de pato, rana, búho, águila y golondrina, con el mismo detalle y la misma paleta sombreada que sus
// iconos (y que vacas, lobos y demás animales). Se dibujan al mismo tamaño de píxel que los animales.
export { PAL as HDPAL, CRAB2, TURTLE2, MONKEY2, JAGUAR2, SHARK2, FISH2, CAIMAN2 } from '../ui/icons-hd.js?v=701';

export const DUCK2 = {
  swim: [
    '............GGG...',
    '...........GgggG..',
    '...........GghkGY.',
    '...........GgggGYY',
    '............www...',
    't..........cCCc...',
    'tt.sssqsssscCCCc..',
    'tsSssbbbsssCCCc...',
    '.tSSssssSSsssc....',
    '..SSSSSSSSSSS.....',
  ],
  rest: [
    '..........GGG..',
    't........GghkG.',
    'tt.ssssssGgggGs',
    'tsSssbbbssCCCc.',
    '.tSSssssSSsCc..',
    '..SSSSSSSSSS...',
  ],
  dabble: ['t.......', 'tt......', 'sSs.....', '.Ssbbs..', '..SsssC.', '...SSCcc', '....SCc.'],
  up: [
    '......sS..........',
    '......ssS.........',
    '.......sbS....GG..',
    'ttSssssssssscGGkYY',
    '.tSSssssCCCw......',
  ],
  down: [
    '..............GG..',
    'ttSssssssssscGGkYY',
    '.tSSssSsCCCw......',
    '.......ssS........',
    '.......sbS........',
    '........S.........',
  ],
};
DUCK2.walk = [...DUCK2.swim.slice(0, 9), '..SSSSSSSSSSS.....', '....o....o........'];
export const DUCK2_ROW = { up: 3, down: 1 };
// La pata: parda y moteada, con el espejo azul del ala.
const FEM = { G: 'M', g: 'B', h: 'T', w: 'B', c: 'B', C: 'T', S: 'B', t: 'M', Y: 'o', q: 'v' };
export const female2 = rows => rows.map((r, y) => [...r].map((ch, x) => ch === 's' ? ((x * 3 + y * 5) % 4 === 0 ? 'M' : 'T') : FEM[ch] ?? ch).join(''));

export const FROG2 = {
  sit: [
    '........yy...',
    '.......ykky..',
    '...ffffffffff',
    '..ffllfffffff',
    '.fFfffffffnnn',
    'FFFffffffnnn.',
    'FFfFFf.ffnn..',
    '.FF.FFF.FF...',
  ],
  hop: [
    '..........yy..',
    '.........ykky.',
    '....ffffffffff',
    'FFfflfffffnnn.',
    '.FF......nn...',
    'F.............',
  ],
};

export const OWL2 = {
  perch: [
    'd.........d',
    'dmmmmmmmmmd',
    'mMwwwYwwwMm',
    'mwykwYwkywm',
    'mMwwwYwwwMm',
    'mmeeEeEeemm',
    'meEeeEeeEem',
    'mmeEeeeEemm',
    'MmeeEeEeemM',
    '.MmmeEemmM.',
    '..MMmmmMM..',
    '...Y...Y...',
  ],
  up: [
    'Mm.............mM',
    '.Mmm...ddd...mmM.',
    '..MmmmmwkwmmmmM..',
    '....mmmeEemmm....',
    '......mmmmm......',
  ],
  down: [
    '......ddd......',
    '....mmwkwmm....',
    '..mmmmeEemmmm..',
    '.Mmm..mmm..mmM.',
    'Mm...........mM',
  ],
};
OWL2.blink = OWL2.perch.map((r, i) => i === 3 ? 'mwMMwYwMMwm' : r);
export const OWL2_EYES = [[3, 3], [7, 3]];                           // dónde brillan los ojos de noche (en el dibujo)

export const EAGLE2 = {
  perch: [
    '...iwwww...',
    '..iwwwkwYY.',
    '..iwwwwwYYy',
    '..iiwwww..Y',
    '.mmmiiwmm..',
    'mmMmmmmmmm.',
    'mMmmMmmmMm.',
    'mmmMmmmmmm.',
    '.mmmmmMmm..',
    '..mmmmmm...',
    '..iwwwYY...',
    '...www.Y...',
  ],
  soar: [
    'M.M.M...............M.M.M',
    '.MMMmm.............mmMMM.',
    '...MMmmmm..www..mmmmMM...',
    '.....MMmmmmwwkYmmmmMM....',
    '........mmmmmmmmm........',
    '..........mMmMm..........',
    '..........iwwwi..........',
    '...........www...........',
  ],
  flap: [
    '.......iww.......',
    '...mmmmwwkYmmm...',
    '.mmMMmmmmmmmMMmm.',
    'MM...mmMmMmm...MM',
    '.......iwi.......',
  ],
};

export const SWALLOW2 = {
  up: [
    'z.............z',
    'zZ...........Zz',
    '.zZZ...z...ZZz.',
    '..zzZZzkzZZzz..',
    '....zzrrrzz....',
    '......qqq......',
    '......zzz......',
    '.....z...z.....',
  ],
  down: [
    '.......z.......',
    '....zzzkzzz....',
    '..zZZzrrrzZZz..',
    '.zZZz.qqq.zZZz.',
    'zz....zzz....zz',
    '.....z...z.....',
  ],
  perch: ['.....zzz..', 'zz..zzzkzY', '.zzzzzrrr.', '..zzqqqq..', '....k.k...'],
};

// Buitre: casi negro, con la cabeza pelada rosada y el collar blanco; planeando, las alas anchas con las puntas abiertas.
export const VULTURE2 = {
  perch: [
    '........QQ..',
    '.......QkQi.',
    '.......QQQii',
    '......PPPP..',
    '....JPPPPJ..',
    '..JJKJJJJKK.',
    '.JKKJjJJKKJ.',
    'JKKjJJjJKKJ.',
    'JKJJjJJJKJ..',
    '.KKJJJJKKK..',
    '..KKKKKKK...',
    '..KK..Q.Q...',
  ],
  eat: [
    '............',
    '....JJJJ....',
    '..JKKJJJJJ..',
    '.JKKjJJjJJP.',
    'JKKJJjJJJPPQ',
    'JKJJJJJJKJQQk',
    '.KKKJJJKKK.Qi',
    '..KK..Q.Q...',
  ],
  soar: [
    'K.K.K.................K.K.K',
    '.KKKKJ......QQ......JKKKK.',
    '...KKKJJJ..PQkQ..JJJKKK...',
    '.....KKJJJJPPPPJJJJKK.....',
    '........KKJJJJJJJKK.......',
    '...........KJJJK..........',
    '...........KKKKK..........',
  ],
};

// Oso hormiguero, murciélago, patito, pichón y nido de golondrina, y el tiburón bajo el agua: redibujados con la paleta
// sombreada y al mismo tamaño de píxel que la vaca y los aldeanos (antes eran dibujos chicos y planos, agrandados).
export const ANTEATER2 = {"w0": ["...J.J.J............................", "..JJJJJJJ....sssssssss..............", ".JJJJMJJJJ..ssPKKssssss..JS.........", ".JJMJJJJJJsssssPKKKsssssssssss......", ".DDDDDDMDSSSSSSSPPKKKSSSSsssKssssSSS", "DDMDDDDDSSSSSSSSSPPKKKKSSssssSSSSSJK", "JDDDMDDDSSSSSSSSSSPPKKKKKSSSSS......", ".MMMMMMMMSSSSSSSSSSPPKKKKK..........", ".JMMMMMMMMJJJJJJJJJJJPKKK...........", "...JMMMMM.JJDJJJJJJJJJPPKsss........", ".....J.J....JJJ.....KKK..KKK........", "............JJJ.....SSS..sss........", "............KKK.....KKK..KKP........", "...................................."], "w1": ["...J.J.J............................", "..JJJJJJJ....sssssssss..............", ".JJJJMJJJJ..ssPKKssssss..JS.........", ".JJMJJJJJJsssssPKKKsssssssssss......", ".DDDDDDMDSSSSSSSPPKKKSSSSsssKssssSSS", "DDMDDDDDSSSSSSSSSPPKKKKSSssssSSSSSJK", "JDDDMDDDSSSSSSSSSSPPKKKKKSSSSS......", ".MMMMMMMMSSSSSSSSSSPPKKKKK..........", ".JMMMMMMMMJJJJJJJJJJJPKKK...........", "...JMMMMM.JJJJDJJJJJJJPsss..........", ".....J.J..DDD.JJJ.....KKKK..........", "..........DDD.JJJ.....Ssss..........", "..........KKK.KKK.....KKKP..........", "...................................."], "d0": ["...J.J.J............................", "..JJJJJJJ....sssssssss..............", ".JJJJMJJJJ..ssPKKssssss.............", ".JJMJJJJJJsssssPKKKssssssJS.........", ".DDDDDDMDSSSSSSSPPKKKSSSSsssss......", "DDMDDDDDSSSSSSSSSPPKKKKSSsssKs......", "JDDDMDDDSSSSSSSSSSPPKKKKKssssSsss...", ".MMMMMMMMSSSSSSSSSSPPKKKKSSSSSSSSSSS", ".JMMMMMMMMJJJJJJJJJJJPKKK..S.....SJK", "...JMMMMM.JJDJJJJJJJJJPPKsss........", ".....J.J....JJJ.....KKK..KKK........", "............JJJ.....SSS..sss........", "............KKK.....KKK..KKP........", "...................................."], "d1": ["...J.J.J............................", "..JJJJJJJ....sssssssss..............", ".JJJJMJJJJ..ssPKKssssss.............", ".JJMJJJJJJsssssPKKKssssssJS.........", ".DDDDDDMDSSSSSSSPPKKKSSSSsssss......", "DDMDDDDDSSSSSSSSSPPKKKKSSsssKs......", "JDDDMDDDSSSSSSSSSSPPKKKKKssssSsss...", ".MMMMMMMMSSSSSSSSSSPPKKKKSSSSSSSSSSS", ".JMMMMMMMMJJJJJJJJJJJPKKK..S.....SJK", "...JMMMMM.JJJJDJJJJJJJPsss..........", ".....J.J..DDD.JJJ.....KKKK..........", "..........DDD.JJJ.....Ssss..........", "..........KKK.KKK.....KKKP..........", "...................................."], "sleep": [".......MJJJM.....", "....MJJJJJJJJJ...", "...sDDDDDDMDDDM..", "..sDDDMDDDDDDDDD.", ".SSSDDDDDDDDDMDS.", ".SPKKDDDDDDDDDSS.", "KsssSPSDDDDDSSS..", "...JJJJJJJJJJJ...", "...JJJJJJJJJJJ..."]};
export const BAT2 = {"up": ["t.................t", "tt...............tt", "tAt.....d.d.....tAt", "tAAt...dMMMd...tAAt", ".tAAt..MrMrM..tAAt.", ".tAAAttMMMMMttAAAt.", "..tAt.tdMMMdt.tAt..", "...t....ddd....t..."], "down": ["........d.d........", ".......dMMMd.......", "..ttt..MrMrM..ttt..", ".tAAAttMMMMMttAAAt.", "tAAAAAAtdMdtAAAAAAt", "tAt.tAt..d..tAt.tAt", "t....t.......t....t"]};
export const DUCKLING2 = {"swim": [".......HH..", "......yyky.", "Y.....yyyoo", "YyHHHHHyy..", ".yyYYyyyy..", ".yyyyyyyy..", "..YYYYYY...", "..........."], "rest": [".......HH..", "......yyYy.", "Y.....yyyoo", "YyHHHHHyy..", ".yyYYyyyy..", ".yyyyyyyy..", "..YYYYYY...", "..........."], "dabble": ["Y......", ".YHHH..", ".yyyyy.", ".yyyyy.", "..YYy..", "....Yo."], "walk": [".......HH..", "......yyky.", "Y.....yyyoo", "YyHHHHHyy..", ".yyYYyyyy..", ".yyyyyyyy..", "..YYYYYY...", "...........", "...o..o...."]};
export const SWCHICK2 = {"a": ["..q...H", ".q.Z.H.", ".ZZZkrr", "zzzzzHz", ".zzzzzH"], "b": ["..q....", ".q.Z...", ".ZZZkHy", "zzzzzzz", ".zzzzz."]};
export const SWNEST2 = ["TTTBTTTTTvTTTTTBTTTT", "mBBBBBBBBBBBBBBBBBBm", "BmTDBTmmTmmTDmTmBTmm", ".mBmmmBmmDBmmmBmmmD.", "..mDBmDmBDmmDmmDBmD.", "...MDMMDMMDMMDMMD...", ".....MDMMDMMDMM.....", ".......MDMMDM.......", ".........MD........."];
export const SHARK_BODY2 = ["zzz.......................................................", "zzzz......................................................", ".zzzz.....................................................", "..zzzz.................zzzzzzzzzzzzzzz....................", "...zzzz.......zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz...........", "....ZZZZzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz......", ".....ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZkkZZZZ....", ".....ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZzZzZzZZZZZZZZZ..", ".....ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZzZzZzZZZaaaaa...", "....zzz..aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa......", "...zzz........zzzaaaaaaazzzzzaaaaaaaaaaaaaaaaaa...........", "..zzz........zzz.......aazzzzzaaaaaaaa....................", ".zzz........zzz...........zzzzz...........................", "zzz........................zzzzz..........................", ".........................................................."];
export const SHARK_FIN2 = ["A............", ".A...........", ".aa..........", "..ta.........", "..taa........", "...taa.......", "...tAaa......", "....tAaa.....", "....tAAaa....", ".....tAAaa...", ".....tAAAAaa.", ".....tAAAAaa.", "AAAAAAAAAAAAA"];
