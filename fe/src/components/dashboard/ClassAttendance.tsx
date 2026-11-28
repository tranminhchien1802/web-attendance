"use client";
import { useEffect, useState } from "react";
import { Check, ClipboardCheck, Copy, Download, Info, LockKeyhole, QrCode, RefreshCw, Save, Search, Users } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";
import { usePortalData } from "./PortalDataProvider";
import { ActionButton, EmptyState, useToast } from "@/components/ui/PortalUI";
import { closeQrSession, createQrAttendanceSession, getLessonTime, getNextLesson, portalError, saveClassAttendance, type AttendanceStatus, type Lesson, type PortalClass } from "@/lib/portalData";
import { useUnsavedChanges } from "@/lib/usePortalData";
import { exportAttendanceXlsx } from "@/lib/exportAttendanceXlsx";
import { formatDate } from "@/lib/presentation";
import { PortalSubpage } from "./PortalSubpage";
import { QrCode as QrImage } from "./QrCode";
const options: { value: AttendanceStatus; label: string }[] = [{ value: "present", label: "Có mặt" }, { value: "late", label: "Đi muộn" }, { value: "absent", label: "Vắng" }, { value: "excused", label: "Có phép" }];
function StatusChoices({ value, onChange, disabled }: { value?: AttendanceStatus; onChange: (value: AttendanceStatus) => void; disabled: boolean }) { return <div className="plt-status-buttons">{options.map(option => <button type="button" disabled={disabled} key={option.value} className={option.value} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{value === option.value && <Check size={11} className="mr-1 inline" />}{option.label}</button>)}</div>; }
function AttendanceContent({ classId }: { classId: string }) {
  const { courses } = usePortalData();
  const [selectedId, setSelectedId] = useState("");
  const course = courses.find(item => item.id.toLowerCase() === classId.toLowerCase());
  const lesson = course && (course.lessons.find(item => item.id === selectedId) ?? getNextLesson(course));
  if (!course || !lesson) {
    return <PortalSubpage title="Điểm danh buổi học" description="Chọn lớp có lịch giảng dạy để mở điểm danh."><div className="plt-panel">
      <EmptyState title={course ? "Lớp chưa có lịch" : "Không tìm thấy lớp được phân công"} description="Kiểm tra danh sách lớp và lịch giảng dạy." />
    </div></PortalSubpage>;
  }
  return <LessonAttendance key={lesson.id} course={course} lesson={lesson} onSelect={setSelectedId} />;
}

