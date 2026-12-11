import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";

import {
  readActivityPost,
} from "../../../services/activityFeedService";

import {
  readCommentAuthor,
} from "../../../services/activityCommentService";

import type {
  DailyActivityPost,
} from "../../../types/activityFeed";

import ActivityPostCard from "./ActivityPostCard";

interface Props {
  authorId: string;
  date: string;
  instanceId?: string;
  commentId?: string;
}

interface DetailData {
  post: DailyActivityPost;
  authorName: string;
  authorAvatar: string;
}

export default function ActivityPostDetail({
  authorId,
  date,
  instanceId,
  commentId,
}: Props) {
  const { user } = useAuth();

  const [data, setData] =
    useState<DetailData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [revision, setRevision] =
    useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      setData(null);

      try {
        const post = await readActivityPost(
          authorId,
          date
        );

        if (!active) return;

        if (!post || (instanceId && post.instanceId !== instanceId)) {
          setError(
            "Ta aktywność została usunięta lub jest niedostępna."
          );
          return;
        }

        const identity = await readCommentAuthor(
          authorId
        ).catch(() => null);

        if (!active) return;

        setData({
          post,
          authorName:
            identity?.displayName || "Gracz",
          authorAvatar:
            identity?.avatar || "",
        });
      } catch {
        if (active) {
          setError(
            "Nie udało się otworzyć aktywności. Mogła zostać usunięta lub jej autor zmienił ustawienia prywatności."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [authorId, date, instanceId, revision]);

  return (
    <section className="activity-feed">
      <div className="feed-detail-heading">
        <Link
          to="/community/activity"
          className="feed-detail-back"
        >
          <ArrowLeft size={18} />
          Wróć do tablicy aktywności
        </Link>

        <h2>Szczegóły aktywności</h2>
      </div>

      {loading ? (
        <div className="feed-empty">
          <RefreshCw
            size={28}
            className="feed-spinning"
          />
          <p>Ładowanie aktywności...</p>
        </div>
      ) : error ? (
        <div className="feed-error">
          <AlertCircle size={20} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() =>
              setRevision(value => value + 1)
            }
          >
            Ponów
          </button>
        </div>
      ) : data ? (
        <ActivityPostCard
          post={data.post}
          authorName={data.authorName}
          authorAvatar={data.authorAvatar}
          isOwnPost={authorId === user?.uid}
          focusCommentId={commentId}
        />
      ) : null}
    </section>
  );
}
