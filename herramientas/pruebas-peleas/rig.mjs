import {open} from './h.mjs'; import {writeFileSync} from 'node:fs';
const h=await open(11,1);
const u=await h.pg.evaluate(async()=>{const V=document.querySelector('script[src*="main.js"]').src.split('=')[1];const R=await import('/src/render/rig-human.js?v='+V);
 const look={color:'#4f8a3c',skin:'#e9b48a',hair:'#5a3620'},lf={color:'#8064a2',skin:'#a8703f',hair:'#2b1d14'};
 const c=document.createElement('canvas'),K=5;c.width=10*34*K;c.height=6*36*K;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.fillStyle='#5f9a48';x.fillRect(0,0,c.width,c.height);
 const rows=[...[ 'punch','bow'].map(a=>[...Array(10)].map((_,i)=>({act:a,workAt:i/10,look,sex:'M'}))),
  [{act:'guard'},{act:'shake',workAt:.1},{act:'shake',workAt:.4},{act:'punch',workAt:.45,bruise:1},{bruise:1,reel:1,act:'guard'},{bruise:1},{bruise:1,dir:'down'},{bow:1},{bow:1,dir:'down'},{bow:1,dir:'up'}].map(o=>({look,sex:'M',...o})),
  [{act:'guard'},{act:'shake',workAt:.1},{act:'bow',workAt:.7},{act:'punch',workAt:.45,bruise:1},{bruise:1,reel:1,act:'guard'},{bruise:1},{bruise:1,dir:'down'},{bow:1},{bow:1,dir:'down'},{bow:1,spear:1,dir:'side'}].map(o=>({look:lf,sex:'F',...o})),
  [{bruise:1,old:1},{bruise:1,old:1,dir:'down'},{act:'knife'},{act:'thrust',workAt:.7,bow:1},{bow:1,spear:1,dir:'down'},{act:'bow',workAt:.7,spear:1},{act:'bow',workAt:.9},{bow:1,sneak:1},{bow:1,load:'game'},{}].map(o=>({look,sex:'M',...o}))];
 rows.forEach((r,j)=>r.forEach((o,i)=>{const me={};let im;for(let k=0;k<20;k++)im=R.humanRig(me,{x:0,y:0,t:k/30+1,seed:.37,dir:'side',tense:0,fps:1000,...o});x.drawImage(im,(i*34+17-im.width/2)*K,(j*36+34-im.height)*K,im.width*K,im.height*K);}));
 return c.toDataURL();});
writeFileSync('rig.png',Buffer.from(u.split(',')[1],'base64'));await h.close();
