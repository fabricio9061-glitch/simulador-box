import {open} from './h.mjs';
const h=await open(777,1),[x,y]=await h.place();
const run=(name,f,arg)=>h.pg.evaluate(f,arg).then(r=>console.log(name,JSON.stringify(r)));
await h.pg.evaluate(([x,y])=>{for(let i=0;i<5;i++)__sb.summon(x-1+i%3,y+(i/3|0));__sb.simulate(20);window.w=__sb.world;window.L=[...w.query('Person')];
 window.calm=()=>{for(const e of L){const n=w.get(e,'Needs');if(!n)continue;n.hunger=n.energy=n.thirst=n.fun=n.clean=1;}};window.set=(e,m)=>w.get(e,'Genes').mind={bold:.5,curious:.5,nervous:.5,social:.5,active:.5,...m};L.forEach(e=>set(e,{}));
 window.log=(n,f)=>{const o=[];let last='';for(let k=0;k<n;k++){__sb.simulate(1);const s=f();if(s!==last){o.push(k+':'+s);last=s;}}return o.slice(0,40);};window.jb=e=>w.get(e,'Brain')?.job;},[x,y]);
await run('separan',()=>{const [a,b,c]=L;calm();set(a,{bold:.9});set(b,{bold:.9});set(c,{bold:.6,social:.9});const H=w.get(a,'Brain').hum??={y:{}};H.wrong={who:b,why:'celos',at:__sb.clock.tick,k:1};H.beefAt=0;H.calmAt=0;
 (w.get(c,'Bonds')??(w.add(c,'Bonds',{of:{}}),w.get(c,'Bonds'))).of[b]=.5;
 const p=w.get(b,'Position');for(const e of [a,c]){const q=w.get(e,'Position');q.x=p.x+(e===a?-1:1);q.y=p.y;w.get(e,'Mover').path=[];}
 for(const e of L)w.get(e,'Brain').nextThink=0;
 return log(400,()=>[a,b,c].map(e=>jb(e)?.type+'/'+(jb(e)?.phase??'')).join(' ')).concat([JSON.stringify(__sb.grid.eth.losSeparan),L.map(e=>JSON.stringify(w.get(e,'Brain').hum?.fight??0)).join()]);});
await run('robo',()=>{const [a,b,c,d,e]=L;calm();set(d,{bold:.95});set(e,{bold:.8,curious:1});const st=w.get(__sb.village.storage,'Inventory');for(const k in st.items)st.items[k]=0;const inv=w.get(d,'Inventory');for(const k in inv.items)inv.items[k]=0;
 w.get(e,'Inventory').items.bread=4;w.get(d,'Needs').hunger=.1;const p=w.get(d,'Position'),q=w.get(e,'Position');q.x=p.x+2;q.y=p.y;w.get(e,'Mover').path=[];for(const x of [d,e]){const b=w.get(x,'Brain');b.nextThink=0;(b.hum??={y:{}}).beefAt=0;b.hum.calmAt=0;}
 return log(350,()=>[d,e].map(e=>jb(e)?.type+'/'+(jb(e)?.phase??'')).join(' ')).concat([JSON.stringify(w.get(e,'Brain').hum.wrong),__sb.grid.eth.robaComida]);});
await run('lobo',()=>{const a=L[0];calm();set(a,{bold:.9});w.get(a,'Health').hp=100;w.add(a,'Bow',{uses:40,arrows:8});let wolf=null;for(const o of w.query('Species','Health'))if(w.get(o,'Species').id==='wolf'&&!w.has(o,'Carcass'))wolf=o;if(wolf==null)return 'no hay lobo';
 const p=w.get(a,'Position'),q=w.get(wolf,'Position');q.x=p.x+5;q.y=p.y;const b=w.get(wolf,'Brain');b.asleep=b.inDen=false;b.job=null;w.get(wolf,'Mover').path=[];w.get(wolf,'Needs').hunger=.1;w.get(a,'Brain').nextThink=0;w.get(a,'Brain').asleep=false;p.face=1;const h0=w.get(wolf,'Health').hp;
 return log(200,()=>jb(a)?.type+' lobo:'+(w.get(wolf,'Health')?.hp|0)+' '+(jb(wolf)?.type)).concat([h0,JSON.stringify(w.get(a,'Bow'))]);});
await run('pato',()=>{const a=L[1];calm();w.get(a,'Health').hp=100;w.add(a,'Bow',{uses:40,arrows:8});const n={};for(const c of __sb.grid.critters)if(c.k==='duck'&&!c.young&&!c.flock&&!c.away)n[c.L]=(n[c.L]??0)+1;
 const st=w.get(__sb.village.storage,'Inventory');st.items.feather=0;st.items.bread=50;const inv=w.get(a,'Inventory');for(const k in inv.items)inv.items[k]=0;
 const G=__sb.grid,cand=G.critters.filter(c=>c.k==='duck'&&!c.young&&!c.eggs&&n[c.L]>=3);let ok=false;for(const c of cand){for(let d=8;d<13&&!ok;d++)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])if(!ok&&G.passable(Math.floor(c.x+i),Math.floor(c.y+j))){const p=w.get(a,'Position');p.x=Math.floor(c.x+i)+.5;p.y=Math.floor(c.y+j)+.5;ok=true;}if(ok)break;}
 if(!ok)return ['sin patos',n];const b=w.get(a,'Brain');b.nextThink=0;b.asleep=false;b.job=null;b.brawl=null;w.get(a,'Mover').path=[];b.hum.birdAt=0;b.cooldown=Object.fromEntries(['Forage','PickFruit','FishShore','Chop','Farm','Build','Mine','Leisure','PlantOrchard','Craft','Haul','PickFeathers','Uproot','Honey'].map(k=>[k,1e9]));
 return log(900,()=>{calm();return jb(a)?.type+'/'+(jb(a)?.phase??'')+'/'+(jb(a)?.act??'')}).concat([JSON.stringify(w.get(a,'Inventory').items),JSON.stringify(w.get(a,'Bow')),__sb.clock.hour,JSON.stringify(n),JSON.stringify(w.get(a,'Brain').why)]);});
await h.close();
