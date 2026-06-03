import { useState } from "react";
import { ChevronRight, ChevronDown, Check, Circle } from "lucide-react";
import type { VideoTreeNode, VideoProgress } from "../../types";

interface Props {
  tree: VideoTreeNode[];
  progressMap: Record<string, VideoProgress>;
  currentVideo: string | null;
  onSelect: (path: string) => void;
}

export default function VideoTree({
  tree,
  progressMap,
  currentVideo,
  onSelect,
}: Props) {
  return (
    <div className="flex flex-col gap-px">
      {tree.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          progressMap={progressMap}
          currentVideo={currentVideo}
          onSelect={onSelect}
          depth={0}
        />
      ))}
    </div>
  );
}

interface TreeNodeProps {
  node: VideoTreeNode;
  progressMap: Record<string, VideoProgress>;
  currentVideo: string | null;
  onSelect: (path: string) => void;
  depth: number;
}

function TreeNode({
  node,
  progressMap,
  currentVideo,
  onSelect,
  depth,
}: TreeNodeProps) {
  const [expanded, setExpanded] = useState(true);

  if (node.is_dir) {
    return (
      <div>
        <button
          className="flex items-center gap-1 w-full py-1.5 px-2 text-[11px] text-[var(--color-overlay1)] font-semibold hover:bg-[var(--color-surface0)]"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <span className="text-xs">📁</span>
          <span className="overflow-hidden text-ellipsis whitespace-nowrap">
            {node.name}
          </span>
        </button>
        {expanded &&
          node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              progressMap={progressMap}
              currentVideo={currentVideo}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
      </div>
    );
  }

  const progress = progressMap[node.path];
  const isCompleted = progress?.status === "completed";
  const isCurrent = currentVideo === node.path;

  return (
    <button
      className={`flex items-center gap-1.5 w-full py-[5px] px-2 pl-6 text-[11px] rounded-[var(--radius-sm)] transition-[background] duration-[var(--transition-fast)] ${
        isCurrent
          ? "bg-[var(--color-surface0)] border-l-[3px] border-l-[var(--color-yellow)] pl-[21px]"
          : "text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
      }`}
      onClick={() => onSelect(node.path)}
    >
      {isCompleted ? (
        <Check size={12} className="text-[var(--color-green)] shrink-0" />
      ) : (
        <Circle size={12} className="text-[var(--color-surface2)] shrink-0" />
      )}
      <span
        className={`overflow-hidden text-ellipsis whitespace-nowrap ${
          isCompleted ? "text-[var(--color-green)]" : ""
        }`}
      >
        {node.name}
      </span>
    </button>
  );
}
