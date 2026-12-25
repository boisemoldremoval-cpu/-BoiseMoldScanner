// A stand-in for the artifact runtime's shared database and user identity, so online play can be tested
// with several browser pages that share one store (kept here in node).
export function makeStore() { return {docs: new Map(), leases: new Map(), pages: new Set()}; }
export async function connect(page, store, me, name) {
  store.pages.add(page);
  page.on('close', () => store.pages.delete(page));
  await page.exposeBinding('__dbDump', () => Object.fromEntries(store.docs));
  await page.exposeBinding('__dbWrite', async (src, path, val) => {
    if (val === null) store.docs.delete(path); else store.docs.set(path, val);
    for (const p of store.pages) if (p !== src.page) p.evaluate(([a, b]) => window.__dbRemote && window.__dbRemote(a, b), [path, val]).catch(() => {});
    return true;
  });
  await page.exposeBinding('__dbAcquire', (src, path, holder, ttl) => {
    const now = Date.now(), l = store.leases.get(path);
    if (!l || l.holder === holder || l.until < now) { store.leases.set(path, {holder, until: now + ttl}); return {acquired: true}; }
    return {acquired: false};
  });
  await page.addInitScript(([me, name]) => {
    const cache = new Map(), docL = new Map(), colL = new Map();
    const snapOf = path => ({exists: cache.has(path), id: path.split('/').pop(), data: () => JSON.parse(JSON.stringify(cache.get(path))), metadata: {hasPendingWrites: false}});
    const colOf = c => ({docs: [...cache.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === c.split('/').length + 1).map(snapOf)});
    const fire = path => {
      for (const cb of docL.get(path) || []) setTimeout(() => cb(snapOf(path)), 0);
      const c = path.split('/').slice(0, -1).join('/'); for (const cb of colL.get(c) || []) setTimeout(() => cb(colOf(c)), 0);
    };
    window.__dbRemote = (path, val) => { if (val === null) cache.delete(path); else cache.set(path, val); fire(path); };
    const ready = window.__dbDump().then(all => { for (const [k, v] of Object.entries(all)) cache.set(k, v); });
    const doc = path => ({
      get: async () => { await ready; return snapOf(path); },
      set: async v => { await ready; const val = JSON.parse(JSON.stringify(v)); cache.set(path, val); fire(path); await window.__dbWrite(path, val); },
      delete: async () => { await ready; cache.delete(path); fire(path); await window.__dbWrite(path, null); },
      onSnapshot: (cb) => { ready.then(() => { (docL.get(path) || docL.set(path, []).get(path)).push(cb); cb(snapOf(path)); }); return () => {}; },
      acquire: async ({holder, ttlMs}) => window.__dbAcquire(path, holder, ttlMs),
    });
    const db = {doc, collection: c => ({onSnapshot: cb => { ready.then(() => { (colL.get(c) || colL.set(c, []).get(c)).push(cb); cb(colOf(c)); }); return () => {}; }})};
    const user = {id: async () => me, can: async () => true, profiles: async ids => Object.fromEntries(ids.map(i => [i, {name: i === me ? name : i.replace(/^u-/, '').replace(/^./, x => x.toUpperCase())}]))};
    window.claude = {use: async n => n === 'db' ? db : n === 'user' ? user : null};
  }, [me, name]);
}
