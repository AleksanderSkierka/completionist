import { useState } from "react";
import type { FormEvent } from "react";

import type {
  MessageAttachment,
} from "../../../types/messenger";

import ForumAttachmentPicker from "./ForumAttachmentPicker";

import {
  ArrowLeft,
  Send,
  Save,
  AlertCircle,
} from "lucide-react";

import {
  FORUM_CATEGORIES,
} from "../../../constants/forumCategories";

import {
  validateForumTopic,
  FORUM_TITLE_MIN_LENGTH,
  FORUM_TITLE_MAX_LENGTH,
  FORUM_CONTENT_MIN_LENGTH,
  FORUM_CONTENT_MAX_LENGTH,
} from "../../../services/forumService";

import type {
  ForumCategory,
  ForumTopic,
  CreateForumTopicInput,
} from "../../../types/forum";

interface ForumTopicFormProps {
  topic?: ForumTopic;
  initialCategory?: ForumCategory;
  onSubmit: (
    input: CreateForumTopicInput
  ) => Promise<void>;
  onCancel: () => void;
}

export default function ForumTopicForm({
  topic,
  initialCategory = "general",
  onSubmit,
  onCancel,
}: ForumTopicFormProps) {
  const [category, setCategory] =
    useState<ForumCategory>(
      topic?.category ?? initialCategory
    );

  const [title, setTitle] =
    useState(topic?.title ?? "");

  const [content, setContent] =
    useState(topic?.content ?? "");

  const [attachment, setAttachment] =
    useState<MessageAttachment | null>(
      topic?.attachment ?? null
    );

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const editing = Boolean(topic);

  const valid =
    title.trim().length >= FORUM_TITLE_MIN_LENGTH &&
    content.trim().length >= FORUM_CONTENT_MIN_LENGTH;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const input = validateForumTopic({
        category,
        title,
        content,
        attachment,
      });

      await onSubmit(input);
    } catch (submitError) {
      console.error(
        "Forum topic form error:",
        submitError
      );

      setError(
        submitError instanceof Error
          ? submitError.message
          : "Nie udało się zapisać tematu."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="forum-page">
      <div>
        <button
          type="button"
          className="forum-secondary-button"
          onClick={onCancel}
          disabled={saving}
        >
          <ArrowLeft size={17} />
          Wróć
        </button>
      </div>

      <form
        className="forum-topic-form"
        onSubmit={handleSubmit}
      >
        <header className="forum-form-header">
          <h2>
            {editing
              ? "Edytuj temat"
              : "Nowy temat"}
          </h2>

          <p>
            {editing
              ? "Zaktualizuj swoją dyskusję."
              : "Rozpocznij nową dyskusję ze społecznością."}
          </p>
        </header>

        <label className="forum-form-field">
          <span>Kategoria</span>

          <select
            value={category}
            disabled={saving}
            onChange={event =>
              setCategory(
                event.target.value as ForumCategory
              )
            }
          >
            {FORUM_CATEGORIES.map(item => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="forum-form-field">
          <span>Tytuł tematu</span>

          <input
            value={title}
            disabled={saving}
            required
            minLength={FORUM_TITLE_MIN_LENGTH}
            maxLength={FORUM_TITLE_MAX_LENGTH}
            placeholder="Wpisz tytuł dyskusji..."
            onChange={event =>
              setTitle(event.target.value)
            }
          />

          <small className="forum-character-count">
            {title.length} / {FORUM_TITLE_MAX_LENGTH}
          </small>
        </label>

        <label className="forum-form-field">
          <span>Treść tematu</span>

          <textarea
            value={content}
            disabled={saving}
            required
            rows={10}
            minLength={FORUM_CONTENT_MIN_LENGTH}
            maxLength={FORUM_CONTENT_MAX_LENGTH}
            placeholder="Napisz treść tematu..."
            onChange={event =>
              setContent(event.target.value)
            }
          />

          <small className="forum-character-count">
            {content.length} / {FORUM_CONTENT_MAX_LENGTH}
          </small>
        </label>

        <ForumAttachmentPicker
          attachment={attachment}
          disabled={saving}
          onChange={setAttachment}
        />

        {error && (
          <div
            className="forum-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="forum-form-actions">
          <button
            type="button"
            className="forum-secondary-button"
            disabled={saving}
            onClick={onCancel}
          >
            Anuluj
          </button>

          <button
            type="submit"
            className="forum-primary-button"
            disabled={saving || !valid}
          >
            {editing
              ? <Save size={17} />
              : <Send size={17} />}

            {saving
              ? "Zapisywanie..."
              : editing
                ? "Zapisz zmiany"
                : "Opublikuj temat"}
          </button>
        </div>
      </form>
    </section>
  );
}
