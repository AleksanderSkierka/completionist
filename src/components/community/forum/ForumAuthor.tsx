import {
  useEffect,
  useState,
} from "react";

import { Link } from "react-router-dom";
import { UserCircle } from "lucide-react";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import { db } from "../../../lib/firebase";

import type {
  FriendIdentity,
} from "../../../types/friends";

interface ForumAuthorProps {
  userId: string;
}

const identityCache = new Map<
  string,
  FriendIdentity
>();

const pendingRequests = new Map<
  string,
  Promise<FriendIdentity | null>
>();

async function readIdentity(
  userId: string
): Promise<FriendIdentity | null> {
  const cached = identityCache.get(userId);

  if (cached) {
    return cached;
  }

  const pending = pendingRequests.get(userId);

  if (pending) {
    return pending;
  }

  if (!db) {
    return null;
  }

  const request = getDoc(
    doc(db, "friendIdentities", userId)
  )
    .then(snapshot => {
      if (!snapshot.exists()) {
        return null;
      }

      const identity =
        snapshot.data() as FriendIdentity;

      identityCache.set(userId, identity);

      return identity;
    })
    .finally(() => {
      pendingRequests.delete(userId);
    });

  pendingRequests.set(userId, request);

  return request;
}

export default function ForumAuthor({
  userId,
}: ForumAuthorProps) {
  return (
    <ForumAuthorContent
      key={userId}
      userId={userId}
    />
  );
}

function ForumAuthorContent({
  userId,
}: ForumAuthorProps) {
  const [identity, setIdentity] =
    useState<FriendIdentity | null>(
      () => identityCache.get(userId) ?? null
    );

  const [imageFailed, setImageFailed] =
    useState(false);

  useEffect(() => {
    let active = true;

    readIdentity(userId)
      .then(value => {
        if (active) {
          setIdentity(value);
        }
      })
      .catch(error => {
        console.error(
          "Forum author error:",
          error
        );
      });

    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <Link
      to={`/friends/${userId}`}
      className="forum-author"
    >
      <span className="forum-author-avatar">
        {identity?.avatar && !imageFailed ? (
          <img
            src={identity.avatar}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <UserCircle size={25} />
        )}
      </span>

      <span className="forum-author-name">
        {identity?.displayName || "Gracz"}
      </span>
    </Link>
  );
}
