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
  tol; chill; lit; dim; perch; seekAt; frzAt; eaten; eatenBy; lone; caught; rainAt; bank; cal; hab; tz; nextLay; leaf; mate; fedAt; drift; seed; pal; p;
  v; hz; dur; nib; rel; up; next; strayAt; hesAt; on; airAt; then; land; first; vb; foe; wx; wy; kid; set; ws; wsAt; dom; hitAt; bredYear; hop; nada;
  _foot; site; stone; spawned; sown; fish; z0; _now; tight; sx; sy; survAt; broods; go; scent; bx; layAt; foeAt; wt; sid; fr; warm; safe; dive; brood;
  bz; by0; out1; dirx; dirz; nid; slide; squawk; goal; coc; trip; calm; hv; extra; froze; wayTo; nabAt; shore; web; hatch; moms; nap; easyK; easyU;
  _blink; con; zv; zimm;
  toJSON() { let p = copies?.get(this); if (!p) { p = plain(this); copies?.set(this, p); } return p; }   // si queda adentro de algo que se guarda
  constructor() { for (const f of HIDDEN) Object.defineProperty(this, f, { value: undefined, writable: true, configurable: true, enumerable: false }); }
}
const HIDDEN = ['_H', '_x', 'vt', 'roePar', '_par'];                      // los que no salen al recorrerla (tampoco se guardan solos)
const RARE = (
  'what dead fresh afloat meat cause bid soul t0 ce flood dmg seal ruin tr rise nests bent beat slip slips shun _wade roeIn roeAt cond zt adopted alone wings wing loomed bed scares cross ' +
  '_fish _kid _kidAt _pup _pupAt _ridge _sp _stiff _sunk a againAt air alt askT astray ateN away1 back bare bareAt baskDay beatAt beaten big bitAt ' +
  'blocked boatNo boo bq bred bride bs bt bug bury bush buzz by called calmAt calved cam cant carc cave cf charm chase chose clawAt claws climbSide close ' +
  'clutch cn cold combed cool court courtAt courts crack creep crossAt cryAt ct cue cw cx cy cz dad danced dawdle day decoyAt decoys den di dig dir dispA ' +
  'dispDry dispFrom dispFull dispTry dispU dkBad dn dozing dp dragged drill dry dry1 dryAt dt due duelAt duels dug dugX dugY dust eggs end ex ey eyes far ' +
  'fat fearAt feast fed fedKid feedAt ferry fight fightAt flee floor foiled folk forage found frGo fright from fromL frozen fruit fruitName full gd gift ' +
  'grip groom groomAt ground grub guard gulp gz halt haul hd heard heards hill hills hm homx homy hootAt host huff hunt hurry ice idle inNest ink inked ' +
  'inland jet keep kgDay kgYest kidMeal kids kidsHungry kill kills knock knows ku kx ky labor lag laidAt laidY lair lakeAt last lastNest lavaRun lavaWay ' +
  'lay layWhy lead leadAt leanAt leave left legs lick lie life likes litter load lost lostAt lostWay lp lured lx ly markAt mate2 mateY mated meal mealSz ' +
  'meat0 menace met miss mob mobAt mobN mobX mobY mobbing mobs moho mouth moved mud near nestL nestYear net netAt no noAt noDen noFly noGlobo noT noWay ' +
  'nose notes ns nut nutBy nutSeen nx ny offAt on0 open orcaAt out2 pad pals passed path pel pellet peril picked pid pile planDone play plug pod pooAt ' +
  'poolAt post preg pregBy preyE ptx pty puff px pz quarry quiet raid rd restUntil ri ripe rk roam role saidFeed sand sawWave sc scare scram settled2 ' +
  'shifts shut shy side since sing sipped sire sireMi sireSnap sit skip slack slim slow smellFear snap snfAt sniff soak sparAt spin spots spout spun srch ' +
  'st stingT stung suitAt suitors sun swim swimSaid t2 tag tired toBear toKill toMeal toPad toSong toWave toWet told tone tone0 toneAt tool top tree trek ' +
  'trick trickAt tries tripAt tripTo trips trk troop ufo under until up2 upAt used usedAt usedU ut ux uy visits voice vx vy wantAt wantDp wary was waveAt ' +
  'hold grudge flameAt flameNext roarAt aim mark irked pain goal ' +
  'waves way wed wetAt wins with won wooAt wooed wpAt wpT wpx wpy wrap x0 y0 zig z').trim().split(' ');
