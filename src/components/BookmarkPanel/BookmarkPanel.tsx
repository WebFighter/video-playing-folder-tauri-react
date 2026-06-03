import { Clock, Trash2 } from "lucide-react";
import type { Bookmark } from "../../types";
import styles from "./BookmarkPanel.module.css";

interface Props {
  bookmarks: Bookmark[];
  onJump: (time: number) => void;
  onRemove: (id: string) => void;
}

export default function BookmarkPanel({ bookmarks, onJump, onRemove }: Props) {
  if (bookmarks.length === 0) {
    return (
      <div className={styles.empty}>
        <p>暂无书签</p>
        <p className={styles.hint}>按 B 键在当前位置添加书签</p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {bookmarks.map((bm) => (
        <div key={bm.id} className={styles.item}>
          <div className={styles.itemHeader}>
            <button
              className={styles.timeBtn}
              onClick={() => onJump(bm.time)}
            >
              <Clock size={12} />
              {formatTime(bm.time)}
            </button>
            <button
              className={styles.removeBtn}
              onClick={() => onRemove(bm.id)}
            >
              <Trash2 size={12} />
            </button>
          </div>
          {bm.note && <p className={styles.note}>{bm.note}</p>}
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
