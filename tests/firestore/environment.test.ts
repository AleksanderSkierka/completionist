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
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

import {
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";

import {
  createTestEnvironment,
  TEST_PROJECT_ID,
} from "../helpers/firestore";

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await createTestEnvironment();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

describe("Firestore Emulator - środowisko", () => {

  it("korzysta z demonstracyjnego projektu", () => {
    expect(testEnv.projectId).toBe(
      TEST_PROJECT_ID
    );

    expect(testEnv.projectId.startsWith("demo-"))
      .toBe(true);
  });

  it("pozwala przygotować dane testowe", async () => {
    await testEnv.withSecurityRulesDisabled(
      async context => {
        const db = context.firestore();

        const reference = doc(
          db,
          "testEnvironment",
          "connection"
        );

        await setDoc(reference, {
          connected: true,
        });

        const snapshot = await getDoc(reference);

        expect(snapshot.exists()).toBe(true);

        expect(snapshot.data()?.connected)
          .toBe(true);
      }
    );
  });

  it("blokuje anonimowy odczyt powiadomień",
    async () => {

      const db = testEnv
        .unauthenticatedContext()
        .firestore();

      const reference = doc(
        db,
        "communityNotifications",
        "test-user",
        "items",
        "test-notification"
      );

      await assertFails(getDoc(reference));
    }
  );

  it("pozwala wyczyścić testową bazę",
    async () => {

      await testEnv.withSecurityRulesDisabled(
        async context => {
          await setDoc(
            doc(
              context.firestore(),
              "testEnvironment",
              "cleanup"
            ),
            { temporary: true }
          );
        }
      );

      await testEnv.clearFirestore();

      await testEnv.withSecurityRulesDisabled(
        async context => {
          const snapshot = await getDoc(
            doc(
              context.firestore(),
              "testEnvironment",
              "cleanup"
            )
          );

          expect(snapshot.exists()).toBe(false);
        }
      );
    }
  );
});
