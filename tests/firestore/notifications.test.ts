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
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  query,
  orderBy,
  limit,
  writeBatch,
} from "firebase/firestore";

import {
  createTestEnvironment,
} from "../helpers/firestore";

const RECIPIENT = "recipient-user";
const ACTOR = "actor-user";
const STRANGER = "stranger-user";

const NOTIFICATION_ID = "test-notification";
const SECOND_ID = "second-notification";

let testEnv: RulesTestEnvironment;

function database(uid?: string) {
  return uid
    ? testEnv.authenticatedContext(uid).firestore()
    : testEnv.unauthenticatedContext().firestore();
}

function notificationRef(
  uid?: string,
  recipientId = RECIPIENT,
  notificationId = NOTIFICATION_ID
) {
  return doc(
    database(uid),
    "communityNotifications",
    recipientId,
    "items",
    notificationId
  );
}

function notificationCollection(
  uid?: string,
  recipientId = RECIPIENT
) {
  return collection(
    database(uid),
    "communityNotifications",
    recipientId,
    "items"
  );
}

function notificationData() {
  return {
    type: "friend_request",
    actorId: ACTOR,
    targetId: "test-friendship",
    parentId: null,
    createdAt: Timestamp.fromMillis(1700000000000),
    readAt: null,
  };
}

beforeAll(async () => {
  testEnv = await createTestEnvironment();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(
    async context => {
      const db = context.firestore();

      for (const id of [
        NOTIFICATION_ID,
        SECOND_ID,
      ]) {
        await setDoc(
          doc(
            db,
            "communityNotifications",
            RECIPIENT,
            "items",
            id
          ),
          notificationData()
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

describe("Powiadomienia - dozwolone operacje", () => {

  it("01: odbiorca może odczytać powiadomienie",
    async () => {
      const snapshot = await assertSucceeds(
        getDoc(notificationRef(RECIPIENT))
      );

      expect(snapshot.exists()).toBe(true);
      expect(snapshot.data()?.actorId).toBe(ACTOR);
    }
  );

  it("02: odbiorca może pobrać listę powiadomień",
    async () => {
      const snapshot = await assertSucceeds(
        getDocs(notificationCollection(RECIPIENT))
      );

      expect(snapshot.size).toBe(2);
    }
  );

  it("03: odbiorca może pobrać 30 najnowszych",
    async () => {
      const snapshot = await assertSucceeds(
        getDocs(
          query(
            notificationCollection(RECIPIENT),
            orderBy("createdAt", "desc"),
            limit(30)
          )
        )
      );

      expect(snapshot.size).toBe(2);
    }
  );

  it("04: odbiorca może oznaczyć jako przeczytane",
    async () => {
      const reference = notificationRef(RECIPIENT);

      await assertSucceeds(
        updateDoc(reference, {
          readAt: serverTimestamp(),
        })
      );

      const snapshot = await getDoc(reference);

      expect(snapshot.data()?.readAt).toBeInstanceOf(
        Timestamp
      );
    }
  );

  it("05: odbiorca może oznaczyć wszystkie jako przeczytane",
    async () => {
      const db = database(RECIPIENT);
      const batch = writeBatch(db);

      for (const id of [
        NOTIFICATION_ID,
        SECOND_ID,
      ]) {
        batch.update(
          doc(
            db,
            "communityNotifications",
            RECIPIENT,
            "items",
            id
          ),
          {
            readAt: serverTimestamp(),
          }
        );
      }

      await assertSucceeds(batch.commit());

      const snapshot = await getDocs(
        notificationCollection(RECIPIENT)
      );

      expect(snapshot.docs.every(
        item => item.data().readAt !== null
      )).toBe(true);
    }
  );

  it("06: odbiorca może usunąć powiadomienie",
    async () => {
      const reference = notificationRef(RECIPIENT);

      await assertSucceeds(deleteDoc(reference));

      const snapshot = await getDoc(reference);

      expect(snapshot.exists()).toBe(false);
    }
  );
});

describe("Powiadomienia - prywatność", () => {

  it("07: osoba postronna nie może odczytać powiadomienia",
    async () => {
      await assertFails(
        getDoc(notificationRef(STRANGER))
      );
    }
  );

  it("08: nadawca nie może odczytać powiadomienia odbiorcy",
    async () => {
      await assertFails(
        getDoc(notificationRef(ACTOR))
      );
    }
  );

  it("09: osoba postronna nie może pobrać listy",
    async () => {
      await assertFails(
        getDocs(notificationCollection(STRANGER))
      );
    }
  );

  it("10: nadawca nie może pobrać listy odbiorcy",
    async () => {
      await assertFails(
        getDocs(notificationCollection(ACTOR))
      );
    }
  );

  it("11: osoba postronna nie może oznaczyć jako przeczytane",
    async () => {
      await assertFails(
        updateDoc(notificationRef(STRANGER), {
          readAt: serverTimestamp(),
        })
      );
    }
  );

  it("12: osoba postronna nie może usunąć powiadomienia",
    async () => {
      await assertFails(
        deleteDoc(notificationRef(STRANGER))
      );
    }
  );

  it("13: nadawca nie może usunąć powiadomienia odbiorcy",
    async () => {
      await assertFails(
        deleteDoc(notificationRef(ACTOR))
      );
    }
  );
});

describe("Powiadomienia - integralność danych", () => {

  it("14: odbiorca nie może zmienić nadawcy",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          actorId: STRANGER,
        })
      );
    }
  );

  it("15: odbiorca nie może zmienić typu",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          type: "forum_reply",
        })
      );
    }
  );

  it("16: odbiorca nie może zmienić targetId",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          targetId: "another-target",
        })
      );
    }
  );

  it("17: odbiorca nie może zmienić parentId",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          parentId: "another-parent",
        })
      );
    }
  );

  it("18: odbiorca nie może zmienić daty utworzenia",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          createdAt: serverTimestamp(),
        })
      );
    }
  );

  it("19: odbiorca nie może dodawać własnych pól",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          customField: true,
        })
      );
    }
  );

  it("20: poprawne readAt nie pozwala zmienić innych pól",
    async () => {
      await assertFails(
        updateDoc(notificationRef(RECIPIENT), {
          readAt: serverTimestamp(),
          actorId: STRANGER,
        })
      );
    }
  );
});

