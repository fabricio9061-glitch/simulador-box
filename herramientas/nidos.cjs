// cuenta los nidos de pato de primavera: distancia al agua, si queda en seco, y qué pasa con los patitos
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const [root,seed,dias,shot]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5]];
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2'};
const s=http.createServer((q,r)=>{try{const f=path.join(root,new URL(q.url,'http://x').pathname.replace(/\/$/,'/index.html'));r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f))}catch{r.writeHead(404).end()}}).listen(0,async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}),p=await b.newPage({viewport:{width:1000,height:700}});
 p.on('pageerror',e=>console.log('ERROR',e.stack));
 await p.addInitScript(seed=>{localStorage.setItem('simuladorbox.shaders','1');window.claude={hot:{data:{seed}}}},seed);
 await p.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);
 await p.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
 await p.evaluate(()=>{__sb.clock.speed=0;window.N={};window.K=new Map();window.C=[]});
 let done=false;
 for(let k=0;k<dias*12;k++){
  const n=await p.evaluate(async()=>{__sb.simulate(300);const g=__sb.grid,W=await import(location.origin+'/src/world/waterline.js');let act=0;const live=new Set();const pat=g.critters.filter(c=>c.k==='duck'&&!c.gone);C.push([pat.filter(c=>!c.young).length,pat.filter(c=>c.young).length]);
   for(const c of g.critters){if(c.k!=='duck'||c.gone)continue;
    if(c.young)K.set(c.e,{land:(K.get(c.e)?.land??0)+(c.land?1:0),last:g.tickNow});
    if(!(c.eggs>0)||c.nx==null)continue;act++;const key=c.nx+','+c.ny;if(!N[key]){let d=99;const cx=Math.floor(c.nx),cy=Math.floor(c.ny);
     for(let b=-12;b<=12;b++)for(let a=-12;a<=12;a++){if(!g.inside(cx+a,cy+b))continue;const i=(cy+b)*g.w+cx+a;if(g.lakeWet[i]||g.map.bio[i]<3)d=Math.min(d,Math.hypot(Math.max(0,Math.abs(cx+a+.5-c.nx)-.5),Math.max(0,Math.abs(cy+b+.5-c.ny)-.5)))}
     N[key]={x:+c.nx.toFixed(1),y:+c.ny.toFixed(1),agua:+d.toFixed(1),seco:W.dryBody(g,c.nx,c.ny,.5),bio:g.map.bio[cy*g.w+cx],mar:!!g.lakes[c.L]?.sea,brood:0,n:0}}
    live.add(key);N[key].m=c.e;N[key].h=c.hatch;N[key].e=c.eggs;N[key].n++;if(c.s==='brood')N[key].brood++;N[key].fin=c.s}
   for(const k in N)if(!live.has(k)&&!N[k].res){const m=g.critters.find(c=>c.e===N[k].m&&!c.gone);N[k].res=!m?'murio la madre '+((g.tickNow-N[k].h)|0):m.lost?'perdido:'+m.lost.by:g.tickNow>=N[k].h?'nacieron':'?'}
   return act});
  if(shot&&n&&!done&&k>4){done=true;const v=await p.evaluate(()=>Object.values(N).filter(n=>n.brood).slice(0,3));for(let j=0;j<v.length;j++){await p.evaluate(([x,y])=>{const c=__sb.cam,z=5;c.z=z;c.x=innerWidth/2-x*16*z;c.y=innerHeight/2-y*16*z;__sb.draw()},[v[j].x,v[j].y]);await p.waitForTimeout(500);await p.screenshot({path:`${shot}-${seed}-${j}.png`})}}
 }
 const o=await p.evaluate(()=>{const L=Object.values(N);return{dia:__sb.clock.day,nidos:L.length,L,patitos:K.size,vivos:__sb.grid.critters.filter(c=>c.k==='duck'&&!c.gone).length,crias:__sb.grid.critters.filter(c=>c.k==='duck'&&c.young&&!c.gone).length,criasEnTierra:__sb.grid.critters.filter(c=>c.k==='duck'&&c.young&&c.land&&!c.gone).length,cruza:__sb.grid.eth?.paredonCruzado}});
 console.log(seed,JSON.stringify({...o,L:undefined,adultosYcrias:await p.evaluate(()=>C.filter((_,i)=>i%12===11).map(a=>a.join('+')).join(' '))}));for(const n of o.L)console.log(' ',n.x,n.y,'agua',n.agua,n.seco?'seco':'MOJADO','bio',n.bio,n.mar?'mar':'','huevos',n.e,'echada',n.brood+'/'+n.n,n.res);
 await b.close();s.close()});
