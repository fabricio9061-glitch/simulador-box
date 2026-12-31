// node modelos/interfaces/empaquetar.mjs destino.html
// Produce una copia para revisar sin conexión, con las dos fuentes y sus licencias.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const leer = (archivo,cod='utf8')=>readFileSync(new URL(archivo,import.meta.url),cod);
const datos = (archivo,tipo)=>'data:'+tipo+';base64,'+leer(archivo,'base64');
const imagenes = Object.fromEntries(readdirSync(new URL('arte/',import.meta.url))
  .filter(nombre=>nombre.endsWith('.png')).map(nombre=>[nombre.slice(0,-4),datos('arte/'+nombre,'image/png')]));
let css = leer('estilo.css').replace('arte/nieve.png',imagenes.nieve)
  .replace('arte/pinos.webp',datos('arte/pinos.webp','image/webp'));
for(const fuente of ['Tiny5','Inter']){
  const url='../../assets/fonts/'+fuente;
  css=css.replace(url+'.woff2',datos(url+'.woff2','font/woff2'))+'\n/* '+leer(url+'-OFL.txt')+' */';
}
const html=leer('index.html')
  .replace('<link rel="stylesheet" href="estilo.css">',()=>`<style>${css}</style><script>window.arte=${JSON.stringify(imagenes)};</script>`)
  .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,f)=>`<script>${leer(f)}</script>`);
writeFileSync(process.argv[2]||'Wildmote-modelos.html',html);
