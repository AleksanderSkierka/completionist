import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  writeBatch,
  limit,
  query,
} from "firebase/firestore";

import type {
  Unsubscribe,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  GameMap,
  GameMapInput,
  GameMapDocument,
} from "../types/gameMap";

import {
  normalizeMapInput,
  sortGameMaps,
} from "../utils/mapUtils";

function requireDb() {
  if (!db) {
    throw new Error(
      "Firestore nie jest skonfigurowany."
    );
  }

  return db;
}

function getGameRef(
  userId: string,
  gameId: string
) {
  return doc(
    requireDb(),
    "users",
    userId,
    "games",
    gameId
  );
}

function getMapsCollection(
  userId: string,
  gameId: string
) {
  return collection(
    getGameRef(userId, gameId),
    "maps"
  );
}

function getMapRef(
  userId: string,
  gameId: string,
  mapId: string
) {
  return doc(
    getMapsCollection(userId, gameId),
    mapId
  );
}

/* SYNCHRONIZACJA MAP */

export function subscribeToGameMaps(
  userId: string,
  gameId: string,
  onData: (maps: GameMap[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    getMapsCollection(userId, gameId),

    (snapshot) => {
      const maps = snapshot.docs.map(
        (mapDoc) => ({
          ...(mapDoc.data() as GameMapDocument),
          id: mapDoc.id,
        })
      );

      onData(sortGameMaps(maps));
    },

    onError
  );
}

/* DODAWANIE MAPY */

export async function createGameMap(
  userId: string,
  gameId: string,
  input: GameMapInput
): Promise<string> {
  const database = requireDb();
  const data = normalizeMapInput(input);

  const gameRef = getGameRef(userId, gameId);

  const mapRef = doc(
    getMapsCollection(userId, gameId)
  );

  const now = new Date().toISOString();

  await runTransaction(
    database,
    async (transaction) => {
      const gameSnapshot =
        await transaction.get(gameRef);

      if (!gameSnapshot.exists()) {
        throw new Error(
          "Nie znaleziono gry."
        );
      }

      const previousOrder =
        gameSnapshot.data().mapOrderCounter;

      const order =
        typeof previousOrder === "number" &&
        Number.isSafeInteger(previousOrder) &&
        previousOrder >= 0
          ? previousOrder + 1
          : 0;

      const mapData: GameMapDocument = {
        ...data,
        provider: "mapgenie",
        order,
        createdAt: now,
        updatedAt: now,
      };

      transaction.set(mapRef, mapData);

      transaction.update(gameRef, {
        mapOrderCounter: order,
      });
    }
  );

  return mapRef.id;
}

/* EDYCJA MAPY */

export async function updateGameMap(
  userId: string,
  gameId: string,
  mapId: string,
  input: GameMapInput
): Promise<void> {
  const database = requireDb();
  const data = normalizeMapInput(input);

  const gameRef = getGameRef(userId, gameId);

  const mapRef = getMapRef(
    userId,
    gameId,
    mapId
  );

  await runTransaction(
    database,
    async (transaction) => {
      const gameSnapshot =
        await transaction.get(gameRef);

      const mapSnapshot =
        await transaction.get(mapRef);

      if (
        !gameSnapshot.exists() ||
        !mapSnapshot.exists()
      ) {
        throw new Error(
          "Nie znaleziono mapy lub gry."
        );
      }

      transaction.update(mapRef, {
        ...data,
        updatedAt: new Date().toISOString(),
      });
    }
  );
}

/* USUWANIE MAPY */

export async function deleteGameMap(
  userId: string,
  gameId: string,
  mapId: string
): Promise<void> {
  const database = requireDb();

  const mapRef = getMapRef(
    userId,
    gameId,
    mapId
  );

  await runTransaction(
    database,
    async (transaction) => {
      const snapshot =
        await transaction.get(mapRef);

      if (snapshot.exists()) {
        transaction.delete(mapRef);
      }
    }
  );
}

/* ZMIANA KOLEJNOŚCI */

export async function moveGameMap(
  userId: string,
  gameId: string,
  mapId: string,
  targetMapId: string
): Promise<void> {
  if (mapId === targetMapId) return;

  const database = requireDb();

  const firstRef = getMapRef(
    userId,
    gameId,
    mapId
  );

  const secondRef = getMapRef(
    userId,
    gameId,
    targetMapId
  );

  await runTransaction(
    database,
    async (transaction) => {
      const first =
        await transaction.get(firstRef);

      const second =
        await transaction.get(secondRef);

      if (
        !first.exists() ||
        !second.exists()
      ) {
        throw new Error(
          "Nie znaleziono map."
        );
      }

      const now = new Date().toISOString();

      transaction.update(firstRef, {
        order: second.data().order,
        updatedAt: now,
      });

      transaction.update(secondRef, {
        order: first.data().order,
        updatedAt: now,
      });
    }
  );
}

/* USUWANIE WSZYSTKICH MAP GRY */

export async function deleteAllGameMaps(
  userId: string,
  gameId: string
): Promise<void> {
  const database = requireDb();

  const mapsRef = getMapsCollection(
    userId,
    gameId
  );

  while (true) {
    const snapshot = await getDocs(
      query(mapsRef, limit(400))
    );

    if (snapshot.empty) {
      break;
    }

    const batch = writeBatch(database);

    snapshot.docs.forEach((mapDoc) => {
      batch.delete(mapDoc.ref);
    });

    await batch.commit();
  }
}