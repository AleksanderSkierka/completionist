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
  writeBatch,
  type Firestore,
} from "firebase/firestore";

import {
  createTestEnvironment,
} from "../helpers/firestore";

import {
  createDefaultSettings,
} from "../../src/config/settingsConfig";

const ALICE = "alice-user";
const BOB = "bob-user";

let testEnv: RulesTestEnvironment;

function database(uid: string) {
  return testEnv
    .authenticatedContext(uid)
    .firestore();
}

function preferencesRef(
  db: Firestore,
  uid = ALICE
) {
  return doc(
    db,
    "communityNotificationPreferences",
    uid
  );
}

function settingsRef(
  db: Firestore,
  uid = ALICE
) {
  return doc(
    db,
    "users",
    uid,
    "settings",
    "preferences"
  );
}

function defaults() {
  return createDefaultSettings()
    .communityNotifications;
}

function preferencesBatch(
  uid = ALICE,
  preferences = defaults()
) {
  const db = database(uid);
  const batch = writeBatch(db);

  batch.set(
    settingsRef(db, uid),
    {
      communityNotifications: preferences,
    },
    { merge: true }
  );

  batch.set(
    preferencesRef(db, uid),
    preferences
  );

  return batch;
}

async function seedPreferences() {
  await assertSucceeds(
    preferencesBatch().commit()
  );
}

