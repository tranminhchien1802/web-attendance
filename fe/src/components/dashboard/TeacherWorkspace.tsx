"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BookOpen, CalendarDays, ChevronDown, Download, FileText, Info, Pencil, Plus, Search, Settings2, Trash2 } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";
import { useSession } from "@/components/auth/SessionProvider";
import { ActionButton, ConfirmDialog, Drawer, EmptyState, Progress, SegmentedTabs, useToast } from "@/components/ui/PortalUI";
import { deleteTeachingLog, getAbsenceSummary, getAttendanceDays, getLessonTime, getLocalDateKey, getTeachingLogs, portalError, saveAttendanceSettings, saveClassGrade, saveTeachingLog, type AttendanceSettings, type PortalClass, type TeachingLog } from "@/lib/portalData";
import { formatDate } from "@/lib/presentation";
import { usePortalData } from "./PortalDataProvider";
import { exportRowsXlsx } from "@/lib/exportAttendanceXlsx";
import { PortalSubpage } from "./PortalSubpage";
type LogForm = { classId: string; lessonId: string; topic: string; content: string; homework: string; periods: number; notes: string };
const defaultSettings: AttendanceSettings = { totalPeriods: 45, threshold: 20, includeExcused: false };
function blankLog(course: PortalClass): LogForm {
  const free = course.lessons.filter(lesson => !lesson.journal);
  const lesson = free.find(item => item.date >= getLocalDateKey()) ?? free.at(-1);
  return { classId: course.id, lessonId: lesson?.id ?? "", topic: "", content: "", homework: "", periods: lesson?.periods ?? 2, notes: "" };
}
function Workspace() {
  const { courses, refresh } = usePortalData();
  const toast = useToast();
  const [classId, setClassId] = useState(""), [tab, setTab] = useState("logs"), [from, setFrom] = useState(""), [to, setTo] = useState(""), [search, setSearch] = useState(""), [onlyWarning, setOnlyWarning] = useState(false);
  const [open, setOpen] = useState(false), [editing, setEditing] = useState<string | undefined>(), [form, setForm] = useState<LogForm>({ classId: "", lessonId: "", topic: "", content: "", homework: "", periods: 2, notes: "" }), [saved, setSaved] = useState(false), [deleting, setDeleting] = useState<TeachingLog | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false), [settings, setSettings] = useState<AttendanceSettings>(defaultSettings);
  const [busy, setBusy] = useState(false);
  const pendingGrades = useRef(new Set<string>());
  const [drafts, setDrafts] = useState<Record<string, string>>({}), [highlight, setHighlight] = useState("");
  const initial = useRef(""), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => { if (courses.length && !courses.some(course => course.id === classId)) setClassId(courses[0].id); }, [courses, classId]);
  useEffect(() => { const pending = timers.current; const requested = new URLSearchParams(window.location.search).get("tab"); if (requested && ["logs", "absences", "grades"].includes(requested)) setTab(requested); return () => pending.forEach(clearTimeout); }, []);
  useEffect(() => { setDrafts({}); }, [classId]);
  const course = courses.find(item => item.id === classId);
  const formCourse = courses.find(item => item.id === form.classId);
  const rangeInvalid = Boolean(from && to && from > to);
  const logs = getTeachingLogs(course).filter(log => (!from || log.date >= from) && (!to || log.date <= to) && (log.topic + log.content + (log.notes ?? "")).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const summaries = getAbsenceSummary(course, from, to).filter(row => (!onlyWarning || row.warning) && (row.fullName + row.studentId).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const roster = course?.roster ?? [], grades = course?.grades ?? {}, days = getAttendanceDays(course).filter(day => (!from || day.date >= from) && (!to || day.date <= to));
  const openLog = (log?: TeachingLog) => { if (!course) return; const next: LogForm = log ? { classId: log.classId, lessonId: log.lessonId, topic: log.topic, content: log.content, homework: log.homework, periods: log.periods, notes: log.notes } : blankLog(course); setForm(next); initial.current = JSON.stringify(next); setEditing(log?.id); setSaved(false); setOpen(true); };
  const closeLog = () => { if (busy) return; if (initial.current !== JSON.stringify(form) && !window.confirm("Nhật ký có thay đổi chưa lưu. Đóng biểu mẫu?")) return; setOpen(false); };
  async function saveLog(event: FormEvent) {
    event.preventDefault();
    if (!formCourse || !form.lessonId || busy) return;
    const { classId: targetClass, ...entry } = form;
    setBusy(true);
    try {
      const log = await saveTeachingLog(entry, editing);
      await refresh();
      setClassId(targetClass);
      setOpen(false);
      setHighlight(log.id);
      setSaved(true);
      timers.current.push(setTimeout(() => setHighlight(""), 2400));
      toast(editing ? "Đã cập nhật nhật ký giảng dạy." : "Đã lưu nhật ký buổi dạy.");
    } catch (error) {
      toast(portalError(error, "Không lưu được nhật ký."), "error");
    } finally {
      setBusy(false);
    }
  }
  async function submitSettings(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await saveAttendanceSettings(classId, settings);
      await refresh();
      setSettingsOpen(false);
      toast("Đã lưu cấu hình chuyên cần.");
    } catch (error) {
      toast(portalError(error, "Không lưu được cấu hình."), "error");
    } finally {
      setBusy(false);
    }
  }
  async function removeJournal() {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteTeachingLog(deleting.id);
      await refresh();
      setDeleting(null);
      toast("Đã xóa nhật ký.");
    } catch (error) {
      toast(portalError(error, "Không xóa được nhật ký."), "error");
    } finally {
      setBusy(false);
    }
  }
  const exportReport = () => {
    if (!course || rangeInvalid) return;
    const range = "PLT SOLUTIONS | " + course.code + " | " + (from || "Tất cả ngày") + " → " + (to || "hiện tại");
    if (tab === "logs") exportRowsXlsx("Nhat-ky-" + course.code + ".xlsx", "NHẬT KÝ GIẢNG DẠY · " + course.name, ["STT", "Ngày dạy", "Chủ đề", "Số tiết", "Nội dung", "Ghi chú", "Bài tập"], logs.map((log, i) => [i + 1, log.date, log.topic, log.periods ?? 0, log.content, log.notes ?? "", log.homework]), range);
    else if (tab === "absences") exportRowsXlsx("Chuyen-can-" + course.code + ".xlsx", "BÁO CÁO CHUYÊN CẦN · " + course.name, ["STT", "Mã sinh viên", "Họ và tên", "Tiết có mặt", "Tiết vắng", "Tiết có phép", "% vắng", "Cảnh báo"], summaries.map((row, i) => [i + 1, row.studentId, row.fullName, row.present, row.absent, row.excused, row.percentage, row.warning ? "Chạm ngưỡng" : "Bình thường"]), range + " | Tổng tiết: " + course.settings.totalPeriods + " | Ngưỡng: " + course.settings.threshold + "%");
    else exportRowsXlsx("Bang-diem-" + course.code + ".xlsx", "BẢNG ĐIỂM · " + course.name, ["STT", "Mã sinh viên", "Họ và tên", "Quá trình", "Điểm thi"], roster.map((row, i) => [i + 1, row.studentId, row.fullName, grades[row.id]?.process ?? "", grades[row.id]?.exam ?? ""]), "PLT SOLUTIONS | " + course.code);
    toast("Đã chuẩn bị báo cáo Excel để tải xuống.");
  };
  async function saveScore(id: string, kind: "process" | "exam") {
    const key = id + "|" + kind, raw = drafts[key];
    const pendingKey = classId + "|" + key;
    if (raw === undefined || pendingGrades.current.has(pendingKey)) return;
    const value = raw.trim() === "" ? undefined : Number(raw);
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 10 || !/^\d+(\.\d{1,2})?$/.test(raw.trim()))) {
      toast("Nhập điểm từ 0 đến 10, tối đa hai chữ số thập phân.", "error");
      return;
    }
    pendingGrades.current.add(pendingKey);
    try {
      await saveClassGrade(classId, id, kind, value);
      await refresh();
      setDrafts(old => {
        if (old[key] !== raw) return old;
        const next = { ...old };
        delete next[key];
        return next;
      });
      toast("Đã lưu điểm học phần.");
    } catch (error) {
      toast(portalError(error, "Không lưu được điểm."), "error");
    } finally {
      pendingGrades.current.delete(pendingKey);
    }
  }
  if (!courses.length) return <PortalSubpage title="Nhật ký & báo cáo" description="Theo dõi nội dung buổi dạy, số tiết và chuyên cần."><div className="plt-panel"><EmptyState title="Chưa có lớp để ghi nhật ký" description="Liên hệ quản trị viên để kiểm tra lớp được phân công." /></div></PortalSubpage>;
  return <PortalSubpage title="Nhật ký & báo cáo" description="Ghi lại từng buổi dạy, theo dõi chuyên cần và kết quả học phần." actions={<><ActionButton variant="secondary" disabled={!course || rangeInvalid} onClick={exportReport}><Download size={16} />Xuất Excel</ActionButton><ActionButton onClick={() => openLog()} disabled={!course?.lessons.length}><Plus size={16} />Ghi nhật ký</ActionButton></>}><div className="plt-panel mb-5"><div className="plt-toolbar mb-0"><label className="plt-field flex-1">Học phần<select value={classId} onChange={e => setClassId(e.target.value)} aria-label="Chọn học phần">{courses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>{tab !== "grades" && <><label className="plt-field">Từ ngày<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label className="plt-field">Đến ngày<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></>}</div>{rangeInvalid && <p role="alert" className="mt-3 text-xs text-rose-600">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}</div><SegmentedTabs value={tab} onChange={value => { setTab(value); setSearch(""); }} label="Quản lý học phần" items={[{ id: "logs", label: "Nhật ký", icon: <FileText size={16} /> }, { id: "absences", label: "Chuyên cần", icon: <CalendarDays size={16} /> }, { id: "grades", label: "Điểm số", icon: <BookOpen size={16} /> }]} /><div key={tab} className="animate-fade-up"><div className="plt-toolbar"><label className="plt-search"><Search size={16} /><input aria-label={tab === "logs" ? "Tìm nhật ký" : "Tìm sinh viên"} placeholder={tab === "logs" ? "Tìm chủ đề, nội dung hoặc ghi chú…" : "Tìm theo tên hoặc mã sinh viên…"} value={search} onChange={e => setSearch(e.target.value)} /></label>{tab === "absences" && <><label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" className="accent-[#49439c]" checked={onlyWarning} onChange={e => setOnlyWarning(e.target.checked)} />Chỉ hiện cảnh báo</label><ActionButton variant="secondary" onClick={() => { setSettings(course?.settings ?? defaultSettings); setSettingsOpen(true); }}><Settings2 size={15} />Ngưỡng vắng</ActionButton></>}</div>{tab === "logs" && <div className="plt-grid-main"><section>{logs.length ? <div className="plt-timeline">{logs.map(log => <div key={log.id} className="plt-timeline-entry"><details className={`plt-log-card ${highlight === log.id ? "is-updated" : ""}`} open={highlight === log.id || undefined}><summary><div><p className="mb-2 text-[10px] text-slate-400">{formatDate(log.date)} · {log.classId}</p><h3>{log.topic}</h3></div><div className="flex shrink-0 items-center gap-2"><span className="plt-pill">{log.periods ?? "—"} tiết</span><ChevronDown size={15} className="text-slate-400" /></div></summary><div className="plt-log-detail"><h4>Nội dung đã giảng</h4><p>{log.content}</p>{log.notes && <><h4>Ghi chú</h4><p>{log.notes}</p></>}{log.homework && <><h4>Bài tập / chuẩn bị</h4><p>{log.homework}</p></>}<div className="plt-log-actions"><ActionButton variant="secondary" onClick={() => openLog(log)}><Pencil size={13} />Sửa nhật ký</ActionButton><ActionButton variant="danger" onClick={() => setDeleting(log)}><Trash2 size={13} />Xóa</ActionButton></div></div></details></div>)}</div> : <div className="plt-panel"><EmptyState title="Mỗi buổi dạy, một dấu mốc" description="Bắt đầu nhật ký đầu tiên hoặc thay đổi bộ lọc để tra cứu lịch sử." action={<ActionButton onClick={() => openLog()} disabled={!course?.lessons.length}><Plus size={15} />Ghi nhật ký</ActionButton>} /></div>}</section><aside className="plt-panel h-fit"><span className="plt-eyebrow">TỔNG QUAN ĐANG XEM</span><h2 className="mt-2 text-lg font-semibold">{course?.name}</h2><div className="mt-6 grid grid-cols-2 gap-5"><div><p className="text-3xl font-semibold text-[#49439c]">{logs.length}</p><p className="mt-2 text-[11px] text-slate-400">Buổi đã ghi</p></div><div><p className="text-3xl font-semibold text-[#49439c]">{logs.reduce((n, log) => n + (log.periods ?? 0), 0)}</p><p className="mt-2 text-[11px] text-slate-400">Tiết thực hiện</p></div></div><div className="mt-7 border-t border-slate-100 pt-5 text-xs leading-7 text-slate-400">Nhật ký lưu nội dung, số tiết và ghi chú. Bấm vào một buổi để mở chi tiết và điều chỉnh.</div></aside></div>}{tab === "absences" && <section className="plt-panel"><div className="plt-panel-heading"><div><span className="plt-eyebrow">CHUYÊN CẦN HỌC PHẦN</span><h2>Số tiết & cảnh báo vắng</h2></div><span className="plt-pill plt-pill-warning">Cảnh báo từ {course?.settings.threshold}%</span></div><div className="mb-6 grid grid-cols-3 gap-4 rounded-xl bg-[#faf9fe] p-4">{[[days.length, "Buổi đã điểm danh"], [days.reduce((n, day) => n + day.periods, 0), "Tiết đã thực hiện"], [summaries.filter(row => row.warning).length, "Sinh viên cần chú ý"]].map(([value, label]) => <div key={label}><p className="text-2xl font-semibold text-[#49439c]">{value}</p><p className="mt-2 text-[10px] text-slate-400">{label}</p></div>)}</div><div className="plt-table-scroll"><table className="plt-table"><thead><tr><th>Sinh viên</th><th>Có mặt</th><th>Vắng</th><th>Có phép</th><th>Tỷ lệ vắng</th><th>Trạng thái</th></tr></thead><tbody>{summaries.map(row => <tr key={row.id}><td><strong>{row.fullName}</strong><small>{row.studentId}</small></td><td>{row.present} tiết</td><td>{row.absent} tiết</td><td>{row.excused} tiết</td><td className="min-w-[130px]"><span className="text-xs">{row.percentage}%</span><div className="mt-2"><Progress value={row.percentage} tone={row.warning ? "danger" : "brand"} /></div></td><td><span className={`plt-pill ${row.warning ? "plt-pill-danger" : "plt-pill-success"}`}>{row.warning ? "Chạm ngưỡng" : "Trong ngưỡng"}</span></td></tr>)}</tbody></table></div>{!summaries.length && <EmptyState kind="search" title="Không có kết quả phù hợp" description="Thử bỏ bộ lọc cảnh báo hoặc đổi từ khóa tìm kiếm." />}<p className="plt-info-strip mt-5"><Info size={14} />Tỷ lệ vắng = tiết vắng được tính / {course?.settings.totalPeriods} tiết học phần. {course?.settings.includeExcused ? "Có tính tiết vắng có phép." : "Không tính tiết vắng có phép."}</p></section>}{tab === "grades" && <section className="plt-panel"><div className="plt-panel-heading"><div><span className="plt-eyebrow">KẾT QUẢ HỌC TẬP</span><h2>Bảng điểm học phần</h2></div><span className="plt-pill">Thang điểm 10</span></div><div className="plt-table-scroll"><table className="plt-table"><thead><tr><th>Sinh viên</th><th>Quá trình</th><th>Điểm thi</th><th>Trạng thái</th></tr></thead><tbody>{roster.filter(row => (row.fullName + row.studentId).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))).map(student => <tr key={student.id}><td><strong>{student.fullName}</strong><small>{student.studentId}</small></td>{(["process", "exam"] as const).map(kind => <td key={kind}><input aria-label={(kind === "process" ? "Điểm quá trình " : "Điểm thi ") + student.fullName} className="plt-grade-input" type="number" min="0" max="10" step=".01" value={drafts[student.id + "|" + kind] ?? grades[student.id]?.[kind] ?? ""} onChange={e => setDrafts(old => ({ ...old, [student.id + "|" + kind]: e.target.value }))} onBlur={() => saveScore(student.id, kind)} /></td>)}<td><span className={`plt-pill ${grades[student.id]?.process !== undefined && grades[student.id]?.exam !== undefined ? "plt-pill-success" : "plt-pill-neutral"}`}>{grades[student.id]?.process !== undefined && grades[student.id]?.exam !== undefined ? "Đã đủ điểm" : "Đang cập nhật"}</span></td></tr>)}</tbody></table></div><p className="plt-info-strip mt-5"><Info size={14} />Điểm được lưu khi bạn rời ô nhập. Trọng số tổng kết theo đề cương học phần.</p></section>}</div><Drawer open={open} title={editing ? "Sửa nhật ký giảng dạy" : "Ghi nhật ký buổi dạy"} description="Lưu lại nội dung, số tiết và những điều cần theo dõi." onClose={closeLog}><form onSubmit={saveLog}><div className="plt-form-section"><div className="plt-form-grid"><label className="plt-field plt-form-span">Lớp học phần<select value={form.classId} onChange={e => { const target = courses.find(item => item.id === e.target.value); if (target) { const next = blankLog(target); setForm(old => ({ ...old, classId: target.id, lessonId: next.lessonId, periods: next.periods })); } }} required disabled={busy}>{courses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label><label className="plt-field">Buổi dạy<select required value={form.lessonId} disabled={busy} onChange={e => { const lesson = formCourse?.lessons.find(item => item.id === e.target.value); if (lesson) setForm(old => ({ ...old, lessonId: lesson.id, periods: lesson.periods })); }}><option value="">Chọn buổi học</option>{formCourse?.lessons.filter(lesson => !lesson.journal || lesson.journal.id === editing).map(lesson => <option value={lesson.id} key={lesson.id}>{formatDate(lesson.date)} · {getLessonTime(lesson)}</option>)}</select></label><label className="plt-field">Số tiết thực hiện<input required type="number" min="1" max="20" value={form.periods} onChange={e => setForm(old => ({ ...old, periods: Number(e.target.value) }))} /></label><label className="plt-field plt-form-span">Chủ đề buổi học<input required maxLength={180} value={form.topic} onChange={e => setForm(old => ({ ...old, topic: e.target.value }))} /></label><label className="plt-field plt-form-span">Nội dung đã giảng<textarea aria-label="Nội dung đã giảng" required rows={5} value={form.content} onChange={e => setForm(old => ({ ...old, content: e.target.value }))} /></label><label className="plt-field plt-form-span">Ghi chú<textarea aria-label="Ghi chú" rows={3} value={form.notes} placeholder="Tiến độ, điều chỉnh hoặc vấn đề cần theo dõi…" onChange={e => setForm(old => ({ ...old, notes: e.target.value }))} /></label><label className="plt-field plt-form-span">Bài tập / chuẩn bị<textarea aria-label="Bài tập / chuẩn bị" rows={3} value={form.homework} onChange={e => setForm(old => ({ ...old, homework: e.target.value }))} /></label></div></div><div className="plt-form-footer"><ActionButton type="button" variant="secondary" onClick={closeLog}>Hủy</ActionButton><ActionButton type="submit" success={saved} busy={busy} disabled={!form.lessonId}>Lưu nhật ký</ActionButton></div></form></Drawer><Drawer open={settingsOpen} title="Cấu hình chuyên cần" description="Quy định số tiết và ngưỡng cảnh báo cho học phần đang chọn." onClose={() => { if (!busy) setSettingsOpen(false); }}><form onSubmit={submitSettings}><div className="plt-form-section space-y-5"><label className="plt-field">Tổng số tiết học phần<input type="number" min="1" max="999" required value={settings.totalPeriods} onChange={e => setSettings(old => ({ ...old, totalPeriods: Number(e.target.value) }))} /></label><label className="plt-field">Cảnh báo từ tỷ lệ vắng (%)<input type="number" min="1" max="100" required value={settings.threshold} onChange={e => setSettings(old => ({ ...old, threshold: Number(e.target.value) }))} /></label><label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" className="accent-[#49439c]" checked={settings.includeExcused} onChange={e => setSettings(old => ({ ...old, includeExcused: e.target.checked }))} />Tính cả tiết vắng có phép vào ngưỡng</label></div><div className="plt-form-footer"><ActionButton type="submit" busy={busy}>Lưu cấu hình</ActionButton></div></form></Drawer><ConfirmDialog open={Boolean(deleting)} title="Xóa nhật ký?" description={`Xóa nhật ký “${deleting?.topic ?? ""}” khỏi lịch sử giảng dạy.`} onCancel={() => setDeleting(null)} onConfirm={removeJournal} busy={busy} confirmLabel="Xóa nhật ký" /></PortalSubpage>;
}
export function TeacherWorkspace() { return <RoleGate role="teacher"><Workspace /></RoleGate>; }
