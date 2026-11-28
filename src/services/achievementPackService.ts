import {
  collection,
  doc,
  getDocs,
  runTransaction,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  Achievement,
} from "../types";

import type {
  AchievementPack,
  ImportOptions,
  ImportResult,
} from "../types/achievementPack";

import {
  normalizeAchievementName,
  mergeAchievement,
  parseAchievementPack,
} from "../utils/achievementPackUtils";

export async function importAchievementPack(
  userId: string,
  gameId: string,
  pack: AchievementPack,
  options: ImportOptions
): Promise<ImportResult> {
  if (!db) {
    throw new Error(
      "Firestore nie jest skonfigurowany."
    );
  }

  if (!userId || !gameId) {
    throw new Error(
      "Nieprawidłowy użytkownik lub gra."
    );
  }

  const database = db;

  // Ponowna walidacja przed zapisem.
  const validatedPack =
    parseAchievementPack(
      JSON.stringify(pack)
    );

  const gameRef = doc(
    database,
    "users",
    userId,
    "games",
    gameId
  );

  const achievementsRef = collection(
    gameRef,
    "achievements"
  );

  const existingSnapshot =
    await getDocs(achievementsRef);

  const existingByName = new Map<
    string,
    string[]
  >();

  for (const snapshot of existingSnapshot.docs) {
    const data =
      snapshot.data() as Achievement;

    if (typeof data.name !== "string") {
      continue;
    }

    const key =
      normalizeAchievementName(data.name);

    const ids =
      existingByName.get(key) ?? [];

    ids.push(snapshot.id);

    existingByName.set(key, ids);
  }

  const plans = await Promise.all(
    validatedPack.achievements.map(
      async (achievement) => {
        const key =
          normalizeAchievementName(
            achievement.name
          );

        const matches =
          existingByName.get(key) ?? [];

        if (
          matches.length > 1 &&
          options.mode === "update"
        ) {
          throw new Error(
            `W bibliotece istnieje kilka osiągnięć o nazwie "${achievement.name}". Usuń duplikaty przed aktualizacją.`
          );
        }

        const existingId = matches[0];

        // Stabilny identyfikator importu.
        // Chroni przed powtórnym utworzeniem
        // tego samego importowanego osiągnięcia.
        const hashBuffer =
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(key)
          );

        const hash = Array.from(
          new Uint8Array(hashBuffer)
        )
          .map((byte) =>
            byte.toString(16).padStart(2, "0")
          )
          .join("");

        const reference = doc(
          achievementsRef,
          existingId ?? `pack_${hash}`
        );

        return {
          achievement,
          reference,
        };
      }
    )
  );

  return runTransaction(
    database,
    async (transaction) => {
      const gameSnapshot =
        await transaction.get(gameRef);

      if (!gameSnapshot.exists()) {
        throw new Error(
          "Nie znaleziono gry."
        );
      }

      // Wszystkie odczyty muszą zostać
      // wykonane przed rozpoczęciem zapisów.
      const snapshots = await Promise.all(
        plans.map((plan) =>
          transaction.get(plan.reference)
        )
      );

      const result: ImportResult = {
        created: 0,
        updated: 0,
        skipped: 0,
      };

      for (
        let index = 0;
        index < plans.length;
        index++
      ) {
        const plan = plans[index];
        const snapshot = snapshots[index];

        if (snapshot.exists()) {
          if (options.mode === "skip") {
            result.skipped++;
            continue;
          }

          const existing = {
            ...snapshot.data(),
            id: snapshot.id,
          } as Achievement;

          if (
            normalizeAchievementName(
              existing.name
            ) !==
            normalizeAchievementName(
              plan.achievement.name
            )
          ) {
            throw new Error(
              "Wykryto równoczesną zmianę nazwy osiągnięcia. Ponów import."
            );
          }

          const merged = mergeAchievement(
            plan.achievement,
            existing,
            options.preserveProgress
          );

          const data = {
            ...merged,

            ...(merged.completed
              ? {
                  completedAt:
                    existing.completedAt ??
                    new Date().toISOString(),
                }
              : {}),
          };

          transaction.set(
            plan.reference,
            data
          );

          result.updated++;
        } else {
          const data = {
            ...plan.achievement,

            ...(plan.achievement.completed
              ? {
                  completedAt:
                    new Date().toISOString(),
                }
              : {}),
          };

          transaction.set(
            plan.reference,
            data
          );

          result.created++;
        }
      }

      return result;
    }
  );
}