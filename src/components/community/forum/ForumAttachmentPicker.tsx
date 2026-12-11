import { useState } from "react";

import {
  Plus,
  X,
} from "lucide-react";

import type {
  MessageAttachment,
} from "../../../types/messenger";

import SharePicker from "../messages/SharePicker";
import MessageAttachmentCard from "../messages/MessageAttachmentCard";

interface ForumAttachmentPickerProps {
  attachment: MessageAttachment | null;
  disabled?: boolean;
  onChange: (
    attachment: MessageAttachment | null
  ) => void;
}

export default function ForumAttachmentPicker({
  attachment,
  disabled = false,
  onChange,
}: ForumAttachmentPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="forum-attachment-picker"
      onKeyDown={event => {
        if (
          event.key === "Enter" &&
          event.target instanceof HTMLInputElement
        ) {
          event.preventDefault();
        }
      }}
    >
      {attachment && (
        <div className="forum-attachment-preview">
          <div className="forum-attachment-preview-header">
            <span>Załącznik</span>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(null)}
              aria-label="Usuń załącznik"
              title="Usuń załącznik"
            >
              <X size={17} />
            </button>
          </div>

          <MessageAttachmentCard
            attachment={attachment}
          />
        </div>
      )}

      {open && !disabled && (
        <SharePicker
          onSelect={value => {
            onChange(value);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}

      <button
        type="button"
        className="forum-secondary-button"
        disabled={disabled}
        aria-expanded={open && !disabled}
        onClick={() =>
          setOpen(previous => !previous)
        }
      >
        <Plus size={17} />

        {attachment
          ? "Zmień załącznik"
          : "Udostępnij grę lub osiągnięcie"}
      </button>
    </div>
  );
}
