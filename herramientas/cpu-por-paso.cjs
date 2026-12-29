// Cuánto procesador gasta un paso del mundo, antes y ahora, por turnos. Cuenta tiempo de procesador y no de reloj, así que sirve aunque la PC esté ocupada
// con otra cosa (los milisegundos suben igual: lo que vale es la proporción). Necesita Playwright.
//   node herramientas/cpu-por-paso.cjs carpetaDeAntes . partida.json 36
// Con menos de 30 vueltas engaña: el juego recién cargado todavía no entró en calor y la diferencia no se ve.
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
const [,,A,B,P,N=8]=process.argv,T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const servir=r=>new Promise(k=>{const s=http.createServer((q,a)=>{const f=path.join(r,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){a.writeHead(404);a.end();}else{a.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(d);}});});s.listen(0,'127.0.0.1',()=>k(s));});
(async()=>{const t0=Date.now(),partida=fs.readFileSync(P,'utf8');
 const L=await Promise.all([A,B].map(async r=>{const s=await servir(r),b=await chromium.launch(),g=await b.newPage({viewport:{width:600,height:400}});g.on('pageerror',e=>console.log('ERR',r,e.message));
  await g.addInitScript(()=>{localStorage.setItem('simuladorbox.shaders','0');let a=12345;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};});
  await g.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await g.waitForFunction(()=>window.__sb?.playing,null,{timeout:180000});
  await g.evaluate(p=>{window.requestAnimationFrame=()=>0;__sb.load(p);__sb.simulate(60);},partida);
  const c=await g.context().newCDPSession(g);await c.send('Performance.enable',{timeDomain:'threadTicks'});return{s,b,g,c,v:[]};}));
 console.log('listos',(Date.now()-t0)/1000|0,'s');
 const cpu=async x=>{const M=Object.fromEntries((await x.c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));if(!x.d){x.d=1;console.log(JSON.stringify({t:M.ThreadTime,p:M.ProcessTime,k:M.TaskDuration}));}return (M.ThreadTime||M.ProcessTime)*1000;};
 for(let i=0;i<+N;i++)for(const x of i&1?[L[1],L[0]]:L){const a=await cpu(x);await x.g.evaluate(()=>{__sb.simulate(40)});x.v.push((await cpu(x)-a)/40);}
 const m=v=>[...v].sort((a,b)=>a-b)[v.length>>1];
 console.log(path.basename(P),'antes',m(L[0].v).toFixed(2),'ahora',m(L[1].v).toFixed(2),'ms cpu/paso; veces',m(L[0].v.map((x,i)=>x/L[1].v[i])).toFixed(3),'|',L.map(x=>x.v.map(n=>n.toFixed(1)).join(' ')).join(' | '),(Date.now()-t0)/1000|0,'s');
 for(const x of L){await x.b.close();x.s.close();}process.exit(0);})().catch(e=>{console.log('FALLO',e.message);process.exit(1);});
