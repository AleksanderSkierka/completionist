import { useState } from "react";
import { Link } from "react-router-dom";
import "../../styles/social-profile.css";

import {
  Check,
  X,
  UserMinus,
  Clock,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useFriends } from "../../hooks/useFriends";

import {
  getOtherParticipantId,
} from "../../services/friendsService";

import type {
  Friendship,
} from "../../types/friends";

import FriendAvatar from "./FriendAvatar";

interface FriendRowProps {
  friendship: Friendship;
}

export default function FriendRow({
  friendship,
}: FriendRowProps) {
  const { user } = useAuth();

  const {
    getIdentity,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    removeFriend,
  } = useFriends();

  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const otherUserId = getOtherParticipantId(
    friendship,
    user.uid
  );

  const identity = getIdentity(otherUserId);

  const isFriend =
    friendship.status === "accepted";

  const isIncoming =
    friendship.status === "pending" &&
    friendship.receiverId === user.uid;

  const name =
    identity?.displayName ?? "Gracz";

  async function handleAction(
    action: () => Promise<void>,
    confirmation?: string
  ) {
    if (
      confirmation &&
      !window.confirm(confirmation)
    ) {
      return;
    }

    setBusy(true);

    try {
      await action();
    } catch {
      // Błąd jest obsługiwany przez FriendsProvider.
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="friend-row">
      {isFriend ? (
        <Link
          to={`/friends/${otherUserId}`}
          className="friend-profile-link"
          title={`Zobacz profil: ${name}`}
        >
          <FriendAvatar
            avatar={identity?.avatar}
            name={name}
          />

          <div className="friend-row-info">
            <strong>{name}</strong>
            <span>
              ID: {identity?.friendCode ?? "—"}
            </span>
          </div>
        </Link>
      ) : (
        <div className="friend-profile-link">
          <FriendAvatar
            avatar={identity?.avatar}
            name={name}
          />

          <div className="friend-row-info">
            <strong>{name}</strong>
            <span>
              ID: {identity?.friendCode ?? "—"}
            </span>
          </div>
        </div>
      )}

      <div className="friend-row-actions">
        {isFriend ? (
          <button
            type="button"
            className="friends-button friends-button-danger"
            disabled={busy}
            onClick={() =>
              void handleAction(
                () => removeFriend(friendship),
                `Czy usunąć użytkownika ${name} ze znajomych?`
              )
            }
          >
            <UserMinus size={17} />
            <span>Usuń</span>
          </button>
        ) : isIncoming ? (
          <>
            <button
              type="button"
              className="friends-button friends-button-success"
              disabled={busy}
              onClick={() =>
                void handleAction(
                  () => acceptRequest(friendship)
                )
              }
            >
              <Check size={17} />
              <span>Akceptuj</span>
            </button>

            <button
              type="button"
              className="friends-button friends-button-danger"
              disabled={busy}
              onClick={() =>
                void handleAction(
                  () => rejectRequest(friendship)
                )
              }
            >
              <X size={17} />
              <span>Odrzuć</span>
            </button>
          </>
        ) : (
          <>
            <span className="friend-pending-label">
              <Clock size={15} />
              Oczekuje
            </span>

            <button
              type="button"
              className="friends-button"
              disabled={busy}
              onClick={() =>
                void handleAction(
                  () => cancelRequest(friendship)
                )
              }
            >
              <X size={17} />
              <span>Anuluj</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}