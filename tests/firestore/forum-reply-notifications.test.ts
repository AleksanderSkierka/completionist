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
  getDocs,
  collection,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
  Timestamp,
  type Firestore,
} from "firebase/firestore";

import {
  createTestEnvironment,
} from "../helpers/firestore";

const AUTHOR = "alice-user";
const ACTOR = "bob-user";
const THIRD = "charlie-user";

const TOPIC_ID = "T".repeat(20);
const REPLY_ID = "R".repeat(20);
const CHILD_ID = "C".repeat(20);
const MISSING_ID = "M".repeat(20);

let testEnv: RulesTestEnvironment;

function database(uid: string) {
  return testEnv
    .authenticatedContext(uid)
    .firestore();
}

function topicRef(db: Firestore) {
  return doc(
    db,
    "forumTopics",
    TOPIC_ID
  );
}

function replyRef(
  db: Firestore,
  id = REPLY_ID
) {
  return doc(
    db,
    "forumTopics",
    TOPIC_ID,
    "replies",
    id
  );
}

function notificationRef(
  db: Firestore,
  recipient: string,
  id: string
) {
  return doc(
    db,
    "communityNotifications",
    recipient,
    "items",
    id
  );
}

function replyData(
  authorId: string,
  replyTo: string | null = null
) {
  return {
    authorId,
    content: "Testowa odpowiedz na forum.",
    replyTo,
    attachment: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    edited: false,
    deleted: false,
  };
}

function notificationData(
  actorId: string,
  targetId: string
) {
  return {
    type: "forum_reply",
    actorId,
    targetId,
    parentId: TOPIC_ID,
    createdAt: serverTimestamp(),
    readAt: null,
  };
}

function replyBatch(
  options: {
    actor?: string;
    recipient?: string;
    id?: string;
    replyTo?: string | null;
    notificationId?: string;
    notificationActor?: string;
  } = {}
) {
  const actor = options.actor ?? ACTOR;
  const id = options.id ?? REPLY_ID;
  const recipient = options.recipient ?? AUTHOR;

  const db = database(actor);
  const batch = writeBatch(db);

  batch.set(
    replyRef(db, id),
    replyData(
      actor,
      options.replyTo ?? null
    )
  );

  batch.set(
    notificationRef(
      db,
      recipient,
      options.notificationId ??
        `forum_reply_${id}`
    ),
    notificationData(
      options.notificationActor ?? actor,
      id
    )
  );

  return batch;
}

async function addReply() {
  await assertSucceeds(
    replyBatch().commit()
  );
}

async function readNotification(
  recipient = AUTHOR,
  id = REPLY_ID
) {
  return getDoc(
    notificationRef(
      database(recipient),
      recipient,
      `forum_reply_${id}`
    )
  );
}

async function notificationCount(
  recipient: string
) {
  const snapshot = await getDocs(
    collection(
      database(recipient),
      "communityNotifications",
      recipient,
      "items"
    )
  );

  return snapshot.size;
}

