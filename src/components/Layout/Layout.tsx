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

const ORBS = [
  { color: "var(--color-lavender)", opacity: 0.2, size: 280, x: -40, y: -60, duration: 20 },
  { color: "var(--color-mauve)", opacity: 0.18, size: 300, x: -20, y: -40, duration: 25 },
  { color: "var(--color-green)", opacity: 0.12, size: 180, x: 80, y: 120, duration: 18 },
  { color: "var(--color-yellow)", opacity: 0.1, size: 140, x: 100, y: -80, duration: 22 },
  { color: "var(--color-red)", opacity: 0.08, size: 200, x: -30, y: 50, duration: 23 },
];

function BackgroundOrbs() {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const orbs = containerRef.current?.querySelectorAll("[data-orb]");
    if (!orbs) return;

    orbs.forEach((orb, i) => {
      const config = ORBS[i];
      gsap.to(orb, {
        x: config.x,
        y: config.y,
        duration: config.duration,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
    });
  }, { scope: containerRef });

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden -z-0"
      aria-hidden="true"
    >
      {ORBS.map((orb, i) => (
        <div
          key={i}
          data-orb
          className="absolute rounded-full"
          style={{
            width: orb.size,
            height: orb.size,
            background: `radial-gradient(circle, ${orb.color}, transparent 70%)`,
            filter: "blur(40px)",
            opacity: orb.opacity,
            left: ["5%", "60%", "70%", "15%", "45%"][i],
            top: ["10%", "55%", "25%", "70%", "40%"][i],
          }}
        />
      ))}
    </div>
  );
}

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
      className="relative flex flex-col h-screen overflow-hidden bg-[var(--color-base)]"
      data-theme={theme}
    >
      <BackgroundOrbs />
      <header className="relative z-10 flex items-center px-4 h-12 bg-[var(--glass-bg-deep)] border-b border-[var(--glass-border-nav)] shrink-0 gap-4" style={{ backdropFilter: "var(--glass-blur-deep)", WebkitBackdropFilter: "var(--glass-blur-deep)" }}>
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
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] text-[13px] transition-[color,background,box-shadow] duration-[var(--transition-fast)] ${
                  isActive
                    ? "text-[var(--color-accent)] bg-[var(--glass-btn-bg)] border border-[var(--glass-border)]"
                    : "text-[var(--color-overlay1)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)] border border-transparent"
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
          className="flex items-center justify-center w-9 h-9 rounded-[10px] text-[var(--color-overlay1)] transition-[color,background] duration-[var(--transition-fast)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)] border border-transparent hover:border-[var(--glass-border)]"
          onClick={toggleTheme}
          title={`切换到${theme === "dark" ? "浅色" : "深色"}模式`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main className="relative z-1 flex-1 overflow-hidden" ref={mainRef}>
        <Outlet />
      </main>
    </div>
  );
}
