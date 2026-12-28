// guardar y abrir con alguien en el mar, y con el bote esperando en la costa
import {open} from './base.mjs';
const seed=+process.argv[2];const {pag,errs,close}=await open(seed,{w:900,h:600,locale:'es-AR'});
await pag.evaluate(async()=>{const {isleTile}=await import('./src/world/ice-isle.js');const g=__sb.grid,m=g.map,w=__sb.world;let L=[];for(let i=0;i<g.w*g.h;i++)if(isleTile(m,i)&&g.passable(i%g.w,(i/g.w)|0))L.push(i);let sx=0,sy=0;for(const i of L){sx+=i%g.w;sy+=(i/g.w)|0}sx=sx/L.length|0;sy=sy/L.length|0;
for(let i=0;i<6;i++)__sb.summon(sx+i%3,sy+(i/3|0));const v=__sb.village;for(const e of w.query('Person','Brain'))w.get(e,'Brain').ice={iglu:1,foca:1,lampara:1,bote:1};v.lore={iglu:{},foca:{},lampara:{},bote:{}};Object.assign(w.get(v.storage,'Inventory').items,{spear:3,meat:22,wood:3,blubber:14,lamp:2,hide:6,bones:4,knife:3,rod:0,berries:0})});
const st=()=>pag.evaluate(()=>{const w=__sb.world;for(const b of w.query('Boat')){const bt=w.get(b,'Boat'),p=w.get(b,'Position');if(bt.kind!=='umiak')continue;if(bt.built<7){bt.built=7;__sb.village.boated=true}let who=null;for(const e of w.query('Person','Brain')){const B=w.get(e,'Brain');if(B.canoe===b||B.trip?.boat===b||bt.crew===e)who={e,canoe:B.canoe,trip:!!B.trip,job:B.job?.type,goal:B.job?.goal,ph:B.job?.phase,x:w.get(e,'Position').x.toFixed(1),lab:B.label}}return{t:(__sb.clock.tick/3600).toFixed(2),ash:!!bt.ashore,at:!!bt.at,crew:bt.crew,x:p.x.toFixed(1),y:p.y,who,n:[...w.query('Person')].length}}return null});
const reload=async n=>{console.log(n,'antes',JSON.stringify(await st()));await pag.evaluate(()=>__sb.load(JSON.parse(JSON.stringify(__sb.snapshot()))));await pag.waitForTimeout(300);console.log(n,'abierta',JSON.stringify(await st()))};
const card=async n=>{const r=await st();await pag.evaluate(([x,y])=>{const w=__sb.world;for(const b of w.query('Boat'))if(w.get(b,'Boat').kind==='umiak')__sb.select?.(b);const c=__sb.cam;c.z=12;c.x=innerWidth/2-x*72;c.y=innerHeight/2-y*72},[+r.x,r.y]);await pag.waitForTimeout(400);await pag.screenshot({path:`/tmp/s${seed}-${n}.png`})};
let f1=0,f2=0,back=0;await pag.evaluate(()=>__sb.simulate(0));
for(let k=0;k<230&&!back;k++){await pag.evaluate(()=>{for(let i=0;i<2;i++)__sb.simulate(20)});const r=await st();if(!r)continue;
 if(!f1&&r.ash)f1=.5,await card('quieto');
 if(f1<1&&!r.ash&&r.who?.canoe!=null&&r.who.ph==='sail'){f1=1;await card('mar');if(+process.argv[3]){await reload('MAR');const e=await st();for(let j=0;j<60;j++){await pag.evaluate(()=>__sb.simulate(20));const q=await st();if(q.ash){console.log('llegó',JSON.stringify(q));break}}break}}
 if(!f2&&r.at){f2=1;await card('costa');await reload('COSTA')}
 if(f2&&!r.at&&r.ash){back=1;console.log('volvió',JSON.stringify(r))}}
console.log(f1,f2,back,errs);await close();
