// Un hambriento sin nada en el almacén y un vecino con pan: ¿se lo roba, y qué pasa después?
import {open} from './h.mjs';
const h=await open(+process.argv[2]||777,1),[x,y]=await h.place();
console.log(JSON.stringify(await h.pg.evaluate(([x,y])=>{for(let i=0;i<5;i++)__sb.summon(x-1+i%3,y+(i/3|0));__sb.simulate(20);const w=__sb.world,L=[...w.query('Person')],[d,e]=L;
 L.forEach(q=>w.get(q,'Genes').mind={bold:.6,curious:.9,nervous:.5,social:.5,active:.5});w.get(d,'Genes').mind.bold=.95;const out=[];let last='';
 for(let k=0;k<500;k++){if(k<200){const st=w.get(__sb.village.storage,'Inventory');for(const q in st.items)st.items[q]=0;if(k===0){const i=w.get(d,'Inventory');for(const q in i.items)i.items[q]=0;w.get(e,'Inventory').items.bread=4;const p=w.get(d,'Position'),q=w.get(e,'Position');q.x=p.x+2;q.y=p.y;for(const z of [d,e]){const b=w.get(z,'Brain');b.job=null;b.nextThink=0}}w.get(d,'Needs').hunger=Math.min(.12,w.get(d,'Needs').hunger)}
  __sb.simulate(1);const s=[d,e].map(q=>{const b=w.get(q,'Brain');return (b.job?.type??'-')+'/'+(b.job?.phase??'')}).join(' ');if(s!==last){out.push(k+':'+s+(k<60?' '+JSON.stringify(w.get(d,'Brain').why?.slice(0,3)):''));last=s}}
 return out.concat([JSON.stringify(L.map(q=>[q,w.get(q,'Brain').hum?.wrong,w.get(q,'Brain').hum?.fight])),JSON.stringify(__sb.grid.eth)])},[x,y]),null,0).slice(0,3000));
await h.close();
