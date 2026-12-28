// Cuerpos encimados: mira 40 veces en 600 pasos y cuenta, por pareja de especies, cuántas veces dos cuerpos se pisan a la misma altura.
(async()=>{const v=document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0]??'';const {halfOf}=await import('/src/world/bodies-apart.js');
const {grid,world:w}=__sb,out={},st={};const F={pfish:[.17,.09],shark:[.55,.18]};
for(let k=0;k<40;k++){const a=[];
for(const c of grid.critters){if(c.gone||c.away||['krill','ring','tadpole','coral','whale','orca','bat','clam','urchin','stranded'].includes(c.k)||c.deep||(c.s==='hole')||(c.s==='hib'))continue;const h=F[c.k]?F[c.k].map(q=>q*(c.k==='pfish'?(c.sz??1):c.young?.5:1)):[halfOf(w,c),.07+halfOf(w,c)*.22];a.push([c.x,c.y,c.z??0,h[0],h[1],c.k,c])}
for(const e of w.query('Mover','Position','Species','Health')){if(w.has(e,'Carcass')||w.get(e,'Brain')?.inDen)continue;const p=w.get(e,'Position'),h=halfOf(w,e);a.push([p.x,p.y+.35,0,h,.07+h*.22,'G',e])}
a.sort((p,q)=>p[0]-q[0]);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length&&a[j][0]-a[i][0]<1.6;j++){const A=a[i],B=a[j];if(A[5]==='G'&&B[5]==='G'||Math.abs(A[2]-B[2])>.25)continue;if(Math.hypot((A[0]-B[0])/(A[3]+B[3]),(A[1]-B[1])/(A[4]+B[4]))<.6){const n=[A,B].map(q=>q[5]).sort().join('+');out[n]=(out[n]??0)+1;const s=n+':'+[A,B].map(q=>q[6].s??'').sort().join('/');st[s]=(st[s]??0)+1}}
__sb.simulate(15)}
const top=o=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,26));return {n:top(out),s:top(st)}})()
