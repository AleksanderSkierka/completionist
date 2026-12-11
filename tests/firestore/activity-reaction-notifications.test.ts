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
const STRANGER = "charlie-user";

const DATE = "2026-12-11";

const INSTANCE_ID =
  "AbCdEfGhIjKlMnOpQr12";

const OLD_INSTANCE_ID =
  "AbCdEfGhIjKlMnOpQr34";

const NOTIFICATION_ID =
  `activity_reaction_${DATE}_${INSTANCE_ID}_${ACTOR}`;

type ReactionType =
  | "like"
  | "fire"
  | "trophy"
  | "heart";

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

function reactionRef(
  db: Firestore,
  userId = ACTOR,
  instanceId = INSTANCE_ID
) {
  return doc(
    db,
    "activityPosts",
    AUTHOR,
    "days",
    DATE,
    "instances",
    instanceId,
    "reactions",
    userId
  );
}

function notificationRef(
  db: Firestore,
  recipientId = AUTHOR,
  notificationId = NOTIFICATION_ID
) {
  return doc(
    db,
    "communityNotifications",
    recipientId,
    "items",
    notificationId
  );
}

function reactionData(
  type: ReactionType = "like",
  userId = ACTOR
) {
  return {
    userId,
    type,
    updatedAt: serverTimestamp(),
  };
}

function notificationData(
  actorId = ACTOR,
  instanceId = INSTANCE_ID
) {
  return {
    type: "activity_reaction",
    actorId,
    targetId: DATE,
    parentId: instanceId,
    createdAt: serverTimestamp(),
    readAt: null,
  };
}

function reactionBatch(
  options: {
    type?: ReactionType;
    recipientId?: string;
    notificationId?: string;
    actorId?: string;
    instanceId?: string;
  } = {}
) {
  const db = database(ACTOR);
  const batch = writeBatch(db);

  const instanceId =
    options.instanceId ?? INSTANCE_ID;

  batch.set(
    reactionRef(
      db,
      ACTOR,
      instanceId
    ),
    reactionData(options.type)
  );

  batch.set(
    notificationRef(
      db,
      options.recipientId ?? AUTHOR,
      options.notificationId ??
        `activity_reaction_${DATE}_${instanceId}_${ACTOR}`
    ),
    notificationData(
      options.actorId ?? ACTOR,
      instanceId
    )
  );

  return batch;
}

async function addReaction(
  type: ReactionType = "like"
) {
  await assertSucceeds(
    reactionBatch({ type }).commit()
  );
}

