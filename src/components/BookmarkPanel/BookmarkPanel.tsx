import { Clock, Trash2 } from "lucide-react";
import type { Bookmark } from "../../types";

interface Props {
  bookmarks: Bookmark[];
  onJump: (time: number) => void;
  onRemove: (id: string) => void;
}

export default function BookmarkPanel({ bookmarks, onJump, onRemove }: Props) {
  if (bookmarks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-[var(--color-overlay0)] text-xs gap-1">
        <p>暂无书签</p>
        <p className="text-[11px] text-[var(--color-overlay0)] opacity-70">
          按 B 键在当前位置添加书签
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 p-2">
      {bookmarks.map((bm) => (
        <div
          key={bm.id}
          className="group bg-[var(--glass-bg)] rounded-[10px] p-2 border-l-[3px] border-l-[var(--color-accent)] border border-[var(--glass-border)]"
          style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
        >
          <div className="flex items-center justify-between">
            <button
              className="flex items-center gap-1 text-[11px] text-[var(--color-accent)] hover:underline"
              onClick={() => onJump(bm.time)}
            >
              <Clock size={12} />
              {formatTime(bm.time)}
            </button>
            <button
              className="text-[var(--color-overlay0)] p-0.5 opacity-0 group-hover:opacity-100 transition-[opacity] duration-[var(--transition-fast)] hover:text-[var(--color-red)]"
              onClick={() => onRemove(bm.id)}
            >
              <Trash2 size={12} />
            </button>
          </div>
          {bm.note && (
            <p className="text-xs text-[var(--color-subtext0)] mt-1 leading-snug">
              {bm.note}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
