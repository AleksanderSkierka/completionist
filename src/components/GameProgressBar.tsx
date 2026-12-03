import { memo, useMemo } from "react";
import type { Game } from "../types";

import {
  getDlcProgress,
} from "../utils/dlcProgressUtils";

import "../styles/game-progress.css";

interface GameProgressBarProps {
  games: readonly Game[];
  showLegend?: boolean;
  large?: boolean;
}

const formatter = new Intl.NumberFormat("pl-PL", {
  maximumFractionDigits: 1,
});

function GameProgressBar({
  games,
  showLegend = false,
  large = false,
}: GameProgressBarProps) {
  const groups = useMemo(() => getDlcProgress(games), [games]);

  const total = groups.reduce(
    (sum, group) => sum + group.total,
    0
  );

  const completed = groups.reduce(
    (sum, group) => sum + group.completed,
    0
  );

  const hasDlc = groups.some(
    (group) => group.key !== ""
  );

  const describe = (
    group: (typeof groups)[number]
  ) =>
    `${group.name}: ${group.completed}/${group.total} (${formatter.format(group.percentage)}%), pozostało: ${group.remaining}`;

  return (
    <div
      className={`dlc-progress${
        large ? " dlc-progress-large" : ""
      }`}
    >
      <div
        className="dlc-progress-track"
        role="img"
        aria-label={
          total
            ? `Postęp: ${completed}/${total}. ${groups
                .map(describe)
                .join("; ")}`
            : "Brak osiągnięć"
        }
      >
        {groups.map((group) => (
          <div
            key={group.key}
            className="dlc-progress-segment"
            style={{
              flexBasis: `${
                (group.total / total) * 100
              }%`,
              backgroundColor: `${group.color}30`,
            }}
            title={describe(group)}
          >
            <div
              className="dlc-progress-fill"
              style={{
                width: `${group.percentage}%`,
                backgroundColor: group.color,
              }}
            />
          </div>
        ))}
      </div>

      {showLegend && hasDlc && (
        <div className="dlc-progress-legend">
          {groups.map((group) => (
            <div
              className="dlc-progress-legend-item"
              key={group.key}
              title={describe(group)}
            >
              <i
                style={{
                  backgroundColor: group.color,
                }}
                aria-hidden="true"
              />

              <span className="dlc-progress-name">
                {group.name}
              </span>

              <span className="dlc-progress-count">
                {group.completed}/{group.total}
                {" · "}
                {formatter.format(group.percentage)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export default memo(GameProgressBar);
