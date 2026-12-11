import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteField,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";

import {
  createTestEnvironment,
} from "../helpers/firestore";

const OWNER = "alice-user";
const ACTOR = "bob-user";
const STRANGER = "charlie-user";

const EXISTING_ID = "existing-notification";
const NEW_ID = "new-notification";

const TYPES = [
  "friend_request",
  "friend_accepted",
  "activity_reaction",
  "activity_comment",
  "activity_reply",
  "forum_reply",
  "forum_vote",
] as const;

let testEnv: RulesTestEnvironment;

function database(uid?: string) {
  return uid
    ? testEnv.authenticatedContext(uid).firestore()
    : testEnv.unauthenticatedContext().firestore();
}

function reference(
  uid?: string,
  id = EXISTING_ID
) {
  return doc(
    database(uid),
    "communityNotifications",
    OWNER,
    "items",
    id
  );
}

function notificationData() {
  return {
    type: "friend_request",
    actorId: ACTOR,
    targetId: "test-target",
    parentId: null,
    createdAt: serverTimestamp(),
    readAt: null,
  };
}

async function rejectCreate(
  overrides: Record<string, unknown> = {},
  uid: string = ACTOR
) {
  await assertFails(
    setDoc(
      reference(uid, NEW_ID),
      {
        ...notificationData(),
        ...overrides,
      }
    )
  );
}

beforeAll(async () => {
  testEnv = await createTestEnvironment();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(
    async context => {
      await setDoc(
        doc(
          context.firestore(),
          "communityNotifications",
          OWNER,
          "items",
          EXISTING_ID
        ),
        {
          ...notificationData(),
          createdAt: Timestamp.now(),
        }
      );
    }
  );
});

