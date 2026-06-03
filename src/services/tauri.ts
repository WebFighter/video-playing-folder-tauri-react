import { invoke } from "@tauri-apps/api/core";
import type {
  Course,
  CourseSummary,
  VideoTreeNode,
  VideoProgress,
  Bookmark,
  BookmarkWithVideo,
} from "../types";

// Course
export const getCourses = (): Promise<CourseSummary[]> =>
  invoke("get_courses");

export const getCourse = (courseId: string): Promise<Course> =>
  invoke("get_course", { courseId });

export const addCourse = (folderPath?: string): Promise<Course> =>
  invoke("add_course", { folderPath: folderPath ?? null });

export const removeCourse = (courseId: string): Promise<void> =>
  invoke("remove_course", { courseId });

export const rescanCourse = (courseId: string): Promise<Course> =>
  invoke("rescan_course", { courseId });

// Video
export const getVideoTree = (courseId: string): Promise<VideoTreeNode[]> =>
  invoke("get_video_tree", { courseId });

export const getVideoProgress = (
  courseId: string,
  videoPath: string
): Promise<VideoProgress> => invoke("get_video_progress", { courseId, videoPath });

export const saveProgress = (
  courseId: string,
  videoPath: string,
  position: number,
  duration: number
): Promise<void> => invoke("save_progress", { courseId, videoPath, position, duration });

// Bookmark
export const addBookmark = (
  courseId: string,
  videoPath: string,
  time: number,
  note: string
): Promise<Bookmark> => invoke("add_bookmark", { courseId, videoPath, time, note });

export const removeBookmark = (
  courseId: string,
  videoPath: string,
  bookmarkId: string
): Promise<void> => invoke("remove_bookmark", { courseId, videoPath, bookmarkId });

export const getCourseBookmarks = (
  courseId: string
): Promise<BookmarkWithVideo[]> => invoke("get_course_bookmarks", { courseId });

export const getAllBookmarks = (): Promise<BookmarkWithVideo[]> =>
  invoke("get_all_bookmarks");
