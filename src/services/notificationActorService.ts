import {
  readFriendIdentity,
} from "./socialProfileService";

export interface NotificationActor {
  displayName: string;
  avatar: string;
}

interface CacheEntry {
  expiresAt: number;
  promise: Promise<NotificationActor | null>;
}

const CACHE_TTL = 15 * 60 * 1000;
const ERROR_TTL = 60 * 1000;
const MAX_CACHE_SIZE = 200;

export function createNotificationActorCache() {
  const cache = new Map<string, CacheEntry>();

  function read(
    actorId: string
  ): Promise<NotificationActor | null> {
    if (!actorId || actorId.includes("/")) {
      return Promise.resolve(null);
    }

    const existing = cache.get(actorId);

    if (
      existing &&
      existing.expiresAt > Date.now()
    ) {
      return existing.promise;
    }

    cache.delete(actorId);

    const entry: CacheEntry = {
      expiresAt: Infinity,
      promise: Promise.resolve(null),
    };

    entry.promise = readFriendIdentity(actorId)
      .then(result => {
        if (result.status !== "available") {
          entry.expiresAt =
            Date.now() + ERROR_TTL;

          return null;
        }

        const identity = result.data;

        entry.expiresAt =
          Date.now() + CACHE_TTL;

        return {
          displayName:
            typeof identity.displayName === "string"
              ? identity.displayName.trim() || "Gracz"
              : "Gracz",

          avatar:
            typeof identity.avatar === "string"
              ? identity.avatar
              : "",
        };
      })
      .catch(() => {
        entry.expiresAt =
          Date.now() + ERROR_TTL;

        return null;
      });

    cache.set(actorId, entry);

    if (cache.size > MAX_CACHE_SIZE) {
      for (const [key, value] of cache) {
        if (
          key !== actorId &&
          value.expiresAt !== Infinity
        ) {
          cache.delete(key);
        }

        if (cache.size <= MAX_CACHE_SIZE) {
          break;
        }
      }
    }

    return entry.promise;
  }

  return { read };
}

export type NotificationActorCache =
  ReturnType<typeof createNotificationActorCache>;
