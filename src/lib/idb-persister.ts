// حفظ كاش البيانات في IndexedDB بدل localStorage
// (localStorage حده حوالي 5 ميجا وبيتملي بسرعة بالصور والتحضيرات، فالحفظ كان بيفشل وبيظهر التطبيق فاضي بدون نت)
import type { PersistedClient, Persister } from "@tanstack/react-query-persist-client";

const DB_NAME = "angel-rewards-offline";
const STORE = "kv";
const KEY = "react-query-cache";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export function createIdbPersister(): Persister {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: PersistedClient | null = null;
  return {
    persistClient: async (client) => {
      // تجميع الحفظ كل ثانية علشان ما يبطّأش التطبيق
      pending = client;
      if (timer) return;
      timer = setTimeout(async () => {
        timer = null;
        const data = pending;
        pending = null;
        try { await run("readwrite", (s) => s.put(data, KEY)); } catch (e) { console.warn("تعذّر حفظ الكاش بدون نت", e); }
      }, 1000);
    },
    restoreClient: async () => {
      try { return (await run<PersistedClient | undefined>("readonly", (s) => s.get(KEY))) ?? undefined; }
      catch { return undefined; }
    },
    removeClient: async () => {
      try { await run("readwrite", (s) => s.delete(KEY)); } catch {}
    },
  };
}