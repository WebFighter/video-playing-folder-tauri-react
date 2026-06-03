import { useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Play, Library, Sun, Moon } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useTheme } from "../../hooks/useTheme";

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
    <div
      className="flex flex-col h-screen overflow-hidden bg-[var(--color-base)]"
      data-theme={theme}
    >
      <header className="flex items-center px-4 h-12 bg-[var(--color-crust)] border-b border-[var(--color-surface0)] shrink-0 gap-4">
        <div
          className="flex items-center gap-2 cursor-pointer shrink-0"
          onClick={() => navigate("/")}
        >
          <span className="text-xl">🎬</span>
          <span className="text-base font-bold text-[var(--color-accent)]">
            周周出品
          </span>
        </div>
        <nav className="flex gap-1 flex-1">
          {navItems.map((item) => {
            const isActive =
              (item.path === "/" && location.pathname === "/") ||
              (item.path !== "/" && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.label}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-md)] text-[13px] transition-[color,background] duration-[var(--transition-fast)] ${
                  isActive
                    ? "text-[var(--color-accent)] bg-[var(--color-surface0)]"
                    : "text-[var(--color-overlay1)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
                }`}
                onClick={() => navigate(item.path)}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <button
          className="flex items-center justify-center w-9 h-9 rounded-[var(--radius-md)] text-[var(--color-overlay1)] transition-[color,background] duration-[var(--transition-fast)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
          onClick={toggleTheme}
          title={`切换到${theme === "dark" ? "浅色" : "深色"}模式`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main className="flex-1 overflow-hidden" ref={mainRef}>
        <Outlet />
      </main>
    </div>
  );
}
