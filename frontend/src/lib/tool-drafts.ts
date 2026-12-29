
const DB_NAME = "imageverse-tool-drafts";
const STORE_NAME = "drafts";
const DB_VERSION = 1;

export interface ToolDraft {
  data: Record<string, unknown>;
  file?: {
    blob: Blob;
    name: string;
    type: string;
    lastModified: number;
  } | null;
  updatedAt: number;
}

function openDraftDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "key",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveToolDraft(
  key: string,
  data: Record<string, unknown>,
  file?: File | null
): Promise<void> {
  const database = await openDraftDatabase();

  const record = {
    key,
    data,
    file: file
      ? {
          blob: file,
          name: file.name,
          type: file.type,
          lastModified: file.lastModified,
        }
      : null,
    updatedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    store.put(record);

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function loadToolDraft(
  key: string
): Promise<ToolDraft | null> {
  const database = await openDraftDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(key);

    request.onsuccess = () => {
      const record = request.result as
        | (ToolDraft & { key: string })
        | undefined;

      database.close();

      if (!record) {
        resolve(null);
        return;
      }

      resolve({
        data: record.data ?? {},
        file: record.file ?? null,
        updatedAt: record.updatedAt,
      });
    };

    request.onerror = () => {
      database.close();
      reject(request.error);
    };
  });
}

export async function clearToolDraft(key: string): Promise<void> {
  const database = await openDraftDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).delete(key);

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}
