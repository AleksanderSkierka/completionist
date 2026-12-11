import { lazy, Suspense } from "react";

import {
  Activity,
  Users,
  MessagesSquare,
  MessageSquare,
} from "lucide-react";

import {
  NavLink,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { useFriends } from "../hooks/useFriends";

import "../styles/community.css";

const Friends = lazy(() => import("./Friends"));

const communityTabs = [
  {
    label: "Aktywność",
    path: "activity",
    icon: Activity,
  },
  {
    label: "Znajomi",
    path: "friends",
    icon: Users,
  },
  {
    label: "Wiadomości",
    path: "messages",
    icon: MessagesSquare,
  },
  {
    label: "Forum",
    path: "forum",
    icon: MessageSquare,
  },
];

type PlaceholderSection =
  | "activity"
  | "messages"
  | "forum";

const placeholders = {
  activity: {
    icon: Activity,
    title: "Tablica aktywności",
    description:
      "Tutaj pojawią się dzienne podsumowania " +
      "osiągnięć graczy.",
  },
  messages: {
    icon: MessagesSquare,
    title: "Wiadomości",
    description:
      "Rozmawiaj ze znajomymi i dziel się " +
      "swoimi osiągnięciami.",
  },
  forum: {
    icon: MessageSquare,
    title: "Forum społecznościowe",
    description:
      "Dyskutuj o grach, publikuj poradniki " +
      "i pomagaj innym graczom.",
  },
};

function CommunityPlaceholder({
  section,
}: {
  section: PlaceholderSection;
}) {
  const data = placeholders[section];
  const Icon = data.icon;

  return (
    <section className="community-placeholder">
      <div className="community-placeholder-icon">
        <Icon size={34} />
      </div>

      <h2>{data.title}</h2>

      <p>{data.description}</p>

      <span className="community-development-label">
        W przygotowaniu
      </span>
    </section>
  );
}

export default function Community() {
  const { summary } = useFriends();

  return (
    <div className="page community-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            COMMUNITY
          </span>

          <h1>Społeczność</h1>

          <p>
            Dziel się osiągnięciami, poznawaj graczy
            i rozwijaj swoją społeczność.
          </p>
        </div>
      </div>

      <nav
        className="community-navigation"
        aria-label="Nawigacja społeczności"
      >
        {communityTabs.map(tab => {
          const Icon = tab.icon;

          return (
            <NavLink
              key={tab.path}
              to={`/community/${tab.path}`}
              className={({ isActive }) =>
                `community-tab ${
                  isActive ? "community-tab-active" : ""
                }`
              }
            >
              <Icon size={19} />

              <span>{tab.label}</span>

              {tab.path === "friends" &&
                summary.incomingCount > 0 && (
                  <span className="community-tab-count">
                    {summary.incomingCount > 99
                      ? "99+"
                      : summary.incomingCount}
                  </span>
                )}
            </NavLink>
          );
        })}
      </nav>

      <div className="community-content">
        <Suspense
          fallback={
            <div className="loading-screen">
              <div className="spinner" />
              <p>Ładowanie społeczności...</p>
            </div>
          }
        >
          <Routes>
            <Route
              index
              element={
                <Navigate to="activity" replace />
              }
            />

            <Route
              path="activity"
              element={
                <CommunityPlaceholder
                  section="activity"
                />
              }
            />

            <Route
              path="friends"
              element={<Friends />}
            />

            <Route
              path="messages"
              element={
                <CommunityPlaceholder
                  section="messages"
                />
              }
            />

            <Route
              path="forum"
              element={
                <CommunityPlaceholder
                  section="forum"
                />
              }
            />

            <Route
              path="*"
              element={
                <Navigate
                  to="/community/activity"
                  replace
                />
              }
            />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}