import {open} from './h.mjs';
const seed=+process.argv[2];const h=await open(seed,1),[x,y]=await h.place();
await h.pg.evaluate(([x,y])=>{for(let i=0;i<14;i++)__sb.summon(x+i%4-1,y+(i>>2)-1);},[x,y]);
for(let k=0;k<12;k++)await h.pg.evaluate(()=>__sb.simulate(300));
const r=await h.pg.evaluate(async()=>{const w=__sb.world,v=__sb.village,P=[...w.query('Person','Health')],B=await import('/src/world/brawl.js?v=331').catch(e=>String(e));
 if(typeof B==='string')return B;
 const I=w.get(v.storage,'Inventory');I.items.feather=6;I.items.wood=30;I.items.stone=(I.items.stone??0)+6;I.items.hide=4;I.items.berries=20;
 const now=__sb.clock.tick;const out=[];
 for(let i=0;i<P.length;i++){const e=P[i],o=P[(i+3)%P.length];B.wrong(w,e,o,'golpe',now,0.75);out.push([B.fit(w,e),+B.rage(w,e,o,0.75).toFixed(2)]);}
 return {now,out};});
console.log(JSON.stringify(r));
for(let k=0;k<14;k++){await h.pg.evaluate(()=>__sb.simulate(150));}
console.log(JSON.stringify(await h.pg.evaluate(()=>{const w=__sb.world,v=__sb.village,P=[...w.query('Person','Health')];return {eth:Object.fromEntries(Object.entries(__sb.grid.eth).filter(([k])=>/disc|seAg|aflo|losS|discul|celos|roba/.test(k))),I:w.get(v.storage,'Inventory').items,gear:P.map(e=>[w.has(e,'Bow')&&w.get(e,'Bow').arrows,w.has(e,'Knife')]).join('|'),log:v.log.slice(-8).map(l=>l.text),br:P.filter(e=>w.has(e,'Bruise')).length}})));
await h.close();
