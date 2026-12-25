import {open} from './h.mjs';
const h=await open(2026,2); const [x,y]=await h.place();
const r=await h.pg.evaluate(([x,y])=>{__sb.summon(x,y);__sb.simulate(40);const w=__sb.world,e=[...w.query('Person')][0];window.E=e;
 w.add(e,'Bow',{uses:45,arrows:8});w.add(e,'Knife',{uses:25});w.get(e,'Genes').mind={bold:.8,curious:.5,nervous:.2,social:.5,active:.5};
 let best=null,bd=1e9;const p=w.get(e,'Position');for(const c of w.query('Species','Health')){const id=w.get(c,'Species').id;if(!['deer','goat','sheep','boar'].includes(id))continue;const q=w.get(c,'Position'),d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;best=c;}}
 for(const c of w.query('Species','Health'))if(!w.has(c,'Person')&&w.get(c,'Brain'))w.get(c,'Brain').seenBy=__sb.clock.tick;
 const q=w.get(best,'Position');
 for(let dx=8;dx<12;dx++)for(const s of [1,-1]){const X=Math.floor(q.x)+s*dx,Y=Math.floor(q.y);if(__sb.grid.passable(X,Y)){p.x=X+.5;p.y=Y+.5;}}
 for(const c of w.query('Person'))w.get(c,'Brain').nextThink=0;
 return [w.get(best,'Species').id,bd]},[x,y]); console.log(r);
let shots=0;
for(let k=0;k<700&&shots<15;k++){
 const s=await h.pg.evaluate(()=>{const w=__sb.world,b=w.get(E,'Brain'),n=w.get(E,'Needs');n.hunger=Math.max(.44,Math.min(n.hunger,.44));n.energy=n.thirst=1;b.cooldown=Object.fromEntries(['Forage','PickFruit','FishShore','Honey','Chop','Farm','Build','Mine','Leisure','PlantOrchard','Craft','Wander','PickFeathers','Bathe'].map(k=>[k,1e9]));for(const c of w.query('Species','Brain'))w.get(c,'Brain').seenBy=__sb.clock.tick;
  const v=__sb.village,st=w.get(v.storage,'Inventory');for(const k of ['berries','fish','wheat','orange','banana','apple'])if(st)st.items[k]=0;
  const inv=w.get(E,'Inventory');if(b.job?.type!=='HuntGame')for(const k in inv.items)inv.items[k]=0;
  __sb.simulate(1);const p=w.get(E,'Position'),j=b.job??{};return [j.type,j.phase,j.act,p.x,p.y,w.get(E,'Bow')?.arrows,(__sb.grid.arrows??[]).length,b.label,(__sb.grid.arrows??[]).some(a=>__sb.clock.tick<a.at+a.T),w.get(E,'Health').hp|0]});
 if(k%60===0)console.log(k,JSON.stringify(s));
 if(s[2]==='bow'&&(k%5===0||s[8])||s[2]==='knife'&&k%30===0){await h.look(s[3],s[4],8);await h.pg.waitForTimeout(80);await h.pg.screenshot({path:`g${String(shots).padStart(2,'0')}.png`,clip:{x:150,y:150,width:600,height:300}});shots++;}
}
console.log(JSON.stringify(await h.pg.evaluate(()=>[__sb.grid.eth.flechas,__sb.village.log.map(l=>l.text).slice(-5),__sb.world.get(E,'Inventory').items,__sb.world.get(E,'Bow')])));
await h.close();
