/* Trazo — Persistencia local 100% privada (IndexedDB + fallback seguro en localStorage) */
(function (root) {
  const DB_NAME = 'trazo_local_db';
  const DB_VER = 1;
  const PREFS_KEY = 'trazo_prefs_v1';
  const SESSION_KEY = 'trazo_session_v1';
  const PROJECTS_LS_KEY = 'trazo_projects_v1';
  const TEMPLATES_LS_KEY = 'trazo_custom_templates_v1';

  function safeLsGet(k) {
    try { return localStorage.getItem(k); } catch (_) { return null; }
  }
  function safeLsSet(k, v) {
    try { localStorage.setItem(k, v); } catch (_) {}
  }
  function safeLsRemove(k) {
    try { localStorage.removeItem(k); } catch (_) {}
  }

  function openDb() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('projects')) {
            db.createObjectStore('projects', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('templates')) {
            db.createObjectStore('templates', { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function listStore(storeName, lsKey) {
    const db = await openDb();
    if (db) {
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).getAll();
          req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
          req.onerror = () => resolve([]);
        } catch (_) { resolve([]); }
      });
    }
    try {
      const arr = JSON.parse(safeLsGet(lsKey) || '[]');
      return Array.isArray(arr) ? arr.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)) : [];
    } catch (_) { return []; }
  }

  async function putStore(storeName, lsKey, item) {
    const db = await openDb();
    if (db) {
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).put(item);
          tx.oncomplete = () => resolve(item);
          tx.onerror = () => resolve(item);
        } catch (_) { resolve(item); }
      });
    }
    const list = await listStore(storeName, lsKey);
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.unshift(item);
    safeLsSet(lsKey, JSON.stringify(list.slice(0, 60)));
    return item;
  }

  async function deleteStore(storeName, lsKey, id) {
    const db = await openDb();
    if (db) {
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) { resolve(false); }
      });
    }
    const list = (await listStore(storeName, lsKey)).filter((x) => x.id !== id);
    safeLsSet(lsKey, JSON.stringify(list));
    return true;
  }

  async function clearAll() {
    safeLsRemove(SESSION_KEY);
    safeLsRemove(PROJECTS_LS_KEY);
    safeLsRemove(TEMPLATES_LS_KEY);
    const db = await openDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(['projects', 'templates'], 'readwrite');
          tx.objectStore('projects').clear();
          tx.objectStore('templates').clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
    }
  }

  const API = {
    loadPrefs() {
      try { return JSON.parse(safeLsGet(PREFS_KEY) || '{}') || {}; } catch (_) { return {}; }
    },
    savePrefs(p) {
      safeLsSet(PREFS_KEY, JSON.stringify(p || {}));
    },
    loadSession() {
      try { return JSON.parse(safeLsGet(SESSION_KEY) || 'null'); } catch (_) { return null; }
    },
    saveSession(state) {
      safeLsSet(SESSION_KEY, JSON.stringify(state));
    },
    listProjects: () => listStore('projects', PROJECTS_LS_KEY),
    saveProject: (proj) => putStore('projects', PROJECTS_LS_KEY, proj),
    deleteProject: (id) => deleteStore('projects', PROJECTS_LS_KEY, id),
    listCustomTemplates: () => listStore('templates', TEMPLATES_LS_KEY),
    saveCustomTemplate: (tpl) => putStore('templates', TEMPLATES_LS_KEY, tpl),
    deleteCustomTemplate: (id) => deleteStore('templates', TEMPLATES_LS_KEY, id),
    clearAll
  };

  root.Trazo = root.Trazo || {};
  root.Trazo.Storage = API;
})(typeof window !== 'undefined' ? window : globalThis);
