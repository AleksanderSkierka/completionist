const BASE_DELAY = 30_000;
const MAX_DELAY = 15 * 60_000;
const QUOTA_DELAY = 30 * 60_000;

let quotaBlockedUntil = 0;

export function getFirestoreErrorCode(
  error: unknown
): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code.replace(/^firestore\//, "");
  }

  return "";
}

export function getFirestoreCooldown(): number {
  return Math.max(
    0,
    quotaBlockedUntil - Date.now()
  );
}

export function getFirestoreRetryDelay(
  error: unknown,
  attempt: number
): number | null {
  const code = getFirestoreErrorCode(error);

  if (code === "resource-exhausted") {
    quotaBlockedUntil = Math.max(
      quotaBlockedUntil,
      Date.now() + QUOTA_DELAY
    );

    return getFirestoreCooldown();
  }

  if (
    code === "permission-denied" ||
    code === "unauthenticated" ||
    code === "invalid-argument" ||
    code === "failed-precondition" ||
    code === "not-found" ||
    code === "unimplemented"
  ) {
    return null;
  }

  const delay = Math.min(
    MAX_DELAY,
    BASE_DELAY * 2 ** Math.min(
      Math.max(0, attempt - 1),
      10
    )
  );

  const jitter = Math.floor(
    Math.random() * 5000
  );

  return Math.max(
    delay + jitter,
    getFirestoreCooldown()
  );
}
