import type { RoutineReceipt } from 'lib/routine';

type Entry = { receipt?: RoutineReceipt; created: number };
const store = 'requests';

// A single read/write transaction claims an ID across tabs, even before a cart cookie exists.
function openHistory() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('hevoluta-routines', 1);
    open.onupgradeneeded = () => open.result.createObjectStore(store);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
}

function claim(db: IDBDatabase, key: string): Promise<Entry | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const history = tx.objectStore(store);
    const previous = history.get(key);
    previous.onsuccess = () => {
      if (!previous.result) history.add({ created: Date.now() }, key);
    };
    tx.oncomplete = () => resolve(previous.result);
    tx.onabort = () => reject(tx.error);
  });
}

function record(db: IDBDatabase, key: string, receipt: RoutineReceipt | null) {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const history = tx.objectStore(store);
    if (receipt) history.put({ receipt, created: Date.now() }, key);
    else history.delete(key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

export async function importOnce(
  key: string,
  apply: () => Promise<RoutineReceipt & { retryable?: boolean }>
): Promise<RoutineReceipt> {
  const run = async () => {
    const db = await openHistory();
    try {
      let previous = await claim(db, key);
      // A browser without Web Locks can encounter another tab still awaiting Shopify.
      while (
        !navigator.locks &&
        previous &&
        !previous.receipt &&
        Date.now() - previous.created < 15000
      ) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        previous = await claim(db, key);
      }
      if (previous) {
        if (previous.receipt) return { ...previous.receipt, repeated: true };
        return {
          lines: [],
          message:
            'La richiesta precedente è stata interrotta. Controlla il carrello prima di confermare una nuova selezione dalla guida.'
        };
      }
      // Never replay an ambiguous write after a lost response or a navigation.
      const result = await apply();
      await record(db, key, result.retryable ? null : result);
      return result;
    } finally {
      db.close();
    }
  };

  return navigator.locks ? navigator.locks.request('hevoluta-routine', run) : run();
}
