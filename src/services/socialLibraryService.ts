import {
  collection,
  doc,
  getDocsFromServer,
  getDocFromServer,
  runTransaction,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  readSocialCache,
  saveSocialCache,
} from "./socialDocumentCacheService";

import type {
  SocialDocument,
} from "../utils/socialUtils";

export type SocialDocumentCache =
  Map<string, string>;

type SocialOperation =
  | {
      type: "set";
      document: SocialDocument;
    }
  | {
      type: "delete";
      path: string;
    };

const BATCH_SIZE = 400;

function getRevisionReference(userId: string) {
  return doc(
    getDatabase(),
    "users",
    userId,
    "syncMetadata",
    "socialLibrary"
  );
}

async function readRevision(
  userId: string
): Promise<string | null> {
  const snapshot = await getDocFromServer(
    getRevisionReference(userId)
  );

  const revision = snapshot.data()?.revision;

  return typeof revision === "string"
    ? revision
    : null;
}

/* =========================================
   DATABASE
   ========================================= */

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

/* =========================================
   DOCUMENT FINGERPRINT
   ========================================= */

function fingerprint(
  data: Record<string, unknown>
): string {
  const normalized: Record<string, unknown> = {};

  for (const key of Object.keys(data).sort()) {
    if (key === "updatedAt") continue;

    normalized[key] = data[key];
  }

  return JSON.stringify(normalized);
}

function cacheSnapshot(
  cache: SocialDocumentCache,
  snapshot: QueryDocumentSnapshot<DocumentData>
) {
  cache.set(
    snapshot.ref.path,
    fingerprint(snapshot.data())
  );
}

/* =========================================
   LOAD EXISTING DOCUMENTS
   ========================================= */

export async function loadSocialDocumentCache(
  userId: string
): Promise<SocialDocumentCache> {
  const database = getDatabase();

  const revision = await readRevision(userId);

  if (revision !== null) {
    const persisted = await readSocialCache(
      userId,
      revision
    );

    if (persisted !== null) {
      return persisted;
    }
  }

  const cache: SocialDocumentCache =
    new Map();

  const [
    library,
    wishlist,
    progress,
    activity,
  ] = await Promise.all([
    getDocsFromServer(
      collection(
        database,
        "socialLibraries",
        userId,
        "games"
      )
    ),

    getDocsFromServer(
      collection(
        database,
        "socialWishlists",
        userId,
        "games"
      )
    ),

    getDocsFromServer(
      collection(
        database,
        "socialAchievements",
        userId,
        "games"
      )
    ),

    getDocsFromServer(
      collection(
        database,
        "socialActivity",
        userId,
        "days"
      )
    ),
  ]);

  for (const snapshot of [
    library,
    wishlist,
    progress,
    activity,
  ]) {
    snapshot.docs.forEach(item => {
      cacheSnapshot(cache, item);
    });
  }

  const gameIds = [
    ...new Set([
      ...library.docs.map(item => item.id),
      ...progress.docs.map(item => item.id),
      ...wishlist.docs.map(item => item.id),
    ]),
  ];

  // Ograniczenie liczby równoległych zapytań.

  const QUERY_GROUP_SIZE = 8;

  for (
    let index = 0;
    index < gameIds.length;
    index += QUERY_GROUP_SIZE
  ) {
    const group = gameIds.slice(
      index,
      index + QUERY_GROUP_SIZE
    );

    const snapshots = await Promise.all(
      group.map(gameId =>
        getDocsFromServer(
          collection(
            database,
            "socialAchievements",
            userId,
            "games",
            gameId,
            "achievements"
          )
        )
      )
    );

    for (const snapshot of snapshots) {
      snapshot.docs.forEach(item => {
        cacheSnapshot(cache, item);
      });
    }
  }

  const currentRevision =
    await readRevision(userId);

  if (currentRevision !== revision) {
    throw new Error(
      "Biblioteka została zmieniona podczas synchronizacji."
    );
  }

  let cacheRevision = revision;

  if (cacheRevision === null) {
    const database = getDatabase();
    const reference = getRevisionReference(userId);
    const initialRevision = crypto.randomUUID();

    cacheRevision = await runTransaction(
      database,
      async transaction => {
        const snapshot = await transaction.get(
          reference
        );

        if (snapshot.exists()) {
          throw new Error(
            "Stan synchronizacji uległ zmianie."
          );
        }

        transaction.set(reference, {
          revision: initialRevision,
          updatedAt: serverTimestamp(),
        });

        return initialRevision;
      }
    );
  }

  await saveSocialCache(
    userId,
    cacheRevision,
    cache
  );

  return cache;
}

/* =========================================
   CALCULATE CHANGES
   ========================================= */

function calculateOperations(
  cache: SocialDocumentCache,
  documents: SocialDocument[]
): SocialOperation[] {
  const operations: SocialOperation[] = [];

  const desiredPaths = new Set(
    documents.map(document => document.path)
  );

  const deletedPaths = [...cache.keys()]
    .filter(path => !desiredPaths.has(path))
    .sort((a, b) => {
      // Najpierw dokumenty z podkolekcji.
      return b.split("/").length -
        a.split("/").length;
    });

  for (const path of deletedPaths) {
    operations.push({
      type: "delete",
      path,
    });
  }

  for (const document of documents) {
    const nextFingerprint = fingerprint({
      ...document.data,
    });

    if (
      cache.get(document.path) !==
      nextFingerprint
    ) {
      operations.push({
        type: "set",
        document,
      });
    }
  }

  return operations;
}

/* =========================================
   SYNCHRONIZE DOCUMENTS
   ========================================= */

export async function syncSocialDocuments(
  userId: string,
  cache: SocialDocumentCache,
  documents: SocialDocument[],
  isActive: () => boolean = () => true
): Promise<number> {
  const database = getDatabase();

  const operations = calculateOperations(
    cache,
    documents
  );

  let completedOperations = 0;

  for (
    let index = 0;
    index < operations.length;
    index += BATCH_SIZE
  ) {
    if (!isActive()) {
      break;
    }

    const group = operations.slice(
      index,
      index + BATCH_SIZE
    );

    const batch = writeBatch(database);

    for (const operation of group) {
      if (operation.type === "delete") {
        batch.delete(
          doc(database, operation.path)
        );

        continue;
      }

      batch.set(
        doc(
          database,
          operation.document.path
        ),
        {
          ...operation.document.data,
          updatedAt: serverTimestamp(),
        }
      );
    }

    const revision = crypto.randomUUID();

    batch.set(
      getRevisionReference(userId),
      {
        revision,
        updatedAt: serverTimestamp(),
      }
    );

    await batch.commit();

    // Aktualizacja cache dopiero po udanym zapisie.

    for (const operation of group) {
      if (operation.type === "delete") {
        cache.delete(operation.path);
      } else {
        cache.set(
          operation.document.path,
          fingerprint({
            ...operation.document.data,
          })
        );
      }
    }

    await saveSocialCache(
      userId,
      revision,
      cache
    );

    completedOperations += group.length;
  }

  return completedOperations;
}