function LessonAttendance({ course, lesson, onSelect }: { course: PortalClass; lesson: Lesson; onSelect: (id: string) => void }) {
  const { refresh } = usePortalData();
  const toast = useToast();
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});
  const [periodDraft, setPeriodDraft] = useState<string>();
  const [duration, setDuration] = useState(10), [search, setSearch] = useState(""), [filter, setFilter] = useState("all");
  const [now, setNow] = useState(Date.now()), [saved, setSaved] = useState(false), [busy, setBusy] = useState(false);
  const { roster } = course;
  const { date, qr: session, records } = lesson;
  const periods = periodDraft ?? String(lesson.periods), marks = { ...records, ...draft };
  const dirty = Object.keys(draft).some(id => draft[id] !== records[id]) || periods !== String(lesson.periods);
  useUnsavedChanges(dirty);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);
  const seconds = session ? Math.max(0, Math.ceil((session.expiresAt - now) / 1000)) : 0, closed = !session || session.closed || seconds <= 0, warning = !closed && seconds <= 60;
  const fraction = session ? Math.min(1, Math.max(0, (session.expiresAt - now) / Math.max(1, session.expiresAt - session.createdAt))) : 0;
  const counts = { present: roster.filter(row => marks[row.id] === "present" || marks[row.id] === "late").length, absent: roster.filter(row => marks[row.id] === "absent").length, excused: roster.filter(row => marks[row.id] === "excused").length };
  const filtered = roster.filter(row => (row.fullName + row.studentId).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) && (filter === "all" || (filter === "unmarked" ? !marks[row.id] : marks[row.id] === filter)));
  const change = (id: string, status: AttendanceStatus) => { setDraft(old => ({ ...old, [id]: status })); setSaved(false); };
  async function update(action: () => Promise<void>, fallback: string) {
    setBusy(true);
    try {
      await action();
      await refresh();
    } catch (error) {
      toast(portalError(error, fallback), "error");
    } finally {
      setBusy(false);
    }
  }
  const save = () => update(async () => {
    await saveClassAttendance(lesson.id, draft, Number(periods));
    setDraft({});
    setPeriodDraft(undefined);
    setSaved(true);
    toast("Đã lưu điểm danh · " + course.code + " · " + formatDate(date));
  }, "Không lưu được điểm danh.");
  const create = () => update(async () => {
    await createQrAttendanceSession(lesson.id, duration);
    setNow(Date.now());
    toast("Đã mở phiên QR. Mã trước của buổi này hết hiệu lực.");
  }, "Không tạo được mã QR.");
  const close = () => session && update(async () => {
    await closeQrSession(lesson.id, session.token);
    toast("Đã đóng phiên điểm danh QR.");
  }, "Không đóng được phiên QR.");
  const download = () => { try { exportAttendanceXlsx(course.name, course.code, date, roster.map(student => ({ ...student, status: marks[student.id] }))); toast(dirty ? "Đã xuất bảng đang xem, gồm thay đổi chưa lưu." : "Đã chuẩn bị file điểm danh Excel."); } catch { toast("Không xuất được báo cáo.", "error"); } };
  return <PortalSubpage title="Điểm danh buổi học" description={course.name + " · " + course.code + " · Phòng " + lesson.room} actions={<ActionButton variant="secondary" onClick={download}><Download size={16} />Xuất Excel</ActionButton>}><div className="plt-stack"><section className="plt-panel"><div className="plt-toolbar mb-0"><label className="plt-field">Buổi điểm danh<select value={lesson.id} disabled={busy} onChange={e => { if (!dirty || window.confirm("Bạn có thay đổi chưa lưu. Đổi buổi điểm danh?")) onSelect(e.target.value); }}>{course.lessons.map(slot => <option key={slot.id} value={slot.id}>{formatDate(slot.date)} · {getLessonTime(slot)} · {slot.room}</option>)}</select></label><label className="plt-field">Số tiết buổi học<input type="number" min="1" max="20" value={periods} disabled={busy} onChange={e => setPeriodDraft(e.target.value)} /></label><div className="ml-auto flex flex-wrap gap-2"><span className="plt-pill plt-pill-success">Có mặt {counts.present}/{roster.length}</span><span className="plt-pill plt-pill-danger">Vắng {counts.absent}</span><span className="plt-pill plt-pill-warning">Có phép {counts.excused}</span></div></div></section><section className="plt-qr-panel"><div><span className={`plt-pill ${closed ? "plt-pill-neutral" : warning ? "plt-pill-warning" : "plt-pill-success"}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{!session ? "Chưa mở phiên" : session.closed ? "Phiên đã đóng" : seconds <= 0 ? "Mã đã hết hạn" : warning ? "Sắp hết hạn" : "Đang mở điểm danh"}</span><h2>Một mã QR cho buổi học</h2><p>Sinh viên nhập mã để ghi nhận có mặt. Bạn có thể điều chỉnh kết quả ngay trong danh sách bên dưới.</p>{session && <div className="plt-qr-token">{session.token}</div>}<div className="plt-qr-controls"><select className="plt-input" style={{ width: 125 }} aria-label="Thời hạn mã QR" value={duration} onChange={e => setDuration(Number(e.target.value))}>{[1, 5, 10, 15].map(n => <option key={n} value={n}>{n} phút</option>)}</select><ActionButton onClick={create} disabled={busy}>{session ? <RefreshCw size={15} /> : <QrCode size={15} />}{session ? "Tạo lại mã" : "Tạo mã QR"}</ActionButton>{session && !closed && <ActionButton variant="secondary" onClick={close} disabled={busy}><LockKeyhole size={14} />Đóng phiên</ActionButton>}</div>{session && !closed && <button className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#49439c]" onClick={() => { navigator.clipboard.writeText(session.token).then(() => toast("Đã sao chép mã QR.")).catch(() => toast("Không sao chép được. Bạn có thể chọn mã để sao chép thủ công.", "error")); }}><Copy size={12} />Sao chép mã</button>}</div><div className="plt-qr-visual">{session ? <><div className={`plt-qr-clock ${warning ? "is-warning" : ""} ${closed ? "is-closed" : ""}`}><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="104" /><circle cx="110" cy="110" r="104" strokeDasharray="653.45" strokeDashoffset={653.45 * (1 - fraction)} /></svg><div className="plt-qr-code"><QrImage value={session.token} size={178} /></div>{closed && <span className="absolute rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-500">{session.closed ? "Đã đóng" : "Hết hạn"}</span>}</div><span className="plt-qr-timer">{closed ? "Tạo mã mới để tiếp tục" : String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0") + " còn lại"}</span></> : <div className="plt-qr-placeholder"><QrCode size={100} strokeWidth={1} /></div>}</div></section><section className="plt-panel"><div className="plt-panel-heading"><div><span className="plt-eyebrow">ĐIỂM DANH</span><h2>Danh sách sinh viên</h2></div><span className="plt-count-label flex items-center gap-1"><Users size={13} />{roster.length} sinh viên</span></div><div className="plt-toolbar"><label className="plt-search"><Search size={16} /><input aria-label="Tìm sinh viên" placeholder="Tìm theo tên hoặc mã sinh viên…" value={search} onChange={e => setSearch(e.target.value)} /></label><select className="plt-input" style={{ width: 165 }} aria-label="Lọc điểm danh" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tất cả trạng thái</option><option value="present">Có mặt</option><option value="absent">Vắng</option><option value="excused">Có phép</option><option value="late">Đi muộn</option><option value="unmarked">Chưa điểm danh</option></select><ActionButton variant="secondary" disabled={busy} onClick={() => { setDraft(Object.fromEntries(roster.map(row => [row.id, "present" as const]))); setSaved(false); }}><ClipboardCheck size={14} />Tất cả có mặt</ActionButton></div><div className="plt-table-scroll plt-desktop-roster"><table className="plt-table"><thead><tr><th>Mã sinh viên</th><th>Họ và tên</th><th>Email</th><th>Trạng thái</th></tr></thead><tbody>{filtered.map(student => <tr key={student.id} className={marks[student.id] === "present" && !draft[student.id] ? "is-updated" : ""}><td>{student.studentId}</td><td><strong>{student.fullName}</strong></td><td>{student.email}</td><td><StatusChoices disabled={busy} value={marks[student.id]} onChange={value => change(student.id, value)} /></td></tr>)}</tbody></table></div><div className="plt-mobile-roster">{filtered.map(student => <article key={student.id}><header><div><strong>{student.fullName}</strong><small>{student.studentId}</small></div><span className="plt-avatar">{student.fullName.split(" ").slice(-2).map(p => p[0]).join("")}</span></header><StatusChoices disabled={busy} value={marks[student.id]} onChange={value => change(student.id, value)} /></article>)}</div>{!filtered.length && <EmptyState kind="search" title="Không có sinh viên phù hợp" description="Thay đổi bộ lọc hoặc từ khóa để xem danh sách." />}<div className="plt-attendance-save mt-4"><p className="plt-info-strip"><Info size={13} />{dirty ? "Có thay đổi chưa lưu." : saved ? "Kết quả đã được lưu." : "Thay đổi trạng thái rồi lưu để cập nhật kết quả."}</p><ActionButton onClick={save} success={saved} disabled={busy || !dirty || !Number.isInteger(Number(periods)) || Number(periods) < 1 || Number(periods) > 20}><Save size={15} />{saved && !dirty ? "Đã lưu điểm danh" : "Lưu điểm danh"}</ActionButton></div></section></div></PortalSubpage>;
}
export function ClassAttendance({ classId }: { classId: string }) { return <RoleGate role="teacher"><AttendanceContent classId={classId} /></RoleGate>; }