beforeAll(async () => {
  testEnv = await createTestEnvironment();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(
    async context => {
      await setDoc(
        topicRef(context.firestore()),
        {
          authorId: AUTHOR,
          category: "general",
          title: "Testowy temat forum",
          content: "Tresc testowego tematu.",
          attachment: null,
          voteScore: 0,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
          edited: false,
          deleted: false,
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

describe("Forum - prawidlowe odpowiedzi", () => {

  it("01: odpowiedz powiadamia autora tematu",
    async () => {
      await addReply();

      const reply = await getDoc(
        replyRef(database(ACTOR))
      );

      expect(reply.exists()).toBe(true);
      expect(reply.data()?.authorId)
        .toBe(ACTOR);

      const notification =
        await readNotification();

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "forum_reply",
        actorId: ACTOR,
        targetId: REPLY_ID,
        parentId: TOPIC_ID,
        readAt: null,
      });
    }
  );

  it("02: odpowiedz zagniezdzona powiadamia autora odpowiedzi",
    async () => {
      await addReply();

      await assertSucceeds(
        replyBatch({
          actor: THIRD,
          recipient: ACTOR,
          id: CHILD_ID,
          replyTo: REPLY_ID,
        }).commit()
      );

      const notification =
        await readNotification(
          ACTOR,
          CHILD_ID
        );

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "forum_reply",
        actorId: THIRD,
        targetId: CHILD_ID,
        parentId: TOPIC_ID,
      });

      expect(await notificationCount(AUTHOR))
        .toBe(1);

      expect(await notificationCount(ACTOR))
        .toBe(1);
    }
  );

  it("03: odpowiedz na wlasny temat bez powiadomienia",
    async () => {
      const db = database(AUTHOR);

      await assertSucceeds(
        setDoc(
          replyRef(db),
          replyData(AUTHOR)
        )
      );

      expect(await notificationCount(AUTHOR))
        .toBe(0);
    }
  );

  it("04: odpowiedz na wlasna odpowiedz bez powiadomienia",
    async () => {
      await addReply();

      const db = database(ACTOR);

      await assertSucceeds(
        setDoc(
          replyRef(db, CHILD_ID),
          replyData(ACTOR, REPLY_ID)
        )
      );

      expect(await notificationCount(ACTOR))
        .toBe(0);

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );

  it("05: edycja odpowiedzi nie odswieza powiadomienia",
    async () => {
      await addReply();

      const previous =
        await readNotification();

      await assertSucceeds(
        updateDoc(
          replyRef(database(ACTOR)),
          {
            content: "Zmieniona odpowiedz.",
            edited: true,
            updatedAt: serverTimestamp(),
          }
        )
      );

      const current =
        await readNotification();

      expect(
        current.data()?.createdAt.toMillis()
      ).toBe(
        previous.data()?.createdAt.toMillis()
      );

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );

  it("06: usuniecie odpowiedzi nie tworzy powiadomienia",
    async () => {
      await addReply();

      const reference =
        replyRef(database(ACTOR));

      await assertSucceeds(
        updateDoc(reference, {
          content: "",
          attachment: null,
          deleted: true,
          updatedAt: serverTimestamp(),
        })
      );

      const reply = await getDoc(reference);

      expect(reply.data()?.deleted)
        .toBe(true);

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );
});

describe("Forum - falszywe powiadomienia", () => {

  it("07: powiadomienie bez odpowiedzi",
    async () => {
      const db = database(ACTOR);

      await assertFails(
        setDoc(
          notificationRef(
            db,
            AUTHOR,
            `forum_reply_${REPLY_ID}`
          ),
          notificationData(
            ACTOR,
            REPLY_ID
          )
        )
      );
    }
  );

  it("08: niewlasciwy odbiorca odpowiedzi",
    async () => {
      await assertFails(
        replyBatch({
          recipient: THIRD,
        }).commit()
      );
    }
  );

  it("09: odpowiedz zagniezdzona z niewlasciwym odbiorca",
    async () => {
      await addReply();

      await assertFails(
        replyBatch({
          actor: THIRD,
          recipient: AUTHOR,
          id: CHILD_ID,
          replyTo: REPLY_ID,
        }).commit()
      );
    }
  );

  it("10: nieprawidlowy identyfikator powiadomienia",
    async () => {
      await assertFails(
        replyBatch({
          notificationId: "fake-id",
        }).commit()
      );
    }
  );

  it("11: podszywanie sie pod nadawce",
    async () => {
      await assertFails(
        replyBatch({
          notificationActor: THIRD,
        }).commit()
      );
    }
  );

  it("12: powiadomienie do samego siebie",
    async () => {
      await assertFails(
        replyBatch({
          actor: AUTHOR,
          recipient: AUTHOR,
        }).commit()
      );
    }
  );

  it("13: ponowienie istniejacego powiadomienia",
    async () => {
      await addReply();

      const db = database(ACTOR);

      await assertFails(
        setDoc(
          notificationRef(
            db,
            AUTHOR,
            `forum_reply_${REPLY_ID}`
          ),
          notificationData(
            ACTOR,
            REPLY_ID
          )
        )
      );
    }
  );
});

describe("Forum - integralnosc i atomowosc", () => {

  it("14: odpowiedz na nieistniejaca odpowiedz",
    async () => {
      await assertFails(
        replyBatch({
          id: CHILD_ID,
          replyTo: MISSING_ID,
        }).commit()
      );
    }
  );

  it("15: odpowiedz na usuniety temat",
    async () => {
      await testEnv.withSecurityRulesDisabled(
        async context => {
          await updateDoc(
            topicRef(context.firestore()),
            {
              deleted: true,
            }
          );
        }
      );

      await assertFails(
        replyBatch().commit()
      );

      expect(await notificationCount(AUTHOR))
        .toBe(0);
    }
  );

  it("16: nieprawidlowe powiadomienie anuluje caly batch",
    async () => {
      await assertFails(
        replyBatch({
          notificationId: "invalid-id",
        }).commit()
      );

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const db = context.firestore();

          const reply = await getDoc(
            replyRef(db)
          );

          const notification = await getDoc(
            notificationRef(
              db,
              AUTHOR,
              "invalid-id"
            )
          );

          expect(reply.exists()).toBe(false);
          expect(notification.exists()).toBe(false);
        }
      );
    }
  );
});


async function disableNotification(
  uid: string,
  type: string
) {
  const preferences = {
    friend_request: true,
    friend_accepted: true,
    activity_reaction: true,
    activity_comment: true,
    activity_reply: true,
    forum_reply: true,
    forum_vote: true,
    [type]: false,
  };

  const db = database(uid);
  const batch = writeBatch(db);

  batch.set(
    doc(db, "users", uid, "settings", "preferences"),
    { communityNotifications: preferences },
    { merge: true }
  );

  batch.set(
    doc(db, "communityNotificationPreferences", uid),
    preferences
  );

  await assertSucceeds(batch.commit());
}


describe("Forum - preferencje odpowiedzi", () => {
  it("wylaczone powiadomienie nie blokuje odpowiedzi na temat", async () => {
    await disableNotification(AUTHOR, "forum_reply");

    await assertFails(replyBatch().commit());

    const db = database(ACTOR);

    await assertSucceeds(
      setDoc(replyRef(db), replyData(ACTOR))
    );

    expect(
      (await getDoc(replyRef(db))).exists()
    ).toBe(true);

    expect(
      (await readNotification()).exists()
    ).toBe(false);
  });

  it("wylaczone powiadomienie nie blokuje odpowiedzi zagniezdzonej", async () => {
    await addReply();
    await disableNotification(ACTOR, "forum_reply");

    await assertFails(
      replyBatch({
        actor: THIRD,
        recipient: ACTOR,
        id: CHILD_ID,
        replyTo: REPLY_ID,
      }).commit()
    );

    const db = database(THIRD);

    await assertSucceeds(
      setDoc(
        replyRef(db, CHILD_ID),
        replyData(THIRD, REPLY_ID)
      )
    );

    expect(
      (await getDoc(replyRef(db, CHILD_ID))).exists()
    ).toBe(true);

    expect(
      (await readNotification(ACTOR, CHILD_ID)).exists()
    ).toBe(false);
  });
});
