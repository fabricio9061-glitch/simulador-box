const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('/opt/node-tools/node_modules/playwright');
process.on('unhandledRejection',e=>{console.log(e);process.exit(1)});
const R='/home/user/prev',T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'},n=process.env.N,D='/home/user/op/e/';
const PIN={noche:['#c79a4c','#c79a4c','rgba(20,22,31,.95)','#f4efe2'],pergamino:['#5b3a1c','#b08a4f','#ecdcb6','#36220f',1],piedra:['#1b1e24','#8b939f','rgba(42,46,54,.95)','#eef2f6'],azul:['#0d143c','#eef4ff','#22368c','#ffffff']};
const O={pc:{viewport:{width:1280,height:720},deviceScaleFactor:1.5},cel:{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}}[n];
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>e?r.writeHead(404).end():r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d))});
await new Promise(k=>s.listen(0,'127.0.0.1',k));const b=await chromium.launch(),p=await b.newPage({...O,locale:'es-UY'});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{localStorage.setItem('simuladorbox.panelOpen','1');window.claude={hot:{data:{seed:2026}}}});
await p.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await p.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
console.log(await p.evaluate(()=>{const S=__sb,W=S.world;S.clock.speed=0;S.simulate(700);const c={};let e;for(const x of W.query('Species','Position')){const id=W.get(x,'Species').id;c[id]=(c[id]??0)+1;if(id=='moose'&&!W.has(x,'Carcass'))e??=x}
if(e==null)for(const id of['deer','wolf'])for(const x of W.query('Species','Position'))if(W.get(x,'Species').id==id)e??=x;window.__e=e;S.select(e);S.ficha?.();const q=W.get(e,'Position'),st=document.querySelector('.stage'),k=S.cam;k.z=3;k.x=st.clientWidth*(innerWidth>700?.6:.5)-q.x*18;k.y=st.clientHeight*(innerWidth>700?.5:.3)-q.y*18;return JSON.stringify(c)}));
await p.waitForTimeout(3000);
const shots=async st=>{for(const v of ['piedra']){const h=await p.addStyleTag({content:fs.readFileSync(D+v+'.css','utf8')});await p.evaluate(x=>{window.__pin=x},PIN[v]??null);await p.waitForTimeout(500);await p.screenshot({path:D+n+'-'+v+'-'+st+'.png'});await h.evaluate(e=>e.remove())}};
await shots('ficha');
await p.evaluate(()=>{__sb.select(null);document.querySelector('[data-c=life]').click()});await p.waitForTimeout(900);await p.evaluate(()=>document.querySelectorAll('#drawer .tile')[4]?.click());await shots('vida');
await b.close();s.close();process.exit()})();
