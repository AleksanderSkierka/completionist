import {
  addDoc,
  collection,
  doc,
  updateDoc,
  runTransaction,
  FieldPath,
  deleteField,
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
  MessageReaction,
  MessageAttachment,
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

function messageReference(
  conversationId: string,
  messageId: string
) {
  return doc(
    messagesCollection(conversationId),
    messageId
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

    text: data.deletedAt
      ? ""
      : data.text,

    createdAt: data.createdAt ?? null,

    editedAt: data.editedAt ?? null,

    deletedAt: data.deletedAt ?? null,

    replyTo: data.replyTo ?? null,

    reactions: data.reactions ?? {},

    attachment: data.deletedAt
      ? null
      : data.attachment ?? null,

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
  text: string,
  replyTo: string | null = null,
  attachment: MessageAttachment | null = null
): Promise<string> {
  const value = attachment && !text.trim()
    ? ""
    : validateMessage(text);

  const reference = await addDoc(
    messagesCollection(conversationId),
    {
      senderId,
      text: value,
      createdAt: serverTimestamp(),
      editedAt: null,
      deletedAt: null,
      replyTo,
      attachment,
    }
  );

  return reference.id;
}

/* =========================================
   EDIT MESSAGE
   ========================================= */

export async function editMessage(
  conversationId: string,
  messageId: string,
  text: string
): Promise<void> {
  const value = validateMessage(text);

  await updateDoc(
    messageReference(
      conversationId,
      messageId
    ),
    {
      text: value,
      editedAt: serverTimestamp(),
    }
  );
}

/* =========================================
   DELETE MESSAGE
   ========================================= */

export async function deleteMessage(
  conversationId: string,
  messageId: string
): Promise<void> {
  await updateDoc(
    messageReference(
      conversationId,
      messageId
    ),
    {
      text: "",
      attachment: null,
      deletedAt: serverTimestamp(),
    }
  );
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

/* =========================================
   MESSAGE REACTIONS
   ========================================= */

export async function toggleMessageReaction(
  conversationId: string,
  messageId: string,
  userId: string,
  reaction: MessageReaction
): Promise<void> {
  const database = getDatabase();

  const reference = messageReference(
    conversationId,
    messageId
  );

  await runTransaction(
    database,
    async transaction => {
      const snapshot = await transaction.get(
        reference
      );

      if (!snapshot.exists()) {
        throw new Error(
          "Wiadomość nie istnieje."
        );
      }

      const data =
        snapshot.data() as MessageDocument;

      if (data.deletedAt) {
        throw new Error(
          "Wiadomość została usunięta."
        );
      }

      const current =
        data.reactions?.[userId];

      transaction.update(
        reference,
        new FieldPath("reactions", userId),
        current === reaction
          ? deleteField()
          : reaction
      );
    }
  );
}

