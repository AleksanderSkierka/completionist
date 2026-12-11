import {
  collection,
  doc,
  getDocsFromServer,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  appendNotificationToBatch,
} from "./communityNotificationService";

import {
  isCommunityNotificationEnabled,
} from "./communityNotificationPreferencesService";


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
  date: string,
  instanceId: string
) {
  return collection(
    getDatabase(),
    "activityPosts",
    authorId,
    "days",
    date,
    "instances",
    instanceId,
    "reactions"
  );
}

function reactionRef(
  authorId: string,
  date: string,
  instanceId: string,
  userId: string
) {
  return doc(
    reactionsCollection(authorId, date, instanceId),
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
  instanceId: string,
  currentUserId: string
): Promise<ActivityReactionSummary> {
  const snapshot = await getDocsFromServer(
    reactionsCollection(authorId, date, instanceId)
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
  instanceId: string,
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
    instanceId,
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

      const notificationEnabled =
        !snapshot.exists() &&
        authorId !== userId &&
        await isCommunityNotificationEnabled(
          transaction,
          database,
          authorId,
          "activity_reaction"
        );

      // Nowa reakcja zastępuje poprzednią.

      transaction.set(reference, {
        userId,
        type: reaction,
        updatedAt: serverTimestamp(),
      });

      // Powiadomienie tylko o nowej reakcji.
      // Zmiana rodzaju reakcji nie generuje
      // kolejnego powiadomienia.

      if (notificationEnabled) {
        appendNotificationToBatch(
          transaction,
          {
            type: "activity_reaction",
            recipientId: authorId,
            actorId: userId,
            targetId: date,
            parentId: instanceId,
          },
          `activity_reaction_${date}_${instanceId}_${userId}`
        );
      }
    }
  );
}