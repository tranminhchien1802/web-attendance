"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BookOpen, CalendarDays, Download, FileText, Info, Search, Settings2 } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";

import { ActionButton, Drawer, EmptyState, Progress, SegmentedTabs, useToast } from "@/components/ui/PortalUI";
import { getAbsenceSummary, getAttendanceDays, portalError, saveAttendanceSettings, saveClassGrade, type AttendanceSettings } from "@/lib/portalData";

import { usePortalData } from "./PortalDataProvider";
import { exportRowsXlsx } from "@/lib/exportAttendanceXlsx";
import { PortalSubpage } from "./PortalSubpage";
import { TeachingJournal, type JournalState } from "./TeachingJournal";
const defaultSettings: AttendanceSettings = { totalPeriods: 45, threshold: 20, includeExcused: false };
function Workspace() {
  const { courses, refresh } = usePortalData();
  const toast = useToast();
  const [classId, setClassId] = useState(""), [tab, setTab] = useState("logs"), [from, setFrom] = useState(""), [to, setTo] = useState(""), [search, setSearch] = useState(""), [onlyWarning, setOnlyWarning] = useState(false);
  const [ready, setReady] = useState(false);
  const [journalState, setJournalState] = useState<JournalState>("idle");
  const [settingsOpen, setSettingsOpen] = useState(false), [settings, setSettings] = useState<AttendanceSettings>(defaultSettings);
  const [busy, setBusy] = useState(false);
  const pendingGrades = useRef(new Set<string>());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!courses.length) return;
    const saved = sessionStorage.getItem("plt:journal-class");
    setClassId(current => courses.some(course => course.id === current)
      ? current : courses.find(course => course.id === saved)?.id ?? courses[0].id);
    setReady(true);
  }, [courses]);
  useEffect(() => { if (ready && classId) sessionStorage.setItem("plt:journal-class", classId); }, [ready, classId]);
  useEffect(() => { const requested = new URLSearchParams(window.location.search).get("tab"); if (requested && ["logs", "absences", "grades"].includes(requested)) setTab(requested); }, []);
  useEffect(() => { setDrafts({}); }, [classId]);
  const course = courses.find(item => item.id === classId);
  const rangeInvalid = Boolean(from && to && from > to);
  const summaries = getAbsenceSummary(course, from, to).filter(row => (!onlyWarning || row.warning) && (row.fullName + row.studentId).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const roster = course?.roster ?? [], grades = course?.grades ?? {}, days = getAttendanceDays(course).filter(day => (!from || day.date >= from) && (!to || day.date <= to));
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
  const exportReport = () => {
    if (!course || rangeInvalid) return;
    const range = "PLT SOLUTIONS | " + course.code + " | " + (from || "Tất cả ngày") + " → " + (to || "hiện tại");
    if (tab === "absences") exportRowsXlsx("Chuyen-can-" + course.code + ".xlsx", "BÁO CÁO CHUYÊN CẦN · " + course.name, ["STT", "Mã sinh viên", "Họ và tên", "Tiết có mặt", "Tiết vắng", "Tiết có phép", "% vắng", "Cảnh báo"], summaries.map((row, i) => [i + 1, row.studentId, row.fullName, row.present, row.absent, row.excused, row.percentage, row.warning ? "Chạm ngưỡng" : "Bình thường"]), range + " | Tổng tiết: " + course.settings.totalPeriods + " | Ngưỡng: " + course.settings.threshold + "%");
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
  if (!ready || !course) return <PortalSubpage title="Nhật ký giảng dạy" description=""><div className="plt-panel" role="status">Đang tải danh sách lớp…</div></PortalSubpage>;
  return <PortalSubpage title={tab === "logs" ? "Nhật ký giảng dạy" : "Nhật ký & báo cáo"} description="" actions={tab !== "logs" && <ActionButton variant="secondary" disabled={!course || rangeInvalid} onClick={exportReport}><Download size={16} />Xuất Excel</ActionButton>}>
    <SegmentedTabs value={tab} onChange={value => {
      if (value === tab || journalState === "busy") return;
      if (journalState === "unsaved" && !window.confirm("Bỏ các thay đổi nhật ký chưa lưu để chuyển tab?")) return;
      setTab(value);
      setSearch("");
    }} label="Quản lý học phần" items={[{ id: "logs", label: "Nhật ký", icon: <FileText size={16} /> }, { id: "absences", label: "Chuyên cần", icon: <CalendarDays size={16} /> }, { id: "grades", label: "Điểm số", icon: <BookOpen size={16} /> }]} />
    {tab === "logs" && course && <TeachingJournal key={course.id} course={course} onCourse={setClassId} onStateChange={setJournalState} />}
    {tab !== "logs" && <div key={tab} className="animate-fade-up">
      <div className="plt-toolbar"><label className="plt-field flex-1">Học phần<select value={classId} onChange={e => setClassId(e.target.value)} aria-label="Chọn học phần">{courses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
        {tab === "absences" && <><label className="plt-field">Từ ngày<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label className="plt-field">Đến ngày<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></>}</div>
      {tab === "absences" && rangeInvalid && <p role="alert">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}
      <div className="plt-toolbar"><label className="plt-search"><Search size={16} /><input aria-label="Tìm sinh viên" placeholder="Tìm theo tên hoặc mã sinh viên…" value={search} onChange={e => setSearch(e.target.value)} /></label>{tab === "absences" && <><label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" className="accent-[#49439c]" checked={onlyWarning} onChange={e => setOnlyWarning(e.target.checked)} />Chỉ hiện cảnh báo</label><ActionButton variant="secondary" onClick={() => { setSettings(course?.settings ?? defaultSettings); setSettingsOpen(true); }}><Settings2 size={15} />Ngưỡng vắng</ActionButton></>}</div>{tab === "absences" && <section className="plt-panel"><div className="plt-panel-heading"><div><span className="plt-eyebrow">CHUYÊN CẦN HỌC PHẦN</span><h2>Số tiết & cảnh báo vắng</h2></div><span className="plt-pill plt-pill-warning">Cảnh báo từ {course?.settings.threshold}%</span></div><div className="mb-6 grid grid-cols-3 gap-4 rounded-xl bg-[#faf9fe] p-4">{[[days.length, "Buổi đã điểm danh"], [days.reduce((n, day) => n + day.periods, 0), "Tiết đã thực hiện"], [summaries.filter(row => row.warning).length, "Sinh viên cần chú ý"]].map(([value, label]) => <div key={label}><p className="text-2xl font-semibold text-[#49439c]">{value}</p><p className="mt-2 text-[10px] text-slate-400">{label}</p></div>)}</div><div className="plt-table-scroll"><table className="plt-table"><thead><tr><th>Sinh viên</th><th>Có mặt</th><th>Vắng</th><th>Có phép</th><th>Tỷ lệ vắng</th><th>Trạng thái</th></tr></thead><tbody>{summaries.map(row => <tr key={row.id}><td><strong>{row.fullName}</strong><small>{row.studentId}</small></td><td>{row.present} tiết</td><td>{row.absent} tiết</td><td>{row.excused} tiết</td><td className="min-w-[130px]"><span className="text-xs">{row.percentage}%</span><div className="mt-2"><Progress value={row.percentage} tone={row.warning ? "danger" : "brand"} /></div></td><td><span className={`plt-pill ${row.warning ? "plt-pill-danger" : "plt-pill-success"}`}>{row.warning ? "Chạm ngưỡng" : "Trong ngưỡng"}</span></td></tr>)}</tbody></table></div>{!summaries.length && <EmptyState kind="search" title="Không có kết quả phù hợp" description="Thử bỏ bộ lọc cảnh báo hoặc đổi từ khóa tìm kiếm." />}<p className="plt-info-strip mt-5"><Info size={14} />Tỷ lệ vắng = tiết vắng được tính / {course?.settings.totalPeriods} tiết học phần. {course?.settings.includeExcused ? "Có tính tiết vắng có phép." : "Không tính tiết vắng có phép."}</p></section>}{tab === "grades" && <section className="plt-panel"><div className="plt-panel-heading"><div><span className="plt-eyebrow">KẾT QUẢ HỌC TẬP</span><h2>Bảng điểm học phần</h2></div><span className="plt-pill">Thang điểm 10</span></div><div className="plt-table-scroll"><table className="plt-table"><thead><tr><th>Sinh viên</th><th>Quá trình</th><th>Điểm thi</th><th>Trạng thái</th></tr></thead><tbody>{roster.filter(row => (row.fullName + row.studentId).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))).map(student => <tr key={student.id}><td><strong>{student.fullName}</strong><small>{student.studentId}</small></td>{(["process", "exam"] as const).map(kind => <td key={kind}><input aria-label={(kind === "process" ? "Điểm quá trình " : "Điểm thi ") + student.fullName} className="plt-grade-input" type="number" min="0" max="10" step=".01" value={drafts[student.id + "|" + kind] ?? grades[student.id]?.[kind] ?? ""} onChange={e => setDrafts(old => ({ ...old, [student.id + "|" + kind]: e.target.value }))} onBlur={() => saveScore(student.id, kind)} /></td>)}<td><span className={`plt-pill ${grades[student.id]?.process !== undefined && grades[student.id]?.exam !== undefined ? "plt-pill-success" : "plt-pill-neutral"}`}>{grades[student.id]?.process !== undefined && grades[student.id]?.exam !== undefined ? "Đã đủ điểm" : "Đang cập nhật"}</span></td></tr>)}</tbody></table></div><p className="plt-info-strip mt-5"><Info size={14} />Điểm được lưu khi bạn rời ô nhập. Trọng số tổng kết theo đề cương học phần.</p></section>}</div>}
    <Drawer open={settingsOpen} title="Cấu hình chuyên cần" description="Quy định số tiết và ngưỡng cảnh báo cho học phần đang chọn." onClose={() => { if (!busy) setSettingsOpen(false); }}><form onSubmit={submitSettings}><div className="plt-form-section space-y-5"><label className="plt-field">Tổng số tiết học phần<input type="number" min="1" max="999" required value={settings.totalPeriods} onChange={e => setSettings(old => ({ ...old, totalPeriods: Number(e.target.value) }))} /></label><label className="plt-field">Cảnh báo từ tỷ lệ vắng (%)<input type="number" min="1" max="100" required value={settings.threshold} onChange={e => setSettings(old => ({ ...old, threshold: Number(e.target.value) }))} /></label><label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" className="accent-[#49439c]" checked={settings.includeExcused} onChange={e => setSettings(old => ({ ...old, includeExcused: e.target.checked }))} />Tính cả tiết vắng có phép vào ngưỡng</label></div><div className="plt-form-footer"><ActionButton type="submit" busy={busy}>Lưu cấu hình</ActionButton></div></form></Drawer></PortalSubpage>;
}
export function TeacherWorkspace() { return <RoleGate role="teacher"><Workspace /></RoleGate>; }
