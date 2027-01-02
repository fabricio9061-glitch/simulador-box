// El cuerpo por dentro de los seres: una sola forma para todos los animales chicos e insectos, una para las mentes y una para el andar.
//
// Cada paso del mundo le pregunta cientos de cosas a cada ser (¿se fue?, ¿lo lleva la ola?, ¿está naciendo?). El navegador contesta casi al instante si todos
// los que pasan por ese lugar del código tienen los mismos campos en el mismo orden. Con cientos de formas distintas, cada pregunta tardaba unas 50 veces más, y
// eso era lo que más frenaba el x10 (v571). Acá todos nacen iguales: los campos que usan muchos van en el cuerpo, vacíos (undefined, que para el juego es lo
// mismo que no tenerlos), y los de pocas especies (RARE) van aparte, en _x, sin que el resto del código lo note: c.tint se lee y se escribe como siempre.
//
// Reglas: toda criatura se crea con being({ k, x, y... }). Para copiarla, plain(c) y no { ...c } (los de RARE no saldrían). Nada de delete en una criatura, una
// mente o un andar: ponele undefined. Un campo que no esté en ninguna lista anda igual, pero hace más lento a todo: `node herramientas/formas.mjs` dice cuáles
// faltan. En una clase no entran más de unos 250: pasado eso V8 la guarda como una tabla.
let copies = null;
// Mientras se escribe una partida, de cada criatura sale siempre la misma copia: sin eso, una pareja que se apunta de ida y vuelta no se acababa nunca.
export function whileSaving(fn) { copies = new Map(); try { return fn(); } finally { copies = null; } }
class Being {
  k; x; y; z; s; t; e; face; ph; sex; gone; away; aloft; washed; out; mad; nb; lab; egg; em; tend; via; round; wallFree; wallN; wallAsk; sol; climb; cp;
  deep; stroke; carry; mom; young; nest; ire; wrath; spo; dk; pose; sk; flock; inside; pooled; luck; whisp; ease; sway; mv; lean; c; hide; peep; own;
  fam; vh; vf; ve; vw; age; agemax; mi; ti; born; mem; hx; hy; oz; oy; ox; taste; _mt; _lx; _ly; _lz; tx; ty; sz; f; dies; want; planAt; hitBy; g; why;
  L; learn; home; sv; plan; at; ate; stuck; wet; scareAt; rx; off; scareK; fx; fy; _ox; _oy; _oz; _tilt; look; ry; rz; ateAt; mt; sw; n; d; mm; gut; fs;
  fc; gotAt; dl; molts; moltAt; gravid; rest; sp; to; laid; smelt; fAt; jp; jdx; jdy; eggAt; par; uid; prey; got; alg; weed; heat; sore; arm; tint; cl;
  tol; chill; lit; dim; perch; seekAt; frzAt; eaten; eatenBy; lone; caught; rainAt; bank; cal; hab; tz; nextLay; leaf; mate; fedAt; drift; ways; seed; pal; p;
  v; hz; dur; nib; rel; up; next; strayAt; hesAt; on; airAt; then; land; first; vb; foe; wx; wy; kid; set; ws; wsAt; dom; hitAt; bredYear; hop; nada;
  _foot; site; stone; spawned; sown; fish; z0; _now; tight; sx; sy; survAt; broods; go; scent; bx; layAt; foeAt; wt; sid; fr; warm; safe; dive; brood;
  coil; vs; wk; tired; cold; nid; slide; squawk; goal; coc; trip; calm; hv; extra; froze; wayTo; nabAt; shore; web; hatch; ufo; nap; cam; panic;
  _blink; wooing; zv; zimm; zbit; tox; drying; toll;
  toJSON() { let p = copies?.get(this); if (!p) { p = plain(this); copies?.set(this, p); } return p; }   // si queda adentro de algo que se guarda
  constructor() { for (const f of HIDDEN) Object.defineProperty(this, f, { value: undefined, writable: true, configurable: true, enumerable: false }); }
}
const HIDDEN = ['_H', '_x', 'vt', 'roePar', '_par'];                      // los que no salen al recorrerla (tampoco se guardan solos)
const RARE = (
  'leoAt postAt hush favor ringId ringAt healAt prankAt giftAt who lostBy cd ford hoard spied coat hug drey mode wait down pitch faked fake handy robbed act fast lp miss woo bredAt yellAt peek loot skip ' +
  'lullU kr what dead fresh afloat meat cause bid soul t0 ce flood dmg seal ruin tr rise nests bent beat slip slips shun _wade roeIn roeAt cond zt adopted alone wings wing loomed bed scares ' +
  '_fish _kid _kidAt _pup _pupAt _ridge _sp _stiff _sunk a againAt air alt askT astray ateN away1 back bare bareAt baskDay beatAt beaten big bitAt ' +
  'blocked boatNo boo bq bred bride bs bt bug bury bush buzz by called calmAt calved cant carc cave cf charm chase chose clawAt claws climbSide close ' +
  'clutch cn combed cool court courtAt courts crack creep crossAt cryAt ct cue cw cx cy cz dad danced dawdle day decoyAt decoys den di dig dir dispA ' +
  'dispDry dispFrom dispFull dispTry dispU dkBad dn dozing dp dragged drill dry dry1 dryAt dt due duelAt duels dug dugX dugY dust eggs end ex ey eyes far ' +
  'fat fearAt feast fed fedKid feedAt ferry fight fightAt flee floor foiled folk forage found frGo fright from fromL frozen fruit fruitName full gd gift ' +
  'kith grip groom groomAt ground grub guard gulp gz halt haul hd heard heards hill hills hm homx homy hootAt host huff hunt hurry ice idle inNest ink inked ' +
  'inland jet keep kgDay kgYest kidMeal kids kidsHungry kill kills knock knows ku kx ky labor lag laidAt laidY lair lakeAt last lastNest lavaRun lavaWay ' +
  'lay layWhy lead leadAt leanAt leave left legs lick lie life likes litter load lost lostAt lostWay lp lured lx ly markAt mate2 mateY mated meal mealSz ' +
  'meat0 menace met miss mob mobAt mobN mobX mobY mobbing mobs moho mouth moved mud near nestL nestYear netAt no noAt noDen noFly noGlobo noT noWay ' +
  'nose notes ns nut nutBy nutSeen nx ny offAt on0 open orcaAt out2 pad pals passed path pel pellet peril picked pid pile planDone play plug pod pooAt ' +
  'rub poolAt post preg pregBy preyE ptx pty puff px pz quarry quiet raid rd restUntil ri ripe rk roam role saidFeed sand sawWave sc scare scram settled2 ' +
  'shifts shut shy side since blood foeHit _at cozy cozyAt ins sing sipped sire sireMi sireSnap sit skip slack slim slow smellFear snap snfAt sniff  soak sparAt spin spots spout spun srch ' +
  'st stingT stung suitAt suitors sun swim swimSaid t2 tag toBear toKill toMeal toPad toSong toWave toWet told tone tone0 toneAt tool top tree trek ' +
  'trick trickAt tries tripAt tripTo trips trk troop under until up2 upAt used usedAt usedU ut ux uy visits voice vx vy wantAt wantDp wary was waveAt ' +
  'limb feat con moms easyK easyU dirx dirz hold grudge flameAt flameNext flops roarAt aim mark irked pain goal ' +
  'waters when spots rate looks follow pellets sib rich sat begs callAt outAt ateNo sangAt metAt waitAt dull lure lostEggs layNo nestAt2 toSee itch roved newAt wasTroop roam sun owl sting stayE stayTo yields rivE  twig twigs calls exE shunE shunAt shooE sitAt ' +
  'shoreAt viaAt viaX viaY waves way wed wetAt wins with won wooAt wooed wpAt wpT wpx wpy wrap x0 y0 zig z ' +
  // sumados el 2 ene 2027 (v932)
  'by0 out1 cc askAt  force bolt _leg prone noGo tail _night _bark nestBy inMouth wetOnce late mx my chaseAt quit toNest dkNo mended tip flipAt flipBy rights calledAt redo wasCave waited dadU digging wash  core net cross bz stain cut cutAt').trim().split(' ');
