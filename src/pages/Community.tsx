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
import { useMessenger } from "../hooks/useMessenger";

import "../styles/community.css";

const Friends = lazy(() => import("./Friends"));

const Messenger = lazy(
  () => import("../components/community/messages/Messenger")
);

const ActivityFeed = lazy(
  () => import("../components/community/activity/ActivityFeed")
);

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

type PlaceholderSection = "forum";

const placeholders = {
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
  const { unreadCount } = useMessenger();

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

              {tab.path === "messages" &&
                unreadCount > 0 && (
                  <span className="community-tab-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}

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
              element={<ActivityFeed />}
            />

            <Route
              path="friends"
              element={<Friends />}
            />

            <Route
              path="messages"
              element={<Messenger />}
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