import {open} from './h.mjs';
const h=await open(+process.argv[2]||2026), [x,y]=await h.place(); console.log(x,y);
await h.pg.evaluate(([x,y])=>{for(let i=0;i<3;i++)__sb.summon(x-1+i*1.2,y);__sb.simulate(3);
 const w=__sb.world,L=[...w.query('Person')];window.L=L;
 for(const e of L){w.get(e,'Genes').mind={bold:.75,curious:.5,nervous:.5,social:.7,active:.5};w.get(e,'Brain').nextThink=0;const n=w.get(e,'Needs');n.hunger=n.energy=n.thirst=1;}
 const X=L[1];const H=(w.get(L[0],'Brain').hum??={y:{}});H.wrong={who:X,why:'robo',at:__sb.clock.tick,k:.9};H.beefAt=0;H.calmAt=0;
 (w.get(L[2],'Bonds')?w.get(L[2],'Bonds').of:(w.add(L[2],'Bonds',{of:{}}),w.get(L[2],'Bonds').of))[X]=window.NOPART?-.9:.0;
},[x,y]);
let shots=0;
for(let k=0;k<200;k++){
 const s=await h.pg.evaluate(()=>{__sb.simulate(1);const w=__sb.world;return L.slice(0,3).map(e=>{const b=w.get(e,'Brain'),p=w.get(e,'Position'),j=b.job??{},H=w.get(e,'Health');return [j.type,j.phase,j.act,b.swing!=null&&__sb.clock.tick-b.swing<9?__sb.clock.tick-b.swing:'',p.x.toFixed(2),p.y.toFixed(2),H.hp.toFixed(0),b.label]});});
 if(k%20===0)console.log(k,JSON.stringify(s));
 const f=s.some(q=>q[0]==='Brawl'&&(q[1]==='argue'||q[1]==='fight'));
 if(f&&shots<12&&(k%9===0||s.some(q=>q[3]===4))){const p=s[0];await h.look(+p[4]+.4,+p[5],9);await h.pg.waitForTimeout(120);await h.pg.screenshot({path:`/tmp/h/fg${String(shots).padStart(2,'0')}.png`,clip:{x:300,y:200,width:300,height:200}});shots++;}
}
console.log(JSON.stringify(await h.pg.evaluate(()=>({eth:__sb.grid.eth,log:__sb.village.log,H:L.map(e=>__sb.world.get(e,'Brain').hum)}))));
await h.close();
