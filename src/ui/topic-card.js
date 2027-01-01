// Las fichas que explican un pueblo (botones Gobierno, Economía, Creencias, Noticias y Jefe de Civilizaciones): qué pasa ahora, por qué y qué puede pasar.
// Los datos los junta world/explain.js; acá solo se arma el HTML.
import { chev, link, pair } from './card.js?v=873';
import { cap, head, pix, row } from './card-bits.js?v=873';
import { flags, up } from './town-card.js?v=873';
import { TOPICS } from '../world/explain.js?v=873';

const lines = L => L.map(([ic, t, d]) => row(ic, d ? t : cap(t), d)).join('');
const block = (name, L) => (L?.length ? `<div class="cfeel"><h4 class="bh">${name}</h4>${lines(L)}</div>` : '');
// Uno que te pide algo: qué le pasa, qué hace tu respuesta, y los botones. Responder usa el poder de verdad (world/prayers.js).
const prayer = (A, t, O) => ({ img: O.faceOf?.(A.e), face: true, title: TOPICS.pray, sub: t.name, head: '', html: `<h3 class="ctask">${pix(A.icon)}${A.title}</h3><p class="cread">${A.note} ${A.sub}.</p>${A.done ? '' : lines([['star', A.does, 'Si respondés:'], ['think', A.if, 'Qué puede pasar:']])}${pair(A.done ? '' : link(`data-hear="${A.e}" data-of="${t.id}"`, 'pray', A.btn), link(`data-see="${A.kin ?? A.e}"`, 'follow', 'Ir a ver'))}` });
// X: lo de explain(); img: la cara de quien manda o el dibujo del botón.
// O: cómo va lo que se les propuso (offerView); offers(x): lo que se les puede proponer (offersFor), x es la noticia.
export function topicCard(t, all, topic, X, { img, face, O, offers }) {
  const top = flags(all, t, `topic="${topic}" data-of`), base = { civ: true, kind: 'topic', img, face, title: TOPICS[topic], sub: up(t), top, line: X ? `${t.name} · ${X.sum}` : t.name };
  if (!X) return { ...base, front: `<div class="cfeel">${row('think', 'Todavía no hay gente grande en este pueblo')}</div>` };
  const gods = (X.gods ?? []).map(g => `<div class="cfeel">${head(g.head)}${lines(g.rows.slice(0, -1))}</div>`).join(''), news = X.items?.length ? `<div class="cfolk">${X.items.map(q => `<button class="crow" data-tab="n-${q.id}">${pix(q.icon)}<span><b>${q.title}</b><small>${q.made ? '<i class="bad">Es un invento</i>' : ''}<i>${q.sub}</i></small></span>${chev}</button>`).join('')}</div>` : '';
  const asks = X.asks?.length ? `<div class="cfeel">${head('Lo que te piden')}<div class="cfolk">${X.asks.map(q => `<button class="crow" data-tab="p-${q.id}">${pix(q.icon)}<span><b>${q.title}</b><small>${q.sub}</small></span>${chev}</button>`).join('')}</div></div>` : '';
  const key = o => `o-${o.k}-${o.x ?? ''}`, grid = Q => `<div class="ideas">${Q.list.map(o => `<button data-tab="${key(o)}">${pix(o.icon)}${o.say}</button>`).join('')}</div>`, wait = O.busy ? 'Ya están pensando una propuesta tuya: esperá a que contesten' : O.other ? `Todavía están pensando «${O.other}»` : '';
  const ask = Q => (wait || (!Q.list.length && !Q.none) ? (wait && Q.list.length ? `<div class="cfeel">${head('Proponerles algo')}${row('think', wait)}</div>` : '') : `<div class="cfeel">${head(topic === 'chief' ? 'Proponer un jefe' : 'Proponerles algo')}${Q.none ? row('info', Q.none) : grid(Q) + row('info', 'Deciden ellos, y pueden decir que no')}</div>`);
  const mine = O.say ? `<div class="cfeel">${head('Lo que les propusiste')}<p class="voice ${O.tone}"><b>«${O.say}»</b> <span>${O.text}</span></p>${lines(O.rows)}</div>` : '', Q = offers(null);
  const send = o => ({ img, face, title: TOPICS[topic], sub: t.name, head: '', html: `<h3 class="ctask">${pix(o.icon)}${o.say}</h3><p class="cread">${o.note}</p>${wait ? row('think', wait) : pair(link(`data-offer="${topic}:${o.k}:${o.x ?? ''}" data-of="${t.id}"`, 'asks', topic === 'chief' ? 'Proponérselo a los soldados' : 'Proponérselo'))}` });
  return { ...base, front: `<h3 class="ctask">${topic === 'news' && news ? 'De qué se habla' : X.sum}</h3>${mine}${asks}${news}${block(topic === 'pray' ? 'Cómo te ven' : 'Qué pasa ahora', X.now)}${block('Por qué', X.why)}${gods}${block(topic === 'news' ? 'Cómo se enteran' : 'Qué puede pasar', X.next)}${topic === 'news' || topic === 'pray' ? '' : ask(Q)}${block('Antes de ahora', X.past)}${block('Propuestas de antes', O.past)}`,
    pages: k => { const A = X.asks?.find(q => `p-${q.id}` === k); if (A) return prayer(A, t, O); const all = [...Q.list, ...(X.items ?? []).flatMap(n => offers(n.id).list)], o = all.find(o => key(o) === k); if (o) return send(o); const q = X.items?.find(q => `n-${q.id}` === k); return q ? { img, face, title: TOPICS[topic], sub: t.name, head: '', html: `<h3 class="ctask">${pix(q.icon)}${q.title}</h3><p class="cread">${q.sub}.</p>${block('Cómo corrió', q.rows)}${ask(offers(q.id))}${block('Qué le pareció a cada uno', q.think)}` } : null; } };
}
