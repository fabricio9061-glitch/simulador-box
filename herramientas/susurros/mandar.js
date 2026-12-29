(async()=>{const w=__sb.world,grid=__sb.grid,Q=window.Q={},seen={};
for(const e of w.query('Species','Position','Mover','Brain')){const id=w.get(e,'Species').id;if(seen[id])continue;const p=w.get(e,'Position');const X=149,Y=100;
 __sb.whisper({e},"go",[X,Y]); if(!w.get(e,"Brain").whisp)continue; seen[id]=1;Q[id]={e,x0:p.x,y0:p.y,log:[]}}
window.TR=(n,every)=>{for(let k=0;k<n;k+=every){__sb.simulate(every);for(const id in Q){const q=Q[id],b=w.get(q.e,'Brain'),p=w.get(q.e,'Position');if(!b||!p){q.end??='murió';continue}const v=b.whisp,M=w.get(q.e,'Mover');if(v?.done&&!q.end){q.end=v.end;q.short=v.short;q.at=__sb.clock.tick}
 q.log.push([p.x|0,p.y|0,b.job?.type,M.swim|0,M.path.length,b.job?.way?.length,b.job?.tries,v?.yes,v?.short|0,v?.pause|0,v?.done|0].join(','))}}
 return Object.entries(Q).map(([k,q])=>k+' '+(q.end??'...')+' | '+q.log.join(' ; '))};
return TR(600,60)})()
