import {
  useEffect,
  useState,
} from "react";

import type {
  NotificationActor,
  NotificationActorCache,
} from "../services/notificationActorService";

interface ActorState {
  actorId: string;
  actor: NotificationActor | null;
}

export function useNotificationActor(
  actorId: string,
  cache: NotificationActorCache
) {
  const [state, setState] =
    useState<ActorState | null>(null);

  useEffect(() => {
    let active = true;

    void cache.read(actorId).then(actor => {
      if (!active) {
        return;
      }

      setState({
        actorId,
        actor,
      });
    });

    return () => {
      active = false;
    };
  }, [actorId, cache]);

  return {
    actor:
      state?.actorId === actorId
        ? state.actor
        : null,

    loading:
      state?.actorId !== actorId,
  };
}
