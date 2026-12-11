import {
  runTransaction,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  appendNotificationToBatch,
} from "./communityNotificationService";

import {
  isCommunityNotificationEnabled,
} from "./communityNotificationPreferencesService";


import type {
  ActivityComment,
  CommentAuthor,
} from "../types/activityComment";

export const COMMENT_MAX_LENGTH = 1000;
export const COMMENT_PAGE_SIZE = 30;

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie jest skonfigurowany."
    );
  }

  return db;
}

function commentsCollection(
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
    "comments"
  );
}

function commentRef(
  authorId: string,
  date: string,
  instanceId: string,
  commentId: string
) {
  return doc(
    commentsCollection(authorId, date, instanceId),
    commentId
  );
}

function validateText(text: string) {
  const value = text.trim();

  if (!value) {
    throw new Error(
      "Komentarz nie może być pusty."
    );
  }

  if (value.length > COMMENT_MAX_LENGTH) {
    throw new Error(
      "Komentarz może mieć maksymalnie 1000 znaków."
    );
  }

  return value;
}

/* =========================================
   READ COMMENTS
   ========================================= */

export async function readActivityComments(
  authorId: string,
  date: string,
  instanceId: string,
  pageSize = COMMENT_PAGE_SIZE
): Promise<ActivityComment[]> {
  const safeLimit = Math.min(
    300,
    Math.max(1, Math.floor(pageSize))
  );

  const commentsQuery = query(
    commentsCollection(authorId, date, instanceId),
    orderBy("createdAt", "desc"),
    limit(safeLimit)
  );

  const snapshot = await getDocsFromServer(
    commentsQuery
  );

  return snapshot.docs
    .map(document => ({
      ...document.data(),
      id: document.id,
    } as ActivityComment))
    .reverse();
}

/* =========================================
   COMMENT COUNT
   ========================================= */

export async function readActivityCommentCount(
  authorId: string,
  date: string,
  instanceId: string
): Promise<number> {
  const snapshot = await getCountFromServer(
    commentsCollection(authorId, date, instanceId)
  );

  return snapshot.data().count;
}

/* =========================================
   AUTHOR IDENTITY
   ========================================= */

export async function readCommentAuthor(
  userId: string
): Promise<CommentAuthor> {
  const snapshot = await getDocFromServer(
    doc(
      getDatabase(),
      "friendIdentities",
      userId
    )
  );

  if (!snapshot.exists()) {
    return {
      userId,
      displayName: "Gracz",
      avatar: "",
    };
  }

  const data = snapshot.data();

  return {
    userId,

    displayName:
      typeof data.displayName === "string"
        ? data.displayName
        : "Gracz",

    avatar:
      typeof data.avatar === "string"
        ? data.avatar
        : "",
  };
}

/* =========================================
   CREATE COMMENT
   ========================================= */

export async function createActivityComment(
  authorId: string,
  date: string,
  instanceId: string,
  userId: string,
  text: string,
  replyTo: string | null = null
): Promise<string> {
  const value = validateText(text);

  const reference = doc(
    commentsCollection(authorId, date, instanceId)
  );

  const database = getDatabase();

  await runTransaction(
    database,
    async transaction => {
      let recipientId = authorId;

      if (replyTo) {
        const parentSnapshot =
          await transaction.get(
            commentRef(
              authorId,
              date,
              instanceId,
              replyTo
            )
          );

        if (!parentSnapshot.exists()) {
          throw new Error(
            "Komentarz, na który odpowiadasz, już nie istnieje."
          );
        }

        const parent = parentSnapshot.data();

        if (typeof parent.userId !== "string") {
          throw new Error(
            "Nie udało się ustalić autora komentarza."
          );
        }

        recipientId = parent.userId;
      }

      const type = replyTo
        ? "activity_reply"
        : "activity_comment";

      const notificationEnabled =
        recipientId !== userId &&
        await isCommunityNotificationEnabled(
          transaction,
          database,
          recipientId,
          type
        );

      transaction.set(reference, {
        userId,
        text: value,
        replyTo,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        edited: false,
      });

      if (notificationEnabled) {
        appendNotificationToBatch(
          transaction,
          {
            type,
            recipientId,
            actorId: userId,
            targetId: reference.id,
            parentId: `${authorId}/${date}/${instanceId}`,
          },
          `${type}_${reference.id}`
        );
      }
    }
  );

  return reference.id;
}

/* =========================================
   EDIT COMMENT
   ========================================= */

export async function editActivityComment(
  authorId: string,
  date: string,
  instanceId: string,
  commentId: string,
  text: string
): Promise<void> {
  const value = validateText(text);

  await updateDoc(
    commentRef(authorId, date, instanceId, commentId),
    {
      text: value,
      updatedAt: serverTimestamp(),
      edited: true,
    }
  );
}

/* =========================================
   DELETE COMMENT
   ========================================= */

export async function deleteActivityComment(
  authorId: string,
  date: string,
  instanceId: string,
  commentId: string
): Promise<void> {
  await deleteDoc(
    commentRef(authorId, date, instanceId, commentId)
  );
}

export async function readActivityComment(
  authorId: string,
  date: string,
  instanceId: string,
  commentId: string
): Promise<ActivityComment | null> {
  const snapshot = await getDocFromServer(
    commentRef(authorId, date, instanceId, commentId)
  );

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.data(),
    id: snapshot.id,
  } as ActivityComment;
}
