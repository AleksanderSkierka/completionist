import CommunityReputationRanking from "./CommunityReputationRanking";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  useMemo,
  useState,
} from "react";

import {
  MessageSquare,
  Gamepad2,
  Trophy,
  BookOpen,
  Users,
  Lightbulb,
  Search,
  Plus,
  RefreshCw,
  ChevronDown,
  AlertCircle,
} from "lucide-react";

import {
  FORUM_CATEGORIES,
} from "../../../constants/forumCategories";

import {
  useForumTopics,
} from "../../../hooks/useForumTopics";

import type {
  ForumCategory,
  ForumSort,
  ForumTopic,
  CreateForumTopicInput,
} from "../../../types/forum";

import ForumTopicCard from "./ForumTopicCard";
import ForumDiscussion from "./ForumDiscussion";
import ForumTopicForm from "./ForumTopicForm";

import { useAuth } from "../../../context/AuthContext";

import {
  createForumTopic,
  updateForumTopic,
  deleteForumTopic,
} from "../../../services/forumService";

import "../../../styles/messenger.css";
import "../../../styles/forum.css";

const CATEGORY_ICONS = {
  general: MessageSquare,
  games: Gamepad2,
  achievements: Trophy,
  guides: BookOpen,
  "looking-for-players": Users,
  suggestions: Lightbulb,
};

export default function Forum() {
  const location = useLocation();

  return <ForumContent key={location.key} />;
}

