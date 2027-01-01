// Las fichas que explican un pueblo (botones Gobierno, Economía, Creencias, Noticias y Jefe de Civilizaciones): qué pasa ahora, por qué y qué puede pasar.
// Los datos los junta world/explain.js; acá solo se arma el HTML. Y la lista para cambiarle el nombre a un pueblo (botón Nombre).
import { chev } from './card.js?v=862';
import { cap, head, pix, row } from './card-bits.js?v=862';
import { cardIcon } from './icons-card.js?v=862';
import { flags, flag, folk, up } from './town-card.js?v=862';
import { TOPICS } from '../world/explain.js?v=862';

const lines = L => L.map(([ic, t, d]) => row(ic, d ? t : cap(t), d)).join('');
const block = (name, L) => (L?.length ? `<div class="cfeel"><h4 class="bh">${name}</h4>${lines(L)}</div>` : '');
// X: lo de explain(); img: la cara de quien manda o el dibujo del botón.
export function topicCard(t, all, topic, X, { img, face }) {
  const top = flags(all, t, `topic="${topic}" data-of`), base = { civ: true, kind: 'topic', img, face, title: TOPICS[topic], sub: up(t), top, line: X ? `${t.name} · ${X.sum}` : t.name };
  if (!X) return { ...base, front: `<div class="cfeel">${row('think', 'Todavía no hay gente grande en este pueblo')}</div>` };
  const gods = (X.gods ?? []).map(g => `<div class="cfeel">${head(g.head)}${lines(g.rows.slice(0, -1))}</div>`).join(''), news = X.items?.length ? `<div class="cfolk">${X.items.map(q => `<button class="crow" data-tab="n-${q.id}">${pix(q.icon)}<span><b>${q.title}</b><small>${q.made ? '<i class="bad">Es un invento</i>' : ''}<i>${q.sub}</i></small></span>${chev}</button>`).join('')}</div>` : '';
  return { ...base, front: `<h3 class="ctask">${topic === 'news' && news ? 'De qué se habla' : X.sum}</h3>${news}${block('Qué pasa ahora', X.now)}${block('Por qué', X.why)}${gods}${block(topic === 'news' ? 'Cómo se enteran' : 'Qué puede pasar', X.next)}${block('Antes de ahora', X.past)}`,
    pages: k => { const q = X.items?.find(q => `n-${q.id}` === k); return q ? { img, face, title: TOPICS[topic], sub: t.name, head: '', html: `<h3 class="ctask">${pix(q.icon)}${q.title}</h3><p class="cread">${q.sub}.</p>${block('Cómo corrió', q.rows)}${block('Qué le pareció a cada uno', q.think)}` } : null; } };
}
// Un pueblo por renglón: al tocarlo se abre su ficha con el nombre listo para escribir.
export const namesCard = (all, img) => ({ civ: true, kind: 'topic', img, title: 'Nombre del pueblo', sub: 'Tocá uno para cambiarle el nombre',
  top: `<div class="cfolk">${all.map(t => `<button class="crow" data-nametown="${t.id}"><img class="pix" src="${flag(t.color)}" alt=""><span><b>${t.name}</b><small>${folk(t.n)}</small></span><img class="pix" src="${cardIcon('scroll')}" alt=""></button>`).join('')}</div>` });
