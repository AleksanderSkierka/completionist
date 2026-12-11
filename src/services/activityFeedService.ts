import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  DailyActivityInput,
  DailyActivityPost,
} from "../types/activityFeed";

import {
  getActivityPostId,
} from "../utils/activityFeedUtils";

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie jest skonfigurowany."
    );
  }

  return db;
}

function activityCollection(userId: string) {
  return collection(
    getDatabase(),
    "activityPosts",
    userId,
    "days"
  );
}

function activityRef(
  userId: string,
  date: string
) {
  return doc(
    activityCollection(userId),
    date
  );
}

/* =========================================
   SYNCHRONIZATION
   ========================================= */

export async function syncDailyActivity(
  userId: string,
  date: string,
  activity: DailyActivityInput | null
): Promise<void> {
  const database = getDatabase();

  const reference = activityRef(
    userId,
    date
  );

  if (
    activity &&
    (
      activity.authorId !== userId ||
      activity.date !== date
    )
  ) {
    throw new Error(
      "Nieprawidłowe dane aktywności."
    );
  }

  if (activity) {
    const bytes = new TextEncoder()
      .encode(JSON.stringify(activity))
      .length;

    if (
      bytes > 700000 ||
      activity.games.length > 100
    ) {
      throw new Error(
        "Dzienne podsumowanie jest zbyt duże."
      );
    }
  }

  await runTransaction(
    database,
    async transaction => {
      const snapshot =
        await transaction.get(reference);

      if (!activity) {
        if (snapshot.exists()) {
          const previous = snapshot.data();

          if (typeof previous.instanceId === "string") {
            const retiredReference = doc(
              reference,
              "retiredInstances",
              previous.instanceId
            );

            transaction.set(retiredReference, {
              retiredAt: serverTimestamp(),
            });
          }

          transaction.delete(reference);
        }

        return;
      }

      if (snapshot.exists()) {
        const previous = snapshot.data();

        const previousInput = {
          authorId: previous.authorId,
          date: previous.date,
          achievementCount:
            previous.achievementCount,
          earnedXP: previous.earnedXP,
          games: previous.games,
        };

        // Firestore może zmieniać kolejność
        // kluczy w obiektach.

        if (
          typeof previous.instanceId === "string" &&
          stableSerialize(previousInput) ===
          stableSerialize(activity)
        ) {
          return;
        }

        transaction.set(reference, {
          ...activity,
          instanceId: previous.instanceId ?? doc(collection(database, "activityPosts")).id,
          createdAt: previous.createdAt,
          updatedAt: serverTimestamp(),
        });

        return;
      }

      transaction.set(reference, {
        ...activity,
        instanceId: doc(collection(database, "activityPosts")).id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  );
}

/* =========================================
   STABLE COMPARISON
   ========================================= */

function stableSerialize(
  value: unknown
): string {
  if (Array.isArray(value)) {
    return (
      "[" +
      value.map(stableSerialize).join(",") +
      "]"
    );
  }

  if (
    value !== null &&
    typeof value === "object"
  ) {
    const record =
      value as Record<string, unknown>;

    return (
      "{" +
      Object.keys(record)
        .sort()
        .map(
          key =>
            JSON.stringify(key) +
            ":" +
            stableSerialize(record[key])
        )
        .join(",") +
      "}"
    );
  }

  return JSON.stringify(value) ?? "null";
}

/* =========================================
   READ ACTIVITY
   ========================================= */

export async function readUserActivityPosts(
  userId: string,
  pageSize = 14
): Promise<DailyActivityPost[]> {
  const safeLimit = Math.min(
    50,
    Math.max(
      1,
      Math.floor(pageSize)
    )
  );

  const activityQuery = query(
    activityCollection(userId),
    orderBy("date", "desc"),
    limit(safeLimit)
  );

  const snapshot =
    await getDocsFromServer(activityQuery);

  return snapshot.docs.map(
    document => ({
      ...document.data(),
      id: getActivityPostId(
        userId,
        document.id
      ),
    } as DailyActivityPost)
  );
}

export async function readActivityPost(
  authorId: string,
  date: string
): Promise<DailyActivityPost | null> {
  const snapshot = await getDocFromServer(
    activityRef(authorId, date)
  );

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.data(),
    id: getActivityPostId(authorId, date),
  } as DailyActivityPost;
}
