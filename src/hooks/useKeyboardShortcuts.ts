import { useEffect } from "react";

interface ShortcutActions {
  onPrev: () => void;
  onNext: () => void;
}

export function useKeyboardShortcuts({ onPrev, onNext }: ShortcutActions) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      switch (true) {
        case e.code === "Space":
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "togglePlay" },
            })
          );
          break;
        case e.code === "ArrowLeft" && e.shiftKey:
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "seek", delta: -30 },
            })
          );
          break;
        case e.code === "ArrowRight" && e.shiftKey:
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "seek", delta: 30 },
            })
          );
          break;
        case e.code === "ArrowLeft":
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "seek", delta: -5 },
            })
          );
          break;
        case e.code === "ArrowRight":
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "seek", delta: 5 },
            })
          );
          break;
        case e.code === "ArrowUp":
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "changeVolume", delta: 0.1 },
            })
          );
          break;
        case e.code === "ArrowDown":
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "changeVolume", delta: -0.1 },
            })
          );
          break;
        case e.key === "n" || e.key === "N":
          onNext();
          break;
        case e.key === "p" || e.key === "P":
          onPrev();
          break;
        case e.key === "f" || e.key === "F":
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "toggleFullscreen" },
            })
          );
          break;
        case e.key === "m" || e.key === "M":
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "toggleMute" },
            })
          );
          break;
        case e.key === "[":
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "changeRate", delta: -0.25 },
            })
          );
          break;
        case e.key === "]":
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "changeRate", delta: 0.25 },
            })
          );
          break;
        case e.key === "b" || e.key === "B":
          window.dispatchEvent(
            new CustomEvent("video-control", {
              detail: { action: "addBookmark" },
            })
          );
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onPrev, onNext]);
}
