import { useSettings } from "../../hooks/useSettings";

import type {
  TrackerTableColumn,
} from "../../types/settings";

const TRACKER_TABLE_COLUMNS: {
  id: TrackerTableColumn;
  label: string;
}[] = [
  { id: "platform", label: "Platforma" },
  { id: "status", label: "Status" },
  { id: "priority", label: "Priorytet" },
  { id: "progress", label: "Postęp osiągnięć" },
  { id: "xp", label: "XP" },
];

export default function TrackerColumnSettings() {
  const {
    settings,
    saving,
    loading,
    updateSettings,
  } = useSettings();

  return (
    <div className="tracker-column-settings">
      <label>
        <input type="checkbox" checked disabled />
        Nazwa gry
      </label>

      {TRACKER_TABLE_COLUMNS.map(column => (
        <label key={column.id}>
          <input
            type="checkbox"
            checked={settings.tracker.columns[column.id]}
            disabled={saving || loading}
            onChange={event => {
              void updateSettings("tracker", {
                columns: {
                  ...settings.tracker.columns,
                  [column.id]: event.target.checked,
                },
              }).catch(() => undefined);
            }}
          />

          {column.label}
        </label>
      ))}
    </div>
  );
}