const aside = (proto, names) => { for (const f of names) Object.defineProperty(proto, f, { get() { return this._x?.[f]; }, set(v) { if (this._x) this._x[f] = v; else if (v !== undefined) this._x = { [f]: v }; }, configurable: true }); };
aside(Being.prototype, RARE);
Object.defineProperty(Being.prototype, 'gen', { get() { return this.fam?.[2]; }, set() {}, configurable: true });   // la generación sale de su familia (critter-mind.js)

// La mente (Brain) y el andar (Mover) de los animales grandes y la gente.
class Brain {
  feat; job; nextThink; asleep; label; why; emo; ti; mem; smelt; planAt; plan; inDen; den; burrow; inside; taste; curio; resting; hold; aware; alarm; call;
  rutFoe; retreat; hibernating; litter; inTavern; protect; ire; stand; duel; playWith; chatWith; lodge; brawl; swing; air; home; eth; fed; lean; iced;
  cal; hab; ins; soak; comfyAt; hes; hesAt; cooldown; whiff; fledAt; curioAt; planDone; drift; ways; water; loafAt; callAt; alarmAt; heat; warren; dom; unheard; scent; known;
  seenBy; seenX; seenY; notHere; nb; lead; rallyAt; called; yieldFrom; learn; ws; wsAt; hoardLearn; nestFull; wasIn; kit; holeK; holeWhy; looked; astray; mv; folk; markAt;
  marks; root; rootAt; playAt; packHunt; carry; packed; fight; kill; lostKill; moveOut; alertUntil; alertAt; playUntil; pickAt; pickHungry; pickWant;
  pickEat; pickMuch; hum; life; place; task; moment; leave; shoutAt; rutUntil; settled; buried; perched; warm; fresh; raidLookAt; raidLook; raidSay; evacSay; armsNo; shyRaid; packedAt;
  waitWhy; noFruit; noBug; hoardWhy; wallowAt; chatUntil; reel; noSun; likes; moveWhy; give; beatenUntil; hungryWinter; roveAt; full; lure; rutWonAt;
  rutWins; digest; quit; convAt; denPlan; osera; denYear; heatX; sw; wetAt; antAt; heardOut; hole; passed; howlAt; howled; spotted; gaveUp; denSkip;
  caveNo; settled2; evicted; clutch; nest; recessAt; recess; mudUntil; raidAt; trade; host; tie; tieHost; attend; caves; lastCave; turnedDown; rejected; digNest;
  left; survAt; flinch; struck; ranFrom; tradeAt; mad; ease; bless; luck; sway; whisp; loss; doubt; fur; dare; grief; mate; over; wt; watch; risen;
  shook; wokeAt; near; lookTo; reborn; washed; whims; peri; ufo; tried; noBush;
  zv; zimm; zbit; sawZ; sawM; tox; stain;
  expel; repel; noCarc; gored; toLay; fruitless; bother; ice; noWay; confused; notes; star; sawStar; sawRaces; works; owed; lastSong; sungAt; swat;
  constructor() { Object.defineProperty(this, '_x', { value: undefined, writable: true, configurable: true, enumerable: false }); }
}
// Y los de la mente que tienen pocos, o que solo usa la gente.
const ODD = (
  'dryNo borne foeHit pickFungi stockAt stockGo hornAt halfDug scare metAt tends strike dead saw hornTo met sill bury told lifts down downNext mend ' +
  'visitAt woodAt felled yielded march exit moved spared visit freed captive babe let wetHit speared bigfoot farewell quarry rites loaded flesh crest ' +
  'marooned elder collar lapPal lapBy saver silkOff loosed shunAt tendedAt walk luckBusy stashAt teacher noTrough taught guest faith silk sailFear horror ' +
  'shopEye envoy uni idea follows loaves gear morph luckSaid turn tip canoe succor omen').trim().split(' ');
