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

type Target = "topic" | "reply";
type Vote = -1 | 0 | 1;

let testEnv: RulesTestEnvironment;

function database(uid: string) {
  return testEnv
    .authenticatedContext(uid)
    .firestore();
}

function targetRef(
  db: Firestore,
  target: Target = "topic"
) {
  return target === "topic"
    ? doc(db, "forumTopics", TOPIC_ID)
    : doc(
        db,
        "forumTopics",
        TOPIC_ID,
        "replies",
        REPLY_ID
      );
}

function targetAuthor(target: Target) {
  return target === "topic"
    ? AUTHOR
    : THIRD;
}

function voteRef(
  db: Firestore,
  target: Target = "topic",
  voterId = ACTOR
) {
  return doc(
    collection(targetRef(db, target), "votes"),
    voterId
  );
}

function reputationRef(
  db: Firestore,
  authorId = AUTHOR
) {
  return doc(
    db,
    "communityReputation",
    authorId
  );
}

function notificationId(
  target: Target,
  voterId = ACTOR
) {
  return target === "topic"
    ? `forum_vote_topic_${TOPIC_ID}_${voterId}`
    : `forum_vote_reply_${TOPIC_ID}_${REPLY_ID}_${voterId}`;
}

function notificationRef(
  db: Firestore,
  target: Target,
  recipient = targetAuthor(target),
  id = notificationId(target)
) {
  return doc(
    db,
    "communityNotifications",
    recipient,
    "items",
    id
  );
}

function notificationData(
  target: Target,
  actorId = ACTOR
) {
  return {
    type: "forum_vote",
    actorId,
    targetId: target === "topic"
      ? TOPIC_ID
      : REPLY_ID,
    parentId: target === "topic"
      ? null
      : TOPIC_ID,
    createdAt: serverTimestamp(),
    readAt: null,
  };
}

function voteBatch(options: {
  target?: Target;
  voter?: string;
  before?: Vote;
  after?: Vote;
  previousScore?: number;
  previousReputation?: number;
  scoreOverride?: number;
  reputationOverride?: number;
  includeScore?: boolean;
  includeReputation?: boolean;
  includeNotification?: boolean;
  recipient?: string;
  notificationId?: string;
  notificationActor?: string;
} = {}) {
  const target = options.target ?? "topic";
  const voter = options.voter ?? ACTOR;

  const before = options.before ?? 0;
  const after = options.after ?? 1;

  const difference = after - before;
  const author = targetAuthor(target);

  const db = database(voter);
  const batch = writeBatch(db);

  const reference = voteRef(
    db,
    target,
    voter
  );

  if (after === 0) {
    batch.delete(reference);
  } else {
    batch.set(reference, {
      value: after,
      updatedAt: serverTimestamp(),
    });
  }

  if (options.includeScore !== false) {
    batch.update(
      targetRef(db, target),
      {
        voteScore:
          options.scoreOverride ??
          (
            (options.previousScore ?? 0)
            + difference
          ),
      }
    );
  }

  if (options.includeReputation !== false) {
    batch.set(
      reputationRef(db, author),
      {
        score:
          options.reputationOverride ??
          (
            (options.previousReputation ?? 0)
            + difference
          ),
        lastTopicId: TOPIC_ID,
        lastReplyId: target === "topic"
          ? null
          : REPLY_ID,
        updatedAt: serverTimestamp(),
      }
    );
  }

  const shouldNotify =
    options.includeNotification ??
    (
      before !== 1 &&
      after === 1 &&
      voter !== author
    );

  if (shouldNotify) {
    batch.set(
      notificationRef(
        db,
        target,
        options.recipient ?? author,
        options.notificationId ??
          notificationId(target, voter)
      ),
      notificationData(
        target,
        options.notificationActor ?? voter
      )
    );
  }

  return batch;
}

async function readNotification(
  target: Target = "topic"
) {
  const author = targetAuthor(target);

  return getDoc(
    notificationRef(
      database(author),
      target
    )
  );
}

async function notificationCount(
  recipient: string
) {
  return (
    await getDocs(
      collection(
        database(recipient),
        "communityNotifications",
        recipient,
        "items"
      )
    )
  ).size;
}

async function expectScores(
  target: Target,
  score: number,
  reputation = score
) {
  const db = database(ACTOR);

  const targetSnapshot = await getDoc(
    targetRef(db, target)
  );

  const reputationSnapshot = await getDoc(
    reputationRef(
      db,
      targetAuthor(target)
    )
  );

  expect(targetSnapshot.data()?.voteScore)
    .toBe(score);

  expect(reputationSnapshot.data()?.score)
    .toBe(reputation);
}

