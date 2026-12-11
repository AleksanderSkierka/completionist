import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Bell,
  BellRing,
  X,
} from "lucide-react";

import {
  useAuth,
} from "../../../context/AuthContext";

import {
  useCommunityNotifications,
} from "../../../hooks/useCommunityNotifications";

import NotificationItem from "./NotificationItem";

import { useNavigate } from "react-router-dom";

import {
  getNotificationDestination,
} from "../../../utils/notificationNavigation";

import type {
  CommunityNotification,
} from "../../../types/communityNotification";


import {
  createNotificationActorCache,
} from "../../../services/notificationActorService";


import "../../../styles/community-notifications.css";

function NotificationBellContent({
  userId,
}: {
  userId: string;
}) {
  const {
    unreadCount,
    notifications,
    loading,
    error,
    retry,
    hasMore,
    loadingMore,
    busy,
    actionError,
    loadMore,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useCommunityNotifications(userId);

  const navigate = useNavigate();

  const [open, setOpen] =
    useState(false);

  function openNotification(
    notification: CommunityNotification
  ) {
    const destination =
      getNotificationDestination(
        notification,
        userId
      );

    if (!destination) return;

    if (notification.readAt === null) {
      void markAsRead(notification.id);
    }

    setOpen(false);
    navigate(destination);
  }

  const [actorCache] = useState(
    createNotificationActorCache
  );

  const containerRef =
    useRef<HTMLDivElement>(null);

  const buttonRef =
    useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(
      event: PointerEvent
    ) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(
          event.target
        )
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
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
    };
  }, [open]);

  const Icon =
    unreadCount > 0
      ? BellRing
      : Bell;

  return (
    <div
      ref={containerRef}
      className="notification-bell-container"
    >
      <button
        ref={buttonRef}
        type="button"
        className={
          "notification-bell-button" +
          (unreadCount > 0
            ? " has-unread"
            : "") +
          (open ? " active" : "")
        }
        onClick={() =>
          setOpen(value => !value)
        }
        aria-label={
          `Powiadomienia. ` +
          `${unreadCount} nowych ` +
          `wśród ostatnich 30.`
        }
        aria-expanded={open}
        aria-controls="community-notification-panel"
        title="Powiadomienia"
      >
        <Icon size={21} />

        {unreadCount > 0 && (
          <span className="notification-bell-count">
            {unreadCount === 30
              ? "30+"
              : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          id="community-notification-panel"
          className="community-notification-panel"
          aria-label="Powiadomienia"
        >
          <header className="notification-panel-header">
            <h3>Powiadomienia</h3>

            <button
              type="button"
              className="icon-button"
              aria-label="Zamknij powiadomienia"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          </header>

          {actionError && (
            <div
              className="notification-action-error"
              role="alert"
            >
              {actionError}
            </div>
          )}

          {loading || error || notifications.length === 0 ? (
            <div className="notification-panel-empty">
              {loading ? (
                <p>Ładowanie powiadomień...</p>
              ) : error ? (
                <>
                  <p>{error}</p>

                  <button
                    type="button"
                    onClick={retry}
                    className="notification-retry-button"
                  >
                    Spróbuj ponownie
                  </button>
                </>
              ) : (
                <>
                  <Bell size={32} />
                  <strong>Brak powiadomień</strong>

                  <p>
                    Tutaj pojawią się informacje
                    o nowych interakcjach.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="notification-panel-toolbar">
                <button
                  type="button"
                  disabled={
                    busy ||
                    loadingMore ||
                    !notifications.some(
                      item => item.readAt === null
                    )
                  }
                  onClick={markAllAsRead}
                >
                  Oznacz wczytane jako przeczytane
                </button>
              </div>

              <div className="notification-panel-list">
                {notifications.map(notification => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    actorCache={actorCache}
                    onOpen={
                      getNotificationDestination(
        notification,
        userId
      )
                        ? () => openNotification(notification)
                        : undefined
                    }
                    busy={busy || loadingMore}
                    onRead={() =>
                      markAsRead(notification.id)
                    }
                    onDelete={() =>
                      removeNotification(notification.id)
                    }
                  />
                ))}
              </div>

              {hasMore && (
                <div className="notification-panel-footer">
                  <button
                    type="button"
                    disabled={loadingMore || busy}
                    onClick={loadMore}
                  >
                    {loadingMore
                      ? "Ładowanie..."
                      : "Wczytaj starsze powiadomienia"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default function NotificationBell() {
  const { user, demoMode } = useAuth();

  if (!user || demoMode) {
    return null;
  }

  return (
    <NotificationBellContent
      key={user.uid}
      userId={user.uid}
    />
  );
}
