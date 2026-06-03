use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Course {
    pub id: String,
    pub name: String,
    pub folder_path: String,
    pub added_at: String,
    pub last_played_at: Option<String>,
    pub videos: HashMap<String, VideoProgress>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct VideoProgress {
    pub status: String,
    pub last_position: f64,
    pub duration: f64,
    pub last_played_at: Option<String>,
    #[serde(default)]
    pub bookmarks: Vec<Bookmark>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Bookmark {
    pub id: String,
    pub time: f64,
    pub note: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct VideoTreeNode {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    #[serde(default)]
    pub children: Vec<VideoTreeNode>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CourseSummary {
    pub id: String,
    pub name: String,
    pub folder_path: String,
    pub video_count: usize,
    pub completed_count: usize,
    pub last_played_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CoursesIndex {
    pub courses: Vec<CourseSummary>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct BookmarkWithVideo {
    pub bookmark: Bookmark,
    pub video_path: String,
    pub course_id: String,
    pub course_name: String,
}

impl Course {
    pub fn to_summary(&self) -> CourseSummary {
        let completed_count = self
            .videos
            .values()
            .filter(|v| v.status == "completed")
            .count();
        CourseSummary {
            id: self.id.clone(),
            name: self.name.clone(),
            folder_path: self.folder_path.clone(),
            video_count: self.videos.len(),
            completed_count,
            last_played_at: self.last_played_at.clone(),
        }
    }
}

impl VideoTreeNode {
    pub fn count_videos(&self) -> usize {
        if self.is_dir {
            self.children.iter().map(|c| c.count_videos()).sum()
        } else {
            1
        }
    }
}
