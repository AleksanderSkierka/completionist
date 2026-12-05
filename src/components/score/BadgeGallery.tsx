
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Medal,
  Lock,
  CircleCheck,
  Target,
  Trophy,
  Filter,
  RotateCcw,
  X,
  Info,
} from "lucide-react";

import type {
  BadgeCategory,
  BadgeProgress,
  BadgeSummary,
} from "../../types/score";

import {
  BADGE_CATEGORIES,
  BADGE_TIERS,
} from "../../config/badgeConfig";

import {
  getBadgesByCategory,
} from "../../utils/badgeUtils";

import BadgeCard from "./BadgeCard";

import "../../styles/badges.css";

type StatusFilter =
  | "all"
  | "unlocked"
  | "locked";

type CategoryFilter =
  | "all"
  | BadgeCategory;

type SortMode =
  | "default"
  | "progress_desc"
  | "progress_asc"
  | "tier_desc"
  | "unlocked_first";

interface BadgeGalleryProps {
  summary: BadgeSummary;
}

interface BadgeDetailsProps {
  progress: BadgeProgress;
  onClose: () => void;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

const percentageFormatter =
  new Intl.NumberFormat("pl-PL", {
    maximumFractionDigits: 1,
  });

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function formatPercentage(value: number): string {
  return percentageFormatter.format(value);
}

function sortBadges(
  badges: readonly BadgeProgress[],
  mode: SortMode
): BadgeProgress[] {
  return [...badges].sort((a, b) => {
    let result = 0;

    switch (mode) {
      case "progress_desc":
        result = b.percentage - a.percentage;
        break;

      case "progress_asc":
        result = a.percentage - b.percentage;
        break;

      case "tier_desc":
        result = b.badge.tier - a.badge.tier;
        break;

      case "unlocked_first":
        result =
          Number(b.unlocked) -
          Number(a.unlocked);
        break;

      case "default":
        break;
    }

    return result || a.badge.tier - b.badge.tier;
  });
}

function BadgeDetails({
  progress,
  onClose,
}: BadgeDetailsProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const closeButtonRef =
    useRef<HTMLButtonElement>(null);

  const { badge } = progress;

  const tier = BADGE_TIERS[badge.tier];

  const category = BADGE_CATEGORIES.find(
    (item) => item.id === badge.category
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    closeButtonRef.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="score-badge-dialog"
      aria-labelledby="score-badge-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="score-badge-dialog-content">
        <div className="score-badge-dialog-heading">
          <div>
            <span className="eyebrow">
              SZCZEGÓŁY ODZNAKI
            </span>

            <h2 id="score-badge-dialog-title">
              {badge.name}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button"
            aria-label="Zamknij szczegóły odznaki"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        <div className="score-badge-dialog-preview">
          <BadgeCard progress={progress} />
        </div>

        <div className="score-badge-dialog-description">
          <h3>Warunek zdobycia</h3>

          <p>{badge.description}</p>

          {category && (
            <p>{category.description}</p>
          )}
        </div>

        <dl className="score-badge-detail-list">
          <div>
            <dt>Kategoria</dt>
            <dd>{category?.name ?? badge.category}</dd>
          </div>

          <div>
            <dt>Poziom odznaki</dt>

            <dd style={{ color: tier.color }}>
              {tier.name} ({tier.roman})
            </dd>
          </div>

          <div>
            <dt>Status</dt>

            <dd
              style={{
                color: progress.unlocked
                  ? "#91ba54"
                  : "var(--muted)",
              }}
            >
              {progress.unlocked
                ? "Zdobyta"
                : "Zablokowana"}
            </dd>
          </div>

          <div>
            <dt>Aktualna wartość</dt>
            <dd>{formatNumber(progress.current)}</dd>
          </div>

          <div>
            <dt>Wymagana wartość</dt>
            <dd>{formatNumber(progress.target)}</dd>
          </div>

          <div>
            <dt>Pozostało</dt>
            <dd>{formatNumber(progress.remaining)}</dd>
          </div>

          <div>
            <dt>Postęp</dt>

            <dd>
              {formatPercentage(progress.percentage)}%
            </dd>
          </div>
        </dl>

        <div className="score-badge-dialog-note">
          <Info size={17} />

          <p>
            Status odznaki wynika z aktualnych
            statystyk Twojej biblioteki.
          </p>
        </div>
      </div>
    </dialog>
  );
}

export default function BadgeGallery({
  summary,
}: BadgeGalleryProps) {
  const [status, setStatus] =
    useState<StatusFilter>("all");

  const [category, setCategory] =
    useState<CategoryFilter>("all");

  const [sortMode, setSortMode] =
    useState<SortMode>("default");

  const [selectedBadgeId, setSelectedBadgeId] =
    useState<string | null>(null);

  const selectedBadge =
    summary.badges.find(
      (item) => item.badge.id === selectedBadgeId
    ) ?? null;

  const nextBadge = summary.nextBadge;

  const groups = useMemo(() => {
    return BADGE_CATEGORIES
      .filter(
        (item) =>
          category === "all" ||
          item.id === category
      )
      .map((definition) => {
        const allBadges = getBadgesByCategory(
          summary.badges,
          definition.id
        );

        const filtered = allBadges.filter(
          (item) => {
            if (status === "unlocked") {
              return item.unlocked;
            }

            if (status === "locked") {
              return !item.unlocked;
            }

            return true;
          }
        );

        return {
          definition,
          total: allBadges.length,
          unlocked: allBadges.filter(
            (item) => item.unlocked
          ).length,
          badges: sortBadges(
            filtered,
            sortMode
          ),
        };
      })
      .filter((group) => group.badges.length > 0);
  }, [
    summary.badges,
    status,
    category,
    sortMode,
  ]);

  const visibleCount = groups.reduce(
    (total, group) =>
      total + group.badges.length,
    0
  );

  const hasActiveFilters =
    status !== "all" ||
    category !== "all" ||
    sortMode !== "default";

  function resetFilters() {
    setStatus("all");
    setCategory("all");
    setSortMode("default");
  }

  function selectBadge(progress: BadgeProgress) {
    setSelectedBadgeId(progress.badge.id);
  }

  return (
    <section
      className="score-panel score-badge-gallery"
      aria-label="Galeria odznak"
    >
      <div className="score-panel-heading">
        <div>
          <h2>Galeria odznak</h2>

          <p>
            Rozwijaj swoją kolekcję i zdobywaj
            kolejne poziomy odznak.
          </p>
        </div>

        <Medal size={26} />
      </div>

      <div className="score-badge-summary-grid">
        <article className="score-badge-summary-item">
          <Medal size={22} color="#b49ae8" />

          <strong>{summary.total}</strong>

          <span>Wszystkie odznaki</span>
        </article>

        <article className="score-badge-summary-item">
          <CircleCheck size={22} color="#91ba54" />

          <strong style={{ color: "#91ba54" }}>
            {summary.unlocked}
          </strong>

          <span>Zdobyte</span>
        </article>

        <article className="score-badge-summary-item">
          <Lock size={22} color="#9ab3c9" />

          <strong>{summary.locked}</strong>

          <span>Zablokowane</span>
        </article>

        <article className="score-badge-summary-item">
          <Target size={22} color="#66c0f4" />

          <strong style={{ color: "#66c0f4" }}>
            {formatPercentage(summary.percentage)}%
          </strong>

          <span>Postęp kolekcji</span>
        </article>
      </div>

      <div className="score-badge-total-progress">
        <div className="score-badge-total-progress-heading">
          <span>Kompletność kolekcji</span>

          <strong>
            {summary.unlocked} / {summary.total}
          </strong>
        </div>

        <div
          className="score-progress-track"
          role="progressbar"
          aria-label="Kompletność kolekcji odznak"
          aria-valuemin={0}
          aria-valuemax={summary.total}
          aria-valuenow={summary.unlocked}
        >
          <div
            className="score-progress-fill"
            style={{
              width: `${summary.percentage}%`,
              backgroundColor: "#b49ae8",
            }}
          />
        </div>
      </div>

      {nextBadge ? (
        <button
          type="button"
          className="score-badge-next-panel"
          onClick={() => selectBadge(nextBadge)}
        >
          <span className="score-badge-next-icon">
            <Target size={28} />
          </span>

          <span className="score-badge-next-info">
            <small>
              NAJBLIŻSZA ODZNAKA DO ZDOBYCIA
            </small>

            <strong
              style={{
                color: nextBadge.badge.color,
              }}
            >
              {nextBadge.badge.name}
            </strong>

            <span>
              {nextBadge.badge.description}
            </span>

            <span
              className="score-badge-card-track"
              aria-hidden="true"
            >
              <span
                className="score-badge-card-fill"
                style={{
                  width: `${nextBadge.percentage}%`,
                  backgroundColor:
                    nextBadge.badge.color,
                }}
              />
            </span>

            <span>
              Pozostało:{" "}
              {formatNumber(nextBadge.remaining)}
            </span>
          </span>

          <strong className="score-badge-next-percentage">
            {formatPercentage(nextBadge.percentage)}%
          </strong>
        </button>
      ) : (
        <div className="score-badge-collection-complete">
          <Trophy size={30} />

          <div>
            <h3>Kompletna kolekcja!</h3>

            <p>
              Wszystkie odznaki zostały zdobyte.
            </p>
          </div>
        </div>
      )}

      <div className="score-badge-filters">
        <div className="score-badge-filters-heading">
          <Filter size={18} />

          <strong>Filtry i sortowanie</strong>

          {hasActiveFilters && (
            <button
              type="button"
              className="score-badge-reset"
              onClick={resetFilters}
            >
              <RotateCcw size={14} />
              Resetuj
            </button>
          )}
        </div>

        <div
          className="score-badge-status-filters"
          role="group"
          aria-label="Status odznak"
        >
          {([
            {
              value: "all",
              label: `Wszystkie (${summary.total})`,
            },
            {
              value: "unlocked",
              label: `Zdobyte (${summary.unlocked})`,
            },
            {
              value: "locked",
              label: `Zablokowane (${summary.locked})`,
            },
          ] as const).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={status === item.value}
              className={
                `score-badge-filter-button ${
                  status === item.value
                    ? "score-badge-filter-button--active"
                    : ""
                }`
              }
              onClick={() => setStatus(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="score-badge-selects">
          <label>
            <span>Kategoria</span>

            <select
              value={category}
              onChange={(event) =>
                setCategory(
                  event.target.value as CategoryFilter
                )
              }
            >
              <option value="all">
                Wszystkie kategorie
              </option>

              {BADGE_CATEGORIES.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Sortowanie w kategorii</span>

            <select
              value={sortMode}
              onChange={(event) =>
                setSortMode(
                  event.target.value as SortMode
                )
              }
            >
              <option value="default">
                Domyślne
              </option>

              <option value="progress_desc">
                Największy postęp
              </option>

              <option value="progress_asc">
                Najmniejszy postęp
              </option>

              <option value="tier_desc">
                Najwyższy poziom
              </option>

              <option value="unlocked_first">
                Zdobyte najpierw
              </option>
            </select>
          </label>
        </div>
      </div>

      <div
        className="score-badge-results"
        aria-live="polite"
      >
        Wyświetlono {visibleCount} z {summary.total} odznak
      </div>

      {groups.length === 0 ? (
        <div className="score-badge-empty">
          <Medal size={36} />

          <h3>Brak pasujących odznak</h3>

          <p>
            Zmień filtry, aby wyświetlić
            pozostałe odznaki.
          </p>

          <button
            type="button"
            className="score-badge-filter-button"
            onClick={resetFilters}
          >
            Wyczyść filtry
          </button>
        </div>
      ) : (
        <div className="score-badge-groups">
          {groups.map((group) => (
            <section
              className="score-badge-group"
              key={group.definition.id}
            >
              <div className="score-badge-group-heading">
                <div>
                  <h3
                    style={{
                      color: group.definition.color,
                    }}
                  >
                    {group.definition.name}
                  </h3>

                  <p>
                    {group.definition.description}
                  </p>
                </div>

                <span>
                  {group.unlocked} / {group.total}
                </span>
              </div>

              <div className="score-badge-grid">
                {group.badges.map((progress) => (
                  <BadgeCard
                    key={progress.badge.id}
                    progress={progress}
                    onSelect={selectBadge}
                    highlighted={
                      nextBadge?.badge.id ===
                      progress.badge.id
                    }
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selectedBadge && (
        <BadgeDetails
          key={selectedBadge.badge.id}
          progress={selectedBadge}
          onClose={() => setSelectedBadgeId(null)}
        />
      )}
    </section>
  );
}
