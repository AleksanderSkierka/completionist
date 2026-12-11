import {
  useState,
  useMemo,
} from "react";

import { useSearchParams } from "react-router-dom";

import type {
  FormEvent,
} from "react";

import {
  Users,
  UserPlus,
  Search,
  Inbox,
  Send,
  Check,
  Clock,
  X,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFriends } from "../hooks/useFriends";
import { useProfile } from "../hooks/useProfile";

import {
  getOtherParticipantId,
} from "../services/friendsService";

import type {
  FriendIdentity,
} from "../types/friends";

import FriendAvatar from
  "../components/friends/FriendAvatar";

import FriendRow from
  "../components/friends/FriendRow";

import "../styles/friends.css";

type FriendsTab =
  | "friends"
  | "incoming"
  | "outgoing";

export default function Friends() {
  const { user } = useAuth();
  const { profile } = useProfile();

  const {
    friends,
    incomingRequests,
    outgoingRequests,
    summary,
    loading,
    saving,
    identityReady,
    error,
    searchUser,
    sendRequest,
    getIdentity,
    getRelationship,
    retry,
    clearError,
  } = useFriends();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const requestedTab =
    searchParams.get("tab");

  const tab: FriendsTab =
    requestedTab === "incoming" ||
    requestedTab === "outgoing"
      ? requestedTab
      : "friends";

  function setTab(nextTab: FriendsTab) {
    setSearchParams(previous => {
      const next = new URLSearchParams(previous);

      if (nextTab === "friends") {
        next.delete("tab");
      } else {
        next.set("tab", nextTab);
      }

      return next;
    }, {
      replace: true,
    });
  }

  const [friendCode, setFriendCode] =
    useState("");

  const [friendSearch, setFriendSearch] =
    useState("");

  const [searching, setSearching] =
    useState(false);

  const [searchResult, setSearchResult] =
    useState<FriendIdentity | null>(null);

  const [searchError, setSearchError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const filteredFriends = useMemo(() => {
    if (!user) return [];

    const normalized =
      friendSearch.trim().toLowerCase();

    return friends.filter(friendship => {
      if (!normalized) return true;

      const otherUserId =
        getOtherParticipantId(
          friendship,
          user.uid
        );

      const identity =
        getIdentity(otherUserId);

      return (
        identity?.displayName
          .toLowerCase()
          .includes(normalized) ||
        identity?.friendCode
          .includes(normalized)
      );
    });
  }, [
    friends,
    friendSearch,
    user,
    getIdentity,
  ]);

  const relationship = searchResult
    ? getRelationship(searchResult.uid)
    : undefined;

  const displayedFriendships =
    tab === "friends"
      ? filteredFriends
      : tab === "incoming"
        ? incomingRequests
        : outgoingRequests;

  async function handleSearch(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSearchError(null);
    setSearchResult(null);
    setSuccess(null);
    clearError();

    if (!/^[0-9]{6}$/.test(friendCode)) {
      setSearchError(
        "Wprowadź sześciocyfrowy identyfikator."
      );
      return;
    }

    setSearching(true);

    try {
      const result =
        await searchUser(friendCode);

      if (!result) {
        setSearchError(
          "Nie znaleziono użytkownika o tym ID."
        );
        return;
      }

      setSearchResult(result);
    } catch (searchException) {
      setSearchError(
        searchException instanceof Error
          ? searchException.message
          : "Nie udało się wyszukać użytkownika."
      );
    } finally {
      setSearching(false);
    }
  }

  async function handleSendRequest() {
    if (!searchResult) return;

    setSuccess(null);

    try {
      await sendRequest(searchResult.uid);

      setSuccess(
        `Wysłano zaproszenie do ${searchResult.displayName}.`
      );

      setSearchResult(null);
      setFriendCode("");
      setTab("outgoing");
    } catch {
      // Błąd jest obsługiwany przez FriendsProvider.
    }
  }

  function getEmptyMessage() {
    if (tab === "incoming") {
      return {
        title: "Brak otrzymanych zaproszeń",
        description:
          "Nowe zaproszenia pojawią się w tym miejscu.",
      };
    }

    if (tab === "outgoing") {
      return {
        title: "Brak wysłanych zaproszeń",
        description:
          "Wyszukaj użytkownika po ID, aby wysłać zaproszenie.",
      };
    }

    if (friendSearch.trim()) {
      return {
        title: "Nie znaleziono znajomych",
        description:
          "Spróbuj wpisać inny nick lub identyfikator.",
      };
    }

    return {
      title: "Nie masz jeszcze znajomych",
      description:
        "Dodaj pierwszego znajomego za pomocą jego ID.",
    };
  }

  const emptyMessage = getEmptyMessage();

  return (
    <div className="page friends-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            COMPLETIONIST SOCIAL
          </span>

          <h1>Znajomi</h1>

          <p>
            Zarządzaj znajomymi i zaproszeniami
            oraz rozwijaj swoją społeczność.
          </p>
        </div>
      </div>

      {/* STATYSTYKI */}

      <div className="friends-stats">
        <button
          type="button"
          className="friends-stat"
          onClick={() => setTab("friends")}
        >
          <Users size={23} />

          <strong>
            {summary.friendsCount}
          </strong>

          <span>Znajomi</span>
        </button>

        <button
          type="button"
          className="friends-stat"
          onClick={() => setTab("incoming")}
        >
          <Inbox size={23} />

          <strong>
            {summary.incomingCount}
          </strong>

          <span>Otrzymane zaproszenia</span>
        </button>

        <button
          type="button"
          className="friends-stat"
          onClick={() => setTab("outgoing")}
        >
          <Send size={23} />

          <strong>
            {summary.outgoingCount}
          </strong>

          <span>Wysłane zaproszenia</span>
        </button>
      </div>

      {/* KOMUNIKATY */}

      {error && (
        <div
          className="friends-message friends-message-error"
          role="alert"
        >
          <AlertTriangle size={20} />

          <span>{error}</span>

          <button
            type="button"
            className="friends-button"
            onClick={retry}
          >
            <RefreshCw size={16} />
            Ponów
          </button>

          <button
            type="button"
            className="friends-icon-button"
            onClick={clearError}
            aria-label="Zamknij komunikat"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div
          className="friends-message friends-message-success"
          role="status"
        >
          <Check size={20} />

          <span>{success}</span>

          <button
            type="button"
            className="friends-icon-button"
            onClick={() => setSuccess(null)}
            aria-label="Zamknij komunikat"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* DODAWANIE ZNAJOMEGO */}

      <section className="friends-panel">
        <div className="friends-panel-heading">
          <UserPlus size={23} />

          <div>
            <h2>Dodaj znajomego</h2>

            <p>
              Wprowadź sześciocyfrowy
              identyfikator użytkownika.
            </p>
          </div>
        </div>

        <div className="friends-own-code">
          Twój identyfikator:

          <strong>
            {profile?.friendCode ?? "—"}
          </strong>
        </div>

        {!identityReady && (
          <p className="friends-muted" role="status">
            Wizytówka nie jest jeszcze gotowa.
            Jeśli problem się utrzymuje, użyj
            przycisku ponowienia synchronizacji.
          </p>
        )}

        {!identityReady && (
          <button
            type="button"
            className="friends-button"
            onClick={retry}
          >
            <RefreshCw size={16} />
            Synchronizuj ponownie
          </button>
        )}

        <form
          className="friends-search-form"
          onSubmit={handleSearch}
        >
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder="np. 123456"
            aria-label="Identyfikator znajomego"
            value={friendCode}
            disabled={searching || saving}
            onChange={event => {
              setFriendCode(
                event.target.value.replace(
                  /\D/g,
                  ""
                )
              );

              setSearchResult(null);
              setSearchError(null);
            }}
          />

          <button
            type="submit"
            className="friends-button friends-button-primary"
            disabled={
              searching ||
              saving ||
              !identityReady ||
              friendCode.length !== 6
            }
          >
            <Search size={18} />

            {searching
              ? "Wyszukiwanie..."
              : "Szukaj"}
          </button>
        </form>

        {searchError && (
          <p
            className="friends-search-error"
            role="alert"
          >
            {searchError}
          </p>
        )}

        {searchResult && (
          <div className="friends-search-result">
            <FriendAvatar
              avatar={searchResult.avatar}
              name={searchResult.displayName}
              large
            />

            <div className="friend-row-info">
              <strong>
                {searchResult.displayName}
              </strong>

              <span>
                ID: {searchResult.friendCode}
              </span>
            </div>

            {relationship?.status === "accepted" ? (
              <span className="friend-status-success">
                <Check size={17} />
                Już jesteście znajomymi
              </span>
            ) : relationship?.status === "pending" ? (
              <button
                type="button"
                className="friends-button"
                onClick={() =>
                  setTab(
                    relationship.receiverId === user?.uid
                      ? "incoming"
                      : "outgoing"
                  )
                }
              >
                <Clock size={17} />
                Zobacz zaproszenie
              </button>
            ) : (
              <button
                type="button"
                className="friends-button friends-button-primary"
                disabled={
                  saving ||
                  loading ||
                  !identityReady
                }
                onClick={() =>
                  void handleSendRequest()
                }
              >
                <UserPlus size={18} />

                {saving
                  ? "Wysyłanie..."
                  : "Wyślij zaproszenie"}
              </button>
            )}
          </div>
        )}
      </section>

      {/* ZAKŁADKI */}

      <div className="friends-tabs">
        <button
          type="button"
          className={
            tab === "friends" ? "active" : ""
          }
          aria-pressed={tab === "friends"}
          onClick={() => setTab("friends")}
        >
          <Users size={18} />
          Znajomi

          <span>{summary.friendsCount}</span>
        </button>

        <button
          type="button"
          className={
            tab === "incoming" ? "active" : ""
          }
          aria-pressed={tab === "incoming"}
          onClick={() => setTab("incoming")}
        >
          <Inbox size={18} />
          Otrzymane

          <span>{summary.incomingCount}</span>
        </button>

        <button
          type="button"
          className={
            tab === "outgoing" ? "active" : ""
          }
          aria-pressed={tab === "outgoing"}
          onClick={() => setTab("outgoing")}
        >
          <Send size={18} />
          Wysłane

          <span>{summary.outgoingCount}</span>
        </button>
      </div>

      {/* LISTA */}

      <section className="friends-panel">
        {tab === "friends" && (
          <div className="friends-list-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Szukaj po nicku lub ID..."
              aria-label="Szukaj na liście znajomych"
              value={friendSearch}
              onChange={event =>
                setFriendSearch(event.target.value)
              }
            />
          </div>
        )}

        {loading ? (
          <div
            className="friends-empty"
            role="status"
          >
            <div className="spinner" />
            <p>Ładowanie znajomych...</p>
          </div>
        ) : displayedFriendships.length === 0 ? (
          <div className="friends-empty">
            {tab === "friends" ? (
              <Users size={46} />
            ) : tab === "incoming" ? (
              <Inbox size={46} />
            ) : (
              <Send size={46} />
            )}

            <h3>{emptyMessage.title}</h3>

            <p>{emptyMessage.description}</p>
          </div>
        ) : (
          <div className="friends-list">
            {displayedFriendships.map(friendship => (
              <FriendRow
                key={friendship.id}
                friendship={friendship}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}