import { initializeApp } from "firebase/app";

import {
  getAuth,
  connectAuthEmulator,
} from "firebase/auth";

import {
  getFirestore,
  connectFirestoreEmulator,
} from "firebase/firestore";

export const firebaseEmulatorEnabled =
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === "true";

const firebaseConfig = firebaseEmulatorEnabled
  ? {
      apiKey: "demo-api-key",
      authDomain: "demo-completionist-test.firebaseapp.com",
      projectId: "demo-completionist-test",
      storageBucket: "demo-completionist-test.appspot.com",
      messagingSenderId: "123456789",
      appId: "1:123456789:web:completionist-demo",
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId:
        import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

export const firebaseEnabled = Object.values(
  firebaseConfig
).every(
  (value) => typeof value === "string" && value.trim() !== ""
);

export const firebaseApp = firebaseEnabled
  ? initializeApp(firebaseConfig)
  : null;

export const auth = firebaseApp
  ? getAuth(firebaseApp)
  : null;

export const db = firebaseApp
  ? getFirestore(firebaseApp)
  : null;

if (firebaseEmulatorEnabled && auth && db) {
  connectAuthEmulator(
    auth,
    "http://127.0.0.1:9099",
    { disableWarnings: false }
  );

  connectFirestoreEmulator(
    db,
    "127.0.0.1",
    8080
  );

  console.info(
    "[Completionist] Firebase Emulator mode enabled."
  );
}