beforeAll(async () => {
  testEnv = await createTestEnvironment();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("Preferencje - zapis i synchronizacja", () => {
  it("01: atomowy zapis obu dokumentow", async () => {
    await seedPreferences();

    const db = database(ALICE);

    const publicSnapshot = await getDoc(
      preferencesRef(db)
    );

    const privateSnapshot = await getDoc(
      settingsRef(db)
    );

    expect(publicSnapshot.data()).toEqual(
      defaults()
    );

    expect(
      privateSnapshot.data()?.communityNotifications
    ).toEqual(defaults());
  });

  it("02: atomowe wylaczenie preferencji", async () => {
    await seedPreferences();

    const preferences = {
      ...defaults(),
      activity_reaction: false,
    };

    await assertSucceeds(
      preferencesBatch(
        ALICE,
        preferences
      ).commit()
    );

    const snapshot = await getDoc(
      preferencesRef(database(ALICE))
    );

    expect(snapshot.data()).toEqual(
      preferences
    );
  });

  it("03: wszystkie preferencje moga byc wylaczone", async () => {
    const preferences = {
      friend_request: false,
      friend_accepted: false,
      activity_reaction: false,
      activity_comment: false,
      activity_reply: false,
      forum_reply: false,
      forum_vote: false,
    };

    await assertSucceeds(
      preferencesBatch(
        ALICE,
        preferences
      ).commit()
    );
  });

  it("04: przywrocenie ustawien domyslnych", async () => {
    await assertSucceeds(
      preferencesBatch(ALICE, {
        ...defaults(),
        forum_vote: false,
      }).commit()
    );

    await seedPreferences();

    const snapshot = await getDoc(
      preferencesRef(database(ALICE))
    );

    expect(snapshot.data()).toEqual(
      defaults()
    );
  });

  it("05: brak synchronizacji przy tworzeniu jest blokowany", async () => {
    await assertFails(
      setDoc(
        settingsRef(database(ALICE)),
        {
          communityNotifications: defaults(),
        }
      )
    );
  });

  it("06: samodzielna zmiana prywatnych preferencji jest blokowana", async () => {
    await seedPreferences();

    await assertFails(
      updateDoc(
        settingsRef(database(ALICE)),
        {
          "communityNotifications.forum_vote": false,
        }
      )
    );
  });

  it("07: samodzielna zmiana publicznych preferencji jest blokowana", async () => {
    await seedPreferences();

    await assertFails(
      updateDoc(
        preferencesRef(database(ALICE)),
        {
          forum_vote: false,
        }
      )
    );
  });

  it("08: niespojne dokumenty blokuja caly batch", async () => {
    const db = database(ALICE);
    const batch = writeBatch(db);

    batch.set(
      settingsRef(db),
      {
        communityNotifications: defaults(),
      }
    );

    batch.set(
      preferencesRef(db),
      {
        ...defaults(),
        forum_vote: false,
      }
    );

    await assertFails(batch.commit());

    expect(
      (await getDoc(settingsRef(db))).exists()
    ).toBe(false);

    expect(
      (await getDoc(preferencesRef(db))).exists()
    ).toBe(false);
  });

  it("09: zwykla zmiana ustawien nadal dziala", async () => {
    await seedPreferences();

    await assertSucceeds(
      updateDoc(
        settingsRef(database(ALICE)),
        {
          "gamification.enabled": false,
        }
      )
    );
  });

  it("10: starsze konto bez preferencji nadal dziala", async () => {
    await assertSucceeds(
      setDoc(
        settingsRef(database(ALICE)),
        {
          gamification: {
            enabled: false,
          },
        }
      )
    );
  });
});

describe("Preferencje - uprawnienia", () => {
  it("11: wlasciciel moze odczytac preferencje", async () => {
    await seedPreferences();

    await assertSucceeds(
      getDoc(
        preferencesRef(database(ALICE))
      )
    );
  });

  it("12: zalogowany nadawca moze odczytac preferencje", async () => {
    await seedPreferences();

    await assertSucceeds(
      getDoc(
        preferencesRef(database(BOB))
      )
    );
  });

  it("13: anonimowy uzytkownik nie moze odczytac preferencji", async () => {
    await seedPreferences();

    const db = testEnv
      .unauthenticatedContext()
      .firestore();

    await assertFails(
      getDoc(preferencesRef(db))
    );
  });

  it("14: nie mozna pobrac listy preferencji", async () => {
    await seedPreferences();

    await assertFails(
      getDocs(
        collection(
          database(ALICE),
          "communityNotificationPreferences"
        )
      )
    );
  });

  it("15: inny uzytkownik nie moze zmienic preferencji", async () => {
    await seedPreferences();

    await assertFails(
      updateDoc(
        preferencesRef(database(BOB)),
        {
          activity_reaction: false,
        }
      )
    );
  });

  it("16: inny uzytkownik nie moze odczytac prywatnych ustawien", async () => {
    await seedPreferences();

    await assertFails(
      getDoc(
        settingsRef(database(BOB))
      )
    );
  });

  it("17: wlasciciel nie moze usunac publicznych preferencji", async () => {
    await seedPreferences();

    await assertFails(
      deleteDoc(
        preferencesRef(database(ALICE))
      )
    );
  });

  it("18: wlasciciel nie moze usunac zsynchronizowanych ustawien", async () => {
    await seedPreferences();

    await assertFails(
      deleteDoc(
        settingsRef(database(ALICE))
      )
    );
  });
});

describe("Preferencje - walidacja danych", () => {
  async function invalidBatch(
    preferences: Record<string, unknown>
  ) {
    const db = database(ALICE);
    const batch = writeBatch(db);

    batch.set(
      settingsRef(db),
      {
        communityNotifications: preferences,
      }
    );

    batch.set(
      preferencesRef(db),
      preferences
    );

    await assertFails(batch.commit());
  }

  it("19: dodatkowe pole jest odrzucane", async () => {
    await invalidBatch({
      ...defaults(),
      extra: true,
    });
  });

  it("20: brak wymaganego pola jest odrzucany", async () => {
    const preferences: Record<string, unknown> = {
      ...defaults(),
    };

    delete preferences.forum_vote;

    await invalidBatch(preferences);
  });

  it("21: wartosc tekstowa jest odrzucana", async () => {
    await invalidBatch({
      ...defaults(),
      forum_vote: "false",
    });
  });

  it("22: wartosc liczbowa jest odrzucana", async () => {
    await invalidBatch({
      ...defaults(),
      forum_vote: 0,
    });
  });

  it("23: wartosc null jest odrzucana", async () => {
    await invalidBatch({
      ...defaults(),
      forum_vote: null,
    });
  });

  it("24: preferencje kont sa niezalezne", async () => {
    await seedPreferences();

    await assertSucceeds(
      preferencesBatch(BOB, {
        ...defaults(),
        forum_vote: false,
      }).commit()
    );

    const db = database(ALICE);

    expect(
      (await getDoc(
        preferencesRef(db, ALICE)
      )).data()?.forum_vote
    ).toBe(true);

    expect(
      (await getDoc(
        preferencesRef(db, BOB)
      )).data()?.forum_vote
    ).toBe(false);
  });
});
