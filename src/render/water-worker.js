// El hilo aparte del agua: recibe el mapa cuando cambia y arma cada cuadro de olas entero (water-motion.js), sin frenar al dibujo.
import { setWater, begin, advance } from './water-motion.js?v=911';
self.onmessage = ({ data }) => {
  if (data.water) { setWater(data.water); return; }
  const job = begin(data.job, data.buf); while (!advance(job));
  self.postMessage({ key: job.key, id: job.id, buf: job.buf }, [job.buf.px.buffer, job.buf.raw.buffer]);
};