async function positiveVote(
  target: Target = "topic"
) {
  await assertSucceeds(
    voteBatch({ target }).commit()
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
      const now = Timestamp.now();

      await setDoc(
        targetRef(db, "topic"),
        {
          authorId: AUTHOR,
          category: "general",
          title: "Testowy temat forum",
          content: "Tresc testowego tematu.",
          attachment: null,
          voteScore: 0,
          createdAt: now,
          updatedAt: now,
          edited: false,
          deleted: false,
        }
      );

      await setDoc(
        targetRef(db, "reply"),
        {
          authorId: THIRD,
          content: "Testowa odpowiedz.",
          replyTo: null,
          attachment: null,
          voteScore: 0,
          createdAt: now,
          updatedAt: now,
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

describe("Forum - prawidlowe glosowanie", () => {

  it("01: pozytywny glos na temat",
    async () => {
      await positiveVote();

      await expectScores("topic", 1);

      const notification =
        await readNotification();

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "forum_vote",
        actorId: ACTOR,
        targetId: TOPIC_ID,
        parentId: null,
        readAt: null,
      });
    }
  );

  it("02: pozytywny glos na odpowiedz",
    async () => {
      await positiveVote("reply");

      await expectScores("reply", 1);

      const notification =
        await readNotification("reply");

      expect(notification.exists())
        .toBe(true);

      expect(notification.data()).toMatchObject({
        type: "forum_vote",
        actorId: ACTOR,
        targetId: REPLY_ID,
        parentId: TOPIC_ID,
      });

      expect(await notificationCount(AUTHOR))
        .toBe(0);
    }
  );

  it("03: negatywny glos na temat",
    async () => {
      await assertSucceeds(
        voteBatch({
          after: -1,
        }).commit()
      );

      await expectScores("topic", -1);

      expect(await notificationCount(AUTHOR))
        .toBe(0);
    }
  );

  it("04: negatywny glos na odpowiedz",
    async () => {
      await assertSucceeds(
        voteBatch({
          target: "reply",
          after: -1,
        }).commit()
      );

      await expectScores("reply", -1);

      expect(await notificationCount(THIRD))
        .toBe(0);
    }
  );

  it("05: zmiana glosu z -1 na +1",
    async () => {
      await assertSucceeds(
        voteBatch({
          after: -1,
        }).commit()
      );

      await assertSucceeds(
        voteBatch({
          before: -1,
          after: 1,
          previousScore: -1,
          previousReputation: -1,
        }).commit()
      );

      await expectScores("topic", 1);

      expect(
        (await readNotification()).exists()
      ).toBe(true);
    }
  );

  it("06: zmiana glosu z +1 na -1",
    async () => {
      await positiveVote();

      const previous =
        await readNotification();

      await assertSucceeds(
        voteBatch({
          before: 1,
          after: -1,
          previousScore: 1,
          previousReputation: 1,
        }).commit()
      );

      await expectScores("topic", -1);

      const current =
        await readNotification();

      expect(
        current.data()?.createdAt.toMillis()
      ).toBe(
        previous.data()?.createdAt.toMillis()
      );
    }
  );

  it("07: usuniecie pozytywnego glosu",
    async () => {
      await positiveVote();

      await assertSucceeds(
        voteBatch({
          before: 1,
          after: 0,
          previousScore: 1,
          previousReputation: 1,
        }).commit()
      );

      await expectScores("topic", 0);

      expect(
        (await getDoc(
          voteRef(database(ACTOR))
        )).exists()
      ).toBe(false);

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );

  it("08: usuniecie negatywnego glosu",
    async () => {
      await assertSucceeds(
        voteBatch({
          after: -1,
        }).commit()
      );

      await assertSucceeds(
        voteBatch({
          before: -1,
          after: 0,
          previousScore: -1,
          previousReputation: -1,
        }).commit()
      );

      await expectScores("topic", 0);

      expect(await notificationCount(AUTHOR))
        .toBe(0);
    }
  );

  it("09: ponowny pozytywny glos odswieza powiadomienie",
    async () => {
      await positiveVote();

      await assertSucceeds(
        updateDoc(
          notificationRef(
            database(AUTHOR),
            "topic"
          ),
          {
            readAt: serverTimestamp(),
          }
        )
      );

      await assertSucceeds(
        voteBatch({
          before: 1,
          after: 0,
          previousScore: 1,
          previousReputation: 1,
        }).commit()
      );

      await positiveVote();

      await expectScores("topic", 1);

      expect(
        (await readNotification()).data()?.readAt
      ).toBeNull();

      expect(await notificationCount(AUTHOR))
        .toBe(1);
    }
  );

  it("10: glosy dwoch uzytkownikow sumuja reputacje",
    async () => {
      await positiveVote();

      await assertSucceeds(
        voteBatch({
          voter: THIRD,
          previousScore: 1,
          previousReputation: 1,
        }).commit()
      );

      await expectScores("topic", 2);

      expect(await notificationCount(AUTHOR))
        .toBe(2);
    }
  );
});

describe("Forum - falszywe powiadomienia", () => {

  it("11: powiadomienie bez glosu",
    async () => {
      const db = database(ACTOR);

      await assertFails(
        setDoc(
          notificationRef(db, "topic"),
          notificationData("topic")
        )
      );
    }
  );

  it("12: negatywny glos nie moze tworzyc powiadomienia",
    async () => {
      await assertFails(
        voteBatch({
          after: -1,
          includeNotification: true,
        }).commit()
      );
    }
  );

  it("13: niewlasciwy odbiorca powiadomienia",
    async () => {
      await assertFails(
        voteBatch({
          recipient: THIRD,
        }).commit()
      );
    }
  );

  it("14: niewlasciwy odbiorca glosu na odpowiedz",
    async () => {
      await assertFails(
        voteBatch({
          target: "reply",
          recipient: AUTHOR,
        }).commit()
      );
    }
  );

  it("15: nieprawidlowy identyfikator",
    async () => {
      await assertFails(
        voteBatch({
          notificationId: "fake-id",
        }).commit()
      );
    }
  );

  it("16: podszywanie sie pod nadawce",
    async () => {
      await assertFails(
        voteBatch({
          notificationActor: THIRD,
        }).commit()
      );
    }
  );

  it("17: ponowienie powiadomienia bez nowego glosu",
    async () => {
      await positiveVote();

      const db = database(ACTOR);

      await assertFails(
        setDoc(
          notificationRef(db, "topic"),
          notificationData("topic")
        )
      );
    }
  );
});

describe("Forum - integralnosc reputacji", () => {

  it("18: nie mozna glosowac na wlasny temat",
    async () => {
      await assertFails(
        voteBatch({
          voter: AUTHOR,
        }).commit()
      );
    }
  );

  it("19: nie mozna glosowac na usuniety temat",
    async () => {
      await testEnv.withSecurityRulesDisabled(
        async context => {
          await updateDoc(
            targetRef(context.firestore()),
            { deleted: true }
          );
        }
      );

      await assertFails(
        voteBatch().commit()
      );
    }
  );

  it("20: glos bez aktualizacji punktacji",
    async () => {
      await assertFails(
        voteBatch({
          includeScore: false,
        }).commit()
      );
    }
  );

  it("21: glos bez aktualizacji reputacji",
    async () => {
      await assertFails(
        voteBatch({
          includeReputation: false,
        }).commit()
      );
    }
  );

  it("22: zawyzona punktacja tematu",
    async () => {
      await assertFails(
        voteBatch({
          scoreOverride: 100,
        }).commit()
      );
    }
  );

  it("23: zawyzona reputacja autora",
    async () => {
      await assertFails(
        voteBatch({
          reputationOverride: 100,
        }).commit()
      );
    }
  );

  it("24: bledne powiadomienie anuluje wszystkie zapisy",
    async () => {
      await assertFails(
        voteBatch({
          notificationId: "invalid-id",
        }).commit()
      );

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const db = context.firestore();

          const vote = await getDoc(
            voteRef(db)
          );

          const target = await getDoc(
            targetRef(db)
          );

          const reputation = await getDoc(
            reputationRef(db)
          );

          const notification = await getDoc(
            notificationRef(
              db,
              "topic",
              AUTHOR,
              "invalid-id"
            )
          );

          expect(vote.exists()).toBe(false);
          expect(target.data()?.voteScore).toBe(0);
          expect(reputation.exists()).toBe(false);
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


describe("Forum - preferencje glosowania", () => {
  it("wylaczone powiadomienie nie blokuje glosu na temat", async () => {
    await disableNotification(AUTHOR, "forum_vote");

    await assertFails(voteBatch().commit());

    await assertSucceeds(
      voteBatch({
        includeNotification: false,
      }).commit()
    );

    const db = database(AUTHOR);

    expect(
      (await getDoc(targetRef(db, "topic"))).data()?.voteScore
    ).toBe(1);

    expect(
      (await getDoc(reputationRef(db, AUTHOR))).data()?.score
    ).toBe(1);

    expect(
      (await getDoc(notificationRef(db, "topic"))).exists()
    ).toBe(false);
  });

  it("wylaczone powiadomienie nie blokuje glosu na odpowiedz", async () => {
    await disableNotification(THIRD, "forum_vote");

    await assertFails(
      voteBatch({ target: "reply" }).commit()
    );

    await assertSucceeds(
      voteBatch({
        target: "reply",
        includeNotification: false,
      }).commit()
    );

    const db = database(THIRD);

    expect(
      (await getDoc(targetRef(db, "reply"))).data()?.voteScore
    ).toBe(1);

    expect(
      (await getDoc(reputationRef(db, THIRD))).data()?.score
    ).toBe(1);

    expect(
      (await getDoc(notificationRef(db, "reply"))).exists()
    ).toBe(false);
  });

  it("wylaczenie odpowiedzi nie blokuje powiadomien o glosach", async () => {
    await disableNotification(AUTHOR, "forum_reply");

    await assertSucceeds(voteBatch().commit());

    expect(
      (await getDoc(
        notificationRef(database(AUTHOR), "topic")
      )).exists()
    ).toBe(true);
  });
});
