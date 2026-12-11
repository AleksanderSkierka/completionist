import { lazy, Suspense } from "react";

import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import {
  GameProvider,
} from "./context/GameProvider";

import {
  ScoreProvider,
} from "./context/ScoreProvider";

import {
  SettingsProvider,
} from "./context/SettingsProvider";

import { ProfileProvider } from "./context/ProfileProvider";
import { FriendsProvider } from "./context/FriendsProvider";
import { MessengerProvider } from "./context/MessengerProvider";

import Layout from "./components/Layout";
import StartPage from "./components/StartPage";
import AppearanceController from "./components/AppearanceController";

import ScoreNotification from
  "./components/score/ScoreNotification";

import SocialSyncController from
  "./components/social/SocialSyncController";

import SocialLibrarySyncController from
  "./components/social/SocialLibrarySyncController";

import ActivityFeedSyncController from
  "./components/community/activity/ActivityFeedSyncController";

/* LAZY LOADING STRON */

const Dashboard = lazy(
  () => import("./pages/Dashboard")
);

const Profile = lazy(
  () => import("./pages/Profile")
);

const Community = lazy(
  () => import("./pages/Community")
);

const Leaderboard = lazy(
  () => import("./pages/Leaderboard")
);

const FriendProfile = lazy(
  () => import("./pages/FriendProfile")
);

const Library = lazy(
  () => import("./pages/Library")
);

const GameTracker = lazy(
  () => import("./pages/GameTracker")
);

const GameDetails = lazy(
  () => import("./pages/GameDetails")
);

const Achievements = lazy(
  () => import("./pages/Achievements")
);

const Roadmaps = lazy(
  () => import("./pages/Roadmaps")
);

const Statistics = lazy(
  () => import("./pages/Statistics")
);

const Login = lazy(
  () => import("./pages/Login")
);

const Settings = lazy(
  () => import("./pages/Settings")
);

/* EKRAN ŁADOWANIA */

function PageLoading({
  message = "Ładowanie strony...",
}: {
  message?: string;
}) {
  return (
    <div
      className="loading-screen"
      role="status"
      aria-live="polite"
    >
      <div className="spinner" />

      <p>{message}</p>
    </div>
  );
}

/* APLIKACJA */

export default function App() {
  const {
    user,
    loading,
    demoMode,
  } = useAuth();

  if (demoMode) {
    return (
      <div className="loading-screen">
        <h2>
          Firebase nie jest skonfigurowany
        </h2>

        <p>
          Uzupełnij plik .env.local
          i uruchom ponownie aplikację.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <PageLoading
        message="Ładowanie Completionist..."
      />
    );
  }

  if (!user) {
    return (
      <Suspense
        fallback={
          <PageLoading
            message="Ładowanie logowania..."
          />
        }
      >
        <Login />
      </Suspense>
    );
  }

  return (
    <SettingsProvider>
      <AppearanceController />

      <ProfileProvider>
        <FriendsProvider>
          <MessengerProvider>
          <GameProvider>
            <ScoreProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route
                    index
                    element={<StartPage />}
                  />

                  <Route
                    path="dashboard"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Dashboard />
                      </Suspense>
                    }
                  />

                  <Route
                    path="profile"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Profile />
                      </Suspense>
                    }
                  />

                  <Route
                    path="community/*"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Community />
                      </Suspense>
                    }
                  />

                  <Route
                    path="friends"
                    element={
                      <Navigate
                        to="/community/friends"
                        replace
                      />
                    }
                  />

                  <Route
                    path="leaderboard"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Leaderboard />
                      </Suspense>
                    }
                  />

                  <Route
                    path="friends/:userId"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <FriendProfile />
                      </Suspense>
                    }
                  />

                  <Route
                    path="library"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Library />
                      </Suspense>
                    }
                  />

                  <Route
                    path="library/:gameId"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <GameDetails />
                      </Suspense>
                    }
                  />

                  <Route
                    path="tracker"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <GameTracker />
                      </Suspense>
                    }
                  />

                  <Route
                    path="achievements"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Achievements />
                      </Suspense>
                    }
                  />

                  <Route
                    path="roadmaps"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Roadmaps />
                      </Suspense>
                    }
                  />

                  <Route
                    path="statistics"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Statistics />
                      </Suspense>
                    }
                  />

                  <Route
                    path="settings"
                    element={
                      <Suspense fallback={<PageLoading />}>
                        <Settings />
                      </Suspense>
                    }
                  />

                  <Route
                    path="*"
                    element={
                      <Navigate
                        to="/"
                        replace
                      />
                    }
                  />
                </Route>
              </Routes>

              <SocialSyncController />
              <SocialLibrarySyncController />
              <ActivityFeedSyncController />
              <ScoreNotification />
            </ScoreProvider>
          </GameProvider>
        </MessengerProvider>
        </FriendsProvider>
      </ProfileProvider>
    </SettingsProvider>
  );
}