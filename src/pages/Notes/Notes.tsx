import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Clock } from "lucide-react";
import type { BookmarkWithVideo } from "../../types";
import { getAllBookmarks } from "../../services/tauri";

export default function Notes() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState<BookmarkWithVideo[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllBookmarks()
      .then(setBookmarks)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const courses = Array.from(
    new Map(bookmarks.map((b) => [b.course_id, b.course_name])).entries()
  );

  const filtered =
    filter === "all"
      ? bookmarks
      : bookmarks.filter((b) => b.course_id === filter);

  const handleJump = (courseId: string, videoPath: string, time: number) => {
    navigate(`/play/${courseId}`, { state: { videoPath, time } });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--color-overlay0)] text-sm">
        加载中...
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex gap-1.5 px-4 py-3 border-b border-[var(--glass-border-nav)] flex-wrap shrink-0">
        <button
          className={`px-3.5 py-1 rounded-2xl text-xs transition-[background,color] duration-[var(--transition-fast)] ${
            filter === "all"
              ? "bg-[var(--glass-btn-bg)] text-[var(--color-accent)] border border-[var(--glass-border)]"
              : "bg-[var(--glass-bg)] text-[var(--color-text)] border border-transparent hover:border-[var(--glass-border)]"
          }`}
          onClick={() => setFilter("all")}
        >
          全部课程
        </button>
        {courses.map(([id, name]) => (
          <button
            key={id}
            className={`px-3.5 py-1 rounded-2xl text-xs transition-[background,color] duration-[var(--transition-fast)] ${
              filter === id
                ? "bg-[var(--glass-btn-bg)] text-[var(--color-accent)] border border-[var(--glass-border)]"
                : "bg-[var(--glass-bg)] text-[var(--color-text)] border border-transparent hover:border-[var(--glass-border)]"
            }`}
            onClick={() => setFilter(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[var(--color-overlay0)] text-sm">
            暂无书签笔记
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.bookmark.id}
              className="bg-[var(--glass-bg)] rounded-[12px] p-3 border-l-[3px] border-l-[var(--color-accent)] border border-[var(--glass-border)]"
              style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
            >
              <div className="flex items-center gap-1.5 flex-wrap mb-1.5 text-[11px]">
                <span className="text-[var(--color-accent)] font-semibold">
                  {item.course_name}
                </span>
                <span className="text-[var(--color-overlay0)]">›</span>
                <span className="text-[var(--color-text)]">
                  {item.video_path.split(/[/\\]/).pop()}
                </span>
                <span className="text-[var(--color-overlay0)]">@</span>
                <span className="flex items-center gap-[3px] text-[var(--color-yellow)]">
                  <Clock size={11} /> {formatTime(item.bookmark.time)}
                </span>
                <span className="text-[var(--color-overlay0)] ml-auto text-[10px]">
                  {formatTimeAgo(item.bookmark.created_at)}
                </span>
              </div>
              {item.bookmark.note && (
                <p className="text-[13px] text-[var(--color-subtext0)] leading-relaxed mb-1.5">
                  {item.bookmark.note}
                </p>
              )}
              <button
                className="flex items-center gap-1 text-[11px] text-[var(--color-accent)] py-0.5 hover:underline"
                onClick={() =>
                  handleJump(item.course_id, item.video_path, item.bookmark.time)
                }
              >
                <Play size={12} /> 跳转播放
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}:${(m % 60).toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  return `${days}天前`;
}
