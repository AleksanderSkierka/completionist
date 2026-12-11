import {
  addDoc,
  collection,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  getFriendshipId,
} from "./friendsService";

import type {
  ChatMessage,
  MessageDocument,
} from "../types/messenger";

export const MESSAGE_MAX_LENGTH = 2000;
export const MESSAGE_PAGE_SIZE = 50;

export type MessageCursor =
  QueryDocumentSnapshot<DocumentData>;

export interface MessagePage {
  messages: ChatMessage[];
  cursor: MessageCursor | null;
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

function messagesCollection(
  conversationId: string
) {
  return collection(
    getDatabase(),
    "conversations",
    conversationId,
    "messages"
  );
}

/* =========================================
   CONVERSATION IDENTIFIER
   ========================================= */

export function getConversationId(
  firstUserId: string,
  secondUserId: string
) {
  return getFriendshipId(
    firstUserId,
    secondUserId
  );
}

/* =========================================
   MESSAGE VALIDATION
   ========================================= */

function validateMessage(text: string) {
  const value = text.trim();

  if (!value) {
    throw new Error(
      "Wiadomość nie może być pusta."
    );
  }

  if (value.length > MESSAGE_MAX_LENGTH) {
    throw new Error(
      "Wiadomość może mieć maksymalnie 2000 znaków."
    );
  }

  return value;
}

/* =========================================
   DOCUMENT MAPPING
   ========================================= */

function mapMessage(
  document: MessageCursor
): ChatMessage {
  const data = document.data({
    serverTimestamps: "estimate",
  }) as MessageDocument;

  return {
    id: document.id,
    senderId: data.senderId,
    text: data.text,
    createdAt: data.createdAt ?? null,

    pending:
      document.metadata.hasPendingWrites,
  };
}

function createMessagePage(
  documents: MessageCursor[]
): MessagePage {
  return {
    messages: documents
      .map(mapMessage)
      .reverse(),

    cursor:
      documents[documents.length - 1] ??
      null,

    hasMore:
      documents.length === MESSAGE_PAGE_SIZE,
  };
}

/* =========================================
   SEND MESSAGE
   ========================================= */

export async function sendMessage(
  conversationId: string,
  senderId: string,
  text: string
): Promise<string> {
  const value = validateMessage(text);

  const reference = await addDoc(
    messagesCollection(conversationId),
    {
      senderId,
      text: value,
      createdAt: serverTimestamp(),
    }
  );

  return reference.id;
}

/* =========================================
   REAL-TIME MESSAGES
   ========================================= */

export function subscribeToMessages(
  conversationId: string,

  onChange: (
    page: MessagePage
  ) => void,

  onError: (
    error: Error
  ) => void
) {
  const messagesQuery = query(
    messagesCollection(conversationId),

    orderBy("createdAt", "desc"),

    limit(MESSAGE_PAGE_SIZE)
  );

  return onSnapshot(
    messagesQuery,

    {
      includeMetadataChanges: true,
    },

    snapshot => {
      onChange(
        createMessagePage(snapshot.docs)
      );
    },

    error => {
      onError(error);
    }
  );
}

/* =========================================
   OLDER MESSAGES
   ========================================= */

export async function readOlderMessages(
  conversationId: string,
  cursor: MessageCursor
): Promise<MessagePage> {
  const messagesQuery = query(
    messagesCollection(conversationId),

    orderBy("createdAt", "desc"),

    startAfter(cursor),

    limit(MESSAGE_PAGE_SIZE)
  );

  const snapshot = await getDocsFromServer(
    messagesQuery
  );

  return createMessagePage(
    snapshot.docs
  );
}