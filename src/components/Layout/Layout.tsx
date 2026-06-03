import { useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Play, Library, Sun, Moon } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useTheme } from "../../hooks/useTheme";
import styles from "./Layout.module.css";

gsap.registerPlugin(useGSAP);

const NAV_ITEMS = [
  { path: "/", label: "课程库", icon: Library },
  { path: "/notes", label: "书签笔记", icon: BookOpen },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const mainRef = useRef<HTMLElement>(null);

  const isPlaying = location.pathname.startsWith("/play");

  const navItems = isPlaying
    ? [...NAV_ITEMS, { path: location.pathname, label: "正在播放", icon: Play }]
    : NAV_ITEMS;

  useGSAP(
    () => {
      if (mainRef.current) {
        gsap.fromTo(
          mainRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }
        );
      }
    },
    { scope: mainRef, dependencies: [location.pathname] }
  );

  return (
    <div className={styles.layout} data-theme={theme}>
      <header className={styles.header}>
        <div className={styles.logo} onClick={() => navigate("/")}>
          <span className={styles.logoIcon}>🎬</span>
          <span className={styles.logoText}>VideoHub</span>
        </div>
        <nav className={styles.nav}>
          {navItems.map((item) => {
            const isActive =
              (item.path === "/" && location.pathname === "/") ||
              (item.path !== "/" && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.label}
                className={`${styles.navItem} ${isActive ? styles.navItemActive : ""}`}
                onClick={() => navigate(item.path)}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <button
          className={styles.themeToggle}
          onClick={toggleTheme}
          title={`切换到${theme === "dark" ? "浅色" : "深色"}模式`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main className={styles.main} ref={mainRef}>
        <Outlet />
      </main>
    </div>
  );
}
