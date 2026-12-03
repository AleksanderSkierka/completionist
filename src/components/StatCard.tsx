import { memo } from "react";

import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description: string;
  color?: string;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  color = "#66c0f4",
}: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span>{title}</span>

        <div
          className="stat-icon"
          style={{ color }}
        >
          <Icon size={22} />
        </div>
      </div>

      <strong className="stat-value">{value}</strong>

      <span className="stat-description">
        {description}
      </span>
    </div>
  );
}

export default memo(StatCard);
