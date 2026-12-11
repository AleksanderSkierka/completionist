import { readFileSync } from "node:fs";

import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

export const TEST_PROJECT_ID =
  "demo-completionist-test";

export async function createTestEnvironment():
  Promise<RulesTestEnvironment> {

  const emulatorHost =
    process.env.FIRESTORE_EMULATOR_HOST;

  if (emulatorHost !== "127.0.0.1:8080") {
    throw new Error(
      "Testy wymagają lokalnego Firestore Emulator " +
      "pod adresem 127.0.0.1:8080."
    );
  }

  return initializeTestEnvironment({
    projectId: TEST_PROJECT_ID,

    firestore: {
      host: "127.0.0.1",
      port: 8080,

      rules: readFileSync(
        "firestore.rules",
        "utf8"
      ),
    },
  });
}
