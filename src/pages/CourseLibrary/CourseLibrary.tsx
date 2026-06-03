import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, FolderOpen } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { open } from "@tauri-apps/plugin-dialog";
import {
  getCourses,
  addCourse,
  removeCourse,
  rescanCourse,
} from "../../services/tauri";
import type { CourseSummary } from "../../types";
import CourseCard from "../../components/CourseCard/CourseCard";

gsap.registerPlugin(useGSAP);

export default function CourseLibrary() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);

  const loadCourses = useCallback(async () => {
    try {
      const list = await getCourses();
      setCourses(list);
    } catch (e) {
      console.error("加载课程列表失败:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  useGSAP(
    () => {
      if (gridRef.current) {
        const cards = gridRef.current.querySelectorAll("[data-card]");
        gsap.fromTo(
          cards,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.08,
            duration: 0.4,
            ease: "power2.out",
          }
        );
      }
    },
    { scope: gridRef, dependencies: [courses] }
  );

  const handleAdd = async () => {
    try {
      const selected = await open({ directory: true, multiple: false });
      if (selected) {
        await addCourse(selected as string);
        await loadCourses();
      }
    } catch (e) {
      console.error("添加课程失败:", e);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      console.error("删除课程失败:", e);
    }
  };

  const handleRescan = async (id: string) => {
    try {
      await rescanCourse(id);
      await loadCourses();
    } catch (e) {
      console.error("重新扫描失败:", e);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--color-overlay0)] text-sm">
        加载中...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="flex flex-wrap gap-5" ref={gridRef}>
        {courses.map((course) => (
          <div key={course.id} data-card>
            <CourseCard
              course={course}
              onRemove={handleRemove}
              onRescan={handleRescan}
            />
          </div>
        ))}
        <button
          className="w-60 min-h-[220px] bg-[var(--glass-bg)] border-2 border-dashed border-[var(--glass-border)] rounded-[16px] flex flex-col items-center justify-center gap-2 text-[var(--color-overlay0)] transition-[border-color,color] duration-[var(--transition-fast)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
          onClick={handleAdd}
        >
          <Plus size={32} strokeWidth={1.5} />
          <span>添加新课程</span>
          <span className="flex items-center gap-1 text-[11px] mt-1">
            <FolderOpen size={14} /> 选择视频文件夹
          </span>
        </button>
      </div>
    </div>
  );
}
