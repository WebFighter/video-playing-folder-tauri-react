import { useRef, useEffect, useState, useCallback } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Rewind,
  FastForward,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Bookmark as BookmarkIcon,
} from "lucide-react";

interface Props {
  filePath: string;
  initialPosition: number;
  onProgress: (position: number, duration: number) => void;
  onEnded: () => void;
  onPrev: () => void;
  onNext: () => void;
  bookmarks: { id: string; time: number }[];
  onAddBookmark: () => void;
}

export default function VideoPlayer({
  filePath,
  initialPosition,
  onProgress,
  onEnded,
  onPrev,
  onNext,
  bookmarks,
  onAddBookmark,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const lastSaveRef = useRef(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Use refs for callbacks so the video effect only depends on filePath
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const onAddBookmarkRef = useRef(onAddBookmark);
  onAddBookmarkRef.current = onAddBookmark;

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const videoUrl = filePath ? convertFileSrc(filePath) : "";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !filePath) return;

    video.src = videoUrl;

    const handleLoaded = () => {
      // Restore saved position, but never at (or within a hair of) the end:
      // seeking there makes the video fire "ended" right after autoplay starts
      if (
        initialPosition > 0 &&
        video.duration > 0 &&
        initialPosition < video.duration - 0.5
      ) {
        video.currentTime = initialPosition;
      }
      setDuration(video.duration);
      // Auto-play after switching video
      video.play().then(() => setPlaying(true)).catch(() => {});
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      const now = Date.now();
      if (now - lastSaveRef.current > 2000) {
        lastSaveRef.current = now;
        if (isFinite(video.duration) && isFinite(video.currentTime)) {
          onProgressRef.current(video.currentTime, video.duration);
        }
      }
    };

    const handleEnded = () => {
      setPlaying(false);
      if (isFinite(video.duration)) {
        onProgressRef.current(video.duration, video.duration);
      }
      onEndedRef.current();
    };

    video.addEventListener("loadedmetadata", handleLoaded);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoaded);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", handleEnded);
    };
  }, [filePath, videoUrl, initialPosition]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }, []);

  // Single click = toggle play, double click = toggle fullscreen
  const clickTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const handleVideoClick = useCallback(() => {
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = undefined;
      return; // double click handled by onDoubleClick
    }
    clickTimerRef.current = setTimeout(() => {
      clickTimerRef.current = undefined;
      togglePlay();
    }, 250);
  }, [togglePlay]);

  const seek = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(
      0,
      Math.min(video.duration, video.currentTime + delta)
    );
  }, []);

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = time;
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }, []);

  const changePlaybackRate = useCallback((rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    } else {
      container.requestFullscreen();
      setIsFullscreen(true);
    }
  }, []);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const bar = progressRef.current;
      if (!bar || !duration) return;
      const rect = bar.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / rect.width;
      seekTo(ratio * duration);
    },
    [duration, seekTo]
  );

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (playing) {
      hideTimerRef.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, [playing]);

  // Listen for keyboard shortcut events
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;
      switch (detail.action) {
        case "seekTo":
          seekTo(detail.time);
          break;
        case "seek":
          seek(detail.delta);
          break;
        case "togglePlay":
          togglePlay();
          break;
        case "toggleFullscreen":
          toggleFullscreen();
          break;
        case "changeRate": {
          const video = videoRef.current;
          if (!video) return;
          const newRate = Math.max(
            0.25,
            Math.min(3, video.playbackRate + detail.delta)
          );
          changePlaybackRate(Math.round(newRate * 4) / 4);
          break;
        }
        case "changeVolume": {
          const video = videoRef.current;
          if (!video) return;
          video.volume = Math.max(0, Math.min(1, video.volume + detail.delta));
          break;
        }
        case "toggleMute":
          toggleMute();
          break;
        case "addBookmark":
          onAddBookmarkRef.current();
          break;
      }
    };
    window.addEventListener("video-control", handler);
    return () => window.removeEventListener("video-control", handler);
  }, [seekTo, seek, togglePlay, toggleFullscreen, changePlaybackRate, toggleMute]);

  const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 flex flex-col bg-black cursor-default overflow-hidden ${!showControls ? "cursor-none" : ""}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => playing && setShowControls(false)}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        onClick={handleVideoClick}
        onDoubleClick={toggleFullscreen}
        playsInline
      />
      <div
        className={`absolute bottom-0 left-0 right-0 bg-[linear-gradient(transparent,rgba(0,0,0,0.85))] pt-5 px-4 pb-3 transition-[opacity] duration-[var(--transition-normal)] ${showControls ? "opacity-100" : "opacity-0"}`}
      >
        <div
          ref={progressRef}
          className="group relative w-full h-1 bg-white/20 rounded-sm cursor-pointer mb-2.5 hover:h-1.5"
          onClick={handleProgressClick}
        >
          <div
            className="h-full bg-[var(--color-accent)] rounded-sm transition-[width] duration-100 ease-linear"
            style={{
              width: `${duration ? (currentTime / duration) * 100 : 0}%`,
            }}
          />
          {bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[3px] h-3.5 bg-[var(--color-yellow)] rounded-sm cursor-pointer z-1 hover:h-[18px] hover:bg-[var(--color-peach)]"
              style={{
                left: `${duration ? (bm.time / duration) * 100 : 0}%`,
              }}
              onClick={(e) => {
                e.stopPropagation();
                seekTo(bm.time);
              }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 text-white [&>button]:text-white [&>button]:p-1 [&>button]:rounded-[var(--radius-sm)] [&>button]:flex [&>button]:items-center [&>button]:justify-center [&>button]:transition-[background] [&>button]:duration-[var(--transition-fast)] [&>button]:hover:bg-white/15">
          <button
            onClick={() => onPrev()}
            title="上一集 (P)"
          >
            <SkipBack size={18} />
          </button>
          <button onClick={() => seek(-10)} title="快退10s (←)">
            <Rewind size={18} />
          </button>
          <button
            onClick={togglePlay}
            className="!w-10 !h-10 hover:!bg-white/20"
            title="播放/暂停 (空格)"
          >
            {playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <button onClick={() => seek(10)} title="快进10s (→)">
            <FastForward size={18} />
          </button>
          <button
            onClick={() => onNext()}
            title="下一集 (N)"
          >
            <SkipForward size={18} />
          </button>
          <div className="w-px h-5 bg-white/20 mx-1" />
          <div className="relative group/rate">
            <button className="!text-[12px] !text-[var(--color-green)] !px-2 !py-1">
              {playbackRate}x
            </button>
            <div className="hidden group-hover/rate:block absolute bottom-full left-1/2 -translate-x-1/2 pt-2 min-w-[60px]">
              <div className="bg-[rgba(20,20,30,0.95)] rounded-[var(--radius-md)] p-1">
                {rates.map((r) => (
                  <button
                    key={r}
                    className={`!block !w-full !px-3 !py-1 !text-xs !text-center ${r === playbackRate ? "!text-[var(--color-green)]" : "!text-white"}`}
                    onClick={() => changePlaybackRate(r)}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button onClick={toggleMute} title="静音 (M)">
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <span className="text-xs text-white/70 ml-auto font-mono tabular-nums">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
          <button onClick={onAddBookmark} title="添加书签 (B)">
            <BookmarkIcon size={18} />
          </button>
          <button onClick={toggleFullscreen} title="全屏 (F)">
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatTime(s: number): string {
  if (!s || !isFinite(s)) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (h > 0)
    return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
