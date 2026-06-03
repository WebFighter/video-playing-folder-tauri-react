import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, MoreVertical, RefreshCw, Trash2 } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { CourseSummary } from "../../types";

gsap.registerPlugin(useGSAP);

const GRADIENTS = [
  "linear-gradient(135deg, #89b4fa, #cba6f7)",
  "linear-gradient(135deg, #a6e3a1, #94e2d5)",
  "linear-gradient(135deg, #f9e2af, #fab387)",
  "linear-gradient(135deg, #f38ba8, #f5c2e7)",
  "linear-gradient(135deg, #89dceb, #74c7ec)",
  "linear-gradient(135deg, #cba6f7, #f5c2e7)",
];

interface Props {
  course: CourseSummary;
  onRemove: (id: string) => void;
  onRescan: (id: string) => void;
}

export default function CourseCard({ course, onRemove, onRescan }: Props) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const gradientIndex =
    course.name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) %
    GRADIENTS.length;

  const progress =
    course.video_count > 0
      ? Math.round((course.completed_count / course.video_count) * 100)
      : 0;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // GSAP hover animation
  useGSAP(() => {
    const card = cardRef.current;
    if (!card) return;

    const handleEnter = () => {
      gsap.to(card, {
        scale: 1.03,
        boxShadow: "0 8px 32px rgba(137, 180, 250, 0.15)",
        borderColor: "rgba(137, 180, 250, 0.3)",
        duration: 0.2,
        ease: "power2.out",
      });
    };
    const handleLeave = () => {
      gsap.to(card, {
        scale: 1,
        boxShadow: "none",
        borderColor: "var(--glass-border)",
        duration: 0.2,
        ease: "power2.out",
      });
    };

    card.addEventListener("mouseenter", handleEnter);
    card.addEventListener("mouseleave", handleLeave);

    return () => {
      card.removeEventListener("mouseenter", handleEnter);
      card.removeEventListener("mouseleave", handleLeave);
    };
  }, { scope: cardRef });

  return (
    <div
      ref={cardRef}
      className="w-60 bg-[var(--glass-bg)] rounded-[16px] overflow-hidden border border-[var(--glass-border)]"
      style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
    >
      <div
        className="h-[130px] flex items-center justify-center cursor-pointer"
        style={{ background: GRADIENTS[gradientIndex] }}
        onClick={() => navigate(`/play/${course.id}`)}
      >
        <span className="text-4xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
          📁
        </span>
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3
            className="text-sm font-semibold text-[var(--color-text)] cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap flex-1 hover:text-[var(--color-accent)]"
            onClick={() => navigate(`/play/${course.id}`)}
          >
            {course.name}
          </h3>
          <div className="relative" ref={menuRef}>
            <button
              className="text-[var(--color-overlay0)] p-0.5 rounded-[var(--radius-sm)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)]"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div className="absolute top-full right-0 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-[12px] min-w-[140px] z-100 overflow-hidden" style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}>
                <button
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--color-text)] hover:bg-[var(--glass-highlight)]"
                  onClick={() => {
                    onRescan(course.id);
                    setMenuOpen(false);
                  }}
                >
                  <RefreshCw size={14} /> 重新扫描
                </button>
                <button
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--color-red)] hover:bg-[rgba(243,139,168,0.15)]"
                  onClick={() => {
                    onRemove(course.id);
                    setMenuOpen(false);
                  }}
                >
                  <Trash2 size={14} /> 删除课程
                </button>
              </div>
            )}
          </div>
        </div>
        <p className="text-[11px] text-[var(--color-subtext0)] mt-1">
          {course.video_count} 个视频
          {course.last_played_at &&
            ` · 上次: ${formatTimeAgo(course.last_played_at)}`}
        </p>
        <div className="mt-2 h-[3px] bg-[var(--glass-progress-bg)] rounded-sm overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-green)] rounded-sm transition-[width] duration-[var(--transition-normal)] shadow-[0_0_8px_rgba(137,180,250,0.3)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-1.5 text-[11px] text-[var(--color-subtext0)]">
          <span>
            {course.completed_count}/{course.video_count} 已完成
          </span>
          {progress > 0 && progress < 100 && (
            <button
              className="flex items-center gap-1 text-[var(--color-yellow)] text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] hover:bg-[rgba(249,226,175,0.15)]"
              onClick={() => navigate(`/play/${course.id}`)}
            >
              <Play size={12} /> 继续观看
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  return `${Math.floor(days / 30)}个月前`;
}
