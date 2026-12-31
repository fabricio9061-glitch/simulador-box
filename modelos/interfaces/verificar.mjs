// Prueba el HTML portable con Playwright igual que las pruebas en herramientas/.
// node verificar.mjs Wildmote-modelos.html
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const { chromium } = createRequire(import.meta.url)('playwright');
const archivo = readFileSync(process.argv[2] || 'Wildmote-modelos.html','utf8');
const navegador = await chromium.launch();
const pagina = await navegador.newPage({hasTouch:true});
const fallos = [];
pagina.on('pageerror', err => fallos.push(err.message));
pagina.on('request', r => fallos.push('Recurso externo '+r.url().slice(0,80)));
try {
  await pagina.setContent(archivo);
  await pagina.evaluate(()=>document.fonts.ready);
  const pantallas = [[320,568],[360,640],[375,667],[390,844],[430,932],[568,320],[667,375],[844,390],[768,1024],[1280,720],[1440,900],[1902,831]];
  for(const [width,height] of pantallas) {
    await pagina.setViewportSize({width,height});
    const errores=await pagina.evaluate(async()=>{
      const lista=[];
      const error=s=>lista.push([innerWidth,innerHeight,vista,s]);
      const rect=x=>x.getBoundingClientRect();
      const pisan=(a,b)=>a.left<b.right-.5 && a.right>b.left+.5 && a.top<b.bottom-.5 && a.bottom>b.top+.5;
      function separados(selector,raiz=document){
        const elementos=[...raiz.querySelectorAll(selector)].filter(e=>rect(e).width);
        for(const [i,uno] of elementos.entries())for(const dos of elementos.slice(i+1)){
          if(pisan(rect(uno),rect(dos)))error('Se pisan '+(uno.dataset.ir||uno.className)+' y '+(dos.dataset.ir||dos.className));
        }
      }
      function revisar(){
        separados('article, #barra');
        separados('#barra button');
        for(const panel of document.querySelectorAll('article')){
          for(const escena of panel.querySelectorAll('.escena'))separados('.alce,.globo,.mandos,.estado',escena);
          separados('button:not(.familia, .nodo, aside button)',panel);
          separados('.nodo',panel);
          separados('.nombre-familia,.seleccion,.controles,.lienzo',panel);
          for(const el of panel.querySelectorAll('.medidas,.temas,.banderas,.cabecera,.poblado,.fila,.arbol-actual,.interior,.controles,.seleccion')){
            if(el.scrollWidth>el.clientWidth+1)error('Ancho de '+el.className);
          }
          if(panel.scrollWidth>panel.clientWidth+1)error('Ancho de ficha');
        }
      }
      for(vista of ['fauna','pueblos','oficios','reinos','arbol']){
        animal=0;juntos=false;ayuda=detalle=null;
        pintar();
        await Promise.all([...document.images].map(img=>img.decode()));
        revisar();
        if(vista==='fauna'){
          animal=1;pintar();revisar();
          const origen=animales[1].globo;
          animales[1].globo='Ese bramido viene de la otra orilla. Voy a rodear el lago para ver quién es.';
          pintar();revisar();animales[1].globo=origen;
        }
        if(vista==='arbol'){
          const nombre=personas.mia[0];
          personas.mia[0]='María de los Nenúfares';
          pintar();revisar();personas.mia[0]=nombre;
          for(familia=1;familia<familias.length;familia++){
            elegido=listaIds(familias[familia])[0];pintar();revisar();
          }
          verFamilia('mia');
        }
      }
      return lista;
    });
    fallos.push(...errores);
  }
  assert.deepEqual(fallos,[]);
  console.log('Sin superposiciones en las escenas y los controles de las '+pantallas.length+' pantallas de prueba.');
} finally { await navegador.close(); }
