import {open} from './h.mjs';
const [seed,days,n]=process.argv.slice(2).map(Number);
const h=await open(seed,1),[x,y]=await h.place();
await h.pg.evaluate(([x,y,n])=>{for(let i=0;i<n;i++)__sb.summon(x+i%4-1,y+(i>>2)-1);},[x,y,n]);
const seen=new Set();const t0=Date.now();
for(let d=0;d<days;d++){
 for(let k=0;k<12;k++)await h.pg.evaluate(()=>__sb.simulate(300));
 const r=await h.pg.evaluate(()=>{const w=__sb.world,v=__sb.village,P=[...w.query('Person','Health')],E=__sb.grid.eth??{},c=k=>P.filter(e=>w.has(e,k)).length,I=w.get(v.storage,'Inventory')?.items??{};
  const pick={};for(const k of ['discuten','seAgarran','unoAfloja','losSeparan','seDisculpa','celos','robaComida','flechas','flechaDefiende','patoCazado','peleaPorTierra','juntaPlumas'])if(E[k])pick[k]=E[k];
  return {dia:__sb.clock.day,gente:P.length,eth:pick,gear:{K:c('Knife'),B:c('Bow'),S:c('Spear'),N:c('Net'),mor:c('Bruise'),flechas:P.reduce((a,e)=>a+(w.get(e,'Bow')?.arrows??0),0)},alm:Object.fromEntries(['knife','bow','arrow','cord','net','feather','hide','cotton','wood','stone','meat','fish','coat','spear'].filter(k=>I[k]).map(k=>[k,I[k]])),malos:P.reduce((a,e)=>a+Object.values(w.get(e,'Bonds')?.of??{}).filter(v=>v<=-.3).length,0),bronca:P.map(e=>w.get(e,'Brain').hum?.wrong).filter(Boolean).map(x=>x.why+x.k),crisis:v.log.filter(l=>/crisis nerv/.test(l.text)).length,ids:P.filter(e=>w.has(e,'Bruise')).map(e=>w.get(e,'Mood').stress.toFixed(1)).join(),estres:(P.reduce((a,e)=>a+(w.get(e,'Mood')?.stress??0),0)/P.length).toFixed(2),kills:v.huntStats?.kills,patos:__sb.grid.critters.filter(c=>c.k==='duck').length,log:(v.log??[]).map(l=>l.text).filter(t=>/golpes|flecha/.test(t))}});
 const nl=r.log.filter(t=>!seen.has(t));nl.forEach(t=>seen.add(t));r.log=nl;console.log(JSON.stringify(r));
}
console.log('muertes',JSON.stringify(await h.pg.evaluate(()=>[__sb.stats.deathsOf?.human,__sb.grid.eth])).slice(0,300),((Date.now()-t0)/1000).toFixed(0)+'s');
await h.close();
