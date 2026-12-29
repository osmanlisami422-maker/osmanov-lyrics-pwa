// Dual-layer permanent Library store:
// 1) Server disk storage (/api/library) — persists forever across restarts & shared on Wi-Fi
// 2) IndexedDB mirror (osmanovLyricsDB) — keeps saved songs playable even when offline!

const LibraryStore = (() => {
  const DB_NAME = 'osmanovLyricsDB';
  const DB_VERSION = 1;
  const META_STORE = 'items';
  const BLOB_STORE = 'blobs';
  const MAX_IDB_BLOB_BYTES = 80 * 1024 * 1024; // cache audio blobs <= 80 MB offline

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return dbPromise;
  }

  async function idbPutMeta(item) {
    const db = await openDB();
    if (!db) return;
    return new Promise((resolve) => {
      const tx = db.transaction(META_STORE, 'readwrite');
      tx.objectStore(META_STORE).put(item);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async function idbPutBlob(key, blob) {
    if (!blob || blob.size > MAX_IDB_BLOB_BYTES) return;
    const db = await openDB();
    if (!db) return;
    return new Promise((resolve) => {
      const tx = db.transaction(BLOB_STORE, 'readwrite');
      tx.objectStore(BLOB_STORE).put(blob, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async function idbGetBlob(key) {
    const db = await openDB();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(BLOB_STORE, 'readonly');
      const req = tx.objectStore(BLOB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async function idbGetAllMeta() {
    const db = await openDB();
    if (!db) return [];
    return new Promise((resolve) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).getAll();
      req.onsuccess = () => {
        const arr = Array.isArray(req.result) ? req.result : [];
        arr.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(arr);
      };
      req.onerror = () => resolve([]);
    });
  }

  async function idbDelete(id) {
    const db = await openDB();
    if (!db) return;
    return new Promise((resolve) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite');
      tx.objectStore(META_STORE).delete(id);
      tx.objectStore(BLOB_STORE).delete(`${id}:audio`);
      tx.objectStore(BLOB_STORE).delete(`${id}:cover`);
      tx.objectStore(BLOB_STORE).delete(`${id}:video`);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  function makeLocalId() {
    return `trk_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  }

  async function list() {
    try {
      const resp = await fetch('./api/library', { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (data && data.ok && Array.isArray(data.items)) {
        // Mirror metadata to IndexedDB so offline mode sees server tracks too
        for (const item of data.items) {
          await idbPutMeta({ ...item, _source: 'server' });
        }
        return {
          items: data.items,
          collections: data.collections || ['Ümumi', 'Sevimlilər'],
          online: true
        };
      }
    } catch {
      // Offline fallback to IndexedDB
    }
    const localItems = await idbGetAllMeta();
    const colSet = new Set(['Ümumi', 'Sevimlilər']);
    for (const it of localItems) {
      if (it.collection) colSet.add(it.collection);
    }
    return {
      items: localItems,
      collections: Array.from(colSet),
      online: false
    };
  }

  async function save(metaInput, files = {}) {
    let savedItem = null;
    let savedToServer = false;

    try {
      const resp = await fetch('./api/library/item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metaInput)
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (!data.ok || !data.item) throw new Error(data.error || 'Saxlanma xətası');
      savedItem = data.item;
      savedToServer = true;

      for (const kind of ['audio', 'cover', 'video']) {
        const f = files[kind];
        if (!f) continue;
        const up = await fetch(`./api/library/item/${encodeURIComponent(savedItem.id)}/file/${kind}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-File-Name': encodeURIComponent(f.name || `${kind}`)
          },
          body: f
        });
        if (up.ok) {
          const upData = await up.json();
          if (upData.ok && upData.item) savedItem = upData.item;
        }
      }
    } catch {
      // Offline fallback: save locally inside IndexedDB
      const now = Date.now();
      savedItem = {
        ...metaInput,
        id: metaInput.id || makeLocalId(),
        hasAudio: Boolean(files.audio || metaInput.hasAudio),
        hasCover: Boolean(files.cover || metaInput.hasCover),
        hasVideo: Boolean(files.video || metaInput.hasVideo),
        audioName: files.audio ? files.audio.name : (metaInput.audioName || ''),
        audioSize: files.audio ? files.audio.size : (metaInput.audioSize || 0),
        createdAt: metaInput.createdAt || now,
        updatedAt: now,
        _source: 'local'
      };
    }

    // Mirror locally in IndexedDB so it stays available even without server
    await idbPutMeta(savedItem);
    if (files.audio) await idbPutBlob(`${savedItem.id}:audio`, files.audio);
    if (files.cover) await idbPutBlob(`${savedItem.id}:cover`, files.cover);
    if (files.video) await idbPutBlob(`${savedItem.id}:video`, files.video);

    return { item: savedItem, server: savedToServer };
  }

  async function remove(id) {
    let serverOk = false;
    try {
      const resp = await fetch(`./api/library/item/${encodeURIComponent(id)}`, { method: 'DELETE' });
      serverOk = resp.ok;
    } catch {}
    await idbDelete(id);
    return serverOk;
  }

  async function getFileUrl(item, kind) {
    const hasFlag = kind === 'audio' ? item.hasAudio : kind === 'cover' ? item.hasCover : item.hasVideo;
    if (!hasFlag) return { url: '', isObjectUrl: false };

    // First try local IndexedDB blob (instant & works offline)
    const blob = await idbGetBlob(`${item.id}:${kind}`);
    if (blob) {
      return { url: URL.createObjectURL(blob), isObjectUrl: true, blob };
    }

    // Otherwise stream directly from the server with HTTP Range support
    return {
      url: `./api/library/file/${encodeURIComponent(item.id)}/${kind}?v=${item.updatedAt || 1}`,
      isObjectUrl: false,
      blob: null
    };
  }

  return { list, save, remove, getFileUrl };
})();

window.LibraryStore = LibraryStore;
