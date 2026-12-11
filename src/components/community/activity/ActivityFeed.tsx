import { useState } from "react";
import { useLocation } from "react-router-dom";
import ActivityPostDetail from "./ActivityPostDetail";

import {
  Activity,
  Users,
  UserRound,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import { useFriends } from "../../../hooks/useFriends";
import { useProfile } from "../../../hooks/useProfile";

import {
  useActivityFeed,
} from "../../../hooks/useActivityFeed";

import type {
  FeedView,
} from "../../../hooks/useActivityFeed";

import {
  getFeedDayKey,
} from "../../../utils/activityFeedUtils";

import ActivityPostCard from "./ActivityPostCard";

import "../../../styles/activity-feed.css";

function getDateHeading(date: string) {
  if (date === getFeedDayKey()) {
    return "Dzisiaj";
  }

  const yesterday = new Date();

  yesterday.setDate(
    yesterday.getDate() - 1
  );

  if (date === getFeedDayKey(yesterday)) {
    return "Wczoraj";
  }

  return new Date(
    `${date}T12:00:00`
  ).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function ActivityFeedList() {
  const { user } = useAuth();

  const {
    getIdentity,
    friends,
  } = useFriends();

  const {
    profile,
    images,
  } = useProfile();

  const [view, setView] =
    useState<FeedView>("friends");

  const {
    posts,
    loading,
    error,
    refresh,
  } = useActivityFeed(view);

  return (
    <section className="activity-feed">
      <div className="feed-heading">
        <div>
          <h2>Tablica aktywności</h2>

          <p>
            Zobacz najnowsze osiągnięcia
            społeczności Completionist.
          </p>
        </div>

        <button
          type="button"
          className="feed-refresh-button"
          onClick={refresh}
          disabled={loading}
          aria-label="Odśwież aktywność"
          title="Odśwież aktywność"
        >
          <RefreshCw
            size={18}
            className={
              loading ? "feed-spinning" : ""
            }
          />
        </button>
      </div>

      <div className="feed-filters">
        <button
          type="button"
          className={
            view === "friends"
              ? "feed-filter-active"
              : ""
          }
          onClick={() => setView("friends")}
          aria-pressed={view === "friends"}
        >
          <Users size={17} />
          Znajomi
        </button>

        <button
          type="button"
          className={
            view === "mine"
              ? "feed-filter-active"
              : ""
          }
          onClick={() => setView("mine")}
          aria-pressed={view === "mine"}
        >
          <UserRound size={17} />
          Moja aktywność
        </button>
      </div>

      {error && (
        <div className="feed-error">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={refresh}
          >
            Ponów
          </button>
        </div>
      )}

      {loading ? (
        <div className="feed-empty">
          <RefreshCw
            size={30}
            className="feed-spinning"
          />

          <p>Ładowanie aktywności...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="feed-empty">
          <Activity size={40} />

          <h3>Brak aktywności</h3>

          <p>
            {view === "mine"
              ? "Zdobądź osiągnięcie, aby utworzyć swoje dzienne podsumowanie."
              : friends.length === 0
                ? "Dodaj znajomych, aby śledzić ich osiągnięcia."
                : "Nie ma jeszcze dostępnych wpisów Twoich znajomych."}
          </p>
        </div>
      ) : (
        <div className="feed-post-list">
          {posts.map((post, index) => {
            const own =
              post.authorId === user?.uid;

            const identity = own
              ? null
              : getIdentity(post.authorId);

            const authorName = own
              ? profile?.displayName ||
                user?.displayName ||
                "Gracz"
              : identity?.displayName ||
                "Gracz";

            const authorAvatar = own
              ? images?.avatar ?? ""
              : identity?.avatar ?? "";

            const showDate =
              index === 0 ||
              posts[index - 1].date !== post.date;

            return (
              <div
                key={post.id}
                className="feed-post-entry"
              >
                {showDate && (
                  <h3 className="feed-date-heading">
                    {getDateHeading(post.date)}
                  </h3>
                )}

                <ActivityPostCard
                  post={post}
                  authorName={authorName}
                  authorAvatar={authorAvatar}
                  isOwnPost={own}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function ActivityFeed() {
  const location = useLocation();

  const params = new URLSearchParams(
    location.search
  );

  const authorId = params.get("author");
  const date = params.get("date");
  const instanceId = params.get("instance");
  const commentId = params.get("comment");

  if (
    authorId &&
    !authorId.includes("/") &&
    authorId.length <= 128 &&
    date &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return (
      <ActivityPostDetail
        key={location.key}
        authorId={authorId}
        date={date}
        instanceId={instanceId ?? undefined}
        commentId={
          commentId &&
          /^[A-Za-z0-9]{20}$/.test(commentId)
            ? commentId
            : undefined
        }
      />
    );
  }

  return <ActivityFeedList />;
}
