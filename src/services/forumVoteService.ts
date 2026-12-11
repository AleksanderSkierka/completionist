import {
  doc,
  onSnapshot,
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


import {
  getCommunityReputationReference,
  normalizeCommunityReputation,
} from "./communityReputationService";

import type {
  ForumVoteTarget,
  ForumVoteValue,
  ForumVoteState,
  ForumVoteResult,
} from "../types/forumVote";

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

function getTargetReference(
  target: ForumVoteTarget
) {
  const database = getDatabase();

  if (target.type === "topic") {
    return doc(
      database,
      "forumTopics",
      target.topicId
    );
  }

  return doc(
    database,
    "forumTopics",
    target.topicId,
    "replies",
    target.replyId
  );
}

function getVoteReference(
  target: ForumVoteTarget,
  userId: string
) {
  return doc(
    getTargetReference(target),
    "votes",
    userId
  );
}

function normalizeVote(
  value: unknown
): ForumVoteState {
  return value === 1 || value === -1
    ? value
    : 0;
}

function normalizeScore(
  value: unknown
): number {
  return typeof value === "number" &&
    Number.isSafeInteger(value)
    ? value
    : 0;
}

/* =========================================
   SUBSCRIBE TO CURRENT USER VOTE
   ========================================= */

export function subscribeToForumVote(
  target: ForumVoteTarget,
  userId: string,
  onChange: (value: ForumVoteState) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    getVoteReference(target, userId),

    snapshot => {
      onChange(
        snapshot.exists()
          ? normalizeVote(snapshot.data().value)
          : 0
      );
    },

    onError
  );
}

/* =========================================
   SUBSCRIBE TO VOTE SCORE
   ========================================= */

export function subscribeToForumVoteScore(
  target: ForumVoteTarget,
  onChange: (score: number) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    getTargetReference(target),

    snapshot => {
      onChange(
        snapshot.exists()
          ? normalizeScore(
              snapshot.data().voteScore
            )
          : 0
      );
    },

    onError
  );
}

/* =========================================
   TOGGLE VOTE
   ========================================= */

export async function toggleForumVote(
  target: ForumVoteTarget,
  userId: string,
  requestedVote: ForumVoteValue
): Promise<ForumVoteResult> {
  if (
    requestedVote !== 1 &&
    requestedVote !== -1
  ) {
    throw new Error(
      "Nieprawidłowa wartość głosu."
    );
  }

  const database = getDatabase();

  const targetRef =
    getTargetReference(target);

  const voteRef =
    getVoteReference(target, userId);

  return runTransaction(
    database,

    async transaction => {
      const targetSnapshot =
        await transaction.get(targetRef);

      if (!targetSnapshot.exists()) {
        throw new Error(
          "Wpis nie istnieje."
        );
      }

      const targetData =
        targetSnapshot.data();

      if (targetData.deleted) {
        throw new Error(
          "Wpis został usunięty."
        );
      }

      if (targetData.authorId === userId) {
        throw new Error(
          "Nie możesz głosować na własny wpis."
        );
      }

      if (target.type === "reply") {
        const topicRef = doc(
          database,
          "forumTopics",
          target.topicId
        );

        const topicSnapshot =
          await transaction.get(topicRef);

        if (
          !topicSnapshot.exists() ||
          topicSnapshot.data().deleted
        ) {
          throw new Error(
            "Temat został usunięty."
          );
        }
      }

      const voteSnapshot =
        await transaction.get(voteRef);

      const reputationRef =
        getCommunityReputationReference(
          targetData.authorId
        );

      const reputationSnapshot =
        await transaction.get(reputationRef);

      const previousReputation =
        normalizeCommunityReputation(
          reputationSnapshot.data()?.score
        );

      const previousVote =
        voteSnapshot.exists()
          ? normalizeVote(
              voteSnapshot.data().value
            )
          : 0;

      const nextVote: ForumVoteState =
        previousVote === requestedVote
          ? 0
          : requestedVote;

      const difference =
        nextVote - previousVote;

      const previousScore =
        normalizeScore(
          targetData.voteScore
        );

      const nextScore =
        previousScore + difference;

      const notificationEnabled =
        nextVote === 1 &&
        previousVote !== 1 &&
        targetData.authorId !== userId &&
        await isCommunityNotificationEnabled(
          transaction,
          database,
          targetData.authorId,
          "forum_vote"
        );

      if (nextVote === 0) {
        transaction.delete(voteRef);
      } else {
        transaction.set(voteRef, {
          value: nextVote,
          updatedAt: serverTimestamp(),
        });
      }

      transaction.update(targetRef, {
        voteScore: nextScore,
      });

      transaction.set(reputationRef, {
        score: previousReputation + difference,
        lastTopicId: target.topicId,
        lastReplyId:
          target.type === "reply"
            ? target.replyId
            : null,
        updatedAt: serverTimestamp(),
      });

      if (notificationEnabled) {
        const isReply =
          target.type === "reply";

        const targetId = isReply
          ? target.replyId
          : target.topicId;

        const parentId = isReply
          ? target.topicId
          : null;

        const notificationId = isReply
          ? `forum_vote_reply_${target.topicId}_${targetId}_${userId}`
          : `forum_vote_topic_${targetId}_${userId}`;

        appendNotificationToBatch(
          transaction,
          {
            type: "forum_vote",
            recipientId: targetData.authorId,
            actorId: userId,
            targetId,
            parentId,
          },
          notificationId
        );
      }

      return {
        value: nextVote,
        score: nextScore,
      };
    }
  );
}
