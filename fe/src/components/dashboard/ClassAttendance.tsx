"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardCheck, Download, MapPin, QrCode, Save, Search, Upload } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";
import { ActionButton, EmptyState, useToast } from "@/components/ui/PortalUI";
import { attendanceColumns, attendanceForm, fold, previewAttendance, statusLabels, type AttendanceEntry } from "@/lib/classSheets";
import { downloadClassForm } from "@/lib/classWorkbook";
import { getLessonTime, getNextLesson, portalError, saveClassAttendance, type AttendanceLocation, type AttendanceStatus, type Lesson, type PortalClass } from "@/lib/portalData";
import { useUnsavedChanges } from "@/lib/usePortalData";
import { formatDate } from "@/lib/presentation";
import { usePortalData } from "./PortalDataProvider";
import { PortalSubpage } from "./PortalSubpage";
import { AttendanceQr } from "./AttendanceQr";
import { ClassImport } from "./ClassImport";

function AttendanceContent({ classId }: { classId: string }) {
  const { courses } = usePortalData(), router = useRouter();
  const [selected, setSelected] = useState("");
  const course = courses.find(item => item.id.toLowerCase() === classId.toLowerCase());
  const lesson = course && (course.lessons.find(item => item.id === selected) ?? getNextLesson(course));
  const changeClass = (id: string) => router.push("/teacher/classes/" + encodeURIComponent(id) + "/attendance");
  if (!course || !lesson) return <PortalSubpage title="Điểm danh" description="">
    <label className="plt-field">Lớp học phần<select value={course?.id ?? ""} onChange={e => changeClass(e.target.value)}><option value="" disabled>Chọn lớp</option>
      {courses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
    <EmptyState title={course ? "Lớp chưa có buổi học" : "Không tìm thấy lớp được phân công"} description="Chọn lớp có lịch giảng dạy để mở bảng điểm danh." />
  </PortalSubpage>;
  return <LessonAttendance key={lesson.id} course={course} lesson={lesson} changeClass={changeClass} changeLesson={setSelected} />;
}

const statuses = Object.keys(statusLabels) as AttendanceStatus[];
const locationTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const metres = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

function CheckInLocation({ location }: { location?: AttendanceLocation }) {
  if (!location) return <span>Chưa ghi vị trí</span>;
  const coordinates = location.latitude.toFixed(6) + ", " + location.longitude.toFixed(6);
  const map = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(coordinates);
  return <>
    <a href={map} target="_blank" rel="noreferrer" title="Mở tọa độ trên Google Maps"><MapPin size={14} />{coordinates}</a>
    <span>Độ chính xác ±{metres.format(location.accuracy)} m</span>
    {location.distance !== null && <span>Cách mốc lớp {metres.format(location.distance)} m</span>}
    <time dateTime={new Date(location.recordedAt).toISOString()}>{locationTime.format(location.recordedAt)}</time>
  </>;
}

function LessonAttendance({ course, lesson, changeClass, changeLesson }: {
  course: PortalClass; lesson: Lesson; changeClass: (id: string) => void; changeLesson: (id: string) => void;
}) {
  const { courses, refresh } = usePortalData(), toast = useToast();
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({}), [notes, setNotes] = useState<Record<string, string>>({});
  const [periodDraft, setPeriods] = useState<string>(), [search, setSearch] = useState(""), [filter, setFilter] = useState("all");
  const [dialog, setDialog] = useState<"import" | "qr" | null>(null), [busy, setBusy] = useState(false);
  const periods = periodDraft ?? String(lesson.periods);
  const baseNotes = lesson.attendanceNotes ?? {};
  const marks = { ...lesson.records, ...draft }, shownNotes = { ...baseNotes, ...notes };
  const changedMarks = Object.fromEntries(Object.entries(draft).filter(([id, value]) => value !== lesson.records[id]));
  const changedNotes = Object.fromEntries(Object.entries(notes).filter(([id, value]) => value !== (baseNotes[id] ?? "")));
  const dirty = !!(Object.keys(changedMarks).length || Object.keys(changedNotes).length || Number(periods) !== lesson.periods);
  useUnsavedChanges(dirty);
  const validPeriods = /^\d+$/.test(periods) && Number(periods) >= 1 && Number(periods) <= 20;
  const missingStatus = course.roster.find(student => shownNotes[student.id] && !marks[student.id]);
  const canSave = dirty && validPeriods && !missingStatus && !busy;
  async function save() {
    if (!canSave) return;
    setBusy(true);
    try {
      await saveClassAttendance(lesson.id, changedMarks, Number(periods), changedNotes);
      await refresh(); setDraft({}); setNotes({}); setPeriods(undefined); toast("Đã lưu điểm danh.");
    } catch (error) { toast(portalError(error, "Không lưu được điểm danh."), "error"); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (!dialog && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void save(); }
    };
    window.addEventListener("keydown", shortcut); return () => window.removeEventListener("keydown", shortcut);
  });
  const confirmSwitch = () => !dirty || window.confirm("Bỏ các thay đổi chưa lưu để chuyển bảng điểm danh?");
  const context = course.code + " · " + formatDate(lesson.date) + " · " + getLessonTime(lesson);
  const count = (status: AttendanceStatus) => course.roster.filter(student => marks[student.id] === status).length;
  const visible = course.roster.map((student, index) => ({ student, stt: index + 1 })).filter(({ student }) =>
    fold(student.studentId + " " + student.fullName).includes(fold(search)) && (filter === "all" || (marks[student.id] ?? "unmarked") === filter));
  function applyImport(rows: AttendanceEntry[]) {
    setDraft(old => ({ ...old, ...Object.fromEntries(rows.map(row => [row.id, row.status])) }));
    setNotes(old => ({ ...old, ...Object.fromEntries(rows.map(row => [row.id, row.note])) }));
    toast("Đã áp dụng " + rows.length + " dòng vào bảng. Bấm Lưu để ghi nhận.", "info");
  }
  return <PortalSubpage title="Điểm danh" description={course.name + " · Phòng " + lesson.room}>
    <section className="work-panel">
      <div className="work-toolbar">
        <label className="plt-field">Lớp học phần<select disabled={busy} value={course.id} onChange={e => { if (confirmSwitch()) changeClass(e.target.value); }}>
          {courses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
        <label className="plt-field">Ngày / Buổi học<select disabled={busy} value={lesson.id} onChange={e => { if (confirmSwitch()) changeLesson(e.target.value); }}>
          {course.lessons.map((slot, i) => <option key={slot.id} value={slot.id}>Buổi {i + 1} · {formatDate(slot.date)} · {getLessonTime(slot)}</option>)}</select></label>
        <label className="plt-field">Tìm sinh viên<span className="work-search"><Search size={15} /><input type="search" aria-label="Tìm sinh viên" placeholder="MSSV hoặc họ tên" value={search} onChange={e => setSearch(e.target.value)} /></span></label>
        <div className="work-actions">
          <ActionButton variant="secondary" disabled={busy} onClick={() => setDialog("import")}><Upload size={15} />Nhập Excel</ActionButton>
          <ActionButton variant="secondary" onClick={() => downloadClassForm(attendanceForm(course, lesson, marks, shownNotes)).catch(() => toast("Không xuất được Excel.", "error"))}><Download size={15} />Xuất Excel</ActionButton>
          <ActionButton title="Lưu điểm danh (Ctrl/Cmd + S)" disabled={!canSave} busy={busy} onClick={save}><Save size={15} />Lưu</ActionButton>
        </div>
      </div>
      <div className="work-summary" aria-label="Thống kê toàn lớp">
        <span>Tổng sĩ số <b>{course.roster.length}</b></span><span className="count-present">Có mặt <b>{count("present")}</b></span>
        <span className="count-absent">Vắng <b>{count("excused") + count("absent")}</b></span><span className="count-late">Trễ <b>{count("late")}</b></span>
        <span className="work-save-state" role="status">{dirty ? "Có thay đổi chưa lưu" : "Đã đồng bộ"}</span>
      </div>
      <div className="work-table-tools">
        <ActionButton variant="secondary" disabled={busy || !course.roster.length} onClick={() => setDraft(Object.fromEntries(course.roster.map(s => [s.id, "present"])))}>
          <ClipboardCheck size={16} />Đánh dấu tất cả có mặt</ActionButton>
        <select aria-label="Lọc điểm danh" className="work-select" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tất cả trạng thái</option>
          {statuses.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}<option value="unmarked">Chưa điểm danh</option></select>
        <label className="work-periods">Số tiết<input type="number" min="1" max="20" aria-invalid={!validPeriods} value={periods} disabled={busy} onChange={e => setPeriods(e.target.value)} /></label>
        <ActionButton variant="ghost" disabled={busy} onClick={() => setDialog("qr")}><QrCode size={16} />Điểm danh QR</ActionButton>
      </div>
      {!validPeriods && <p role="alert" className="sheet-error">Số tiết phải là số nguyên từ 1 đến 20.</p>}
      {missingStatus && <p role="status" className="sheet-error">Chọn trạng thái cho {missingStatus.fullName} để lưu ghi chú.</p>}
      <div className="work-scroll"><table className="work-table attendance-grid"><thead><tr>{attendanceColumns.map(name => <th key={name}>{name}</th>)}<th>Vị trí điểm danh</th></tr></thead>
        <tbody>{visible.map(({ student, stt }) => <tr key={student.id}><td className="cell-stt">{stt}</td><td className="cell-id">{student.studentId}</td>
          <td className="cell-name">{student.fullName}</td><td className="cell-mark"><div className="work-statuses" role="group" aria-label={"Trạng thái " + student.fullName}>
            {statuses.map(status => <button key={status} type="button" disabled={busy} className={"mark-" + status} aria-pressed={marks[student.id] === status}
              onClick={() => setDraft(old => ({ ...old, [student.id]: status }))}>{marks[student.id] === status && <Check size={12} />}{statusLabels[status]}</button>)}
          </div></td><td className="cell-note"><input aria-label={"Ghi chú " + student.fullName} maxLength={255} value={shownNotes[student.id] ?? ""} disabled={busy}
            placeholder="Ghi chú…" onChange={e => setNotes(old => ({ ...old, [student.id]: e.target.value }))} /></td>
          <td className="cell-location"><CheckInLocation location={lesson.attendanceLocations?.[student.id]} /></td></tr>)}</tbody>
      </table></div>
      {!visible.length && <EmptyState kind="search" title={course.roster.length ? "Không tìm thấy sinh viên" : "Lớp chưa có sinh viên"} description={course.roster.length ? "Thử đổi từ khóa hoặc bộ lọc trạng thái." : "Danh sách sẽ hiển thị khi sinh viên được xếp vào lớp."} />}
    </section>
    {dialog === "import" && <ClassImport title="Nhập điểm danh" context={context} template={attendanceForm(course, lesson, marks, shownNotes, true)}
      validate={rows => previewAttendance(rows, course)} onApply={applyImport} onClose={() => setDialog(null)} submitLabel="Áp dụng vào bảng" />}
    {dialog === "qr" && <AttendanceQr lesson={lesson} context={context} close={() => setDialog(null)} />}
  </PortalSubpage>;
}
export function ClassAttendance({ classId }: { classId: string }) {
  return <RoleGate role="teacher"><AttendanceContent classId={classId} /></RoleGate>;
}
