(()=>{const {grid,world}=__sb,W=grid.w,out={};const add=(k,x,y)=>(out[k]??=[]).push([+x.toFixed(1),+y.toFixed(1)]);
const area=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[2],b[2]));
const dens=[];for(const b of grid.burrows??[])if(!b.gone){const k=b.sp==='mouse'?.58:b.sp==='fox'||(b.was??b.sp)==='aardvark'?1.45:1;dens.push(['madriguera '+b.sp,b.x+.5,b.y+.69,.85*k,.7*k,.26*k,.35*k])}
for(const o of grid.bearDens??[])if(o.cave==null&&!o.gone&&o.prog>.5)dens.push(['osera',o.x+.5,o.y+.875,1.81,1.44,.575,.82]);
for(const a of grid.anthills??[])if(!a.dead)dens.push(['hormiguero',a.x+.56,a.y+.87,.42,.5,.2,.4]);
for(const [n,cx,ft,rx,ry,hw,hh] of dens){const D=[cx-rx,cx+rx,ft-ry,ft],M=[cx-hw,cx+hw,ft-hh,ft],dA=rx*2*ry,mA=hw*2*hh;
for(let y=Math.floor(ft)-2;y<=ft+3;y++)for(let x=Math.floor(cx)-4;x<=cx+4;x++){const i=y*W+x;
if(grid.tree[i]){const T=[x-.3,x+1.3,y-1.85,y+1.05];if(y+1.05>ft&&(area(T,D)/dA>.4||area(T,M)/mA>.3)||((x+.5-cx)/rx)**2+((ft-y-.9)/ry)**2<1&&!(n==='osera'&&y<ft-1&&Math.abs(x+.5-cx)<.6))add('árbol y '+n,x,y)}
if(grid.bush[i]&&area([x-.18,x+1.18,y-.2,y+1],D)>.15)add('mata y '+n,x,y);
if(grid.herb?.[i]&&area([x,x+1,y-.2,y+1],D)>.15)add('planta y '+n,x,y);
if(grid.ore?.[i]&&area([x-.5,x+1.5,y-.47,y+.98],D)>.2)add('piedra y '+n,x,y);}}
const sw={};for(const c of grid.critters)if(c.k==='swallow'&&!c.gone&&!c.young)sw[c.nest]=(sw[c.nest]??0)+1;
for(const k in sw)if(sw[k]>2){const n=grid.swallowNests[k];add('golondrinas de más',n.x,n.y)}
const r={};for(const k in out)r[k]=out[k].length+': '+out[k].slice(0,3).map(p=>p.join(',')).join(' ');
return {dia:__sb.clock.day,casas:dens.reduce((m,d)=>(m[d[0]]=(m[d[0]]??0)+1,m),{}),golondrinas:grid.critters.filter(c=>c.k==='swallow'&&!c.gone).length,nidos:grid.swallowNests?.filter(n=>!n.gone).length,r}})()
