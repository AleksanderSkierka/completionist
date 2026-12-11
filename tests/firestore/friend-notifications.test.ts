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
  deleteDoc,
  writeBatch,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";

import {
  createTestEnvironment,
} from "../helpers/firestore";

const ALICE = "alice-user";
const BOB = "bob-user";
const CHARLIE = "charlie-user";

const RELATION_ID = [ALICE, BOB]
  .sort()
  .join("__");

const REQUEST_ID =
  `friend_request_${RELATION_ID}`;

const ACCEPTED_ID =
  `friend_accepted_${RELATION_ID}`;

let testEnv: RulesTestEnvironment;

function database(uid: string) {
  return testEnv
    .authenticatedContext(uid)
    .firestore();
}

function relationRef(db: Firestore) {
  return doc(
    db,
    "friendships",
    RELATION_ID
  );
}

function notificationRef(
  db: Firestore,
  recipientId: string,
  notificationId: string
) {
  return doc(
    db,
    "communityNotifications",
    recipientId,
    "items",
    notificationId
  );
}

function requestData() {
  return {
    senderId: ALICE,
    receiverId: BOB,
    participants: [ALICE, BOB],
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function notificationData(
  type: "friend_request" | "friend_accepted",
  actorId: string
) {
  return {
    type,
    actorId,
    targetId: RELATION_ID,
    parentId: null,
    createdAt: serverTimestamp(),
    readAt: null,
  };
}

function requestBatch(
  options: {
    recipientId?: string;
    notificationId?: string;
    actorId?: string;
  } = {}
) {
  const db = database(ALICE);
  const batch = writeBatch(db);

  batch.set(
    relationRef(db),
    requestData()
  );

  batch.set(
    notificationRef(
      db,
      options.recipientId ?? BOB,
      options.notificationId ?? REQUEST_ID
    ),
    notificationData(
      "friend_request",
      options.actorId ?? ALICE
    )
  );

  return batch;
}

function acceptanceBatch(
  currentUserId = BOB
) {
  const db = database(currentUserId);
  const batch = writeBatch(db);

  batch.update(
    relationRef(db),
    {
      status: "accepted",
      updatedAt: serverTimestamp(),
    }
  );

  batch.set(
    notificationRef(
      db,
      ALICE,
      ACCEPTED_ID
    ),
    notificationData(
      "friend_accepted",
      currentUserId
    )
  );

  return batch;
}

async function sendRequest() {
  await assertSucceeds(
    requestBatch().commit()
  );
}

async function acceptRequest() {
  await assertSucceeds(
    acceptanceBatch().commit()
  );
}

async function inspectNotification(
  recipientId: string,
  notificationId: string
) {
  return getDoc(
    notificationRef(
      database(recipientId),
      recipientId,
      notificationId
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
      const db = context.firestore();

      const users = [
        { uid: ALICE, code: "100001" },
        { uid: BOB, code: "100002" },
        { uid: CHARLIE, code: "100003" },
      ];

      for (const user of users) {
        await setDoc(
          doc(
            db,
            "friendIdentities",
            user.uid
          ),
          {
            uid: user.uid,
            friendCode: user.code,
            displayName: user.uid,
            avatar: "",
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

describe("Znajomi - prawidłowe zdarzenia", () => {

  it("01: zaproszenie tworzy powiadomienie",
    async () => {
      await sendRequest();

      const relation = await getDoc(
        relationRef(database(ALICE))
      );

      expect(relation.exists()).toBe(true);
      expect(relation.data()?.status)
        .toBe("pending");

      const notification =
        await inspectNotification(
          BOB,
          REQUEST_ID
        );

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "friend_request",
        actorId: ALICE,
        targetId: RELATION_ID,
        parentId: null,
        readAt: null,
      });
    }
  );

  it("02: akceptacja tworzy powiadomienie",
    async () => {
      await sendRequest();
      await acceptRequest();

      const relation = await getDoc(
        relationRef(database(BOB))
      );

      expect(relation.data()?.status)
        .toBe("accepted");

      const notification =
        await inspectNotification(
          ALICE,
          ACCEPTED_ID
        );

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "friend_accepted",
        actorId: BOB,
        targetId: RELATION_ID,
        parentId: null,
        readAt: null,
      });
    }
  );

  it("03: ponowne zaproszenie odświeża powiadomienie",
    async () => {
      await sendRequest();

      const previous =
        await inspectNotification(
          BOB,
          REQUEST_ID
        );

      await assertSucceeds(
        deleteDoc(
          relationRef(database(ALICE))
        )
      );

      await sendRequest();

      const current =
        await inspectNotification(
          BOB,
          REQUEST_ID
        );

      expect(current.exists()).toBe(true);

      expect(current.data()?.createdAt.toMillis())
        .toBeGreaterThanOrEqual(
          previous.data()?.createdAt.toMillis()
        );

      expect(current.data()?.readAt)
        .toBeNull();
    }
  );

  it("04: ponowna akceptacja odświeża powiadomienie",
    async () => {
      await sendRequest();
      await acceptRequest();

      const previous =
        await inspectNotification(
          ALICE,
          ACCEPTED_ID
        );

      await assertSucceeds(
        deleteDoc(
          relationRef(database(ALICE))
        )
      );

      await sendRequest();
      await acceptRequest();

      const current =
        await inspectNotification(
          ALICE,
          ACCEPTED_ID
        );

      expect(current.exists()).toBe(true);

      expect(current.data()?.createdAt.toMillis())
        .toBeGreaterThanOrEqual(
          previous.data()?.createdAt.toMillis()
        );

      expect(current.data()?.readAt)
        .toBeNull();
    }
  );
});

describe("Znajomi - fałszywe powiadomienia", () => {

  it("05: zaproszenie bez rzeczywistej relacji",
    async () => {
      await assertFails(
        setDoc(
          notificationRef(
            database(ALICE),
            BOB,
            REQUEST_ID
          ),
          notificationData(
            "friend_request",
            ALICE
          )
        )
      );
    }
  );

  it("06: powiadomienie bez akceptacji",
    async () => {
      await sendRequest();

      await assertFails(
        setDoc(
          notificationRef(
            database(BOB),
            ALICE,
            ACCEPTED_ID
          ),
          notificationData(
            "friend_accepted",
            BOB
          )
        )
      );
    }
  );

  it("07: niewłaściwy odbiorca powiadomienia",
    async () => {
      await assertFails(
        requestBatch({
          recipientId: CHARLIE,
        }).commit()
      );
    }
  );

  it("08: niewłaściwy identyfikator powiadomienia",
    async () => {
      await assertFails(
        requestBatch({
          notificationId: "fake-id",
        }).commit()
      );
    }
  );

  it("09: podszywanie się pod innego nadawcę",
    async () => {
      await assertFails(
        requestBatch({
          actorId: CHARLIE,
        }).commit()
      );
    }
  );
});

describe("Znajomi - autoryzacja i powtórzenia", () => {

  it("10: nadawca nie może zaakceptować zaproszenia",
    async () => {
      await sendRequest();

      await assertFails(
        acceptanceBatch(ALICE).commit()
      );
    }
  );

  it("11: osoba postronna nie może zaakceptować",
    async () => {
      await sendRequest();

      await assertFails(
        acceptanceBatch(CHARLIE).commit()
      );
    }
  );

  it("12: istniejące zaproszenie nie pozwala odtworzyć powiadomienia",
    async () => {
      await sendRequest();

      await assertFails(
        setDoc(
          notificationRef(
            database(ALICE),
            BOB,
            REQUEST_ID
          ),
          notificationData(
            "friend_request",
            ALICE
          )
        )
      );
    }
  );

  it("13: istniejąca akceptacja nie pozwala odtworzyć powiadomienia",
    async () => {
      await sendRequest();
      await acceptRequest();

      await assertFails(
        setDoc(
          notificationRef(
            database(BOB),
            ALICE,
            ACCEPTED_ID
          ),
          notificationData(
            "friend_accepted",
            BOB
          )
        )
      );
    }
  );
});

describe("Znajomi - prywatność i atomowość", () => {

  it("14: wyłączone zaproszenia blokują cały batch",
    async () => {
      await testEnv.withSecurityRulesDisabled(
        async context => {
          await setDoc(
            doc(
              context.firestore(),
              "users",
              BOB,
              "settings",
              "preferences"
            ),
            {
              privacy: {
                allowFriendRequests: false,
              },
            }
          );
        }
      );

      await assertFails(
        requestBatch().commit()
      );

      const notification =
        await inspectNotification(
          BOB,
          REQUEST_ID
        );

      expect(notification.exists())
        .toBe(false);
    }
  );

  it("15: brak tożsamości odbiorcy blokuje zapis",
    async () => {
      await testEnv.withSecurityRulesDisabled(
        async context => {
          await deleteDoc(
            doc(
              context.firestore(),
              "friendIdentities",
              BOB
            )
          );
        }
      );

      await assertFails(
        requestBatch().commit()
      );
    }
  );

  it("16: nieprawidłowe powiadomienie nie zapisuje znajomości",
    async () => {
      await assertFails(
        requestBatch({
          notificationId: "invalid-id",
        }).commit()
      );

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const db = context.firestore();

          const relation = await getDoc(
            relationRef(db)
          );

          const notification = await getDoc(
            notificationRef(
              db,
              BOB,
              "invalid-id"
            )
          );

          expect(relation.exists())
            .toBe(false);

          expect(notification.exists())
            .toBe(false);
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


describe("Znajomi - preferencje powiadomien", () => {
  it("wylaczone zaproszenie nie pozwala zapisac powiadomienia", async () => {
    await disableNotification(BOB, "friend_request");

    await assertFails(requestBatch().commit());

    const db = database(ALICE);

    await assertSucceeds(
      setDoc(relationRef(db), requestData())
    );

    expect(
      (await getDoc(relationRef(db))).exists()
    ).toBe(true);

    expect(
      (await inspectNotification(BOB, REQUEST_ID)).exists()
    ).toBe(false);
  });

  it("wylaczona akceptacja nie blokuje znajomosci", async () => {
    await sendRequest();
    await disableNotification(ALICE, "friend_accepted");

    await assertFails(acceptanceBatch().commit());

    const db = database(BOB);
    const batch = writeBatch(db);

    batch.update(relationRef(db), {
      status: "accepted",
      updatedAt: serverTimestamp(),
    });

    await assertSucceeds(batch.commit());

    expect(
      (await getDoc(relationRef(db))).data()?.status
    ).toBe("accepted");

    expect(
      (await inspectNotification(ALICE, ACCEPTED_ID)).exists()
    ).toBe(false);
  });

  it("wylaczenie jednego typu nie blokuje pozostalych", async () => {
    await disableNotification(BOB, "forum_vote");
    await sendRequest();

    expect(
      (await inspectNotification(BOB, REQUEST_ID)).exists()
    ).toBe(true);
  });

  it("wylaczenie preferencji nie usuwa starego powiadomienia", async () => {
    await sendRequest();
    await disableNotification(BOB, "friend_request");

    expect(
      (await inspectNotification(BOB, REQUEST_ID)).exists()
    ).toBe(true);
  });
});
