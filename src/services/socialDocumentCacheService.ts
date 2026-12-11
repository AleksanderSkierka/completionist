import { db } from "../lib/firebase";

import type {
  SocialDocumentCache,
} from "./socialLibraryService";

const DATABASE_NAME =
  "completionist-social-cache";

const DATABASE_VERSION = 1;
const STORE_NAME = "snapshots";
const CACHE_VERSION = 1;

interface CacheRecord {
  version: number;
  revision: string;
  entries: [string, string][];
}

function getCacheKey(userId: string): string {
  return [
    db?.app.options.projectId ?? "default",
    userId,
  ].join(":");
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    );

    request.onupgradeneeded = () => {
      const database = request.result;

      if (
        !database.objectStoreNames.contains(
          STORE_NAME
        )
      ) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () =>
      resolve(request.result);

    request.onerror = () =>
      reject(request.error);
  });
}

export async function readSocialCache(
  userId: string,
  revision: string
): Promise<SocialDocumentCache | null> {
  let database: IDBDatabase | undefined;

  try {
    database = await openDatabase();

    const record = await new Promise<
      CacheRecord | undefined
    >((resolve, reject) => {
      const transaction = database!.transaction(
        STORE_NAME,
        "readonly"
      );

      const request = transaction
        .objectStore(STORE_NAME)
        .get(getCacheKey(userId));

      request.onsuccess = () =>
        resolve(request.result);

      request.onerror = () =>
        reject(request.error);
    });

    if (
      !record ||
      record.version !== CACHE_VERSION ||
      record.revision !== revision ||
      !Array.isArray(record.entries)
    ) {
      return null;
    }

    return new Map(record.entries);
  } catch {
    return null;
  } finally {
    database?.close();
  }
}

export async function saveSocialCache(
  userId: string,
  revision: string,
  cache: SocialDocumentCache
): Promise<void> {
  let database: IDBDatabase | undefined;

  try {
    database = await openDatabase();

    const record: CacheRecord = {
      version: CACHE_VERSION,
      revision,
      entries: [...cache.entries()],
    };

    await new Promise<void>(
      (resolve, reject) => {
        const transaction =
          database!.transaction(
            STORE_NAME,
            "readwrite"
          );

        transaction.oncomplete = () =>
          resolve();

        transaction.onerror = () =>
          reject(transaction.error);

        transaction.onabort = () =>
          reject(transaction.error);

        transaction
          .objectStore(STORE_NAME)
          .put(record, getCacheKey(userId));
      }
    );
  } catch {
    // Niedostępny cache nie blokuje aplikacji.
  } finally {
    database?.close();
  }
}
