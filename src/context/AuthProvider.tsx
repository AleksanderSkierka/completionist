
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from "firebase/auth";

import type { User } from "firebase/auth";

import { auth, firebaseEnabled } from "../lib/firebase";
import { AuthContext } from "./AuthContext";

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);

  const registrationInProgress = useRef(false);

  const [loading, setLoading] =
    useState(firebaseEnabled);

  useEffect(() => {
    if (!auth) return;

    return onAuthStateChanged(
      auth,
      (currentUser) => {
        if (registrationInProgress.current) {
          return;
        }

        setUser(currentUser);
        setLoading(false);
      },
      (error) => {
        console.error("Authentication error:", error);
        setUser(null);
        setLoading(false);
      }
    );
  }, []);

  async function login(
    email: string,
    password: string
  ) {
    if (!auth) {
      throw new Error(
        "Firebase nie jest skonfigurowany."
      );
    }

    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
  }

  async function register(
    email: string,
    password: string,
    nickname: string
  ) {
    if (!auth) {
      throw new Error(
        "Firebase nie jest skonfigurowany."
      );
    }

    const displayName = nickname.trim();

    if (
      displayName.length < 1 ||
      displayName.length > 40
    ) {
      throw new Error(
        "Nick musi zawierać od 1 do 40 znaków."
      );
    }

    registrationInProgress.current = true;

    try {
      const credential =
        await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

      try {
        await updateProfile(credential.user, {
          displayName,
        });
      } catch (error) {
        console.error(
          "Nie udało się zapisać nicku:",
          error
        );

        await signOut(auth);

        throw new Error(
          "Konto zostało utworzone, ale nie udało się " +
          "zapisać nicku. Zaloguj się i ustaw nick " +
          "w edycji profilu.",
          { cause: error }
        );
      }
    } finally {
      registrationInProgress.current = false;
      setUser(auth.currentUser);
      setLoading(false);
    }
  }

  async function logout() {
    if (auth) {
      await signOut(auth);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        demoMode: !firebaseEnabled,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
