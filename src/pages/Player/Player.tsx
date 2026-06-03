import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  List,
  Bookmark as BookmarkIcon,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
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
import styles from "./Player.module.css";

export default function Player() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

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

  const currentVideoPath = currentVideo
    ? `${folderPath}/${currentVideo}`.replace(/\\/g, "/")
    : "";
  const currentProgress = currentVideo ? progressMap[currentVideo] : null;
  const currentBookmarks = courseBookmarks
    .filter((b) => b.videoPath === currentVideo)
    .map((b) => b.bookmark);

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <button
          className={styles.crumbLink}
          onClick={() => navigate("/")}
        >
          课程库
        </button>
        <span className={styles.crumbSep}>›</span>
        <span className={styles.crumbCurrent}>{courseName}</span>
        {currentVideo && (
          <>
            <span className={styles.crumbSep}>›</span>
            <span className={styles.crumbVideo}>
              {currentVideo.split(/[/\\]/).pop()}
            </span>
          </>
        )}
      </div>
      <div className={styles.content}>
        <div className={styles.playerArea}>
          {currentVideo ? (
            <VideoPlayer
              filePath={currentVideoPath}
              initialPosition={currentProgress?.last_position ?? 0}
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
            <div className={styles.noVideo}>选择一个视频开始播放</div>
          )}
        </div>
        <div className={`${styles.sidebar} ${!sidebarOpen ? styles.sidebarCollapsed : ""}`}>
          {sidebarOpen && (
            <>
              <div className={styles.sidebarTabs}>
                <button
                  className={`${styles.sidebarTab} ${sideTab === "tree" ? styles.sidebarTabActive : ""}`}
                  onClick={() => setSideTab("tree")}
                >
                  <List size={14} /> 视频列表
                </button>
                <button
                  className={`${styles.sidebarTab} ${sideTab === "bookmarks" ? styles.sidebarTabActive : ""}`}
                  onClick={() => setSideTab("bookmarks")}
                >
                  <BookmarkIcon size={14} /> 书签
                </button>
              </div>
              <div className={styles.sidebarContent}>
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
            className={styles.sidebarToggle}
            onClick={() => setSidebarOpen((prev) => !prev)}
            title={sidebarOpen ? "收起侧边栏" : "展开侧边栏"}
          >
            {sidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>
        </div>
      </div>
      {showAddBookmark && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <h3>添加书签</h3>
            <textarea
              value={bookmarkNote}
              onChange={(e) => setBookmarkNote(e.target.value)}
              placeholder="输入笔记内容..."
              rows={3}
              className={styles.modalInput}
            />
            <div className={styles.modalActions}>
              <button
                className={styles.modalCancel}
                onClick={() => setShowAddBookmark(false)}
              >
                取消
              </button>
              <button
                className={styles.modalConfirm}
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
