// Posiciones de las cinco familias de ejemplo. En el juego las calcula layout(K, fam).
const familias=[
  { miembros:{bautista:[158,0],luna:[258,0],teo:[50,1],mia:[150,1],bianco:[266,1],emma:[100,2]},
    parejas:[['bautista','luna',['mia','bianco']],['teo','mia',['emma']]], deFuera:['teo'] },
  { miembros:{mia:[50,0],teo:[150,0],emma:[100,1]}, parejas:[['mia','teo',['emma']]], deFuera:['mia'] },
  { miembros:{fermin:[50,0],celia:[150,0],valentin:[100,1]}, parejas:[['fermin','celia',['valentin']]] },
  { miembros:{clara:[50,0],abel:[150,0]}, parejas:[['clara','abel',[]]] },
  { miembros:{felix:[50,0]}, parejas:[] }
];
let familia=0, elegido='mia', filtro=-1, buscar='', eligiendo=false;
let zoom=1, centroX=0, centroY=0;
const listaIds=f=>Object.keys(f.miembros);
const origen=f=>personas[listaIds(f)[0]][1];
const tituloFamilia=f=>listaIds(f).slice(0,2).map(id=>personas[id][0]).join(' y ');
const generaciones=f=>Math.max(...Object.values(f.miembros).map(v=>v[1]))+1;
const cuenta=f=>`${listaIds(f).length} ${listaIds(f).length===1?'vivo':'vivos'} · ${generaciones(f)} ${generaciones(f)===1?'generación':'generaciones'}`;
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const coincide=(f)=> (filtro===-1 || origen(f)===filtro) &&
  normal([pueblos[origen(f)].nombre,...listaIds(f).map(id=>personas[id][0])].join(' ')).includes(normal(buscar));
