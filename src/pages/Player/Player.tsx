import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  List,
  Bookmark as BookmarkIcon,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { VideoProgress, Bookmark, VideoTreeNode } from "../../types";
import {
  getCourse,
  getVideoTree,
  saveProgress,
  addBookmark,
  removeBookmark,
  getCourseBookmarks,
} from "../../services/tauri";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import VideoPlayer from "../../components/VideoPlayer/VideoPlayer";
import VideoTree from "../../components/VideoTree/VideoTree";
import BookmarkPanel from "../../components/BookmarkPanel/BookmarkPanel";

gsap.registerPlugin(useGSAP);

export default function Player() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const sidebarContentRef = useRef<HTMLDivElement>(null);

  const [folderPath, setFolderPath] = useState("");
  const [courseName, setCourseName] = useState("");
  const [tree, setTree] = useState<VideoTreeNode[]>([]);
  const [progressMap, setProgressMap] = useState<
    Record<string, VideoProgress>
  >({});
  const [currentVideo, setCurrentVideo] = useState<string | null>(null);
  const [courseBookmarks, setCourseBookmarks] = useState<
    { videoPath: string; bookmark: Bookmark }[]
  >([]);
  const [sideTab, setSideTab] = useState<"tree" | "bookmarks">("tree");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [bookmarkNote, setBookmarkNote] = useState("");

  const flatVideos = useCallback(
    (nodes: VideoTreeNode[]): string[] =>
      nodes.flatMap((n) =>
        n.is_dir ? flatVideos(n.children) : [n.path]
      ),
    []
  );

  useEffect(() => {
    if (!courseId) return;
    (async () => {
      try {
        const [course, treeData, bmData] = await Promise.all([
          getCourse(courseId),
          getVideoTree(courseId),
          getCourseBookmarks(courseId),
        ]);
        setFolderPath(course.folder_path);
        setCourseName(course.name);
        setTree(treeData);
        setCourseBookmarks(bmData.map((b) => ({ videoPath: b.video_path, bookmark: b.bookmark })));

        const videos = flatVideos(treeData);
        setProgressMap(course.videos);

        // Find last watched video from course data
        let lastWatched: string | null = null;
        let lastTime = 0;
        for (const [vp, p] of Object.entries(course.videos)) {
          if (
            p.status === "watching" &&
            p.last_played_at &&
            new Date(p.last_played_at).getTime() > lastTime
          ) {
            lastTime = new Date(p.last_played_at).getTime();
            lastWatched = vp;
          }
        }

        setProgressMap(course.videos);
        setCurrentVideo(
          lastWatched || (videos.length > 0 ? videos[0] : null)
        );
      } catch (e) {
        console.error("加载课程失败:", e);
      }
    })();
  }, [courseId, flatVideos]);

  const videos = flatVideos(tree);
  const currentIdx = videos.indexOf(currentVideo || "");

  useKeyboardShortcuts({
    onPrev: () => {
      if (currentIdx > 0) setCurrentVideo(videos[currentIdx - 1]);
    },
    onNext: () => {
      if (currentIdx < videos.length - 1)
        setCurrentVideo(videos[currentIdx + 1]);
    },
  });

  const handleProgress = useCallback(
    (position: number, duration: number) => {
      if (!courseId || !currentVideo) return;
      saveProgress(courseId, currentVideo, position, duration).catch(
        console.error
      );
    },
    [courseId, currentVideo]
  );

  const handleEnded = useCallback(() => {
    if (currentIdx < videos.length - 1) {
      setCurrentVideo(videos[currentIdx + 1]);
    }
  }, [currentIdx, videos]);

  const handleAddBookmark = useCallback(() => {
    setShowAddBookmark(true);
    setBookmarkNote("");
  }, []);

  const confirmAddBookmark = useCallback(async () => {
    if (!courseId || !currentVideo) return;
    try {
      const video = document.querySelector("video");
      const time = video?.currentTime ?? 0;
      const bm = await addBookmark(courseId, currentVideo, time, bookmarkNote);
      setCourseBookmarks((prev) => [{ videoPath: currentVideo, bookmark: bm }, ...prev]);
      setShowAddBookmark(false);
      setBookmarkNote("");
    } catch (e) {
      console.error("添加书签失败:", e);
    }
  }, [courseId, currentVideo, bookmarkNote]);

  const handleRemoveBookmark = useCallback(
    async (id: string) => {
      if (!courseId || !currentVideo) return;
      try {
        await removeBookmark(courseId, currentVideo, id);
        setCourseBookmarks((prev) => prev.filter((b) => b.bookmark.id !== id));
      } catch (e) {
        console.error("删除书签失败:", e);
      }
    },
    [courseId, currentVideo]
  );

  const handleJumpBookmark = useCallback((time: number) => {
    window.dispatchEvent(
      new CustomEvent("video-control", {
        detail: { action: "seekTo", time },
      })
    );
  }, []);

  // GSAP: Sidebar tab switch slide animation
  useGSAP(
    () => {
      if (sidebarContentRef.current) {
        gsap.fromTo(
          sidebarContentRef.current,
          { x: sideTab === "tree" ? 20 : -20, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.25, ease: "power2.out" }
        );
      }
    },
    { scope: sidebarContentRef, dependencies: [sideTab] }
  );

  // GSAP: Modal open animation
  useGSAP(
    () => {
      if (modalRef.current && showAddBookmark) {
        gsap.fromTo(
          modalRef.current,
          { scale: 0.9, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.25, ease: "back.out(1.5)" }
        );
      }
    },
    { scope: modalRef, dependencies: [showAddBookmark] }
  );

  const currentVideoPath = currentVideo
    ? `${folderPath}/${currentVideo}`.replace(/\\/g, "/")
    : "";
  const currentProgress = currentVideo ? progressMap[currentVideo] : null;
  // Completed videos restart from the beginning — resuming at the saved
  // end position would fire "ended" immediately and skip to the next video
  const initialPosition =
    currentProgress?.status === "completed"
      ? 0
      : (currentProgress?.last_position ?? 0);
  const currentBookmarks = courseBookmarks
    .filter((b) => b.videoPath === currentVideo)
    .map((b) => b.bookmark);

  return (
    <div ref={pageRef} className="flex flex-col h-full overflow-hidden">
      <div className="relative z-10 flex items-center gap-2 px-4 py-2 bg-[var(--glass-bg-deep)] border-b border-[var(--glass-border-nav)] text-xs shrink-0" style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}>
        <button
          className="text-[var(--color-accent)] text-xs hover:underline"
          onClick={() => navigate("/")}
        >
          课程库
        </button>
        <span className="text-[var(--color-overlay0)]">›</span>
        <span className="text-[var(--color-text)]">{courseName}</span>
        {currentVideo && (
          <>
            <span className="text-[var(--color-overlay0)]">›</span>
            <span className="text-[var(--color-yellow)]">
              {currentVideo.split(/[/\\]/).pop()}
            </span>
          </>
        )}
      </div>
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col bg-black min-w-0">
          {currentVideo ? (
            <VideoPlayer
              filePath={currentVideoPath}
              initialPosition={initialPosition}
              onProgress={handleProgress}
              onEnded={handleEnded}
              onPrev={() => {
                if (currentIdx > 0) setCurrentVideo(videos[currentIdx - 1]);
              }}
              onNext={() => {
                if (currentIdx < videos.length - 1)
                  setCurrentVideo(videos[currentIdx + 1]);
              }}
              bookmarks={currentBookmarks.map((b) => ({
                id: b.id,
                time: b.time,
              }))}
              onAddBookmark={handleAddBookmark}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-[var(--color-overlay0)] text-base">
              选择一个视频开始播放
            </div>
          )}
        </div>
        <div
          className={`relative z-10 bg-[var(--glass-bg-deep)] border-l border-[var(--glass-border-nav)] flex flex-col shrink-0 overflow-hidden transition-[width] duration-[var(--transition-normal)] ${
            sidebarOpen ? "w-[260px]" : "w-9"
          }`}
          style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
        >
          {sidebarOpen && (
            <>
              <div className="flex border-b border-[var(--glass-border-nav)]">
                <button
                  className={`flex-1 flex items-center justify-center gap-1 py-2 text-[11px] border-b-2 transition-[color,border-color] duration-[var(--transition-fast)] ${
                    sideTab === "tree"
                      ? "text-[var(--color-accent)] border-b-[var(--color-accent)]"
                      : "text-[var(--color-overlay1)] border-b-transparent hover:text-[var(--color-text)]"
                  }`}
                  onClick={() => setSideTab("tree")}
                >
                  <List size={14} /> 视频列表
                </button>
                <button
                  className={`flex-1 flex items-center justify-center gap-1 py-2 text-[11px] border-b-2 transition-[color,border-color] duration-[var(--transition-fast)] ${
                    sideTab === "bookmarks"
                      ? "text-[var(--color-accent)] border-b-[var(--color-accent)]"
                      : "text-[var(--color-overlay1)] border-b-transparent hover:text-[var(--color-text)]"
                  }`}
                  onClick={() => setSideTab("bookmarks")}
                >
                  <BookmarkIcon size={14} /> 书签
                </button>
              </div>
              <div ref={sidebarContentRef} className="flex-1 overflow-y-auto">
                {sideTab === "tree" ? (
                  <VideoTree
                    tree={tree}
                    progressMap={progressMap}
                    currentVideo={currentVideo}
                    onSelect={setCurrentVideo}
                  />
                ) : (
                  <BookmarkPanel
                    bookmarks={currentBookmarks}
                    onJump={handleJumpBookmark}
                    onRemove={handleRemoveBookmark}
                  />
                )}
              </div>
            </>
          )}
          <button
            className="absolute top-1/2 -left-[14px] -translate-y-1/2 w-7 h-7 bg-[var(--glass-bg-deep)] border border-[var(--glass-border)] rounded-[var(--radius-md)] flex items-center justify-center text-[var(--color-overlay1)] z-10 transition-[color,background] duration-[var(--transition-fast)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)]"
            style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
            onClick={() => setSidebarOpen((prev) => !prev)}
            title={sidebarOpen ? "收起侧边栏" : "展开侧边栏"}
          >
            {sidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>
        </div>
      </div>
      {showAddBookmark && (
        <div className="fixed inset-0 flex items-center justify-center z-[1000]" style={{ backgroundColor: "var(--glass-modal-overlay)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
          <div
            ref={modalRef}
            className="bg-[var(--glass-modal-bg)] rounded-[16px] p-5 w-[360px] max-w-[90%] border border-[var(--glass-border)]"
            style={{ backdropFilter: "var(--glass-blur-deep)", WebkitBackdropFilter: "var(--glass-blur-deep)" }}
          >
            <h3 className="text-base mb-3 text-[var(--color-text)]">添加书签</h3>
            <textarea
              value={bookmarkNote}
              onChange={(e) => setBookmarkNote(e.target.value)}
              placeholder="输入笔记内容..."
              rows={3}
              className="w-full px-3 py-2 bg-[var(--glass-input-bg)] border border-[var(--glass-input-border)] rounded-[10px] text-[var(--color-text)] resize-y box-border focus:outline-none focus:border-[var(--color-accent)]"
            />
            <div className="flex justify-end gap-2 mt-3">
              <button
                className="px-4 py-1.5 rounded-[10px] text-[var(--color-subtext0)] border border-[var(--glass-border)] hover:bg-[var(--glass-bg)]"
                onClick={() => setShowAddBookmark(false)}
              >
                取消
              </button>
              <button
                className="px-4 py-1.5 rounded-[10px] bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-hover)] text-[var(--color-base)] font-semibold hover:opacity-90"
                onClick={confirmAddBookmark}
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
