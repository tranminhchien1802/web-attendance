"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Search, Users } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";
import { ActionButton, EmptyState } from "@/components/ui/PortalUI";
import { getLessonTime, getLocalDateKey } from "@/lib/portalData";
import { courseColor, formatDate } from "@/lib/presentation";
import { usePortalData } from "./PortalDataProvider";
import { PortalSubpage } from "./PortalSubpage";

const weekdays = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

function ScheduleContent({ teacher }: { teacher: boolean }) {
  const { courses } = usePortalData();
  const [search, setSearch] = useState("");
  const [week, setWeek] = useState(0);
  const selected = courses.filter(course => (course.name + course.code).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const monday = new Date();
  const today = getLocalDateKey(monday);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + week * 7);
  const days = weekdays.map((name, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { name, date: getLocalDateKey(date) };
  });
  const lessonRows = selected.flatMap(course => course.lessons.map(lesson => ({ course, lesson })));

  return <PortalSubpage title={teacher ? "Lịch giảng dạy" : "Lịch học của bạn"} description="Xem giờ học và phòng theo lịch từng tuần.">
    <div className="plt-panel mb-5">
      <div className="plt-toolbar mb-0">
        <label className="plt-search"><Search size={16} /><input value={search} aria-label="Tìm trong lịch" onChange={e => setSearch(e.target.value)} placeholder="Tên hoặc mã học phần…" /></label>
        <div className="flex items-center gap-2">
          <ActionButton variant="secondary" aria-label="Tuần trước" onClick={() => setWeek(old => old - 1)}><ChevronLeft size={15} /></ActionButton>
          <span className="px-2 text-[11px] text-slate-500">{formatDate(days[0].date)} – {formatDate(days[6].date)}</span>
          <ActionButton variant="secondary" aria-label="Tuần sau" onClick={() => setWeek(old => old + 1)}><ChevronRight size={15} /></ActionButton>
        </div>
        <ActionButton variant="secondary" onClick={() => setWeek(0)}>Tuần này</ActionButton>
      </div>
    </div>
    {courses.length ? <div className="plt-schedule-grid">
      {days.map(day => {
        const lessons = lessonRows.filter(row => row.lesson.date === day.date).sort((a, b) => a.lesson.shiftStart - b.lesson.shiftStart);
        return <section key={day.date} className={"plt-schedule-day" + (day.date === today ? " is-today" : "")}>
          <header><span>{day.name}</span><span className="text-[10px] font-normal text-slate-400">{formatDate(day.date)}{day.date === today ? " · Hôm nay" : ""}</span></header>
          {lessons.length ? lessons.map(({ course, lesson }) => (
            <article className="plt-lesson" key={lesson.id} style={{ "--course-color": courseColor(course.id) } as React.CSSProperties}>
              <div className="plt-lesson-time">{getLessonTime(lesson)}</div><h3>{course.name}</h3>
              <div className="plt-lesson-meta">
                <span>{course.code}</span>{lesson.type === "makeup" && <span>Học bù</span>}
                <span><MapPin size={11} className="inline" /> {lesson.room}</span>
                {teacher && <span><Users size={11} className="inline" /> {course.studentCount} sinh viên</span>}
              </div>
            </article>
          )) : <div className="plt-schedule-day-empty"><CalendarDays size={15} />Không có lịch học</div>}
        </section>;
      })}
    </div> : <div className="plt-panel"><EmptyState kind="calendar" title="Chưa có lịch học" description="Lịch sẽ hiển thị khi bạn được phân công hoặc đăng ký lớp." /></div>}
  </PortalSubpage>;
}
export function ScheduleView({ teacher = false }: { teacher?: boolean }) {
  return <RoleGate role={teacher ? "teacher" : "student"}><ScheduleContent teacher={teacher} /></RoleGate>;
}
