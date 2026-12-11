import {
  addDoc,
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
  date: string
) {
  return collection(
    getDatabase(),
    "activityPosts",
    authorId,
    "days",
    date,
    "comments"
  );
}

function commentRef(
  authorId: string,
  date: string,
  commentId: string
) {
  return doc(
    commentsCollection(authorId, date),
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
  pageSize = COMMENT_PAGE_SIZE
): Promise<ActivityComment[]> {
  const safeLimit = Math.min(
    300,
    Math.max(1, Math.floor(pageSize))
  );

  const commentsQuery = query(
    commentsCollection(authorId, date),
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
  date: string
): Promise<number> {
  const snapshot = await getCountFromServer(
    commentsCollection(authorId, date)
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
  userId: string,
  text: string,
  replyTo: string | null = null
): Promise<string> {
  const value = validateText(text);

  const reference = await addDoc(
    commentsCollection(authorId, date),
    {
      userId,
      text: value,
      replyTo,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      edited: false,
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
  commentId: string,
  text: string
): Promise<void> {
  const value = validateText(text);

  await updateDoc(
    commentRef(authorId, date, commentId),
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
  commentId: string
): Promise<void> {
  await deleteDoc(
    commentRef(authorId, date, commentId)
  );
}