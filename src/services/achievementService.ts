import {
  collection,
  doc,
  deleteDoc,
  runTransaction,
  deleteField,
  writeBatch,
  type UpdateData,
} from "firebase/firestore";

import { db } from "../lib/firebase";
import type { Achievement } from "../types";

export type AchievementInput = Omit<
  Achievement,
  "id" | "completedAt"
>;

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

function getAchievementRef(
  userId: string,
  gameId: string,
  achievementId: string
) {
  return doc(
    requireDb(),
    "users",
    userId,
    "games",
    gameId,
    "achievements",
    achievementId
  );
}

function normalizeAchievement(
  input: AchievementInput
): AchievementInput {
  const name = input.name.trim();

  if (!name || name.length > 150) {
    throw new Error(
      "Nazwa musi mieć od 1 do 150 znaków."
    );
  }

  if (
    input.progress &&
    (
      !Number.isSafeInteger(input.progress.target) ||
      input.progress.target < 1 ||
      !Number.isSafeInteger(input.progress.current) ||
      input.progress.current < 0 ||
      input.progress.current > input.progress.target
    )
  ) {
    throw new Error(
      "Nieprawidłowa wartość licznika."
    );
  }

  // Usuwamy pola o wartości undefined.
  const data = JSON.parse(
    JSON.stringify(input)
  ) as AchievementInput;

  return {
    ...data,
    name,
    description: input.description.trim(),
  };
}

/* DODAWANIE */

export async function createAchievement(
  userId: string,
  gameId: string,
  input: AchievementInput
): Promise<string> {
  const database = requireDb();

  const gameRef = getGameRef(
    userId,
    gameId
  );

  const reference = doc(
    collection(gameRef, "achievements")
  );

  const data = normalizeAchievement(input);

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

      transaction.set(reference, {
        ...data,
        ...(data.completed
          ? {
              completedAt:
                new Date().toISOString(),
            }
          : {}),
      });
    }
  );

  return reference.id;
}

/* EDYCJA */

export async function updateAchievement(
  userId: string,
  gameId: string,
  achievementId: string,
  input: AchievementInput
): Promise<void> {
  const database = requireDb();

  const reference = getAchievementRef(
    userId,
    gameId,
    achievementId
  );

  const data = normalizeAchievement(input);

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

      const previous =
        snapshot.data() as Achievement;

      transaction.set(reference, {
        ...data,
        ...(data.completed
          ? {
              completedAt:
                previous.completedAt ??
                new Date().toISOString(),
            }
          : {}),
      });
    }
  );
}

/* USUWANIE */

export async function deleteAchievement(
  userId: string,
  gameId: string,
  achievementId: string
): Promise<void> {
  await deleteDoc(
    getAchievementRef(
      userId,
      gameId,
      achievementId
    )
  );
}

/* ZMIANA LICZNIKA */

export async function changeAchievementProgress(
  userId: string,
  gameId: string,
  achievementId: string,
  delta: number
): Promise<void> {
  if (!Number.isSafeInteger(delta)) {
    throw new Error(
      "Nieprawidłowa zmiana licznika."
    );
  }

  const database = requireDb();

  const reference = getAchievementRef(
    userId,
    gameId,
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

      const achievement =
        snapshot.data() as Achievement;

      if (!achievement.progress) {
        throw new Error(
          "Osiągnięcie nie ma licznika."
        );
      }

      const { current, target } =
        achievement.progress;

      const next = Math.max(
        0,
        Math.min(target, current + delta)
      );

      transaction.update(reference, {
        progress: {
          current: next,
          target,
        },
      });
    }
  );
}

/* ZMIANA STATUSU PODZADANIA */

export async function toggleAchievementSubtask(
  userId: string,
  gameId: string,
  achievementId: string,
  subtaskId: string
): Promise<void> {
  const database = requireDb();

  const reference = getAchievementRef(
    userId,
    gameId,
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

      const achievement =
        snapshot.data() as Achievement;

      const subtasks =
        achievement.subtasks ?? [];

      if (
        !subtasks.some(
          (task) => task.id === subtaskId
        )
      ) {
        throw new Error(
          "Nie znaleziono podzadania."
        );
      }

      transaction.update(reference, {
        subtasks: subtasks.map((task) =>
          task.id === subtaskId
            ? {
                ...task,
                completed: !task.completed,
              }
            : task
        ),
      });
    }
  );
}

