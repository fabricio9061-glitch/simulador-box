// Las tumbas (Structure de tipo 'memorial'). Las levantan los que entierran o queman a un muerto: world/farewell.js.
export function memorialOf(w, name) {
  for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (s.kind === 'memorial' && s.of === name) return e; }
  return null;
}
