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
  deleteDoc,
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

const DATE = "2026-12-11";
const INSTANCE = "AbCdEfGhIjKlMnOpQr12";
const OLD_INSTANCE = "AbCdEfGhIjKlMnOpQr34";

const COMMENT_ID = "Comment0000000000001";
const REPLY_ID = "Reply000000000000001";
const MISSING_ID = "Missing0000000000001";

type NotificationType =
  | "activity_comment"
  | "activity_reply";

let testEnv: RulesTestEnvironment;

function database(uid: string) {
  return testEnv
    .authenticatedContext(uid)
    .firestore();
}

function postRef(db: Firestore) {
  return doc(
    db,
    "activityPosts",
    AUTHOR,
    "days",
    DATE
  );
}

function commentRef(
  db: Firestore,
  id = COMMENT_ID,
  instance = INSTANCE
) {
  return doc(
    db,
    "activityPosts",
    AUTHOR,
    "days",
    DATE,
    "instances",
    instance,
    "comments",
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

function commentData(
  userId: string,
  replyTo: string | null = null,
  text = "Komentarz testowy"
) {
  return {
    userId,
    text,
    replyTo,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    edited: false,
  };
}

function notificationData(
  type: NotificationType,
  actorId: string,
  targetId: string,
  instance = INSTANCE
) {
  return {
    type,
    actorId,
    targetId,
    parentId: `${AUTHOR}/${DATE}/${instance}`,
    createdAt: serverTimestamp(),
    readAt: null,
  };
}

function commentBatch(
  options: {
    actor?: string;
    recipient?: string;
    id?: string;
    replyTo?: string | null;
    type?: NotificationType;
    notificationId?: string;
    notificationActor?: string;
    instance?: string;
    text?: string;
  } = {}
) {
  const actor = options.actor ?? ACTOR;
  const id = options.id ?? COMMENT_ID;
  const replyTo = options.replyTo ?? null;
  const instance = options.instance ?? INSTANCE;

  const type = options.type ??
    (replyTo
      ? "activity_reply"
      : "activity_comment");

  const recipient = options.recipient ??
    (replyTo ? ACTOR : AUTHOR);

  const db = database(actor);
  const batch = writeBatch(db);

  batch.set(
    commentRef(db, id, instance),
    commentData(
      actor,
      replyTo,
      options.text
    )
  );

  batch.set(
    notificationRef(
      db,
      recipient,
      options.notificationId ?? `${type}_${id}`
    ),
    notificationData(
      type,
      options.notificationActor ?? actor,
      id,
      instance
    )
  );

  return batch;
}

async function addComment() {
  await assertSucceeds(
    commentBatch().commit()
  );
}

async function addReply() {
  await assertSucceeds(
    commentBatch({
      actor: THIRD,
      recipient: ACTOR,
      id: REPLY_ID,
      replyTo: COMMENT_ID,
    }).commit()
  );
}

async function readNotification(
  recipient: string,
  type: NotificationType,
  id: string
) {
  return getDoc(
    notificationRef(
      database(recipient),
      recipient,
      `${type}_${id}`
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
      const db = context.firestore();

      await setDoc(postRef(db), {
        instanceId: INSTANCE,
        authorId: AUTHOR,
        date: DATE,
        achievementCount: 1,
        earnedXP: 10,
        games: [],
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      for (const user of [ACTOR, THIRD]) {
        const relationId = [AUTHOR, user]
          .sort()
          .join("__");

        await setDoc(
          doc(db, "friendships", relationId),
          {
            senderId: AUTHOR,
            receiverId: user,
            participants: [AUTHOR, user],
            status: "accepted",
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
          }
        );
      }
    }
  );
});

afterAll(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

describe("Komentarze - prawidłowe zdarzenia", () => {

  it("01: komentarz powiadamia autora aktywności",
    async () => {
      await addComment();

      const comment = await getDoc(
        commentRef(database(ACTOR))
      );

      expect(comment.exists()).toBe(true);
      expect(comment.data()?.userId).toBe(ACTOR);

      const notification =
        await readNotification(
          AUTHOR,
          "activity_comment",
          COMMENT_ID
        );

      expect(notification.exists()).toBe(true);

      expect(notification.data()).toMatchObject({
        type: "activity_comment",
        actorId: ACTOR,
        targetId: COMMENT_ID,
        parentId: `${AUTHOR}/${DATE}/${INSTANCE}`,
        readAt: null,
      });
    }
  );

  it("02: odpowiedź powiadamia autora komentarza",
    async () => {
      await addComment();
      await addReply();

      const reply = await getDoc(
        commentRef(database(THIRD), REPLY_ID)
      );

      expect(reply.data()?.replyTo)
        .toBe(COMMENT_ID);

      const notification =
        await readNotification(
          ACTOR,
          "activity_reply",
          REPLY_ID
        );

      expect(notification.exists()).toBe(true);

      expect(notification.data()).toMatchObject({
        type: "activity_reply",
        actorId: THIRD,
        targetId: REPLY_ID,
        parentId: `${AUTHOR}/${DATE}/${INSTANCE}`,
        readAt: null,
      });

      expect(await notificationCount(AUTHOR))
        .toBe(1);

      expect(await notificationCount(ACTOR))
        .toBe(1);
    }
  );

  it("03: komentarz do własnej aktywności",
    async () => {
      const db = database(AUTHOR);

      await assertSucceeds(
        setDoc(
          commentRef(db),
          commentData(AUTHOR)
        )
      );

      expect(await notificationCount(AUTHOR))
        .toBe(0);
    }
  );

  it("04: odpowiedź na własny komentarz",
    async () => {
      await addComment();

      const db = database(ACTOR);

      await assertSucceeds(
        setDoc(
          commentRef(db, REPLY_ID),
          commentData(ACTOR, COMMENT_ID)
        )
      );

      expect(await notificationCount(ACTOR))
        .toBe(0);

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );

  it("05: edycja nie odświeża powiadomienia",
    async () => {
      await addComment();

      const previous =
        await readNotification(
          AUTHOR,
          "activity_comment",
          COMMENT_ID
        );

      await assertSucceeds(
        updateDoc(
          commentRef(database(ACTOR)),
          {
            text: "Zmieniony komentarz",
            updatedAt: serverTimestamp(),
            edited: true,
          }
        )
      );

      const current =
        await readNotification(
          AUTHOR,
          "activity_comment",
          COMMENT_ID
        );

      expect(
        current.data()?.createdAt.toMillis()
      ).toBe(
        previous.data()?.createdAt.toMillis()
      );

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );

  it("06: usunięcie nie tworzy powiadomienia",
    async () => {
      await addComment();

      const reference =
        commentRef(database(ACTOR));

      await assertSucceeds(
        deleteDoc(reference)
      );

      expect(
        (await getDoc(reference)).exists()
      ).toBe(false);

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );
});

describe("Komentarze - fałszywe powiadomienia", () => {

  it("07: powiadomienie bez komentarza",
    async () => {
      const db = database(ACTOR);

      await assertFails(
        setDoc(
          notificationRef(
            db,
            AUTHOR,
            `activity_comment_${COMMENT_ID}`
          ),
          notificationData(
            "activity_comment",
            ACTOR,
            COMMENT_ID
          )
        )
      );
    }
  );

  it("08: powiadomienie bez odpowiedzi",
    async () => {
      await addComment();

      const db = database(THIRD);

      await assertFails(
        setDoc(
          notificationRef(
            db,
            ACTOR,
            `activity_reply_${REPLY_ID}`
          ),
          notificationData(
            "activity_reply",
            THIRD,
            REPLY_ID
          )
        )
      );
    }
  );

  it("09: komentarz z błędnym odbiorcą",
    async () => {
      await assertFails(
        commentBatch({
          recipient: THIRD,
        }).commit()
      );
    }
  );

  it("10: odpowiedź skierowana do autora aktywności zamiast komentarza",
    async () => {
      await addComment();

      await assertFails(
        commentBatch({
          actor: THIRD,
          recipient: AUTHOR,
          id: REPLY_ID,
          replyTo: COMMENT_ID,
        }).commit()
      );
    }
  );

  it("11: nieprawidłowy identyfikator powiadomienia",
    async () => {
      await assertFails(
        commentBatch({
          notificationId: "fake-id",
        }).commit()
      );
    }
  );

  it("12: podszywanie się pod nadawcę",
    async () => {
      await assertFails(
        commentBatch({
          notificationActor: THIRD,
        }).commit()
      );
    }
  );

  it("13: odpowiedź nie może udawać zwykłego komentarza",
    async () => {
      await addComment();

      await assertFails(
        commentBatch({
          actor: THIRD,
          recipient: AUTHOR,
          id: REPLY_ID,
          replyTo: COMMENT_ID,
          type: "activity_comment",
        }).commit()
      );
    }
  );

  it("14: zwykły komentarz nie może udawać odpowiedzi",
    async () => {
      await assertFails(
        commentBatch({
          type: "activity_reply",
        }).commit()
      );
    }
  );

  it("15: powiadomienie do samego siebie",
    async () => {
      await assertFails(
        commentBatch({
          actor: AUTHOR,
          recipient: AUTHOR,
        }).commit()
      );
    }
  );
});

describe("Komentarze - integralność i atomowość", () => {

  it("16: odpowiedź na nieistniejący komentarz",
    async () => {
      await assertFails(
        commentBatch({
          actor: THIRD,
          recipient: ACTOR,
          id: REPLY_ID,
          replyTo: MISSING_ID,
        }).commit()
      );
    }
  );

  it("17: komentarz do nieaktualnej instancji",
    async () => {
      await assertFails(
        commentBatch({
          instance: OLD_INSTANCE,
        }).commit()
      );
    }
  );

  it("18: istniejący komentarz nie pozwala ponowić powiadomienia",
    async () => {
      await addComment();

      const db = database(ACTOR);

      await assertFails(
        setDoc(
          notificationRef(
            db,
            AUTHOR,
            `activity_comment_${COMMENT_ID}`
          ),
          notificationData(
            "activity_comment",
            ACTOR,
            COMMENT_ID
          )
        )
      );
    }
  );

  it("19: zbyt długi komentarz blokuje powiadomienie",
    async () => {
      await assertFails(
        commentBatch({
          text: "x".repeat(1001),
        }).commit()
      );

      expect(await notificationCount(AUTHOR))
        .toBe(0);

      expect(
        (await getDoc(
          commentRef(database(ACTOR))
        )).exists()
      ).toBe(false);
    }
  );

  it("20: błędne powiadomienie anuluje cały batch",
    async () => {
      await assertFails(
        commentBatch({
          notificationId: "invalid-id",
        }).commit()
      );

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const db = context.firestore();

          const comment = await getDoc(
            commentRef(db)
          );

          const notification = await getDoc(
            notificationRef(
              db,
              AUTHOR,
              "invalid-id"
            )
          );

          expect(comment.exists()).toBe(false);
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


describe("Komentarze - preferencje powiadomien", () => {
  it("wylaczone powiadomienie nie blokuje komentarza", async () => {
    await disableNotification(AUTHOR, "activity_comment");

    await assertFails(commentBatch().commit());

    const db = database(ACTOR);

    await assertSucceeds(
      setDoc(commentRef(db), commentData(ACTOR))
    );

    expect(
      (await getDoc(commentRef(db))).exists()
    ).toBe(true);

    expect(
      (await readNotification(
        AUTHOR,
        "activity_comment",
        COMMENT_ID
      )).exists()
    ).toBe(false);
  });

  it("wylaczone powiadomienie nie blokuje odpowiedzi", async () => {
    await addComment();
    await disableNotification(ACTOR, "activity_reply");

    await assertFails(
      commentBatch({
        actor: THIRD,
        recipient: ACTOR,
        id: REPLY_ID,
        replyTo: COMMENT_ID,
      }).commit()
    );

    const db = database(THIRD);

    await assertSucceeds(
      setDoc(
        commentRef(db, REPLY_ID),
        commentData(THIRD, COMMENT_ID)
      )
    );

    expect(
      (await getDoc(commentRef(db, REPLY_ID))).exists()
    ).toBe(true);

    expect(
      (await readNotification(
        ACTOR,
        "activity_reply",
        REPLY_ID
      )).exists()
    ).toBe(false);
  });

  it("wylaczenie reakcji nie blokuje powiadomienia o komentarzu", async () => {
    await disableNotification(AUTHOR, "activity_reaction");
    await addComment();

    expect(
      (await readNotification(
        AUTHOR,
        "activity_comment",
        COMMENT_ID
      )).exists()
    ).toBe(true);
  });
});