/* ZAPIS NOTATEK */

export async function updateAchievementNotes(
  userId: string,
  gameId: string,
  achievementId: string,
  notes: string
): Promise<void> {
  const database = requireDb();

  const reference = getAchievementRef(
    userId,
    gameId,
    achievementId
  );

  const value = notes.trim();

  if (value.length > 10000) {
    throw new Error(
      "Notatka może mieć maksymalnie 10000 znaków."
    );
  }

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

      transaction.update(reference, {
        notes: value || deleteField(),
      });
    }
  );
}
/* MASOWA EDYCJA OSIĄGNIĘĆ */

export interface BulkAchievementTarget {
  gameId: string;
  achievementId: string;
}

export interface BulkAchievementChanges {
  online?: boolean;
  missable?: boolean;
  hidden?: boolean;
  category?: Achievement["category"];
  difficulty?: number | null;
  dlc?: string | null;
}

export const BULK_ACHIEVEMENT_LIMIT = 500;

export async function bulkUpdateAchievements(
  userId: string,
  targets: BulkAchievementTarget[],
  changes: BulkAchievementChanges
): Promise<number> {
  const database = requireDb();

  if (!userId) {
    throw new Error(
      "Musisz być zalogowany."
    );
  }

  const uniqueTargets = [
    ...new Map(
      targets.map((target) => [
        JSON.stringify([
          target.gameId,
          target.achievementId,
        ]),
        target,
      ])
    ).values(),
  ];

  if (uniqueTargets.length === 0) {
    throw new Error(
      "Nie zaznaczono żadnych osiągnięć."
    );
  }

  if (
    uniqueTargets.length >
    BULK_ACHIEVEMENT_LIMIT
  ) {
    throw new Error(
      `Jednorazowo można edytować maksymalnie ${BULK_ACHIEVEMENT_LIMIT} osiągnięć.`
    );
  }

  const data: UpdateData<Achievement> = {};

  for (const field of [
    "online",
    "missable",
    "hidden",
  ] as const) {
    const value = changes[field];

    if (value !== undefined) {
      if (typeof value !== "boolean") {
        throw new Error(
          "Nieprawidłowa wartość właściwości."
        );
      }

      data[field] = value;
    }
  }

  if (changes.category !== undefined) {
    const categories: Achievement["category"][] = [
      "story",
      "collectible",
      "combat",
      "exploration",
      "challenge",
      "multiplayer",
      "other",
    ];

    if (!categories.includes(changes.category)) {
      throw new Error(
        "Nieprawidłowa kategoria."
      );
    }

    data.category = changes.category;
  }

  if (changes.difficulty !== undefined) {
    if (changes.difficulty === null) {
      data.difficulty = deleteField();
    } else {
      if (
        !Number.isInteger(changes.difficulty) ||
        changes.difficulty < 1 ||
        changes.difficulty > 5
      ) {
        throw new Error(
          "Trudność musi wynosić od 1 do 5."
        );
      }

      data.difficulty = changes.difficulty;
    }
  }

  if (changes.dlc !== undefined) {
    if (changes.dlc === null) {
      data.dlc = deleteField();
    } else {
      const value = changes.dlc.trim();

      if (!value || value.length > 150) {
        throw new Error(
          "Nazwa DLC musi mieć od 1 do 150 znaków."
        );
      }

      data.dlc = value;
    }
  }

  if (Object.keys(data).length === 0) {
    throw new Error(
      "Nie wybrano żadnych zmian."
    );
  }

  const batch = writeBatch(database);

  for (const target of uniqueTargets) {
    const reference = getAchievementRef(
      userId,
      target.gameId,
      target.achievementId
    );

    batch.update(reference, data);
  }

  await batch.commit();

  return uniqueTargets.length;
}