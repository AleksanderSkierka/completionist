import { useMemo, useState } from "react";

import {
  Search,
  Users,
  MessagesSquare,
  BellOff,
} from "lucide-react";

import type {
  ConversationContact,
} from "../../../types/messenger";

import MessageAvatar from "./MessageAvatar";
import { useMessenger } from "../../../hooks/useMessenger";

interface ConversationListProps {
  contacts: ConversationContact[];
  selectedId: string | null;
  loading: boolean;

  onSelect: (
    conversationId: string
  ) => void;
}

export default function ConversationList({
  contacts,
  selectedId,
  loading,
  onSelect,
}: ConversationListProps) {
  const [search, setSearch] = useState("");
  const {
    conversations,
    isMuted,
  } = useMessenger();

  const filteredContacts = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return contacts;
    }

    return contacts.filter(contact =>
      contact.displayName
        .toLowerCase()
        .includes(value) ||

      contact.friendCode.includes(value)
    );
  }, [contacts, search]);

  return (
    <aside className="messenger-contacts">
      <div className="messenger-contacts-header">
        <div className="messenger-contacts-title">
          <MessagesSquare size={19} />
          <h3>Wiadomości</h3>
        </div>

        <div className="messenger-search">
          <Search size={16} />

          <input
            type="search"
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
            placeholder="Szukaj znajomych..."
            aria-label="Szukaj znajomych"
          />
        </div>
      </div>

      <div className="messenger-contact-list">
        {loading ? (
          <p className="messenger-list-empty">
            Ładowanie znajomych...
          </p>
        ) : filteredContacts.length === 0 ? (
          <div className="messenger-list-empty">
            <Users size={26} />

            <p>
              {search.trim()
                ? "Nie znaleziono znajomych."
                : "Nie masz jeszcze znajomych."}
            </p>
          </div>
        ) : (
          filteredContacts.map(contact => (
            <button
              key={contact.conversationId}
              type="button"
              className={
                `messenger-contact ${
                  selectedId === contact.conversationId
                    ? "messenger-contact-active"
                    : ""
                }`
              }
              aria-pressed={
                selectedId === contact.conversationId
              }
              onClick={() =>
                onSelect(contact.conversationId)
              }
            >
              <MessageAvatar
                avatar={contact.avatar}
                name={contact.displayName}
              />

              <div className="messenger-contact-info">
                <strong className="messenger-contact-name">
                  {contact.displayName}

                  {isMuted(contact.conversationId) && (
                    <span
                      className="messenger-muted-indicator"
                      title="Rozmowa wyciszona"
                    >
                      <BellOff size={13} />
                    </span>
                  )}
                </strong>

                <span className="messenger-contact-preview">
                  {conversations[contact.conversationId]?.lastMessage ||
                    "Rozpocznij rozmowę"}
                </span>
              </div>

              {(conversations[contact.conversationId]?.unreadCount ?? 0) > 0 && (
                <span
                  className={
                    `messenger-unread-count ${
                      isMuted(contact.conversationId)
                        ? "messenger-unread-muted"
                        : ""
                    }`
                  }
                >
                  {(conversations[contact.conversationId]?.unreadCount ?? 0) > 99
                    ? "99+"
                    : conversations[contact.conversationId]?.unreadCount}
                </span>
              )}
            </button>
          ))
        )}
      </div>

      <div className="messenger-contacts-footer">
        Znajomi: {contacts.length}
      </div>
    </aside>
  );
}