describe("Powiadomienia - fałszywe zdarzenia", () => {

  it("21: nie można wysłać powiadomienia bez zdarzenia",
    async () => {
      await assertFails(
        setDoc(
          notificationRef(
            ACTOR,
            RECIPIENT,
            "forged-notification"
          ),
          {
            ...notificationData(),
            createdAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("22: nie można podszyć się pod innego nadawcę",
    async () => {
      await assertFails(
        setDoc(
          notificationRef(
            STRANGER,
            RECIPIENT,
            "forged-notification"
          ),
          {
            ...notificationData(),
            actorId: ACTOR,
            createdAt: serverTimestamp(),
          }
        )
      );
    }
  );

  it("23: nie można wysłać powiadomienia do siebie",
    async () => {
      await assertFails(
        setDoc(
          notificationRef(
            ACTOR,
            ACTOR,
            "self-notification"
          ),
          {
            ...notificationData(),
            actorId: ACTOR,
            createdAt: serverTimestamp(),
          }
        )
      );
    }
  );
});

describe("Powiadomienia - brak autoryzacji", () => {

  it("24: anonimowy użytkownik nie może pobrać listy",
    async () => {
      await assertFails(
        getDocs(notificationCollection())
      );
    }
  );

  it("25: anonimowy użytkownik nie może usunąć powiadomienia",
    async () => {
      await assertFails(
        deleteDoc(notificationRef())
      );
    }
  );
});
