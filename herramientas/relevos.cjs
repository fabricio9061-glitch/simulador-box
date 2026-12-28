// ¿Se ve igual el dibujo por relevos (src/render/relay.js) que el dibujo entero? Corre el juego con un reloj de mentira, frena en cualquier cuadro, y
// compara lo que se ve con el mismo momento dibujado entero. Lo normal es menos de 5 % de puntos distintos: posturas, olas y copas que se mecen, unas
// milésimas más viejas. Deja la pareja de imágenes más distinta (0, lo que se ve; 1, entero) para mirarla.
//   NODE_PATH=$(npm root -g) node herramientas/relevos.cjs . 3 10 2026 /tmp/relevos       (zoom, 0 es todo el mundo; velocidad; semilla; dónde guardar)
// Entre cuadro y cuadro espera un momento de verdad: sin eso el hilo del agua no llega a contestar y las olas no cambian nunca (así se escapó la espuma
// corrida de la v517). El último dato es el lugar: 100,40, o «costa».
// MOVER=arrastrar, acercar, alejar o seguir: lo mismo con la cámara en movimiento. «enteros» dice cuántos cuadros no se pudieron repartir.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [,,RAIZ,Z='3',SP='10',SEED='2026',PRE='/tmp/relevos',AT='']=process.argv;const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer((q,r)=>{const p=new URL(q.url,'http://x').pathname;const f=path.join(RAIZ,p==='/'?'/index.html':p);fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'}).end(d)})});
s.listen(0,async()=>{const b=await chromium.launch();const g=await b.newPage({viewport:{width:1000,height:640},deviceScaleFactor:1});
g.on('pageerror',e=>console.log('ERR',e.stack));g.on('console',m=>{if(m.type()!=='log'&&!/Canvas2D|GPU stall|GL Driver/.test(m.text()))console.log('CON',m.text().slice(0,500))});
await g.addInitScript(sd=>{localStorage.setItem('simuladorbox.shaders','1');window.claude={hot:{data:{seed:+sd}}};localStorage.setItem('simuladorbox.opciones',JSON.stringify({quality:'high',fps:0,autosave:0,mute:true}))},SEED);
await g.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=placa`);await g.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
await g.evaluate(()=>{window.__cb=null;window.requestAnimationFrame=f=>{window.__cb=f;return 1}});await g.waitForTimeout(500);await g.evaluate(m=>{window.__mv=m},process.env.MOVER||'');
const out=await g.evaluate(async([z,sp,at])=>{const m=__sb.map,c=__sb.cam,st=document.querySelector('.stage');
 for(let i=0,n=0;n<8&&i<4000;i++){const x=60+i%90,y=30+(i*7)%60;if(__sb.grid.passable(x,y)){__sb.summon(x,y);n++;i+=300}}
 __sb.simulate(1500);if(!z)z=Math.min(st.clientWidth/(m.W*6),st.clientHeight/(m.H*6));c.z=z;let P=[m.W/2,m.H/2];if(at==='costa'){let x=P[0]|0,y=P[1]|0;while(x<m.W-9&&[0,1,2,3,4,5,6,7].some(k=>m.bio[y*m.W+x+k]>2))x++;P=[x,y]}else if(at)P=at.split(',').map(Number);
 c.x=st.clientWidth/2-P[0]*6*z;c.y=st.clientHeight/2-P[1]*6*z;
 let v=performance.now();performance.now=()=>v+=0.12;__sb.clock.speed=sp;
 const cv=document.getElementById('gl'),grab=()=>{const k=document.createElement('canvas');k.width=cv.width;k.height=cv.height;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0);return [k,x.getImageData(0,0,k.width,k.height).data]};
 let f=0;const mv=window.__mv;let q=0;const W0=__sb.world,run=[...W0.query('Mover','Species')];const move=()=>{q++;const w=st.clientWidth/2,h=st.clientHeight/2;if(mv==='arrastrar'){c.x-=9*Math.cos(q/20);c.y-=5*Math.sin(q/16)}else if(mv==='acercar'||mv==='alejar'){const k=Math.exp((mv==='acercar'?1:-1)*0.012*Math.sin(q/25));c.x=w-(w-c.x)*k;c.y=h-(h-c.y)*k;c.z*=k}else if(mv==='seguir'){const p=W0.get(run[3],'Position');c.x+=(w-p.x*6*c.z-c.x)*.1;c.y+=(h-p.y*6*c.z-c.y)*.1}};const step=async()=>{await new Promise(r=>setTimeout(r,4));move();f+=16.7;v=Math.max(v,0)+16.7;__cb(v)};for(let i=0;i<150;i++)await step();
 let worst=-1,pics=[];const R=[],cut0=__sb.relay().cuts,q0=q;
 for(let j=0;j<24;j++){for(let i=0;i<7+j%5;i++)await step();const [k1,a]=grab();const sh={...__sb.relay()};c.x=Math.round(c.x);c.y=Math.round(c.y);__sb.draw();const [k2,d]=grab();let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-d[i])+Math.abs(a[i+1]-d[i+1])+Math.abs(a[i+2]-d[i+2])>40)n++;R.push((n/a.length*400).toFixed(2)+'%'+(sh.on?'':' (apagado)'));if(n>worst){worst=n;pics=[k1.toDataURL(),k2.toDataURL()]}}
 return {R,pics,relay:__sb.relay(),cuts:`enteros ${__sb.relay().cuts-cut0} de ${q-q0}`,tick:__sb.clock.tick}},[+Z,+SP,AT]);
console.log(`z${Z} x${SP} ${SEED}`,process.env.MOVER||'',out.R.join(' '),out.cuts,JSON.stringify(out.relay));out.pics.forEach((p,i)=>fs.writeFileSync(`${PRE}${i}.png`,Buffer.from(p.split(',')[1],'base64')));
await b.close();s.close()});