async function readNotification() {
  return getDoc(
    notificationRef(database(AUTHOR))
  );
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
        instanceId: INSTANCE_ID,
        authorId: AUTHOR,
        date: DATE,
        achievementCount: 1,
        earnedXP: 10,
        games: [],
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      const relationId = [AUTHOR, ACTOR]
        .sort()
        .join("__");

      await setDoc(
        doc(
          db,
          "friendships",
          relationId
        ),
        {
          senderId: AUTHOR,
          receiverId: ACTOR,
          participants: [AUTHOR, ACTOR],
          status: "accepted",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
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

describe("Reakcje - prawidłowe zdarzenia", () => {

  it.each([
    "like",
    "fire",
    "trophy",
    "heart",
  ] as const)(
    "nowa reakcja %s tworzy powiadomienie",
    async type => {
      await addReaction(type);

      const reaction = await getDoc(
        reactionRef(database(ACTOR))
      );

      expect(reaction.exists()).toBe(true);
      expect(reaction.data()?.type).toBe(type);

      const notification =
        await readNotification();

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "activity_reaction",
        actorId: ACTOR,
        targetId: DATE,
        parentId: INSTANCE_ID,
        readAt: null,
      });
    }
  );

  it("zmiana reakcji nie odświeża powiadomienia",
    async () => {
      await addReaction();

      const previous =
        await readNotification();

      await assertSucceeds(
        updateDoc(
          reactionRef(database(ACTOR)),
          reactionData("fire")
        )
      );

      const current =
        await readNotification();

      expect(
        current.data()?.createdAt.toMillis()
      ).toBe(
        previous.data()?.createdAt.toMillis()
      );

      const reaction = await getDoc(
        reactionRef(database(ACTOR))
      );

      expect(reaction.data()?.type)
        .toBe("fire");
    }
  );

  it("usunięcie reakcji nie odświeża powiadomienia",
    async () => {
      await addReaction();

      const previous =
        await readNotification();

      const reference =
        reactionRef(database(ACTOR));

      await assertSucceeds(
        deleteDoc(reference)
      );

      expect(
        (await getDoc(reference)).exists()
      ).toBe(false);

      const current =
        await readNotification();

      expect(
        current.data()?.createdAt.toMillis()
      ).toBe(
        previous.data()?.createdAt.toMillis()
      );
    }
  );

  it("ponowna reakcja odświeża powiadomienie",
    async () => {
      await addReaction();

      const ownerDb = database(AUTHOR);

      await assertSucceeds(
        updateDoc(
          notificationRef(ownerDb),
          {
            readAt: serverTimestamp(),
          }
        )
      );

      await assertSucceeds(
        deleteDoc(
          reactionRef(database(ACTOR))
        )
      );

      await addReaction("heart");

      const current =
        await readNotification();

      expect(current.exists()).toBe(true);
      expect(current.data()?.readAt).toBeNull();
    }
  );

  it("własna reakcja nie tworzy powiadomienia",
    async () => {
      const db = database(AUTHOR);

      await assertSucceeds(
        setDoc(
          reactionRef(db, AUTHOR),
          reactionData("like", AUTHOR)
        )
      );

      const selfId =
        `activity_reaction_${DATE}_${INSTANCE_ID}_${AUTHOR}`;

      const reference = notificationRef(
        db,
        AUTHOR,
        selfId
      );

      expect(
        (await getDoc(reference)).exists()
      ).toBe(false);

      await assertFails(
        setDoc(
          reference,
          notificationData(AUTHOR)
        )
      );
    }
  );
});

describe("Reakcje - fałszywe powiadomienia", () => {

  it("powiadomienie bez rzeczywistej reakcji",
    async () => {
      await assertFails(
        setDoc(
          notificationRef(database(ACTOR)),
          notificationData()
        )
      );
    }
  );

  it("powiadomienie do niewłaściwego odbiorcy",
    async () => {
      await assertFails(
        reactionBatch({
          recipientId: STRANGER,
        }).commit()
      );
    }
  );

  it("nieprawidłowy identyfikator powiadomienia",
    async () => {
      await assertFails(
        reactionBatch({
          notificationId: "fake-id",
        }).commit()
      );
    }
  );

  it("podszywanie się pod innego nadawcę",
    async () => {
      await assertFails(
        reactionBatch({
          actorId: STRANGER,
        }).commit()
      );
    }
  );

  it("zmiana reakcji nie pozwala odświeżyć powiadomienia",
    async () => {
      await addReaction();

      await assertFails(
        reactionBatch({
          type: "trophy",
        }).commit()
      );

      const reaction = await getDoc(
        reactionRef(database(ACTOR))
      );

      expect(reaction.data()?.type)
        .toBe("like");
    }
  );
});

describe("Reakcje - izolacja i atomowość", () => {

  it("nieistniejąca aktywność blokuje reakcję",
    async () => {
      await testEnv.withSecurityRulesDisabled(
        async context => {
          await deleteDoc(
            postRef(context.firestore())
          );
        }
      );

      await assertFails(
        reactionBatch().commit()
      );
    }
  );

  it("nieaktualne instanceId blokuje reakcję",
    async () => {
      await assertFails(
        reactionBatch({
          instanceId: OLD_INSTANCE_ID,
        }).commit()
      );
    }
  );

  it("błędne powiadomienie anuluje cały batch",
    async () => {
      await assertFails(
        reactionBatch({
          notificationId: "invalid-id",
        }).commit()
      );

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const db = context.firestore();

          const reaction = await getDoc(
            reactionRef(db)
          );

          const notification = await getDoc(
            notificationRef(
              db,
              AUTHOR,
              "invalid-id"
            )
          );

          expect(reaction.exists()).toBe(false);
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


describe("Reakcje - preferencje powiadomien", () => {
  it("wylaczona reakcja nie pozwala zapisac powiadomienia", async () => {
    await disableNotification(AUTHOR, "activity_reaction");

    await assertFails(reactionBatch().commit());

    const db = database(ACTOR);

    await assertSucceeds(
      setDoc(reactionRef(db), reactionData())
    );

    expect(
      (await getDoc(reactionRef(db))).exists()
    ).toBe(true);

    expect(
      (await readNotification()).exists()
    ).toBe(false);
  });

  it("inna wylaczona kategoria nie blokuje reakcji", async () => {
    await disableNotification(AUTHOR, "activity_comment");
    await addReaction();

    expect(
      (await readNotification()).exists()
    ).toBe(true);
  });
});
