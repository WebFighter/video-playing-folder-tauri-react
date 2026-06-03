export interface Course {
  id: string;
  name: string;
  folder_path: string;
  added_at: string;
  last_played_at: string | null;
  videos: Record<string, VideoProgress>;
}

export interface VideoProgress {
  status: "unwatched" | "watching" | "completed";
  last_position: number;
  duration: number;
  last_played_at: string | null;
  bookmarks: Bookmark[];
}

export interface Bookmark {
  id: string;
  time: number;
  note: string;
  created_at: string;
}

export interface VideoTreeNode {
  name: string;
  path: string;
  is_dir: boolean;
  children: VideoTreeNode[];
}

export interface CourseSummary {
  id: string;
  name: string;
  folder_path: string;
  video_count: number;
  completed_count: number;
  last_played_at: string | null;
}

export interface BookmarkWithVideo {
  bookmark: Bookmark;
  video_path: string;
  course_id: string;
  course_name: string;
}