function ForumContent() {
  const { user } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(
    location.search
  );

  const topicParam = params.get("topic");
  const replyParam = params.get("reply");

  const initialTopicId =
    topicParam &&
    /^[A-Za-z0-9]{20}$/.test(topicParam)
      ? topicParam
      : null;

  const focusReplyId =
    initialTopicId &&
    replyParam &&
    /^[A-Za-z0-9]{20}$/.test(replyParam)
      ? replyParam
      : undefined;

  const [creating, setCreating] =
    useState(false);

  const [editingTopic, setEditingTopic] =
    useState<ForumTopic | null>(null);

  const [deleting, setDeleting] =
    useState(false);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [category, setCategory] =
    useState<ForumCategory | "all">("all");

  const [search, setSearch] =
    useState("");

  const [sort, setSort] =
    useState<ForumSort>("newest");

  const [selectedTopicId, setSelectedTopicId] =
    useState<string | null>(initialTopicId);

  function clearForumDestination() {
    setSelectedTopicId(null);

    if (location.search) {
      navigate("/community/forum", {
        replace: true,
      });
    }
  }

  const {
    topics,
    loading,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
  } = useForumTopics(sort);

  const filteredTopics = useMemo(() => {
    const value = search
      .trim()
      .toLocaleLowerCase();

    return topics.filter(topic => {
      if (topic.deleted) {
        return false;
      }

      if (
        category !== "all" &&
        topic.category !== category
      ) {
        return false;
      }

      return (
        !value ||
        topic.title.toLocaleLowerCase().includes(value) ||
        topic.content.toLocaleLowerCase().includes(value)
      );
    });
  }, [topics, category, search]);

  async function handleCreateTopic(
    input: CreateForumTopicInput
  ) {
    if (!user) {
      throw new Error(
        "Musisz się zalogować."
      );
    }

    const topicId = await createForumTopic(
      user.uid,
      input
    );

    setCreating(false);
    setSelectedTopicId(topicId);
    setSearch("");
    setCategory("all");
    setSort("newest");

    refresh();
  }

  async function handleUpdateTopic(
    input: CreateForumTopicInput
  ) {
    if (
      !editingTopic ||
      editingTopic.authorId !== user?.uid
    ) {
      throw new Error(
        "Nie masz uprawnień do edycji tematu."
      );
    }

    await updateForumTopic(
      editingTopic.id,
      input
    );

    setSelectedTopicId(editingTopic.id);
    setEditingTopic(null);

    refresh();
  }

  async function handleDeleteTopic(
    topic: ForumTopic
  ) {
    if (
      deleting ||
      topic.authorId !== user?.uid
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Czy na pewno chcesz usunąć ten temat? " +
      "Tej operacji nie można cofnąć."
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setActionError(null);

    try {
      await deleteForumTopic(topic.id);

      clearForumDestination();
      refresh();
    } catch (deleteError) {
      console.error(
        "Forum delete error:",
        deleteError
      );

      setActionError(
        "Nie udało się usunąć tematu."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (creating) {
    return (
      <ForumTopicForm
        key="new-topic"
        initialCategory={
          category === "all"
            ? "general"
            : category
        }
        onSubmit={handleCreateTopic}
        onCancel={() => setCreating(false)}
      />
    );
  }

  if (editingTopic) {
    return (
      <ForumTopicForm
        key={editingTopic.id}
        topic={editingTopic}
        onSubmit={handleUpdateTopic}
        onCancel={() => setEditingTopic(null)}
      />
    );
  }

  if (selectedTopicId) {
    return (
      <ForumDiscussion
        key={selectedTopicId}
        topicId={selectedTopicId}
        focusReplyId={
          selectedTopicId === initialTopicId
            ? focusReplyId
            : undefined
        }
        deleting={deleting}
        actionError={actionError}
        onBack={() => {
          clearForumDestination();
          setActionError(null);
          refresh();
        }}
        onEdit={setEditingTopic}
        onDelete={topic =>
          void handleDeleteTopic(topic)
        }
      />
    );
  }

  return (
    <section className="forum-page">
      <header className="forum-header">
        <div>
          <h2>Forum społecznościowe</h2>

          <p>
            Dyskutuj o grach, dziel się wiedzą
            i poznawaj innych graczy.
          </p>
        </div>

        <button
          type="button"
          className="forum-primary-button"
          disabled={!user}
          onClick={() => setCreating(true)}
        >
          <Plus size={19} />
          Nowy temat
        </button>
      </header>

      <div className="forum-category-grid">
        {FORUM_CATEGORIES.map(item => {
          const Icon = CATEGORY_ICONS[item.id];
          const active = category === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={
                `forum-category-card ${
                  active ? "forum-category-active" : ""
                }`
              }
              aria-pressed={active}
              onClick={() =>
                setCategory(previous =>
                  previous === item.id
                    ? "all"
                    : item.id
                )
              }
            >
              <span className="forum-category-icon">
                <Icon size={24} />
              </span>

              <span className="forum-category-info">
                <strong>{item.name}</strong>
                <span>{item.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <CommunityReputationRanking />

      <div className="forum-discussions-header">
        <div>
          <h3>Dyskusje</h3>

          <span className="forum-result-count">
            {filteredTopics.length} wczytanych tematów
          </span>
        </div>

        <button
          type="button"
          className="forum-secondary-button"
          onClick={refresh}
          disabled={loading || loadingMore}
          title="Odśwież tematy"
        >
          <RefreshCw size={16} />
          Odśwież
        </button>
      </div>

      <div className="forum-toolbar">
        <label className="forum-search">
          <Search size={18} />

          <input
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
            placeholder="Wyszukaj temat..."
            aria-label="Wyszukaj temat"
          />
        </label>

        <select
          value={category}
          aria-label="Kategoria forum"
          onChange={event =>
            setCategory(
              event.target.value as ForumCategory | "all"
            )
          }
        >
          <option value="all">
            Wszystkie kategorie
          </option>

          {FORUM_CATEGORIES.map(item => (
            <option
              key={item.id}
              value={item.id}
            >
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          aria-label="Sortowanie tematów"
          onChange={event => {
            const nextSort =
              event.target.value as ForumSort;

            if (nextSort !== sort) {
              setSort(nextSort);
              refresh();
            }
          }}
        >
          <option value="newest">
            Najnowsze
          </option>

          <option value="oldest">
            Najstarsze
          </option>

          <option value="popular">
            Najpopularniejsze
          </option>
        </select>
      </div>

      {error && (
        <div className="forum-error">
          <AlertCircle size={19} />
          <span>{error}</span>

          <button
            type="button"
            onClick={refresh}
          >
            Spróbuj ponownie
          </button>
        </div>
      )}

      {loading ? (
        <div className="forum-empty">
          <div className="spinner" />
          <p>Ładowanie tematów...</p>
        </div>
      ) : filteredTopics.length === 0 && !error ? (
        <div className="forum-empty">
          <MessageSquare size={38} />

          <h3>
            {search || category !== "all"
              ? "Nie znaleziono tematów"
              : "Nie ma jeszcze dyskusji"}
          </h3>

          <p>
            {search || category !== "all"
              ? "Zmień filtry lub wczytaj kolejne tematy."
              : "Tutaj pojawią się tematy społeczności."}
          </p>

          {(search || category !== "all") && (
            <button
              type="button"
              className="forum-secondary-button"
              onClick={() => {
                setSearch("");
                setCategory("all");
              }}
            >
              Wyczyść filtry
            </button>
          )}
        </div>
      ) : (
        <div className="forum-topic-list">
          {filteredTopics.map(topic => (
            <ForumTopicCard
              key={topic.id}
              topic={topic}
              onOpen={topicId => {
                setActionError(null);
                setSelectedTopicId(topicId);
              }}
            />
          ))}
        </div>
      )}

      {!loading && hasMore && (
        <button
          type="button"
          className="forum-load-more"
          disabled={loadingMore}
          onClick={() => void loadMore()}
        >
          <ChevronDown size={18} />

          {loadingMore
            ? "Ładowanie..."
            : "Wczytaj więcej tematów"}
        </button>
      )}
    </section>
  );
}
