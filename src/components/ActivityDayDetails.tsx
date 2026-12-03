import { useState } from "react";

import { Link } from "react-router-dom";

import {
  Trophy,
  CalendarDays,
  Gamepad2,
  X,
  ArrowRight,
} from "lucide-react";

import type {
  ActivityEntry,
} from "../utils/activityUtils";

import {
  groupActivityEntriesByGame,
  formatActivityTime,
  parseDayKey,
} from "../utils/activityUtils";

import {
  getRarityPercent,
} from "../utils/achievementFilters";

import {
  getSafeUrl,
} from "../utils/achievementUtils";

interface DayDetailsProps {
  date: string;
  entries: ActivityEntry[];
  preview?: boolean;
  onClose?: () => void;
}

const dateFormatter = new Intl.DateTimeFormat(
  "pl-PL",
  {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }
);

const numberFormatter = new Intl.NumberFormat(
  "pl-PL",
  {
    maximumFractionDigits: 2,
  }
);

function AchievementIcon({
  entry,
}: {
  entry: ActivityEntry;
}) {
  const iconUrl =
    getSafeUrl(entry.achievement.iconUrl || "") ||
    getSafeUrl(entry.achievement.steamIconUrl || "");

  const [failedUrl, setFailedUrl] =
    useState("");

  return (
    <div className="activity-day-icon">
      {iconUrl && failedUrl !== iconUrl ? (
        <img
          src={iconUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(iconUrl)}
        />
      ) : (
        <Trophy size={20} />
      )}
    </div>
  );
}

function AchievementRow({
  entry,
  preview,
}: {
  entry: ActivityEntry;
  preview: boolean;
}) {
  const rarity = getRarityPercent(
    entry.achievement
  );

  const content = (
    <>
      <AchievementIcon entry={entry} />

      <div className="activity-day-achievement-info">
        <strong>
          {entry.achievement.name}
        </strong>

        {preview && (
          <span>{entry.game.title}</span>
        )}

        <small>
          {formatActivityTime(entry.timestamp)}
        </small>
      </div>

      {rarity !== null && (
        <span
          className="activity-day-rarity"
          title="Globalny procent graczy Steam"
        >
          {numberFormatter.format(rarity)}%
        </span>
      )}
    </>
  );

  if (preview) {
    return (
      <div className="activity-day-achievement">
        {content}
      </div>
    );
  }

  return (
    <Link
      to={`/library/${entry.game.id}`}
      className="activity-day-achievement activity-day-achievement-link"
    >
      {content}
    </Link>
  );
}

export default function ActivityDayDetails({
  date,
  entries,
  preview = false,
  onClose,
}: DayDetailsProps) {
  const groups =
    groupActivityEntriesByGame(entries);

  const visibleEntries =
    preview ? entries.slice(0, 5) : entries;

  const remaining =
    entries.length - visibleEntries.length;

  return (
    <div
      className={
        "activity-day-details" +
        (preview
          ? " activity-day-details-preview"
          : "")
      }
    >
      <div className="activity-day-heading">
        <CalendarDays size={21} />

        <div className="activity-day-heading-info">
          <strong>
            {dateFormatter.format(
              parseDayKey(date)
            )}
          </strong>

          <span>
            Osiągnięcia: {entries.length}
            {" · "}
            Gry: {groups.length}
          </span>
        </div>

        {!preview && onClose && (
          <button
            type="button"
            className="activity-day-close"
            aria-label="Zamknij szczegóły dnia"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="activity-day-empty">
          <Trophy size={27} />

          <p>
            Tego dnia nie zdobyto żadnych
            osiągnięć.
          </p>
        </div>
      ) : preview ? (
        <>
          <div className="activity-day-list">
            {visibleEntries.map((entry) => (
              <AchievementRow
                key={JSON.stringify([
                  entry.game.id,
                  entry.achievement.id,
                ])}
                entry={entry}
                preview
              />
            ))}
          </div>

          {remaining > 0 && (
            <div className="activity-day-more">
              + {remaining} pozostałych osiągnięć
            </div>
          )}

          <div className="activity-day-preview-hint">
            Kliknij dzień, aby zobaczyć pełną listę.
          </div>
        </>
      ) : (
        <div className="activity-day-groups">
          {groups.map((group) => (
            <section
              className="activity-day-game-group"
              key={group.game.id}
            >
              <Link
                to={`/library/${group.game.id}`}
                className="activity-day-game-heading"
              >
                <Gamepad2 size={19} />

                <strong>
                  {group.game.title}
                </strong>

                <span>
                  {group.entries.length}
                </span>

                <ArrowRight size={16} />
              </Link>

              <div className="activity-day-list">
                {group.entries.map((entry) => (
                  <AchievementRow
                    key={entry.achievement.id}
                    entry={entry}
                    preview={false}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}