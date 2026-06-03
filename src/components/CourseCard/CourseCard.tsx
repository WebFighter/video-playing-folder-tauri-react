import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, MoreVertical, RefreshCw, Trash2 } from "lucide-react";
import type { CourseSummary } from "../../types";
import styles from "./CourseCard.module.css";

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

  return (
    <div className={styles.card}>
      <div
        className={styles.cover}
        style={{ background: GRADIENTS[gradientIndex] }}
        onClick={() => navigate(`/play/${course.id}`)}
      >
        <span className={styles.coverIcon}>📁</span>
      </div>
      <div className={styles.body}>
        <div className={styles.header}>
          <h3
            className={styles.name}
            onClick={() => navigate(`/play/${course.id}`)}
          >
            {course.name}
          </h3>
          <div className={styles.menuWrapper} ref={menuRef}>
            <button
              className={styles.menuBtn}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div className={styles.menu}>
                <button
                  onClick={() => {
                    onRescan(course.id);
                    setMenuOpen(false);
                  }}
                >
                  <RefreshCw size={14} /> 重新扫描
                </button>
                <button
                  onClick={() => {
                    onRemove(course.id);
                    setMenuOpen(false);
                  }}
                  className={styles.menuDanger}
                >
                  <Trash2 size={14} /> 删除课程
                </button>
              </div>
            )}
          </div>
        </div>
        <p className={styles.meta}>
          {course.video_count} 个视频
          {course.last_played_at &&
            ` · 上次: ${formatTimeAgo(course.last_played_at)}`}
        </p>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className={styles.progressText}>
          <span>
            {course.completed_count}/{course.video_count} 已完成
          </span>
          {progress > 0 && progress < 100 && (
            <button
              className={styles.continueBtn}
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
