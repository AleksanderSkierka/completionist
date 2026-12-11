import {
  addDoc,
  collection,
  doc,
  getDocsFromServer,
  getDocFromServer,
  runTransaction,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  appendNotificationToBatch,
} from "./communityNotificationService";

import {
  isCommunityNotificationEnabled,
} from "./communityNotificationPreferencesService";

import type { MessageAttachment } from "../types/messenger";

import {
  isForumCategory,
} from "../constants/forumCategories";

import type {
  ForumTopic,
  ForumTopicDocument,
  ForumReply,
  ForumReplyDocument,
  CreateForumTopicInput,
  UpdateForumTopicInput,
  ForumSort,
} from "../types/forum";

export const FORUM_TITLE_MIN_LENGTH = 5;
export const FORUM_TITLE_MAX_LENGTH = 150;

export const FORUM_CONTENT_MIN_LENGTH = 10;
export const FORUM_CONTENT_MAX_LENGTH = 10000;

export const FORUM_REPLY_MAX_LENGTH = 5000;

export const FORUM_TOPIC_PAGE_SIZE = 30;
export const FORUM_REPLY_PAGE_SIZE = 50;

export type ForumCursor =
  QueryDocumentSnapshot<DocumentData>;

export interface ForumPage<T> {
  items: T[];
  cursor: ForumCursor | null;
  hasMore: boolean;
}

/* =========================================
   FIREBASE REFERENCES
   ========================================= */

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

function topicsCollection() {
  return collection(
    getDatabase(),
    "forumTopics"
  );
}

function topicReference(topicId: string) {
  return doc(
    topicsCollection(),
    topicId
  );
}

function repliesCollection(topicId: string) {
  return collection(
    topicReference(topicId),
    "replies"
  );
}

function replyReference(
  topicId: string,
  replyId: string
) {
  return doc(
    repliesCollection(topicId),
    replyId
  );
}

/* =========================================
   VALIDATION
   ========================================= */

export function validateForumTopic(
  input: CreateForumTopicInput
): CreateForumTopicInput {
  const title = input.title.trim();
  const content = input.content.trim();

  if (!isForumCategory(input.category)) {
    throw new Error(
      "Wybierz prawidłową kategorię."
    );
  }

  if (
    title.length < FORUM_TITLE_MIN_LENGTH ||
    title.length > FORUM_TITLE_MAX_LENGTH
  ) {
    throw new Error(
      "Tytuł musi zawierać od 5 do 150 znaków."
    );
  }

  if (
    content.length < FORUM_CONTENT_MIN_LENGTH ||
    content.length > FORUM_CONTENT_MAX_LENGTH
  ) {
    throw new Error(
      "Treść musi zawierać od 10 do 10000 znaków."
    );
  }

  return {
    category: input.category,
    title,
    content,
    attachment: input.attachment ?? null,
  };
}

export function validateForumReply(
  content: string
): string {
  const value = content.trim();

  if (!value) {
    throw new Error(
      "Wpisz treść odpowiedzi."
    );
  }

  if (value.length > FORUM_REPLY_MAX_LENGTH) {
    throw new Error(
      "Odpowiedź może mieć maksymalnie 5000 znaków."
    );
  }

  return value;
}

/* =========================================
   DOCUMENT MAPPING
   ========================================= */

function mapTopic(
  snapshot: QueryDocumentSnapshot<DocumentData>
): ForumTopic {
  const data = snapshot.data({
    serverTimestamps: "estimate",
  }) as ForumTopicDocument;

  return {
    ...data,
    id: snapshot.id,
  };
}

function mapReply(
  snapshot: QueryDocumentSnapshot<DocumentData>
): ForumReply {
  const data = snapshot.data({
    serverTimestamps: "estimate",
  }) as ForumReplyDocument;

  return {
    ...data,
    id: snapshot.id,
  };
}

/* =========================================
   TOPIC LIST
   ========================================= */

export async function readForumTopics(
  sort: ForumSort = "newest",
  cursor: ForumCursor | null = null
): Promise<ForumPage<ForumTopic>> {
  const direction =
    sort === "oldest" ? "asc" : "desc";

  const sortField =
    sort === "popular"
      ? "voteScore"
      : "createdAt";

  const reference = cursor
    ? query(
        topicsCollection(),
        orderBy(sortField, direction),
        startAfter(cursor),
        limit(FORUM_TOPIC_PAGE_SIZE)
      )
    : query(
        topicsCollection(),
        orderBy(sortField, direction),
        limit(FORUM_TOPIC_PAGE_SIZE)
      );

  const snapshot =
    await getDocsFromServer(reference);

  return {
    items: snapshot.docs.map(mapTopic),

    cursor:
      snapshot.docs[snapshot.docs.length - 1]
      ?? null,

    hasMore:
      snapshot.size === FORUM_TOPIC_PAGE_SIZE,
  };
}

/* =========================================
   SINGLE TOPIC
   ========================================= */

