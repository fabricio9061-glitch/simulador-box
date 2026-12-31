// La barra inferior permite recorrer las propuestas sin arrancar el simulador.
const paneles=document.querySelector('#paneles'), barra=document.querySelector('#barra');
const mapa=document.querySelector('#mapa'), mundo=document.querySelector('#mundo');
const modelos={
  fauna:['Fauna','hembra'], pueblos:['Pueblos','menu-home'], oficios:['Oficios','menu-jobs'],
  reinos:['Reinos','menu-realms'], arbol:['Árbol','menu-kin']
};
let vista='fauna', animal=0, pueblo=0, ayuda=null, detalle=null, foco=null, juntos=false;
let plegada=false;
function admite(v) {
  return v!=='arbol' && v!=='mapa' && innerHeight>520 && innerWidth>=(v==='fauna'?810:1140);
}
const comparando=()=>juntos && admite(vista);
function leerRuta() {
  const ruta=location.hash.slice(1)||'comparar';
  animal=+(ruta==='hembra');
  vista=Object.hasOwn(modelos,ruta)||ruta==='mapa'?ruta:ruta==='civilizaciones'?'pueblos':'fauna';
  juntos=['comparar','civilizaciones'].includes(ruta);
  plegada=eligiendo=false;
  ayuda=detalle=foco=null;
  pintar();
}
function navegar(v,comparar=false) {
  const ruta=comparar?(v==='fauna'?'comparar':'civilizaciones'):v==='fauna' && animal?'hembra':v;
  if(location.hash==='#'+ruta) leerRuta();
  else location.hash=ruta;
}
function navegador() {
  const tabs=Object.entries(modelos).map(([k,[txt,ic]])=>
    boton('nav:'+k,pixel(ic,30)+txt,'','',activo(k===vista))).join('');
  const juntos=admite(vista)?boton('comparar',icono('comparar')+(comparando()?'Separar':'Comparar'),'comparar','',activo(comparando())):'';
  barra.innerHTML=tabs+juntos;
}
function terreno() {
  const cerca=foco!==null;
  document.body.classList.toggle('cerca',cerca);
  document.body.classList.toggle('juntos',comparando());
  document.body.classList.toggle('libre',vista==='mapa');
  mapa.innerHTML=(vista==='fauna'||cerca) && !comparando()?
    boton('situar',`<img src="${png(animales[animal].imagen)}" alt="">`,'en-mapa','Ver alce'):'';
  mundo.innerHTML=cerca?boton('soltar',icono('seguir')+'Siguiendo · '+animales[animal].nombre+icono('cerrar'),'siguiendo','Dejar de seguir'):'';
}
function modelo(v,n=animal) {
  if(plegada){
    const [titulo,ico]=modelos[v],a=animales[n],aldea=pueblos[pueblo].nombre;
    const linea={fauna:a.accion,pueblos:'2 pueblos · 12 personas',oficios:aldea+' · 6 personas',reinos:aldea+' · En paz'};
    const abrir=boton('plegar',pixel(v==='fauna'?a.imagen:ico,38)+`<span><b>${v==='fauna'?a.nombre:titulo}</b>${linea[v]}</span>`+icono('mas'),'ampliar','Ampliar ficha');
    return `<div class="mini">${abrir}${cerrar()}</div>`;
  }
  if(detalle?.[0]==='avisos') return avisos(pueblo);
  if(detalle?.[0]==='persona') return persona(detalle[1]);
  if(detalle?.[0]==='viaje') return viaje(detalle[1]);
  if(v==='fauna') return fauna(n);
  if(v==='pueblos') return lista();
  if(v==='oficios') return oficios(pueblo);
  if(v==='reinos') return reinos(pueblo);
  if(v==='arbol') return arbol();
}
function pintar(restaurar='') {
  navegador();
  terreno();
  const vistas=comparando()?(vista==='fauna'?['fauna','fauna']:['pueblos','oficios','reinos']):vista==='mapa'?[]:[vista];
  paneles.innerHTML=vistas.map((v,i)=>{
    const n=comparando()?i:animal;
    return `<article aria-label="${v==='fauna'?animales[n].nombre:modelos[v][0]}" class="panel ${v}" data-vista="${v}" data-n="${n}">${modelo(v,n)}</article>`;
  }).join('');
  if(vista==='arbol') activarArbol();
  if(restaurar) (paneles.querySelector(`[data-n="${animal}"] [data-ir="${restaurar}"]`) ||
      document.querySelector(`[data-ir="${restaurar}"]`))?.focus({preventScroll:true});
}
function volver() {
  if(foco!==null){foco=null; pintar('seguir'); return;}
  if(ayuda!==null){const anterior=ayuda; ayuda=null; pintar('ayuda:'+anterior);return;}
  if(plegada){plegada=false;pintar('plegar');return;}
  if(detalle){
    const cmd=detalle.join(':');
    if(detalle[2]==='arbol')vista='arbol';
    detalle=null;pintar(cmd);return;
  }
  if(vista==='arbol' && eligiendo){eligiendo=false;pintar('elegir');return;}
  navegar('mapa');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-ir]');
  if(!b)return;
  const [cmd,k]=b.dataset.ir.split(':'), card=b.closest('.panel');
  if(cmd==='nav'){navegar(k);return;}
  if(cmd==='comparar'){navegar(vista,!comparando());return;}
  if(cmd==='cerrar'){navegar('mapa');return;}
  if(cmd==='omitir'){ayuda=null;pintar();return;}
  if(cmd==='plegar'){plegada=!plegada;pintar('plegar');return;}
  if(cmd==='volver'||cmd==='soltar'){volver();return;}
  if(card?.dataset.vista==='arbol'){accionArbol(cmd,k);return;}
  const n=+(card?.dataset.n??animal);
  if(cmd==='otro'){animal=1-animal;navegar('fauna');return;}
  if(cmd==='situar'){if(foco===null){foco=animal;pintar();}else volver();return;}
  if(cmd==='pueblo'){pueblo=+k;ayuda=null;pintar(b.dataset.ir);return;}
  if(cmd==='ayuda'){
    if(detalle)detalle=null;
    ayuda=ayuda===k && animal===n ? null : k;
    animal=n; pintar(b.dataset.ir);return;
  }
  if(cmd==='verfamilia'){verFamilia(k);navegar('arbol');return;}
  if(cmd==='oficios'||cmd==='reinos'){pueblo=+k;navegar(cmd);return;}
  if(card)vista=card.dataset.vista;
  if(comparando())history.replaceState(null,'','#'+(vista==='fauna'&&n?'hembra':vista));
  animal=n;ayuda=null;juntos=false;
  if(cmd==='seguir') foco=foco===n?null:n;
  else {
    if(cmd==='avisos')pueblo=+k;
    detalle=[cmd,k];foco=null;
  }
  pintar(cmd==='seguir'?'seguir':'volver');
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !(e.target.type==='search' && e.target.value))volver();
});
let conEspacio;
function ajustar(){
  const nuevo=admite(vista);
  if(nuevo!==conEspacio){conEspacio=nuevo; pintar();}
  else if(vista==='arbol') ajustarArbol();
}
window.addEventListener('resize',ajustar);
window.addEventListener('hashchange',leerRuta);
leerRuta();
conEspacio=admite(vista);
