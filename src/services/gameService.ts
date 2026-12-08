
import {
  deleteAllGameMaps,
} from "./mapService";

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  orderBy,
  query,
  getDocs,
  writeBatch,
  limit,
  runTransaction,
} from "firebase/firestore";

import type { Unsubscribe } from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  Game,
  GameInput,
  GameDocument,
  Achievement,
} from "../types";

function requireDb() {
  if (!db) {
    throw new Error(
      "Baza Firestore nie jest skonfigurowana."
    );
  }

  return db;
}

function gamesCollection(userId: string) {
  return collection(
    requireDb(),
    "users",
    userId,
    "games"
  );
}

function gameDocument(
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

function achievementsCollection(
  userId: string,
  gameId: string
) {
  return collection(
    requireDb(),
    "users",
    userId,
    "games",
    gameId,
    "achievements"
  );
}

/* DODAWANIE GRY */

export async function createGame(
  userId: string,
  input: GameInput
): Promise<string> {
  const now = new Date().toISOString();

  const data: GameDocument = {
    title: input.title.trim(),
    platform: input.platform,
    coverUrl: input.coverUrl.trim(),
    description: input.description.trim(),
    addedAt: now,
    updatedAt: now,
  };

  if (
    input.platform === "Steam" &&
    input.steamAppId !== undefined
  ) {
    data.steamAppId = input.steamAppId;
  }

  if (input.trackerStatus !== undefined) {
    data.trackerStatus = input.trackerStatus;
  }

  if (input.priority !== undefined) {
    data.priority = input.priority;
  }

  const reference = await addDoc(
    gamesCollection(userId),
    data
  );

  return reference.id;
}

/* EDYCJA GRY */

export async function updateGame(
  userId: string,
  gameId: string,
  input: GameInput
): Promise<void> {
  await updateDoc(
    gameDocument(userId, gameId),
    {
      title: input.title.trim(),
      platform: input.platform,
      coverUrl: input.coverUrl.trim(),
      description: input.description.trim(),
      updatedAt: new Date().toISOString(),

      steamAppId:
        input.platform === "Steam" &&
        input.steamAppId !== undefined
          ? input.steamAppId
          : deleteField(),
    }
  );
}

/* USUWANIE GRY */

export async function deleteGame(
  userId: string,
  gameId: string
): Promise<void> {
  const database = requireDb();

  const achievementsRef =
    achievementsCollection(userId, gameId);

  // Usuwamy wszystkie osiągnięcia gry.

  while (true) {
    const snapshot = await getDocs(
      query(achievementsRef, limit(400))
    );

    if (snapshot.empty) {
      break;
    }

    const batch = writeBatch(database);

    snapshot.docs.forEach((achievement) => {
      batch.delete(achievement.ref);
    });

    await batch.commit();
  }

  // Usuwamy wszystkie mapy gry.

  await deleteAllGameMaps(
    userId,
    gameId
  );

  // Usuwamy dokument gry wraz z roadmapą.

  await deleteDoc(
    gameDocument(userId, gameId)
  );
}

/* SYNCHRONIZACJA BIBLIOTEKI */

export function subscribeToGames(
  userId: string,
  onData: (games: Game[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  let active = true;
  let currentGames: Game[] = [];
  let lastEmitted: Game[] | undefined;
  const achievementData = new Map<string, Achievement[]>();
  const achievementListeners = new Map<string, Unsubscribe>();
  const published = new Map<string, { source: Game; game: Game }>();
  const sources = new Map<string, Game>();

  function emitGames() {
    if (!active || !currentGames.every(game => achievementData.has(game.id))) return;

    const next = currentGames.map(source => {
      const achievements = achievementData.get(source.id)!;
      const previous = published.get(source.id);
      if (previous?.source === source && previous.game.achievements === achievements) {
        return previous.game;
      }
      const game = { ...source, achievements };
      published.set(source.id, { source, game });
      return game;
    });

    if (lastEmitted && lastEmitted.length === next.length &&
        next.every((game, index) => game === lastEmitted![index])) return;
    lastEmitted = next;
    onData(next);
  }

  const gamesQuery = query(gamesCollection(userId), orderBy("addedAt", "desc"));
  const unsubscribeGames = onSnapshot(gamesQuery, snapshot => {
    if (!active) return;

    for (const change of snapshot.docChanges()) {
      const id = change.doc.id;
      if (change.type === "removed") {
        sources.delete(id);
      } else {
        sources.set(id, {
          ...(change.doc.data() as GameDocument),
          id,
          achievements: [],
        });
      }
    }
    currentGames = snapshot.docs.map(gameDoc => sources.get(gameDoc.id)!);
    const currentIds = new Set(currentGames.map(game => game.id));

    for (const [id, unsubscribe] of achievementListeners) {
      if (!currentIds.has(id)) {
        achievementListeners.delete(id);
        unsubscribe();
        achievementData.delete(id);
        published.delete(id);
      }
    }

    for (const game of currentGames) {
      const id = game.id;
      if (achievementListeners.has(id)) continue;
      const unsubscribe = onSnapshot(achievementsCollection(userId, id), snapshot => {
        if (!active || achievementListeners.get(id) !== unsubscribe) return;
        const previous = achievementData.get(id);
        const changes = snapshot.docChanges();
        if (previous && changes.length === 0) return;
        const next = previous ? [...previous] : [];
        for (const change of changes) {
          if (change.type !== "added") next.splice(change.oldIndex, 1);
          if (change.type !== "removed") {
            next.splice(change.newIndex, 0, {
              ...(change.doc.data() as Omit<Achievement, "id">),
              id: change.doc.id,
            });
          }
        }
        achievementData.set(id, next);
        emitGames();
      }, error => {
        if (active && achievementListeners.get(id) === unsubscribe) onError(error);
      });
      achievementListeners.set(id, unsubscribe);
    }
    emitGames();
  }, error => {
    if (active) onError(error);
  });

  return () => {
    active = false;
    unsubscribeGames();
    achievementListeners.forEach(unsubscribe => unsubscribe());
    achievementListeners.clear();
    achievementData.clear();
    sources.clear();
    published.clear();
  };
}

/* ZMIANA STATUSU OSIĄGNIĘCIA */

export async function toggleAchievement(
  userId: string,
  gameId: string,
  achievementId: string
): Promise<void> {
  const database = requireDb();

  const reference = doc(
    database,
    "users",
    userId,
    "games",
    gameId,
    "achievements",
    achievementId
  );

  await runTransaction(
    database,
    async (transaction) => {
      const snapshot =
        await transaction.get(reference);

      if (!snapshot.exists()) {
        throw new Error(
          "Nie znaleziono osiągnięcia."
        );
      }

      const completed =
        !snapshot.data().completed;

      transaction.update(reference, {
        completed,

        completedAt: completed
          ? new Date().toISOString()
          : deleteField(),
      });
    }
  );
}


export async function updateGameTracker(
  userId: string,
  gameId: string,
  patch: {
    trackerStatus?: import("../types").TrackerStatus;
    priority?: import("../types").GamePriority;
  }
): Promise<void> {
  await updateDoc(
    gameDocument(userId, gameId),
    {
      ...patch,
      updatedAt: new Date().toISOString(),
    }
  );
}