afterAll(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

describe("Powiadomienia - struktura dokumentu", () => {

  it("01: nieznany typ powiadomienia",
    async () => {
      await rejectCreate({
        type: "unknown_event",
      });
    }
  );

  it("02: typ powiadomienia jako liczba",
    async () => {
      await rejectCreate({
        type: 123,
      });
    }
  );

  it("03: dodatkowe pole dokumentu",
    async () => {
      await rejectCreate({
        customField: "unexpected",
      });
    }
  );

  it("04: brak pola type",
    async () => {
      const { type, ...data } =
        notificationData();
      void type;

      await assertFails(
        setDoc(
          reference(ACTOR, NEW_ID),
          data
        )
      );
    }
  );

  it("05: brak pola actorId",
    async () => {
      const { actorId, ...data } =
        notificationData();
      void actorId;

      await assertFails(
        setDoc(
          reference(ACTOR, NEW_ID),
          data
        )
      );
    }
  );

  it("06: brak pola targetId",
    async () => {
      const { targetId, ...data } =
        notificationData();
      void targetId;

      await assertFails(
        setDoc(
          reference(ACTOR, NEW_ID),
          data
        )
      );
    }
  );

  it("07: brak pola createdAt",
    async () => {
      const { createdAt, ...data } =
        notificationData();
      void createdAt;

      await assertFails(
        setDoc(
          reference(ACTOR, NEW_ID),
          data
        )
      );
    }
  );

  it("08: brak pola readAt",
    async () => {
      const { readAt, ...data } =
        notificationData();
      void readAt;

      await assertFails(
        setDoc(
          reference(ACTOR, NEW_ID),
          data
        )
      );
    }
  );

  it("09: pusty targetId",
    async () => {
      await rejectCreate({
        targetId: "",
      });
    }
  );

  it("10: zbyt dlugi targetId",
    async () => {
      await rejectCreate({
        targetId: "x".repeat(1501),
      });
    }
  );

  it("11: targetId zawierajacy separator sciezki",
    async () => {
      await rejectCreate({
        targetId: "invalid/path",
      });
    }
  );

  it("12: targetId jako obiekt",
    async () => {
      await rejectCreate({
        targetId: {
          id: "test-target",
        },
      });
    }
  );

  it("13: parentId jako tablica",
    async () => {
      await rejectCreate({
        parentId: ["invalid"],
      });
    }
  );

  it("14: actorId jako liczba",
    async () => {
      await rejectCreate({
        actorId: 123,
      });
    }
  );
});

describe("Powiadomienia - znaczniki czasu", () => {

  it("15: falszywy createdAt z przeszlosci",
    async () => {
      await rejectCreate({
        createdAt: Timestamp.fromMillis(0),
      });
    }
  );

  it("16: falszywy createdAt z przyszlosci",
    async () => {
      await rejectCreate({
        createdAt: Timestamp.fromMillis(
          Date.now() + 86400000
        ),
      });
    }
  );

  it("17: utworzenie przeczytanego powiadomienia",
    async () => {
      await rejectCreate({
        readAt: serverTimestamp(),
      });
    }
  );

  it("18: reczne ustawienie readAt",
    async () => {
      await assertFails(
        updateDoc(
          reference(OWNER),
          {
            readAt: Timestamp.fromMillis(0),
          }
        )
      );
    }
  );

  it("19: resetowanie readAt do null",
    async () => {
      await assertSucceeds(
        updateDoc(
          reference(OWNER),
          {
            readAt: serverTimestamp(),
          }
        )
      );

      await assertFails(
        updateDoc(
          reference(OWNER),
          {
            readAt: null,
          }
        )
      );

      const snapshot = await getDoc(
        reference(OWNER)
      );

      expect(snapshot.data()?.readAt)
        .not.toBeNull();
    }
  );

  it("20: usuniecie pola readAt",
    async () => {
      await assertFails(
        updateDoc(
          reference(OWNER),
          {
            readAt: deleteField(),
          }
        )
      );
    }
  );
});

describe("Powiadomienia - dodatkowa autoryzacja", () => {

  it("21: anonimowe tworzenie powiadomienia",
    async () => {
      await assertFails(
        setDoc(
          reference(undefined, NEW_ID),
          notificationData()
        )
      );
    }
  );

  it("22: anonimowa aktualizacja powiadomienia",
    async () => {
      await assertFails(
        updateDoc(
          reference(),
          {
            readAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("23: osoba postronna nie moze nadpisac dokumentu",
    async () => {
      await assertFails(
        setDoc(
          reference(STRANGER),
          {
            ...notificationData(),
            actorId: STRANGER,
          }
        )
      );
    }
  );
});

describe("Powiadomienia - falszywe zdarzenia", () => {

  it.each(TYPES)(
    "samodzielne utworzenie %s bez zdarzenia",
    async type => {
      const date = "2026-12-11";
      const instance = "I".repeat(20);
      const topic = "T".repeat(20);
      const reply = "R".repeat(20);
      const relation = [OWNER, ACTOR]
        .sort()
        .join("__");

      const events = {
        friend_request: {
          id: `friend_request_${relation}`,
          targetId: relation,
          parentId: null,
        },
        friend_accepted: {
          id: `friend_accepted_${relation}`,
          targetId: relation,
          parentId: null,
        },
        activity_reaction: {
          id: `activity_reaction_${date}_${instance}_${ACTOR}`,
          targetId: date,
          parentId: instance,
        },
        activity_comment: {
          id: `activity_comment_${reply}`,
          targetId: reply,
          parentId: `${OWNER}/${date}/${instance}`,
        },
        activity_reply: {
          id: `activity_reply_${reply}`,
          targetId: reply,
          parentId: `${OWNER}/${date}/${instance}`,
        },
        forum_reply: {
          id: `forum_reply_${reply}`,
          targetId: reply,
          parentId: topic,
        },
        forum_vote: {
          id: `forum_vote_topic_${topic}_${ACTOR}`,
          targetId: topic,
          parentId: null,
        },
      };

      const event = events[type];

      await assertFails(
        setDoc(
          reference(ACTOR, event.id),
          {
            ...notificationData(),
            type,
            targetId: event.targetId,
            parentId: event.parentId,
          }
        )
      );
    }
  );
});
