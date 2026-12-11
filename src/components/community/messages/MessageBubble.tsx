import {
  useEffect,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import MessageAttachmentCard from "./MessageAttachmentCard";

import {
  Check,
  CheckCheck,
  Clock,
  MoreHorizontal,
  Reply,
  Pencil,
  Copy,
  Trash2,
} from "lucide-react";

import {
  MESSAGE_REACTIONS,
} from "../../../types/messenger";

import type {
  ChatMessage,
  MessageReaction,
} from "../../../types/messenger";

interface MessageBubbleProps {
  message: ChatMessage;
  own: boolean;
  read: boolean;

  currentUserId: string;

  onReact: (
    message: ChatMessage,
    reaction: MessageReaction
  ) => Promise<void>;

  quotedMessage?: ChatMessage;
  quotedAuthor?: string;

  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onCopy: (message: ChatMessage) => void;
}

interface MenuPosition {
  top: number;
  left: number;
  maxHeight: number;
}

const MENU_OPEN_EVENT =
  "completionist:message-menu-open";

const MENU_WIDTH = 244;
const MENU_GAP = 6;
const VIEWPORT_PADDING = 8;

export default function MessageBubble({
  message,
  own,
  read,
  currentUserId,
  onReact,
  quotedMessage,
  quotedAuthor,
  onReply,
  onEdit,
  onDelete,
  onCopy,
}: MessageBubbleProps) {
  const [menuPosition, setMenuPosition] =
    useState<MenuPosition | null>(null);

  const triggerRef =
    useRef<HTMLButtonElement>(null);

  const menuRef =
    useRef<HTMLDivElement>(null);

  const deleted = Boolean(message.deletedAt);

  const [reactionSaving, setReactionSaving] =
    useState(false);

  const ownReaction =
    message.reactions?.[currentUserId];

  const reactionValues =
    Object.values(message.reactions ?? {});

  const reactionCounts = MESSAGE_REACTIONS
    .map(reaction => ({
      reaction,
      count: reactionValues.filter(
        value => value === reaction
      ).length,
    }))
    .filter(item => item.count > 0);

  async function handleReaction(
    reaction: MessageReaction
  ) {
    if (
      reactionSaving ||
      deleted ||
      message.pending
    ) {
      return;
    }

    setMenuPosition(null);
    setReactionSaving(true);

    try {
      await onReact(message, reaction);
    } finally {
      setReactionSaving(false);
    }
  }

  const menuOpen =
    menuPosition !== null &&
    !deleted &&
    !message.pending;

  const time = message.createdAt
    ?.toDate()
    .toLocaleTimeString("pl-PL", {
      hour: "2-digit",
      minute: "2-digit",
    });

  /* =========================================
     SINGLE ACTIVE MENU
     ========================================= */

  useEffect(() => {
    function handleOtherMenu() {
      setMenuPosition(null);
    }

    window.addEventListener(
      MENU_OPEN_EVENT,
      handleOtherMenu
    );

    return () => {
      window.removeEventListener(
        MENU_OPEN_EVENT,
        handleOtherMenu
      );
    };
  }, []);

  /* =========================================
     AUTOMATIC MENU CLOSING
     ========================================= */

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handlePointerDown(
      event: PointerEvent
    ) {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }

      setMenuPosition(null);
    }

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setMenuPosition(null);
        triggerRef.current?.focus();
      }
    }

    function handleScroll(event: Event) {
      if (
        event.target instanceof Node &&
        menuRef.current?.contains(event.target)
      ) {
        return;
      }

      setMenuPosition(null);
    }

    function handleResize() {
      setMenuPosition(null);
    }

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    window.addEventListener(
      "scroll",
      handleScroll,
      true
    );

    window.addEventListener(
      "resize",
      handleResize
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      window.removeEventListener(
        "scroll",
        handleScroll,
        true
      );

      window.removeEventListener(
        "resize",
        handleResize
      );
    };
  }, [menuOpen]);

  /* =========================================
     MENU POSITIONING
     ========================================= */

  function toggleMenu() {
    if (menuOpen) {
      setMenuPosition(null);
      return;
    }

    const trigger = triggerRef.current;

    if (!trigger) {
      return;
    }

    // Close all previously opened menus.
    window.dispatchEvent(
      new Event(MENU_OPEN_EVENT)
    );

    const rect =
      trigger.getBoundingClientRect();

    const viewportWidth =
      window.innerWidth;

    const viewportHeight =
      window.innerHeight;

    const estimatedHeight = own ? 224 : 134;

    const spaceBelow =
      viewportHeight -
      rect.bottom -
      MENU_GAP -
      VIEWPORT_PADDING;

    const spaceAbove =
      rect.top -
      MENU_GAP -
      VIEWPORT_PADDING;

    const openDown =
      spaceBelow >= estimatedHeight ||
      spaceBelow >= spaceAbove;

    const availableHeight = Math.max(
      0,
      openDown ? spaceBelow : spaceAbove
    );

    const visibleHeight = Math.min(
      estimatedHeight,
      availableHeight
    );

    let left = own
      ? rect.right - MENU_WIDTH
      : rect.left;

    left = Math.max(
      VIEWPORT_PADDING,
      Math.min(
        left,
        viewportWidth -
          MENU_WIDTH -
          VIEWPORT_PADDING
      )
    );

    const top = openDown
      ? rect.bottom + MENU_GAP
      : rect.top - visibleHeight - MENU_GAP;

    setMenuPosition({
      top: Math.max(VIEWPORT_PADDING, top),
      left,
      maxHeight: availableHeight,
    });
  }

  function runAction(
    action: (message: ChatMessage) => void
  ) {
    setMenuPosition(null);
    action(message);
  }

  /* =========================================
     MESSAGE RENDERING
     ========================================= */

  return (
    <div
      className={
        `messenger-message-row ${
          own ? "messenger-message-own" : ""
        }`
      }
    >
      <div
        className={
          `messenger-message-bubble ${
            message.pending
              ? "messenger-message-pending"
              : ""
          } ${
            deleted
              ? "messenger-message-deleted"
              : ""
          }`
        }
      >
        {!deleted && message.replyTo && (
          <div className="messenger-message-quote">
            <strong>
              {quotedAuthor ?? "Wiadomość"}
            </strong>

            <span>
              {!quotedMessage
                ? "Wiadomość poza wczytaną historią"
                : quotedMessage.deletedAt
                  ? "Wiadomość została usunięta."
                  : quotedMessage.text ||
                    quotedMessage.attachment?.title ||
                    "Udostępniony element"}
            </span>
          </div>
        )}

        {!deleted && message.attachment && (
          <MessageAttachmentCard
            attachment={message.attachment}
          />
        )}

        {(deleted || message.text) && (
          <p>
            {deleted
              ? "Wiadomość została usunięta."
              : message.text}
          </p>
        )}

        {!deleted && reactionCounts.length > 0 && (
          <div className="messenger-message-reactions">
            {reactionCounts.map(({ reaction, count }) => (
              <button
                key={reaction}
                type="button"
                className={
                  `messenger-reaction-chip ${
                    ownReaction === reaction
                      ? "messenger-reaction-selected"
                      : ""
                  }`
                }
                disabled={reactionSaving || message.pending}
                aria-pressed={ownReaction === reaction}
                aria-label={`Reakcja ${reaction}, liczba: ${count}`}
                title={
                  ownReaction === reaction
                    ? "Usuń reakcję"
                    : "Dodaj reakcję"
                }
                onClick={() => void handleReaction(reaction)}
              >
                <span>{reaction}</span>
                <span>{count}</span>
              </button>
            ))}
          </div>
        )}

        <div className="messenger-message-meta">
          {!deleted && message.editedAt && (
            <span className="messenger-edited-label">
              Edytowano
            </span>
          )}

          <time
            dateTime={
              message.createdAt
                ?.toDate()
                .toISOString()
            }
          >
            {time ?? "Teraz"}
          </time>

          {own && (
            message.pending ? (
              <span title="Wysyłanie">
                <Clock size={12} />
              </span>
            ) : read ? (
              <span title="Przeczytano">
                <CheckCheck size={15} />
              </span>
            ) : (
              <span title="Zapisano na serwerze">
                <Check size={13} />
              </span>
            )
          )}
        </div>
      </div>

      {!deleted && !message.pending && (
        <div className="messenger-message-actions">
          <button
            ref={triggerRef}
            type="button"
            className="messenger-message-menu-trigger"
            aria-label="Opcje wiadomości"
            aria-expanded={menuOpen}
            title="Opcje wiadomości"
            onClick={toggleMenu}
          >
            <MoreHorizontal size={17} />
          </button>
        </div>
      )}

      {menuOpen &&
        menuPosition &&
        createPortal(
          <div
            ref={menuRef}
            className="messenger-message-menu messenger-message-menu-portal"
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
              maxHeight: menuPosition.maxHeight,
              width: MENU_WIDTH,
            }}
          >
            <div className="messenger-reaction-picker">
              {MESSAGE_REACTIONS.map(reaction => (
                <button
                  key={reaction}
                  type="button"
                  className={
                    ownReaction === reaction
                      ? "messenger-reaction-option-active"
                      : ""
                  }
                  disabled={reactionSaving}
                  aria-pressed={ownReaction === reaction}
                  aria-label={`Reakcja ${reaction}`}
                  title={
                    ownReaction === reaction
                      ? "Usuń reakcję"
                      : `Dodaj reakcję ${reaction}`
                  }
                  onClick={() => void handleReaction(reaction)}
                >
                  {reaction}
                </button>
              ))}
            </div>

            <div className="messenger-menu-divider" />

            <button
              type="button"
              onClick={() => runAction(onReply)}
            >
              <Reply size={15} />
              Odpowiedz
            </button>

            {own && message.text && (
              <button
                type="button"
                onClick={() => runAction(onEdit)}
              >
                <Pencil size={14} />
                Edytuj
              </button>
            )}

            <button
              type="button"
              onClick={() => runAction(onCopy)}
            >
              <Copy size={14} />
              Kopiuj
            </button>

            {own && (
              <>
                <div className="messenger-menu-divider" />

                <button
                  type="button"
                  className="messenger-menu-danger"
                  onClick={() => runAction(onDelete)}
                >
                  <Trash2 size={14} />
                  Usuń
                </button>
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}