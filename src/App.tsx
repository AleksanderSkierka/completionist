import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import {
  GameProvider,
} from "./context/GameProvider";

import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import Library from "./pages/Library";
import GameDetails from "./pages/GameDetails";
import Achievements from "./pages/Achievements";
import Login from "./pages/Login";
import Placeholder from "./pages/Placeholder";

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
      <div className="loading-screen">
        <div className="spinner" />

        <p>Ładowanie Completionist...</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <GameProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="library"
            element={<Library />}
          />

          <Route
            path="library/:gameId"
            element={<GameDetails />}
          />

          <Route
            path="achievements"
            element={<Achievements />}
          />

          <Route
            path="roadmaps"
            element={
              <Placeholder
                title="Roadmapy"
                description="Zaplanuj swoją drogę do 100%."
              />
            }
          />

          <Route
            path="statistics"
            element={
              <Placeholder
                title="Statystyki"
                description="Analizuj swoje postępy w grach."
              />
            }
          />

          <Route
            path="settings"
            element={
              <Placeholder
                title="Ustawienia"
                description="Dostosuj aplikację do swoich potrzeb."
              />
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
    </GameProvider>
  );
}