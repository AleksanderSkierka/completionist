
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

import {
  Trophy,
  LayoutDashboard,
  Columns3,
  Library,
  ListChecks,
  ChartNoAxesColumn,
  Settings,
  LogOut,
  Menu,
  X,
  UserCircle,
  Users,
  Medal,
  MessageCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import SidebarScore from "./score/SidebarScore";
import NotificationBell from "./community/notifications/NotificationBell";

const navigation = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Mój profil",
    path: "/profile",
    icon: UserCircle,
  },
  {
    label: "Społeczność",
    path: "/community",
    icon: Users,
  },
  {
    label: "Ranking",
    path: "/leaderboard",
    icon: Medal,
  },
  {
    label: "Biblioteka",
    path: "/library",
    icon: Library,
  },
  {
    label: "Game Tracker",
    path: "/tracker",
    icon: Columns3,
  },
  {
    label: "Osiągnięcia",
    path: "/achievements",
    icon: Trophy,
  },
  {
    label: "Roadmapy",
    path: "/roadmaps",
    icon: ListChecks,
  },
  {
    label: "Statystyki",
    path: "/statistics",
    icon: ChartNoAxesColumn,
  },
  {
    label: "Ustawienia",
    path: "/settings",
    icon: Settings,
  },
];

import { useProfile } from "../hooks/useProfile";
import { useFriends } from "../hooks/useFriends";
import { useMessenger } from "../hooks/useMessenger";

export default function Layout() {
  const { user, demoMode, logout } = useAuth();
  const { profile, images } = useProfile();
  const { summary } = useFriends();
  const { unreadCount } = useMessenger();

  const [menuOpen, setMenuOpen] =
    useState(false);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      alert("Nie udało się wylogować.");
    }
  }

  return (
    <div className="app-layout">
      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={
          `sidebar sidebar-with-score ${
            menuOpen ? "sidebar-open" : ""
          }`
        }
      >
        <div className="brand">
          <div className="brand-icon">
            <Trophy size={25} />
          </div>

          <div>
            <span className="brand-name">
              COMPLETIONIST
            </span>

            <span className="brand-subtitle">
              YOUR ROAD TO 100%
            </span>
          </div>

          <button
            className="icon-button mobile-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Zamknij menu"
          >
            <X size={20} />
          </button>
        </div>

        <SidebarScore />

        <div className="navigation-label">
          MENU GŁÓWNE
        </div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "nav-active" : ""}`
                }
              >
                <Icon size={19} />

                <span>{item.label}</span>

                {item.path === "/community" &&
                  unreadCount > 0 && (
                    <span
                      className="nav-message-count"
                      title={`${unreadCount} nieprzeczytanych wiadomości`}
                      aria-label={`${unreadCount} nieprzeczytanych wiadomości`}
                    >
                      <MessageCircle size={13} />
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}

                {item.path === "/community" &&
                  summary.incomingCount > 0 && (
                    <span
                      className="nav-friends-count"
                      aria-label={`${summary.incomingCount} oczekujących zaproszeń`}
                    >
                      {summary.incomingCount > 99
                        ? "99+"
                        : summary.incomingCount}
                    </span>
                  )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="version-label">
            COMPLETIONIST v{__APP_VERSION__}
          </div>

          <div className="user-panel">
            <NavLink
              to="/profile"
              className="sidebar-profile-link"
              onClick={() => setMenuOpen(false)}
              title="Przejdź do mojego profilu"
            >
              <div className="sidebar-profile-avatar">
                {images?.avatar ? (
                  <img
                    src={images.avatar}
                    alt="Awatar użytkownika"
                  />
                ) : (
                  <UserCircle size={32} />
                )}
              </div>

              <div className="user-info">
                <strong>
                  {demoMode
                    ? "Tryb demonstracyjny"
                    : profile?.displayName ||
                      user?.displayName ||
                      "Gracz"}
                </strong>

                <span>
                  {demoMode
                    ? "Dane lokalne"
                    : profile?.friendCode
                      ? `ID: ${profile.friendCode}`
                      : "ID: —"}
                </span>
              </div>
            </NavLink>

            {!demoMode && (
              <button
                className="icon-button"
                onClick={handleLogout}
                title="Wyloguj"
                aria-label="Wyloguj"
              >
                <LogOut size={18} />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="main-layout">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMenuOpen(true)}
            aria-label="Otwórz menu"
            aria-expanded={menuOpen}
          >
            <Menu size={24} />
          </button>

          <span className="topbar-title">
            Twoje centrum osiągnięć
          </span>

          <div className="topbar-actions">
            <NotificationBell />

            <div className="connection-status">
              <span className="status-dot" />

              {demoMode
                ? "Tryb lokalny"
                : "Zalogowano"}
            </div>
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
