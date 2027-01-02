// Cuánto duermen de noche y de día, qué los despierta, cuánto caminan para comer y cuántos pasan hambre el último día.
//   node herramientas/descanso.mjs partida.json [pasos=9000]     (la partida sale de pueblos-grandes.mjs; RAIZ=otra carpeta prueba otra versión)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [save, ticks = 9000] = process.argv.slice(2), pw = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await pw.chromium.launch(), pag = await nav.newPage(); pag.on('pageerror', e => console.log(String(e.stack).slice(0, 400))); pag.on('console', m => { if (/^·/.test(m.text())) console.log(m.text()); });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 100000 });
await pag.evaluate(s => { __sb.load(s); __sb.clock.speed = 0; window.requestAnimationFrame = () => 0; }, fs.readFileSync(save, 'utf8'));
await pag.evaluate(async n => {const S=__sb,w=S.world,v=S.village,P=new Map(),O={},why={},whyD={},nap={},walk={};
 const day=h=>h>=7&&h<19.5;let hu=0,mh=0,hn=0;
 for(let t=0;t<n;t++){S.simulate(1);const h=S.clock.hour;
  for(const e of w.query('Person','Needs','Brain')){if((w.get(e,'Home')?.village??0)!==(v.id??0)||w.has(e,'Carcass')||w.has(e,'Dead'))continue;if(t<n-3600)continue;const q=w.get(e,'Needs'),b=w.get(e,'Brain');if(t%20===0){hn++;if(q.hunger<.3)hu++;if(q.hunger<.12)mh++}const kid=w.get(e,'Age').ticks<4*3600;
   let p=P.get(e);if(!p)P.set(e,p={kid,night:0,day:0,cuts:0,in:0,as:false,beds:[],at:{}});
   const H=Math.floor(h*2)/2;if([6,12,20,21.5,0,3].includes(H)&&p.lastH!==H){(p.at[H]??=[]).push(q.sleep)}p.lastH=H;
   if(b.asleep){day(h)?p.day++:p.night++;if(b.inside)p.in++;}
   if(p.as&&!b.asleep){const k=(b.job?.type??'-')+(b.job?.type==='Rest'?(b.job.up!=null?' ruido':b.job.going?' vuelve':'') :'');const done=q.sleep>(day(h)||h<12&&h>=6?.85:.97);if(!done&&!p.kid){const z=day(h)?whyD:why;z[k]=(z[k]??0)+1;p.cuts++}}
   if(!p.as&&b.asleep&&!kid){p.beds.push(h.toFixed(1)+'@'+q.sleep.toFixed(2)+(b.inside?'c':'s'));}
   const HH=(h+4)%24;if(HH<9.5){p.nn=(p.nn??0)+1;if(b.asleep)p.ns=(p.ns??0)+1}if(h>=8&&h<18){p.dn=(p.dn??0)+1;if(b.asleep)p.ds=(p.ds??0)+1}p.as=b.asleep;
   if(!kid&&b.job?.type==='EatStored'){const k=b.job;if(k!==p.ej){p.ej=k;p.e0=t;(p.eat??=[]).push([0,0,q.hunger,k.label])}const E=p.eat[p.eat.length-1];E[0]=t-p.e0;if(w.get(e,'Mover').path.length)E[1]++;}
  }
  if(t%60===0)await new Promise(r=>setTimeout(r));}
 const A=[...P.values()].filter(p=>!p.kid),m=L=>L.length?(L.reduce((a,b)=>a+b,0)/L.length).toFixed(2):'-';const days=1;const R=(a,b)=>{const V=[...P.values()].filter(p=>!p.kid);return (100*V.reduce((s,p)=>s+(p[a]??0),0)/V.reduce((s,p)=>s+(p[b]??0),0)).toFixed(0)};console.log('· DUERMEN de 20 a 5.5: '+R('ns','nn')+'% de 8 a 18: '+R('ds','dn')+'%');console.log('· ULTIMO DIA hambre '+(100*hu/hn).toFixed(1)+'% mucha '+(100*mh/hn).toFixed(1)+'% gente '+(hn/180|0)+' comida '+Object.entries(w.get(v.storage,'Inventory').items).filter(([k])=>!/wood|stone|seed|plank|iron|coal|gold|hide|bone|feather|stick/.test(k)).map(([k,q])=>k+q).join(' '));
 console.log('· adultos '+A.length+' horas por día dormidas: noche '+(m(A.map(p=>p.night/150/days)))+' día '+m(A.map(p=>p.day/150/days))+' adentro '+m(A.map(p=>p.in/150/days))+' cortes '+m(A.map(p=>p.cuts/days)));
 for(const H of [20,21.5,0,3,6,12])console.log('· sueño a las '+H+': '+m(A.flatMap(p=>p.at[H]??[]))+' menos de .5: '+A.flatMap(p=>p.at[H]??[]).filter(x=>x<.5).length+'/'+A.flatMap(p=>p.at[H]??[]).length);
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,q])=>k+' '+q).join(', ');
 console.log('· cortado de noche por: '+top(why));console.log('· de día por: '+top(whyD));
 const E=A.flatMap(p=>p.eat??[]);console.log('· comidas '+E.length+' duran '+m(E.map(x=>x[0]))+' caminando '+m(E.map(x=>x[1]))+' largas>300: '+E.filter(x=>x[1]>300).length+' hambre al salir '+m(E.map(x=>x[2])));
 let c=0;for(const p of A){if(c++<14)console.log('·   '+p.beds.join(' '))}
 const huts=(v.huts??[]).map(h=>w.get(h,'Inventory')?.items);console.log('· casas '+huts.length+' con comida '+huts.filter(x=>x&&Object.values(x).some(q=>q>0)).length);
}, +ticks); await nav.close(); srv.close();
