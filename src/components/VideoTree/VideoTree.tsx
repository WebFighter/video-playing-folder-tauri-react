import { useState } from "react";
import { ChevronRight, ChevronDown, Check, Circle } from "lucide-react";
import type { VideoTreeNode, VideoProgress } from "../../types";
import styles from "./VideoTree.module.css";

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
    <div className={styles.tree}>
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
          className={styles.folder}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <span className={styles.folderIcon}>📁</span>
          <span className={styles.folderName}>{node.name}</span>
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
      className={`${styles.video} ${isCurrent ? styles.videoActive : ""}`}
      style={{ paddingLeft: `${depth * 16 + 24}px` }}
      onClick={() => onSelect(node.path)}
    >
      {isCompleted ? (
        <Check size={12} className={styles.iconCompleted} />
      ) : (
        <Circle size={12} className={styles.iconUnwatched} />
      )}
      <span className={isCompleted ? styles.nameCompleted : styles.name}>
        {node.name}
      </span>
    </button>
  );
}
