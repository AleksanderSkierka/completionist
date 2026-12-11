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
  collection,
  getDoc,
  getDocs,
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

const DATE = "2026-12-11";

const INSTANCE_A = "A".repeat(20);
const INSTANCE_B = "B".repeat(20);

const COMMENT_ID = "C".repeat(20);
const REPLY_ID = "R".repeat(20);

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

function reactionsRef(
  db: Firestore,
  instance: string
) {
  return collection(
    postRef(db),
    "instances",
    instance,
    "reactions"
  );
}

function commentsRef(
  db: Firestore,
  instance: string
) {
  return collection(
    postRef(db),
    "instances",
    instance,
    "comments"
  );
}

function reactionRef(
  db: Firestore,
  instance: string
) {
  return doc(
    reactionsRef(db, instance),
    ACTOR
  );
}

function commentRef(
  db: Firestore,
  instance: string,
  id = COMMENT_ID
) {
  return doc(
    commentsRef(db, instance),
    id
  );
}

function notificationRef(
  db: Firestore,
  instance: string
) {
  return doc(
    db,
    "communityNotifications",
    AUTHOR,
    "items",
    `activity_reaction_${DATE}_${instance}_${ACTOR}`
  );
}

function postData(instance: string) {
  return {
    instanceId: instance,
    authorId: AUTHOR,
    date: DATE,
    achievementCount: 1,
    earnedXP: 10,
    games: [
      {
        gameId: "test-game",
        title: "Test Game",
        achievementCount: 1,
        earnedXP: 10,
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function reactionData() {
  return {
    userId: ACTOR,
    type: "like",
    updatedAt: serverTimestamp(),
  };
}

function commentData(
  replyTo: string | null = null
) {
  return {
    userId: ACTOR,
    text: "Komentarz testowy",
    replyTo,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    edited: false,
  };
}

async function createPost(
  instance = INSTANCE_A
) {
  await assertSucceeds(
    setDoc(
      postRef(database(AUTHOR)),
      postData(instance)
    )
  );
}

async function addReaction(
  instance = INSTANCE_A
) {
  const db = database(ACTOR);
  const batch = writeBatch(db);

  batch.set(
    reactionRef(db, instance),
    reactionData()
  );

  batch.set(
    notificationRef(db, instance),
    {
      type: "activity_reaction",
      actorId: ACTOR,
      targetId: DATE,
      parentId: instance,
      createdAt: serverTimestamp(),
      readAt: null,
    }
  );

  await assertSucceeds(batch.commit());
}

async function addComment(
  instance = INSTANCE_A
) {
  await assertSucceeds(
    setDoc(
      commentRef(
        database(ACTOR),
        instance
      ),
      commentData()
    )
  );
}

function retiredInstanceRef(
  db: Firestore,
  instance: string
) {
  return doc(
    postRef(db),
    "retiredInstances",
    instance
  );
}

async function deletePost() {
  const db = database(AUTHOR);
  const reference = postRef(db);
  const snapshot = await getDoc(reference);

  const batch = writeBatch(db);

  if (typeof snapshot.data()?.instanceId === "string") {
    batch.set(
      retiredInstanceRef(
        db,
        snapshot.data()!.instanceId
      ),
      {
        retiredAt: serverTimestamp(),
      }
    );
  }

  batch.delete(reference);

  await assertSucceeds(batch.commit());
}

async function recreatePost() {
  await deletePost();
  await createPost(INSTANCE_B);
}

async function prepareRecreatedPost() {
  await createPost();
  await addReaction();
  await addComment();
  await recreatePost();
}

beforeAll(async () => {
  testEnv = await createTestEnvironment();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(
    async context => {
      const db = context.firestore();

      const relationId = [AUTHOR, ACTOR]
        .sort()
        .join("__");

      await setDoc(
        doc(db, "friendships", relationId),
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

describe("Aktywnosc - tworzenie i aktualizacja", () => {

  it("01: wlasciciel tworzy aktywnosc z instanceId",
    async () => {
      await createPost();

      const snapshot = await getDoc(
        postRef(database(AUTHOR))
      );

      expect(snapshot.exists()).toBe(true);

      expect(snapshot.data()?.instanceId)
        .toBe(INSTANCE_A);
    }
  );

  it("02: aktualizacja zachowuje instanceId i reakcje",
    async () => {
      await createPost();
      await addReaction();
      await addComment();

      await assertSucceeds(
        updateDoc(
          postRef(database(AUTHOR)),
          {
            achievementCount: 2,
            earnedXP: 20,
            updatedAt: serverTimestamp(),
          }
        )
      );

      const snapshot = await getDoc(
        postRef(database(AUTHOR))
      );

      expect(snapshot.data()?.instanceId)
        .toBe(INSTANCE_A);

      expect(snapshot.data()?.achievementCount)
        .toBe(2);

      const db = database(ACTOR);

      expect(
        (await getDocs(
          reactionsRef(db, INSTANCE_A)
        )).size
      ).toBe(1);

      expect(
        (await getDocs(
          commentsRef(db, INSTANCE_A)
        )).size
      ).toBe(1);
    }
  );

  it("03: nie mozna zmienic instanceId aktualizacji",
    async () => {
      await createPost();

      await assertFails(
        updateDoc(
          postRef(database(AUTHOR)),
          {
            instanceId: INSTANCE_B,
            updatedAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("04: nieprawidlowy instanceId jest odrzucany",
    async () => {
      await assertFails(
        setDoc(
          postRef(database(AUTHOR)),
          postData("invalid-instance")
        )
      );
    }
  );

  it("05: nie mozna utworzyc aktywnosci bez instanceId",
    async () => {
      const { instanceId, ...data } =
        postData(INSTANCE_A);
      void instanceId;

      await assertFails(
        setDoc(
          postRef(database(AUTHOR)),
          data
        )
      );
    }
  );

  it("06: inny uzytkownik nie moze utworzyc aktywnosci",
    async () => {
      await assertFails(
        setDoc(
          postRef(database(ACTOR)),
          postData(INSTANCE_A)
        )
      );
    }
  );
});

describe("Aktywnosc - usuwanie", () => {

  it("07: wlasciciel moze usunac aktywnosc",
    async () => {
      await createPost();
      await deletePost();

      const snapshot = await getDoc(
        postRef(database(AUTHOR))
      );

      expect(snapshot.exists()).toBe(false);
    }
  );

  it("08: inny uzytkownik nie moze usunac aktywnosci",
    async () => {
      await createPost();

      await assertFails(
        deleteDoc(
          postRef(database(ACTOR))
        )
      );
    }
  );

  it("09: po usunieciu nie mozna odczytac reakcji",
    async () => {
      await createPost();
      await addReaction();
      await deletePost();

      await assertFails(
        getDocs(
          reactionsRef(
            database(ACTOR),
            INSTANCE_A
          )
        )
      );
    }
  );

  it("10: po usunieciu nie mozna odczytac komentarzy",
    async () => {
      await createPost();
      await addComment();
      await deletePost();

      await assertFails(
        getDocs(
          commentsRef(
            database(ACTOR),
            INSTANCE_A
          )
        )
      );
    }
  );
});

describe("Aktywnosc - odtworzenie i izolacja", () => {

  it("11: nowa aktywnosc ma nowe instanceId",
    async () => {
      await createPost();
      await recreatePost();

      const snapshot = await getDoc(
        postRef(database(AUTHOR))
      );

      expect(snapshot.data()?.instanceId)
        .toBe(INSTANCE_B);
    }
  );

  it("12: nowa aktywnosc nie dziedziczy reakcji",
    async () => {
      await prepareRecreatedPost();

      const snapshot = await getDocs(
        reactionsRef(
          database(ACTOR),
          INSTANCE_B
        )
      );

      expect(snapshot.size).toBe(0);
    }
  );

  it("13: nowa aktywnosc nie dziedziczy komentarzy",
    async () => {
      await prepareRecreatedPost();

      const snapshot = await getDocs(
        commentsRef(
          database(ACTOR),
          INSTANCE_B
        )
      );

      expect(snapshot.size).toBe(0);
    }
  );

  it("14: stare reakcje pozostaja niedostepne",
    async () => {
      await prepareRecreatedPost();

      const db = database(ACTOR);

      await assertFails(
        getDoc(
          reactionRef(db, INSTANCE_A)
        )
      );

      await assertFails(
        setDoc(
          reactionRef(db, INSTANCE_A),
          reactionData()
        )
      );

      await assertFails(
        deleteDoc(
          reactionRef(db, INSTANCE_A)
        )
      );
    }
  );

  it("15: stare komentarze pozostaja niedostepne",
    async () => {
      await prepareRecreatedPost();

      const reference = commentRef(
        database(ACTOR),
        INSTANCE_A
      );

      await assertFails(
        getDoc(reference)
      );

      await assertFails(
        updateDoc(reference, {
          text: "Zmieniony komentarz",
          edited: true,
          updatedAt: serverTimestamp(),
        })
      );

      await assertFails(
        deleteDoc(reference)
      );
    }
  );

  it("16: mozna dodac reakcje do nowej instancji",
    async () => {
      await prepareRecreatedPost();
      await addReaction(INSTANCE_B);

      const snapshot = await getDocs(
        reactionsRef(
          database(ACTOR),
          INSTANCE_B
        )
      );

      expect(snapshot.size).toBe(1);
    }
  );

  it("17: mozna dodac komentarz do nowej instancji",
    async () => {
      await prepareRecreatedPost();
      await addComment(INSTANCE_B);

      const snapshot = await getDocs(
        commentsRef(
          database(ACTOR),
          INSTANCE_B
        )
      );

      expect(snapshot.size).toBe(1);
    }
  );

  it("18: nie mozna odpowiedziec na komentarz starej instancji",
    async () => {
      await prepareRecreatedPost();

      await assertFails(
        setDoc(
          commentRef(
            database(ACTOR),
            INSTANCE_B,
            REPLY_ID
          ),
          commentData(COMMENT_ID)
        )
      );
    }
  );

  it("19: nowa reakcja ma niezalezne powiadomienie",
    async () => {
      await prepareRecreatedPost();

      const db = database(AUTHOR);

      const oldRef =
        notificationRef(db, INSTANCE_A);

      await assertSucceeds(
        updateDoc(oldRef, {
          readAt: serverTimestamp(),
        })
      );

      await addReaction(INSTANCE_B);

      const oldNotification =
        await getDoc(oldRef);

      const newNotification =
        await getDoc(
          notificationRef(db, INSTANCE_B)
        );

      expect(oldNotification.exists())
        .toBe(true);

      expect(newNotification.exists())
        .toBe(true);

      expect(oldNotification.data()?.parentId)
        .toBe(INSTANCE_A);

      expect(newNotification.data()?.parentId)
        .toBe(INSTANCE_B);

      expect(oldNotification.data()?.readAt)
        .not.toBeNull();

      expect(newNotification.data()?.readAt)
        .toBeNull();
    }
  );
});

describe("Aktywnosc - zgodnosc wsteczna", () => {

  it("20: starszy dokument moze otrzymac instanceId",
    async () => {
      await testEnv.withSecurityRulesDisabled(
        async context => {
          const db = context.firestore();

          const { instanceId, ...data } =
            postData(INSTANCE_A);
          void instanceId;

          await setDoc(
            postRef(db),
            {
              ...data,
              createdAt: Timestamp.now(),
              updatedAt: Timestamp.now(),
            }
          );
        }
      );

      await assertSucceeds(
        updateDoc(
          postRef(database(AUTHOR)),
          {
            instanceId: INSTANCE_A,
            updatedAt: serverTimestamp(),
          }
        )
      );

      const snapshot = await getDoc(
        postRef(database(AUTHOR))
      );

      expect(snapshot.data()?.instanceId)
        .toBe(INSTANCE_A);

      await addReaction(INSTANCE_A);
      await addComment(INSTANCE_A);
    }
  );
});

describe("Audyt - dodatkowe zabezpieczenia aktywnosci", () => {

  it("21: ponowne wykorzystanie starego instanceId jest blokowane",
    async () => {
      await createPost(INSTANCE_A);
      await addReaction(INSTANCE_A);
      await addComment(INSTANCE_A);

      await deletePost();

      await assertFails(
        setDoc(
          postRef(database(AUTHOR)),
          postData(INSTANCE_A)
        )
      );
    }
  );

  it("22: reakcja nie moze zostac zapisana razem z usunieciem aktywnosci",
    async () => {
      await createPost(INSTANCE_A);

      const db = database(AUTHOR);
      const batch = writeBatch(db);

      batch.set(
        retiredInstanceRef(db, INSTANCE_A),
        {
          retiredAt: serverTimestamp(),
        }
      );

      batch.delete(postRef(db));

      batch.set(
        doc(
          reactionsRef(db, INSTANCE_A),
          AUTHOR
        ),
        {
          userId: AUTHOR,
          type: "like",
          updatedAt: serverTimestamp(),
        }
      );

      await assertFails(batch.commit());
    }
  );

  it("23: komentarz nie moze zostac zapisany razem z usunieciem aktywnosci",
    async () => {
      await createPost(INSTANCE_A);

      const db = database(AUTHOR);
      const batch = writeBatch(db);

      batch.set(
        retiredInstanceRef(db, INSTANCE_A),
        {
          retiredAt: serverTimestamp(),
        }
      );

      batch.delete(postRef(db));

      batch.set(
        commentRef(db, INSTANCE_A),
        {
          ...commentData(),
          userId: AUTHOR,
        }
      );

      await assertFails(batch.commit());
    }
  );

  it("24: usuniecie komentarza nadrzednego blokuje jednoczesne dodanie odpowiedzi",
    async () => {
      await createPost(INSTANCE_A);
      await addComment(INSTANCE_A);

      const db = database(ACTOR);
      const batch = writeBatch(db);

      batch.delete(
        commentRef(
          db,
          INSTANCE_A,
          COMMENT_ID
        )
      );

      batch.set(
        commentRef(
          db,
          INSTANCE_A,
          REPLY_ID
        ),
        commentData(COMMENT_ID)
      );

      await assertFails(batch.commit());
    }
  );
});

describe("Audyt - rejestr wycofanych instancji", () => {

  it("25: usuniecie bez zapisania blokady jest odrzucane",
    async () => {
      await createPost();

      await assertFails(
        deleteDoc(
          postRef(database(AUTHOR))
        )
      );
    }
  );

  it("26: prawidlowa operacja zapisuje blokade",
    async () => {
      await createPost();
      await deletePost();

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const snapshot = await getDoc(
            retiredInstanceRef(
              context.firestore(),
              INSTANCE_A
            )
          );

          expect(snapshot.exists()).toBe(true);

          expect(
            snapshot.data()?.retiredAt
          ).toBeInstanceOf(Timestamp);
        }
      );
    }
  );

  it("27: wlasciciel nie moze usunac blokady",
    async () => {
      await createPost();
      await deletePost();

      await assertFails(
        deleteDoc(
          retiredInstanceRef(
            database(AUTHOR),
            INSTANCE_A
          )
        )
      );
    }
  );

  it("28: wlasciciel nie moze zmodyfikowac blokady",
    async () => {
      await createPost();
      await deletePost();

      await assertFails(
        updateDoc(
          retiredInstanceRef(
            database(AUTHOR),
            INSTANCE_A
          ),
          {
            retiredAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("29: nie mozna zablokowac aktywnej instancji bez jej usuniecia",
    async () => {
      await createPost();

      await assertFails(
        setDoc(
          retiredInstanceRef(
            database(AUTHOR),
            INSTANCE_A
          ),
          {
            retiredAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("30: nie mozna zablokowac nieistniejacej instancji",
    async () => {
      await assertFails(
        setDoc(
          retiredInstanceRef(
            database(AUTHOR),
            INSTANCE_B
          ),
          {
            retiredAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("31: inny uzytkownik nie moze utworzyc blokady",
    async () => {
      await createPost();

      const db = database(ACTOR);
      const batch = writeBatch(db);

      batch.set(
        retiredInstanceRef(db, INSTANCE_A),
        {
          retiredAt: serverTimestamp(),
        }
      );

      batch.delete(postRef(db));

      await assertFails(batch.commit());
    }
  );

  it("32: wycofana instancja pozostaje zablokowana po kolejnych odtworzeniach",
    async () => {
      await createPost(INSTANCE_A);
      await deletePost();

      await createPost(INSTANCE_B);
      await deletePost();

      await assertFails(
        setDoc(
          postRef(database(AUTHOR)),
          postData(INSTANCE_A)
        )
      );

      await assertFails(
        setDoc(
          postRef(database(AUTHOR)),
          postData(INSTANCE_B)
        )
      );

      await createPost("C".repeat(20));
    }
  );
});
