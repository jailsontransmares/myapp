/* Substituto local de window.claude (db e user), só para desenvolvimento.
   Guarda tudo no localStorage deste navegador. Troque por um backend real antes de publicar. */
(() => {
  if (window.claude?.use) return;
  const KEY = 'mt-db', listeners = new Set();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const write = (all) => { localStorage.setItem(KEY, JSON.stringify(all)); listeners.forEach((f) => f()); };
  const UID = 'local', PLAN = `data/users/${UID}/lists/plan/`;
  // Primeira execução: carrega a ficha de ficha.json
  const boot = (async () => {
    if (read()) return;
    const ficha = await fetch('ficha.json').then((r) => r.json());
    write(Object.fromEntries(Object.entries(ficha).map(([d, v]) => [PLAN + d, v])));
  })();
  const query = (path, order, max) => ({
    orderBy: (field, dir = 'asc') => query(path, [field, dir], max),
    limit: (n) => query(path, order, n),
    onSnapshot(next, error) {
      const emit = () => {
        let docs = Object.entries(read() || {}).filter(([p]) => p.slice(0, p.lastIndexOf('/')) === path)
          .map(([p, v]) => ({ id: p.slice(p.lastIndexOf('/') + 1), exists: true, data: () => v }));
        if (order) { const [f, d] = order, s = d === 'desc' ? -1 : 1; docs.sort((a, b) => (a.data()[f] > b.data()[f] ? s : a.data()[f] < b.data()[f] ? -s : 0)); }
        if (max) docs = docs.slice(0, max);
        next({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } });
      };
      boot.then(() => { listeners.add(emit); emit(); }, (e) => error?.({ code: 'unavailable', message: String(e) }));
      return () => listeners.delete(emit);
    },
  });
  const db = {
    collection: (path) => query(path),
    doc: (path) => ({
      set: async (data) => write({ ...read(), [path]: JSON.parse(JSON.stringify(data)) }),
      delete: async () => { const all = { ...read() }; delete all[path]; write(all); },
    }),
  };
  addEventListener('storage', (e) => e.key === KEY && listeners.forEach((f) => f()));
  window.claude = { use: async (name) => (name === 'db' ? db : name === 'user' ? { id: async () => UID } : null) };
})();
