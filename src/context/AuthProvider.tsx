
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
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

  const [loading, setLoading] =
    useState(firebaseEnabled);

  useEffect(() => {
    if (!auth) return;

    return onAuthStateChanged(
      auth,
      (currentUser) => {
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
    password: string
  ) {
    if (!auth) {
      throw new Error(
        "Firebase nie jest skonfigurowany."
      );
    }

    await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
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
