import { useMemo, useState } from "react";

import {
  MessagesSquare,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import { useFriends } from "../../../hooks/useFriends";
import { useMessenger } from "../../../hooks/useMessenger";

import {
  getOtherParticipantId,
} from "../../../services/friendsService";

import type {
  ConversationContact,
} from "../../../types/messenger";

import ConversationList from "./ConversationList";
import ConversationPanel from "./ConversationPanel";

import "../../../styles/messenger.css";

export default function Messenger() {
  const { user } = useAuth();

  const {
    friends,
    getIdentity,
    loading,
    error,
    retry,
  } = useFriends();

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const userId = user?.uid ?? "";
  const { conversations } = useMessenger();

  const contacts = useMemo<
    ConversationContact[]
  >(() => {
    if (!userId) {
      return [];
    }

    return friends
      .map(friendship => {
        const otherUserId =
          getOtherParticipantId(
            friendship,
            userId
          );

        const identity =
          getIdentity(otherUserId);

        return {
          conversationId: friendship.id,
          userId: otherUserId,
          displayName:
            identity?.displayName || "Gracz",
          avatar: identity?.avatar ?? "",
          friendCode: identity?.friendCode ?? "",
        };
      })
      .sort((first, second) =>
        (
          (conversations[second.conversationId]?.lastMessageAt ?? 0) -
          (conversations[first.conversationId]?.lastMessageAt ?? 0)
        ) ||
        first.displayName.localeCompare(
          second.displayName,
          "pl"
        )
      );
  }, [
    friends,
    userId,
    getIdentity,
    conversations,
  ]);

  const selectedContact =
    contacts.find(contact =>
      contact.conversationId === selectedId
    ) ?? null;

  return (
    <div className="messenger-page">
      {error && (
        <div className="messenger-error">
          <AlertCircle size={17} />

          <span>{error}</span>

          <button
            type="button"
            onClick={retry}
          >
            Ponów
          </button>
        </div>
      )}

      <div
        className={
          `messenger ${
            selectedContact
              ? "messenger-has-conversation"
              : ""
          }`
        }
      >
        <ConversationList
          contacts={contacts}
          selectedId={
            selectedContact?.conversationId ?? null
          }
          loading={loading}
          onSelect={setSelectedId}
        />

        {selectedContact ? (
          <ConversationPanel
            key={
              selectedContact.conversationId
            }
            contact={selectedContact}
            onBack={() => setSelectedId(null)}
          />
        ) : (
          <div className="messenger-no-conversation">
            <MessagesSquare size={52} />

            <h2>Twoje wiadomości</h2>

            <p>
              {contacts.length > 0
                ? "Wybierz znajomego z listy, aby rozpocząć rozmowę."
                : "Dodaj znajomych, aby móc wysyłać prywatne wiadomości."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}