aside(Brain.prototype, ODD);
class Mover {
  ford; ashore; path; run; lx; ly; vx; vy; from; hd; tile; sol; stroke; swim; sneak; freeTill; dropped; aloft; washed; fire; out; gates;
  on; clung; drag; offWay; offAt; back; blocked; haul; swimSaid; shore;
}
// La salud y las ganas de los animales grandes y la gente. (Las de las criaturas chicas miran adentro de ellas: critter-mind.js.)
class Health { hp; max; cause; seenHp; venom; venomBy; }
class Needs { hunger; energy; thirst; sleep; cond; social; clean; fun; fat; wind; puff; warm; }
const fill = (c, o) => { for (const f in o) c[f] = o[f]; return c; };
export const being = o => (o instanceof Being ? o : fill(new Being(), o));
export const isBeing = c => c instanceof Being;
// Una copia suelta, con todo lo que tiene.
const bagged = c => (c instanceof Being || c instanceof Brain) && c._x !== undefined;
export const plain = c => (bagged(c) ? { ...c, ...c._x } : { ...c });
// Lo mismo, sin los campos vacíos: para guardar (si no, el guardado tardaba el doble).
export function filled(c) {
  const o = {};
  for (const f in c) { const v = c[f]; if (v !== undefined) o[f] = v; }
  if (bagged(c)) for (const f in c._x) { const v = c._x[f]; if (v !== undefined) o[f] = v; }
  return o;
}
export const newBrain = o => (o instanceof Brain ? o : fill(new Brain(), o));
export const newHealth = o => (o instanceof Health ? o : fill(new Health(), o));
export const newNeeds = o => (o instanceof Needs ? o : fill(new Needs(), o));
export const newMover = o => (o instanceof Mover ? o : fill(new Mover(), o));
// ¿c apunta a o en alguno de sus campos (su cría, su rival, su presa)? La pareja y el padre no cuentan. Los campos van escritos uno por uno porque así se leen
// de una pasada: recorrerlos con for...in costaba unas veinte veces más. Si agregás un campo a Being que pueda guardar a otro ser, sumalo acá.
const own = (c, o) => {
  return c.z === o || c.s === o || c.t === o || c.e === o || c.face === o || c.ph === o || c.sex === o || c.gone === o || c.away === o || c.aloft === o
    || c.washed === o || c.out === o || c.mad === o || c.nb === o || c.lab === o || c.egg === o || c.em === o || c.tend === o || c.via === o
    || c.round === o || c.wallFree === o || c.wallN === o || c.wallAsk === o || c.sol === o || c.climb === o || c.cp === o || c.deep === o
    || c.stroke === o || c.carry === o || c.mom === o || c.young === o || c.nest === o || c.ire === o || c.wrath === o || c.spo === o || c.dk === o
    || c.pose === o || c.sk === o || c.flock === o || c.inside === o || c.pooled === o || c.luck === o || c.whisp === o || c.ease === o || c.sway === o
    || c.mv === o || c.lean === o || c.c === o || c.hide === o || c.peep === o || c.own === o || c.fam === o || c.vh === o || c.vf === o || c.ve === o
    || c.vw === o || c.age === o || c.agemax === o || c.mi === o || c.ti === o || c.born === o || c.mem === o || c.hx === o || c.hy === o || c.oz === o
    || c.oy === o || c.ox === o || c.taste === o || c._mt === o || c._lx === o || c._ly === o || c._lz === o || c.tx === o || c.ty === o || c.sz === o
    || c.f === o || c.dies === o || c.want === o || c.planAt === o || c.hitBy === o || c.g === o || c.why === o || c.L === o || c.learn === o
    || c.home === o || c.sv === o || c.plan === o || c.at === o || c.ate === o || c.stuck === o || c.wet === o || c.scareAt === o || c.rx === o
    || c.off === o || c.scareK === o || c.fx === o || c.fy === o || c._ox === o || c._oy === o || c._oz === o || c._tilt === o || c.look === o
    || c.ry === o || c.rz === o || c.ateAt === o || c.mt === o || c.sw === o || c.n === o || c.d === o || c.mm === o || c.gut === o || c.fs === o
    || c.fc === o || c.gotAt === o || c.dl === o || c.molts === o || c.moltAt === o || c.gravid === o || c.rest === o || c.sp === o || c.to === o
    || c.laid === o || c.smelt === o || c.fAt === o || c.jp === o || c.jdx === o || c.jdy === o || c.eggAt === o || c.par === o || c.uid === o
    || c.prey === o || c.got === o || c.alg === o || c.weed === o || c.heat === o || c.sore === o || c.arm === o || c.tint === o || c.cl === o
    || c.tol === o || c.chill === o || c.lit === o || c.dim === o || c.perch === o || c.seekAt === o || c.frzAt === o || c.eaten === o || c.eatenBy === o
    || c.lone === o || c.caught === o || c.rainAt === o || c.bank === o || c.cal === o || c.hab === o || c.tz === o || c.nextLay === o || c.leaf === o
    || c.fedAt === o || c.drift === o || c.ways === o || c.seed === o || c.pal === o || c.p === o || c.v === o || c.hz === o || c.dur === o || c.nib === o || c.rel === o
    || c.up === o || c.next === o || c.strayAt === o || c.hesAt === o || c.on === o || c.airAt === o || c.then === o || c.land === o || c.first === o
    || c.vb === o || c.foe === o || c.wx === o || c.wy === o || c.kid === o || c.set === o || c.ws === o || c.wsAt === o || c.dom === o || c.hitAt === o
    || c.bredYear === o || c.hop === o || c.nada === o || c._foot === o || c.site === o || c.stone === o || c.spawned === o || c.sown === o || c.fish === o
    || c.z0 === o || c._now === o || c.tight === o || c.sx === o || c.sy === o || c.survAt === o || c.broods === o || c.go === o || c.scent === o
    || c.bx === o || c.layAt === o || c.foeAt === o || c.wt === o || c.sid === o || c.fr === o || c.warm === o || c.safe === o || c.dive === o
    || c.brood === o || c.coil === o  || c.tired === o || c.cold === o || c.nid === o || c.slide === o || c.squawk === o
    || c.goal === o || c.coc === o || c.trip === o || c.calm === o || c.hv === o || c.extra === o || c.froze === o || c.wayTo === o || c.nabAt === o
    || c.shore === o || c.web === o || c.hatch === o || c.ufo === o || c.nap === o || c.cam === o || c.panic === o || c._blink === o || c.wooing === o
    || c.zv === o || c.zimm === o || c.zbit === o || c.tox === o || c.drying === o;
};
export function refersTo(c, o) {
  if (own(c, o)) return true;
  if (c._x) for (const f in c._x) if (c._x[f] === o && f !== 'dad') return true;
  return false;
}

// La mosca y el mosquito: chicos, de alas blandas, vuelan parecido y los cazan los mismos.
export const gnat = b => b.k === 'fly' || b.k === 'mosquito';