for (const f of RARE) Object.defineProperty(Being.prototype, f, { get() { return this._x?.[f]; }, set(v) { if (this._x) this._x[f] = v; else if (v !== undefined) this._x = { [f]: v }; }, configurable: true });
Object.defineProperty(Being.prototype, 'gen', { get() { return this.fam?.[2]; }, set() {}, configurable: true });   // la generación sale de su familia (critter-mind.js)

// La mente (Brain) y el andar (Mover) de los animales grandes y la gente.
class Brain {
  job; nextThink; asleep; label; why; emo; ti; mem; smelt; planAt; plan; inDen; den; burrow; inside; taste; curio; resting; hold; aware; alarm; call;
  rutFoe; retreat; hibernating; litter; inTavern; protect; ire; stand; duel; playWith; chatWith; lodge; brawl; swing; air; home; eth; fed; lean; iced;
  cal; hab; hes; hesAt; cooldown; whiff; fledAt; curioAt; planDone; drift; water; loafAt; callAt; alarmAt; heat; warren; dom; unheard; scent; known;
  seenBy; nb; lead; rallyAt; called; yieldFrom; learn; ws; wsAt; hoardLearn; nestFull; wasIn; kit; holeK; holeWhy; looked; astray; mv; folk; markAt;
  marks; root; rootAt; playAt; packHunt; carry; packed; fight; kill; lostKill; moveOut; alertUntil; alertAt; playUntil; pickAt; pickHungry; pickWant;
  pickEat; pickMuch; hum; life; place; task; moment; leave; shoutAt; rutUntil; settled; buried; perched; warm; fresh; raidLookAt; raidLook; packedAt;
  waitWhy; noFruit; noBug; hoardWhy; wallowAt; chatUntil; reel; noSun; likes; moveWhy; give; beatenUntil; hungryWinter; roveAt; full; lure; rutWonAt;
  rutWins; digest; quit; convAt; denPlan; osera; denYear; heatX; sw; wetAt; antAt; heardOut; hole; passed; howlAt; howled; spotted; gaveUp; denSkip;
  caveNo; settled2; evicted; clutch; nest; recessAt; recess; mudUntil; raidAt; trade; host; attend; caves; lastCave; turnedDown; rejected; digNest;
  left; survAt; flinch; struck; ranFrom; tradeAt; mad; ease; bless; luck; sway; whisp; loss; doubt; fur; dare; grief; mate; over; wt; watch; risen;
  reborn; washed; whims; peri; ufo;
  zv; zimm; sawZ;
  expel; repel; noCarc; gored; toLay; fruitless; bother; ice; noWay; confused; notes; star; sawStar;
}
class Mover {
  path; run; lx; ly; vx; vy; from; hd; tile; sol; stroke; swim; sneak; freeTill; dropped; aloft; washed; fire; out; gates;
  on; clung; drag; offWay; offAt;
}
const fill = (c, o) => { for (const f in o) c[f] = o[f]; return c; };
export const being = o => (o instanceof Being ? o : fill(new Being(), o));
export const isBeing = c => c instanceof Being;
// Una copia suelta, con todo lo que tiene.
export const plain = c => (c instanceof Being && c._x ? { ...c, ...c._x } : { ...c });
// Lo mismo, sin los campos vacíos: para guardar (si no, el guardado tardaba el doble).
export function filled(c) {
  const o = {};
  for (const f in c) { const v = c[f]; if (v !== undefined) o[f] = v; }
  if (c instanceof Being && c._x) for (const f in c._x) { const v = c._x[f]; if (v !== undefined) o[f] = v; }
  return o;
}
export const newBrain = o => (o instanceof Brain ? o : fill(new Brain(), o));
export const newMover = o => (o instanceof Mover ? o : fill(new Mover(), o));
