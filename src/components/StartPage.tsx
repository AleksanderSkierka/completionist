import { Navigate } from "react-router-dom";

import { useSettings } from "../hooks/useSettings";

export default function StartPage() {
  const { settings, loading } = useSettings();

  if (loading) {
    return (
      <div
        className="loading-screen"
        role="status"
        aria-live="polite"
      >
        <div className="spinner" />

        <p>Ładowanie preferencji...</p>
      </div>
    );
  }

  const paths = {
    dashboard: "/dashboard",
    library: "/library",
    tracker: "/tracker",
  } as const;

  return (
    <Navigate
      to={
        paths[settings.general.startPage]
        ?? "/dashboard"
      }
      replace
    />
  );
}