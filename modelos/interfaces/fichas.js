// Los símbolos de los medidores son los de SHAPE en src/ui/card.js.
const formas = {
  hp: '<path d="M12 20s-7-4.4-9-8.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 9 4.4C19 15.6 12 20 12 20z"/>',
  food: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2.5-2 6.5 0 8v10"/>',
  nrg: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  sleep: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500zM15 4h5l-5 5h5"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2"/>',
  water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  pals: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c0-3 2-5 5-5s5 2 5 5m-2 0c0-3 2-5 5-5s5 2 5 5"/>',
  fat: '<ellipse cx="12" cy="13" rx="8" ry="7"/><path d="M9 11h.01M15 11h.01"/>',
  life: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
  warm: '<path d="M10 13V5a2 2 0 0 1 4 0v8a4.5 4.5 0 1 1-4 0zM12 9v8M18 5h3M18 9h3"/>',
  calma: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  calm: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>',
  home: '<path d="M3 12l9-8 9 8M6 10v10h12V10M10 20v-6h4v6"/>',
  sword: '<path d="M20 4 9 15M20 4v4L11 17M20 4h-4L7 13M5 13l6 6M8 16l-5 5"/>',
  fire: '<path d="M12 22c-4 0-7-3-7-7 0-3 2-4 3-7 1 1 2 2 2 3 1-3 1-6 4-9 0 5 5 7 5 13 0 4-3 7-7 7z"/>',

  cerrar:'<path d="m6 6 12 12M18 6 6 18"/>',
  seguir:'<path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4"/><circle cx="12" cy="12" r="3"/>',
  volver:'<path d="M14 6l-6 6 6 6"/>', ir:'<path d="M10 6l6 6-6 6"/>',
  abajo:'<path d="M6 9l6 6 6-6"/>', mas:'<path d="M5 12h14M12 5v14"/>', menos:'<path d="M5 12h14"/>',
  buscar:'<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>',
  ajustar:'<path d="M3 9V4h5M16 4h5v5M21 15v5h-5M3 15v5h5"/>',
  comparar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
  camino:'<path d="M3 12h18m-6-6 6 6-6 6"/>'
};
const icono = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${formas[k]}</svg>`;
const png = k => window.arte?.[k] ?? 'arte/'+k+'.png';
const pixel = (k,t=28) => `<img width="${t}" height="${t}" src="${png(k)}" alt="">`;
const boton = (cmd, contenido, clase='', etiqueta='', atributos='') =>
  `<button type="button" data-ir="${cmd}" class="${clase}" ${etiqueta ? `aria-label="${etiqueta}" title="${etiqueta}"` : ''} ${atributos}>${contenido}</button>`;
const activo = elegido => `aria-pressed="${elegido}"`;
const cerrar = () => boton('cerrar',icono('cerrar'),'cuadrado cerrar','Cerrar');
const plegar = () => detalle||comparando()?'':boton('plegar',icono('menos'),'cuadrado plegar','Plegar ficha');
const atras = () => boton('volver',icono('volver')+'Volver','atras');
const bandera = (p,t=22) => pixel('bandera-'+pueblos[p].bandera,t);
const cara = (id,t=38) => `<span class="cara p${personas[id][1]}" style="--lado:${t}px">${pixel(id,t)}</span>`;
function titulo(nombre,sub,foto) {
  return `<header class="cabecera">${foto}<div><h1>${nombre}</h1><p>${sub}</p></div>${plegar()}${cerrar()}</header>`;
}
const pestanas = p => `<div class="banderas" role="group" aria-label="Pueblo">${pueblos.map((q,i)=>
  boton('pueblo:'+i,bandera(i)+q.nombre,'','',activo(i===p))).join('')}</div>`;
const enlace = (cmd,ico,texto) => boton(cmd,pixel(ico,24)+texto,'enlace');
const par = (...botones) => `<div class="par">${botones.join('')}</div>`;
const fila = (cmd,contenido,estilo='') => boton(cmd,contenido+icono('ir'),'fila '+estilo);
const etiqueta = texto => `<h2>${texto}</h2>`;

function escena(a,n) {
  const seguir = foco===n;
  return `<div class="escena">
    <div class="globo">${a.globo}</div>
    <img class="alce ${a.imagen}" src="${png(a.imagen+'-3x')}" alt="">
    <div class="mandos">${boton('seguir',icono('seguir'),'cuadrado',seguir?'Dejar de seguir':'Seguir en el mapa',activo(seguir))}${plegar()}${cerrar()}</div>
    ${boton('ayuda:estado',pixel(a.estado,21),'estado',n?'Alegría':'Dormido',activo(ayuda==='estado' && animal===n))}
  </div>`;
}
function necesidad(a,i) {
  const [nombre,k,color]=medidas[i], num=a.valores[i], valor=i===7?num+'°':num;
  const nivel=i===7?50:num;
  return boton('ayuda:'+i,`<span style="--tinte:${color};--nivel:${nivel}%">${icono(k)}</span>${valor}`,
    'medida'+(i===3 && num<50?' aviso':''),nombre+' · '+valor,activo(ayuda===String(i) && animales[animal]===a));
}
function fauna(n) {
  const a=animales[n], tema=detalle?.[1];
  const cab=escena(a,n)+`<div class="placa">
    ${comparando()?'':boton('otro',icono('volver'),'cuadrado','Alce anterior')}
    <div><h1>${a.nombre}</h1><p>${a.datos}</p></div>
    ${comparando()?'':boton('otro',icono('ir'),'cuadrado','Alce siguiente')}
  </div>`;
  if(detalle) {
    const [titulo,uno,dos]=a.hojas[tema];
    return cab+`<div class="contenido hoja">${atras()}<h2>${pixel(temas[tema][1],32)}${titulo}</h2>
      <p>${uno}</p><p>${dos}</p>${par(...[7,1].map(i=>{const j=(+tema+i)%8;return enlace('tema:'+j,temas[j][1],temas[j][0])}))}</div>`;
  }
  let nombre=a.accion, texto=a.motivo;
  const conDato=ayuda!==null && n===animal;
  if(conDato) {
    if(ayuda==='estado') {
      nombre=n?'Alegría':'Dormido';
      texto=n?'El llamado de otro alce la puso de buen ánimo.':'Duerme con los ojos cerrados. Todavía puede oír.';
    } else {
      nombre=medidas[ayuda][0]+' · '+a.valores[ayuda]+(ayuda==='7'?'°':'');
      texto=medidas[ayuda][3];
    }
  }
  return cab+`<div class="contenido animal">
    <div class="accion ${conDato?'explica':''}" aria-live="polite"><strong>${nombre}</strong><p>${texto}</p>
      ${conDato?boton('omitir',icono('cerrar'),'cuadrado','Volver a la actividad'):''}</div>
    <div class="medidas">${medidas.map((m,i)=>necesidad(a,i)).join('')}</div>
    <div class="temas">${temas.map(([txt,k],i)=>boton('tema:'+i,pixel(k,28)+txt)).join('')}</div>
  </div>`;
}

function lista() {
  return titulo('Pueblos','2 pueblos · 12 personas',pixel('menu-home',46))+
  `<div class="contenido pueblos">${pueblos.map((q,p)=>{
    const [ico,alerta]=q.avisos[0];
    return `<section class="poblado">
      ${fila('avisos:'+p,`${bandera(p,32)}<div><h3>${q.nombre} ${p?pixel('ic-crown',20):''}</h3>
        <p>${pixel('ic-pals',18)} 6 personas <i></i> ${pixel('ic-wheat',18)} Comida para ${q.dias} días</p></div>`)}
      ${boton('avisos:'+p,`${pixel(ico,22)}<span>${alerta}</span><b>+${q.avisos.length-1}</b>`,'alerta p'+p,'Ver todos los avisos de '+q.nombre)}
      ${par(enlace('oficios:'+p,'menu-jobs','Oficios'),enlace('reinos:'+p,'menu-realms','Reino'))}
    </section>`;
  }).join('')}</div>`;
}
function avisos(p) {
  const q=pueblos[p];
  return titulo(q.nombre,'6 personas · '+q.avisos.length+' avisos',bandera(p,40))+
    `<div class="contenido">${atras()}${etiqueta('Lo que hace falta')}
      ${q.avisos.map(([ic,t,d])=>`<div class="fila aviso-pueblo">${pixel(ic,27)}<div><b>${t}</b><p>${d}</p></div></div>`).join('')}
      ${par(enlace('oficios:'+p,'menu-jobs','Oficios'),enlace('reinos:'+p,'menu-realms','Reino'))}
    </div>`;
}
function oficios(p) {
  const gente=Object.entries(personas).filter(([,q])=>q[1]===p);
  return titulo('Oficios',pueblos[p].nombre+' · '+gente.length+' personas',pixel('menu-jobs',46))+
    `<div class="contenido">${pestanas(p)}<p class="libres">Cambian de oficio según lo que hace falta.</p>
    <div class="lista-gente">${gente.map(([id,[nombre,,edad,trabajo,ahora,ic]])=>
      fila('persona:'+id,`${cara(id)}<div><b>${nombre}</b><p>${pixel(ic,17)}${trabajo}</p></div>
      <span class="actividad ${id==='bianco'?'rojo':''}">${ahora}</span>`)).join('')}</div></div>`;
}
function persona(id) {
  const [nombre,p,edad,rol,ahora,ic]=personas[id];
  return titulo(nombre,pueblos[p].nombre+' · '+edad+' días', cara(id,50))+
    `<div class="contenido hoja">${atras()}<h2>${pixel(ic)}${rol}</h2>
      <p>${ahora}. ${id==='bianco'?'No hay sanador en el pueblo.':''}</p>
      ${viajes.filter(([quien])=>id===quien).map(v=>`<p>${v[2]}</p>`).join('')}
      ${enlace('verfamilia:'+id,'menu-kin','Ver en el árbol')}</div>`;
}
function reinos(p) {
  const q=pueblos[p], vecino=pueblos[1-p];
  const encabezado=titulo('Reinos',(p?'Rey Fermín':'Vocera Mía')+' · 1 pueblo',cara(q.guia,48));
  const texto=ayuda===null?'En paz con todos, sin aliados':tratados[ayuda][3];
  return encabezado+`<div class="contenido reinos">${pestanas(p)}
    <div class="totales">${tratados.map(([texto,n,k],i)=>
      boton('ayuda:'+i,`<b>${icono(k)}${n}</b>${texto}`,'','',activo(ayuda===String(i)))).join('')}</div>
    <div class="paz" aria-live="polite">${texto}</div>
    <div class="relacion">
      <h3>${bandera(1-p)}${p?'Pueblo':'Reino'} de ${vecino.nombre}<span>Neutral</span></h3>
      <div class="regla">Enemigos<i></i>Amigos</div>
    </div>
    ${etiqueta('Comercio en camino')}
    ${viajes.map(([id,carga],i)=>fila('viaje:'+i,`${cara(id)}<div><b>${personas[id][0]} ${icono('camino')} ${pueblos[1-i].nombre}</b><p>${carga}</p></div>`,'comercio')).join('')}
  </div>`;
}
function viaje(i) {
  const [id,,texto]=viajes[i];
  return titulo(personas[id][0],'Viaje de comercio',cara(id,48))+`<div class="contenido hoja">${atras()}
    <h2>${bandera(+i)}${pueblos[i].nombre} ${icono('camino')} ${bandera(1-i)}${pueblos[1-i].nombre}</h2>
    <p>${texto}</p>${enlace('verfamilia:'+id,'menu-kin','Ver en el árbol')}</div>`;
}
