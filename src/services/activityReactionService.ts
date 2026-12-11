import {
  collection,
  doc,
  getDocsFromServer,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  ActivityReaction,
  ActivityReactionDocument,
  ActivityReactionCounts,
  ActivityReactionSummary,
} from "../types/activityFeed";

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie jest skonfigurowany."
    );
  }

  return db;
}

function reactionsCollection(
  authorId: string,
  date: string
) {
  return collection(
    getDatabase(),
    "activityPosts",
    authorId,
    "days",
    date,
    "reactions"
  );
}

function reactionRef(
  authorId: string,
  date: string,
  userId: string
) {
  return doc(
    reactionsCollection(authorId, date),
    userId
  );
}

export function isActivityReaction(
  value: unknown
): value is ActivityReaction {
  return (
    value === "like" ||
    value === "fire" ||
    value === "trophy" ||
    value === "heart"
  );
}

export function createEmptyReactionSummary():
  ActivityReactionSummary {
  return {
    counts: {
      like: 0,
      fire: 0,
      trophy: 0,
      heart: 0,
    },
    total: 0,
    ownReaction: null,
  };
}

/* =========================================
   READ REACTIONS
   ========================================= */

export async function readActivityReactions(
  authorId: string,
  date: string,
  currentUserId: string
): Promise<ActivityReactionSummary> {
  const snapshot = await getDocsFromServer(
    reactionsCollection(authorId, date)
  );

  const counts: ActivityReactionCounts = {
    like: 0,
    fire: 0,
    trophy: 0,
    heart: 0,
  };

  let ownReaction: ActivityReaction | null =
    null;

  let total = 0;

  for (const document of snapshot.docs) {
    const data =
      document.data() as ActivityReactionDocument;

    if (!isActivityReaction(data.type)) {
      continue;
    }

    counts[data.type]++;
    total++;

    if (document.id === currentUserId) {
      ownReaction = data.type;
    }
  }

  return {
    counts,
    total,
    ownReaction,
  };
}

/* =========================================
   TOGGLE REACTION
   ========================================= */

export async function toggleActivityReaction(
  authorId: string,
  date: string,
  userId: string,
  reaction: ActivityReaction
): Promise<void> {
  if (!isActivityReaction(reaction)) {
    throw new Error(
      "Nieprawidłowy rodzaj reakcji."
    );
  }

  const database = getDatabase();

  const reference = reactionRef(
    authorId,
    date,
    userId
  );

  await runTransaction(
    database,
    async transaction => {
      const snapshot =
        await transaction.get(reference);

      const previous = snapshot.exists()
        ? snapshot.data().type
        : null;

      // Ponowne kliknięcie usuwa reakcję.

      if (previous === reaction) {
        transaction.delete(reference);
        return;
      }

      // Nowa reakcja zastępuje poprzednią.

      transaction.set(reference, {
        userId,
        type: reaction,
        updatedAt: serverTimestamp(),
      });
    }
  );
}