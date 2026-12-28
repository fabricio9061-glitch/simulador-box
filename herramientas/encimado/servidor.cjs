// servidor persistente: POST /run {js} -> eval en la página ; POST /shot {f,x,y,z}
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [,,ROOT,seed,port,vw='1100',vh='750']=process.argv;const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
(async()=>{
const s=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)})});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const b=await chromium.launch(),p=await b.newPage({viewport:{width:+vw,height:+vh},deviceScaleFactor:1});let errs=[];
p.on('pageerror',e=>errs.push(String(e.stack)));p.on('console',m=>{if(m.type()=='error')errs.push(m.text())});
await p.addInitScript(k=>{localStorage.setItem('simuladorbox.shaders','1');window.claude={hot:{data:{seed:k}}}},+seed);
await p.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await p.waitForFunction(()=>window.__sb?.playing,null,{timeout:90000});
await p.evaluate(()=>{__sb.clock.speed=0});
http.createServer((q,r)=>{let d='';q.on('data',c=>d+=c);q.on('end',async()=>{try{const o=JSON.parse(d);let v;
if(o.f){await p.evaluate(([x,y,z])=>{const s=document.querySelector('.stage'),c=__sb.cam;c.z=z;c.x=s.clientWidth/2-(x+.5)*6*z;c.y=s.clientHeight/2-(y+.5)*6*z},[o.x,o.y,o.z]);await p.waitForTimeout(o.w??1500);await p.screenshot({path:o.f,clip:o.clip});v='ok'}
else v=await p.evaluate(o.js);r.end(JSON.stringify({v,errs}));errs=[]}catch(e){r.end(JSON.stringify({err:String(e),errs}));}})}).listen(+port,()=>console.log('listo'));
})();