export function subscribeToForumTopic(
  topicId: string,
  onChange: (topic: ForumTopic | null) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    topicReference(topicId),

    snapshot => {
      if (!snapshot.exists()) {
        onChange(null);
        return;
      }

      const data = snapshot.data({
        serverTimestamps: "estimate",
      }) as ForumTopicDocument;

      onChange({
        ...data,
        id: snapshot.id,
      });
    },

    onError
  );
}

/* =========================================
   TOPIC MANAGEMENT
   ========================================= */

export async function createForumTopic(
  authorId: string,
  input: CreateForumTopicInput
): Promise<string> {
  const value = validateForumTopic(input);

  const reference = await addDoc(
    topicsCollection(),
    {
      ...value,

      voteScore: 0,
      authorId,

      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),

      edited: false,
      deleted: false,
    }
  );

  return reference.id;
}

export async function updateForumTopic(
  topicId: string,
  input: UpdateForumTopicInput
): Promise<void> {
  const value = validateForumTopic(input);

  await updateDoc(
    topicReference(topicId),
    {
      ...value,

      edited: true,
      updatedAt: serverTimestamp(),
    }
  );
}

export async function deleteForumTopic(
  topicId: string
): Promise<void> {
  await updateDoc(
    topicReference(topicId),
    {
      title: "",
      content: "",
      attachment: null,
      deleted: true,
      updatedAt: serverTimestamp(),
    }
  );
}

/* =========================================
   REPLIES
   ========================================= */

export function subscribeToForumReplies(
  topicId: string,
  onChange: (
    page: ForumPage<ForumReply>
  ) => void,
  onError: (error: Error) => void
) {
  const reference = query(
    repliesCollection(topicId),
    orderBy("createdAt", "desc"),
    limit(FORUM_REPLY_PAGE_SIZE)
  );

  return onSnapshot(
    reference,

    snapshot => {
      onChange({
        items: snapshot.docs
          .map(mapReply)
          .reverse(),

        cursor:
          snapshot.docs[snapshot.docs.length - 1]
          ?? null,

        hasMore:
          snapshot.size === FORUM_REPLY_PAGE_SIZE,
      });
    },

    onError
  );
}

export async function readOlderForumReplies(
  topicId: string,
  cursor: ForumCursor
): Promise<ForumPage<ForumReply>> {
  const reference = query(
    repliesCollection(topicId),
    orderBy("createdAt", "desc"),
    startAfter(cursor),
    limit(FORUM_REPLY_PAGE_SIZE)
  );

  const snapshot =
    await getDocsFromServer(reference);

  return {
    items: snapshot.docs
      .map(mapReply)
      .reverse(),

    cursor:
      snapshot.docs[snapshot.docs.length - 1]
      ?? null,

    hasMore:
      snapshot.size === FORUM_REPLY_PAGE_SIZE,
  };
}

/* =========================================
   REPLY MANAGEMENT
   ========================================= */

export async function createForumReply(
  topicId: string,
  authorId: string,
  content: string,
  replyTo: string | null = null,
  attachment: MessageAttachment | null = null
): Promise<string> {
  const value = validateForumReply(content);

  const reference = doc(
    repliesCollection(topicId)
  );

  const database = getDatabase();

  await runTransaction(
    database,
    async transaction => {
      const recipientSnapshot = await transaction.get(
        replyTo
          ? replyReference(topicId, replyTo)
          : topicReference(topicId)
      );

      if (
        !recipientSnapshot.exists() ||
        recipientSnapshot.data().deleted
      ) {
        throw new Error(
          "Wpis, na który odpowiadasz, został usunięty."
        );
      }

      const recipientId =
        recipientSnapshot.data().authorId;

      if (typeof recipientId !== "string") {
        throw new Error(
          "Nie udało się ustalić autora wpisu."
        );
      }

      const notificationEnabled =
        recipientId !== authorId &&
        await isCommunityNotificationEnabled(
          transaction,
          database,
          recipientId,
          "forum_reply"
        );

      transaction.set(reference, {
        authorId,
        content: value,
        replyTo,
        attachment,

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),

        edited: false,
        deleted: false,
      });

      if (notificationEnabled) {
        appendNotificationToBatch(
          transaction,
          {
            type: "forum_reply",
            recipientId,
            actorId: authorId,
            targetId: reference.id,
            parentId: topicId,
          },
          `forum_reply_${reference.id}`
        );
      }
    }
  );

  return reference.id;
}

export async function updateForumReply(
  topicId: string,
  replyId: string,
  content: string,
  attachment: MessageAttachment | null = null
): Promise<void> {
  const value = validateForumReply(content);

  await updateDoc(
    replyReference(topicId, replyId),
    {
      content: value,
      attachment,
      edited: true,
      updatedAt: serverTimestamp(),
    }
  );
}

export async function deleteForumReply(
  topicId: string,
  replyId: string
): Promise<void> {
  await updateDoc(
    replyReference(topicId, replyId),
    {
      content: "",
      attachment: null,
      deleted: true,
      updatedAt: serverTimestamp(),
    }
  );
}


export async function readForumReplyById(
  topicId: string,
  replyId: string
): Promise<ForumReply | null> {
  const snapshot = await getDocFromServer(
    replyReference(topicId, replyId)
  );

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.data(),
    id: snapshot.id,
  } as ForumReply;
}