function opciones(){
  const lista=familias.map((f,i)=>{
    if(!coincide(f))return '';
    const fotos=listaIds(f).slice(0,2).map(id=>cara(id,25)).join('');
    return boton('familia:'+i,`<span class="duo">${fotos}</span><span><b>${tituloFamilia(f)}</b><small>${cuenta(f)}</small></span>${bandera(origen(f),18)}`,'familia','',activo(i===familia));
  }).join('');
  return lista||`<div class="vacio">No encontramos esa familia.${boton('limpiar','Ver todas')}</div>`;
}
function buscador(){
  return `<aside><label>${icono('buscar')}<input type="search" placeholder="Persona o pueblo" aria-label="Buscar por persona o pueblo"></label>
    <div class="filtros">${[-1,0,1].map(i=>boton('filtro:'+i,i<0?'Todos':bandera(i,18)+pueblos[i].nombre,'','',activo(i===filtro))).join('')}</div>
    <div class="opciones">${opciones()}</div></aside>`;
}
function diagrama(f) {
  const {miembros,parejas}=f, ascendientes=new Set([elegido]);
  for(const [a,b,hijos] of parejas.slice().reverse()){
    if(hijos.some(id=>ascendientes.has(id))){ascendientes.add(a);ascendientes.add(b);}
  }
  const ancho=Math.max(...Object.values(miembros).map(v=>v[0]))+50, alto=generaciones(f)*110;
  const lineas=parejas.map(([a,b,hijos])=>{
    const [x,g]=miembros[a], x2=miembros[b][0], y=42+110*g, m=(x+x2)/2;
    return [...hijos].sort((a,b)=>ascendientes.has(a)-ascendientes.has(b)).map(h=>`<path class="${ascendientes.has(h)?'linaje':''}" d="M${m} ${y} V${y+60} H${miembros[h][0]} V${y+87}"/>`).join('')+
      `<path class="pareja" d="M${x} ${y} H${x2}"/>`;
  }).join('');
  const nodos=listaIds(f).map(id=>{
    const [x,g]=miembros[id], fue=f.deFuera?.includes(id), nombre=personas[id][0];
    return boton('elegirpersona:'+id,`${id==='fermin'?pixel('ic-crown',20):''}${cara(id,56)}<b>${nombre}</b>`,
      'nodo'+(fue?' externo':'')+(ascendientes.has(id)?' camino':''),nombre+(fue?', de otra familia':''),activo(id===elegido)+` style="left:${x}px;top:${g*110+14}px"`);
  }).join('');
  return `<div class="lienzo" style="--alto:${alto}px"><div class="rama" style="width:${ancho}px;height:${alto}px">
    <svg width="${ancho}" height="${alto}" aria-hidden="true">${lineas}</svg>${nodos}</div></div>`;
}
function seleccion() {
  const [nombre,p,edad,rol,ahora]=personas[elegido];
  return `<div class="seleccion" aria-live="polite">${cara(elegido,44)}<div><b>${nombre}</b> · ${rol}
    <p>${pueblos[p].nombre} · ${edad} días</p></div>${boton('veroficio','Ver ficha'+icono('ir'),'ver')}</div>`;
}
function arbol() {
  const f=familias[familia];
  return `<header class="cabecera">${pixel('menu-kin',40)}<h1>Árbol genealógico</h1>${cerrar()}</header>
    <div class="interior ${eligiendo?'eligiendo':''}">${buscador()}
    <div class="arbol-actual"><div class="nombre-familia"><div><h3>${tituloFamilia(f)}</h3><p>${cuenta(f)}</p></div>
      ${boton('elegir','Familias'+icono('abajo'),'elegir')}</div>
      ${diagrama(f)}
      <div class="controles"><div class="clave"><i></i>Pareja ${f.deFuera?'<i></i>De otra familia':''}</div>
        ${boton('menos',icono('menos'),'cuadrado','Alejar')}
        ${boton('mas',icono('mas'),'cuadrado','Acercar')}
        ${boton('ajustar',icono('ajustar')+'Ajustar','ajustar')}</div>
      ${seleccion()}
    </div></div>`;
}
function recentrar(){
  zoom=1;centroX=centroY=0;
}
function verFamilia(id){
  elegido=id;familia=familias.findIndex(f=>id in f.miembros && !f.deFuera?.includes(id));
  buscar='';filtro=-1;eligiendo=false;recentrar();
}
function accionArbol(cmd,k){
  if(cmd==='veroficio'){
    pueblo=personas[elegido][1];vista='oficios';detalle=['persona',elegido,'arbol'];
    pintar('volver');return;
  }
  if(cmd==='mas'||cmd==='menos'||cmd==='ajustar'){
    if(cmd==='ajustar')recentrar();
    else zoom=Math.max(0.65,Math.min(3,zoom*(cmd==='mas'?1.24:1/1.24)));
    ajustarArbol();return;
  }
  const lista=document.querySelector('.opciones'), y=lista.scrollTop;
  if(cmd==='elegirpersona')elegido=k;
  if(cmd==='elegir')eligiendo=!eligiendo;
  if(cmd==='limpiar'){buscar='';filtro=-1;}
  if(cmd==='filtro')filtro=+k;
  if(cmd==='familia') {
    familia=+k;
    const f=familias[familia];
    elegido=listaIds(f).find(id=>buscar && normal(personas[id][0]).includes(normal(buscar)))??listaIds(f)[0];
    eligiendo=false;recentrar();
  }
  pintar(cmd+(!k?'':':'+k));
  if(cmd!=='limpiar' && cmd!=='filtro')document.querySelector('.opciones').scrollTop=y;
  if(cmd==='familia'||cmd==='elegir'||cmd==='elegirpersona')mostrarSeleccion();
}
function mostrarSeleccion(){
  const marcada=paneles.querySelector('.familia[aria-pressed=true]');
  if(marcada?.clientHeight)marcada.scrollIntoView({block:'nearest'});
}
function ajustarArbol(){
  const marco=document.querySelector('.lienzo'), rama=document.querySelector('.rama');
  if(!marco?.clientWidth)return;
  const s=zoom*Math.min(1.16,(marco.clientWidth-8)/rama.offsetWidth,(marco.clientHeight-8)/rama.offsetHeight);
  const limitar=(v,largo,disponible)=>{
    const margen=Math.max(0,(largo*s-disponible)/2+8);
    return Math.max(-margen,Math.min(margen,v));
  };
  centroX=limitar(centroX,rama.offsetWidth,marco.clientWidth);
  centroY=limitar(centroY,rama.offsetHeight,marco.clientHeight);
  rama.style.transform=`translate(calc(-50% + ${centroX}px),calc(-50% + ${centroY}px)) scale(${s})`;
}
function activarArbol(){
  const input=paneles.querySelector('input');
  input.value=buscar;
  input.oninput=()=>{buscar=input.value;paneles.querySelector('.opciones').innerHTML=opciones();};
  const marco=paneles.querySelector('.lienzo');
  let inicio;
  marco.onpointerdown=e=>{inicio=[e.clientX,e.clientY,centroX,centroY];};
  marco.onpointermove=e=>{
    if(!inicio||!e.buttons)return;
    const dx=e.clientX-inicio[0],dy=e.clientY-inicio[1];
    if(Math.hypot(dx,dy)<5)return;
    marco.setPointerCapture(e.pointerId);
    centroX=inicio[2]+dx;centroY=inicio[3]+dy;ajustarArbol();
  };
  marco.onpointerup=marco.onpointercancel=()=>{inicio=null;};
  ajustarArbol();
  mostrarSeleccion();
}
