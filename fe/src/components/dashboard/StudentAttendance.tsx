"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, ClipboardCheck, History, QrCode, Search, Upload } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";
import { useSession } from "@/components/auth/SessionProvider";
import { ActionButton, Drawer, EmptyState, Progress, useToast } from "@/components/ui/PortalUI";
import { getAbsenceSummary, getLessonTime, getLocalDateKey, markPresentWithQr, portalError, type AttendanceStatus } from "@/lib/portalData";
import { readAttendancePosition } from "@/lib/attendanceLocation";
import { courseColor, formatDate } from "@/lib/presentation";
import { readQrImage } from "@/lib/readQrImage";
import { usePortalData } from "./PortalDataProvider";
import { PortalSubpage } from "./PortalSubpage";
type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
function CameraScanner({ open, onClose, onRead }: { open: boolean; onClose: () => void; onRead: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null), read = useRef(onRead);
  read.current = onRead;
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    setError(""); let stream: MediaStream | undefined, stopped = false, timer: ReturnType<typeof setTimeout>;
    const start = async () => {
      try {
        const Constructor = (window as unknown as { BarcodeDetector?: new (config: { formats: string[] }) => Detector }).BarcodeDetector;
        if (!Constructor) { setError("Trình duyệt này chưa hỗ trợ quét QR trực tiếp. Bạn có thể dùng camera điện thoại để đọc mã rồi nhập mã 16 ký tự."); return; }
        if (!navigator.mediaDevices?.getUserMedia) { setError("Camera cần kết nối an toàn HTTPS hoặc localhost. Bạn vẫn có thể nhập mã thủ công."); return; }
        const detector = new Constructor({ formats: ["qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped) { stream.getTracks().forEach(track => track.stop()); return; }
        if (video.current) { video.current.srcObject = stream; await video.current.play(); }
        const scan = async () => { if (stopped) return; try { if (video.current?.readyState === 4) { const codes = await detector.detect(video.current); if (codes[0]?.rawValue) { read.current(codes[0].rawValue); return; } } } catch { /* Retry detection on the next video frame. */ } if (!stopped) timer = setTimeout(scan, 300); };
        await scan();
      } catch { if (!stopped) setError("Không mở được camera. Hãy cấp quyền camera hoặc nhập mã thủ công."); }
    };
    void start();
    return () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach(track => track.stop()); };
  }, [open]);
  return <Drawer open={open} onClose={onClose} title="Quét mã QR" description="Đưa mã của giảng viên vào khung hình."><div className="p-6">{error ? <EmptyState title="Sử dụng mã nhập tay" description={error} kind="search" action={<ActionButton variant="secondary" onClick={onClose}>Quay lại nhập mã</ActionButton>} /> : <div className="relative overflow-hidden rounded-2xl bg-slate-950"><video ref={video} playsInline muted className="min-h-[300px] w-full object-cover" /><div className="pointer-events-none absolute inset-10 rounded-xl border-2 border-white/60" /></div>}</div></Drawer>;
}
const labels: Record<AttendanceStatus, string> = { present: "Có mặt", late: "Đi muộn", absent: "Vắng", excused: "Có phép" };
const tones: Record<AttendanceStatus, string> = { present: "success", late: "warning", absent: "danger", excused: "warning" };
const attendanceCode = /^[A-F0-9]{16}$/i;

function Attendance() {
  const { user } = useSession();
  const { courses, refresh } = usePortalData();
  const toast = useToast();
  const [selectedDate, setSelectedDate] = useState("");
  const [token, setToken] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [camera, setCamera] = useState(false);
  const [search, setSearch] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyCourse, setHistoryCourse] = useState("");
  const [busy, setBusy] = useState(false);
  const [readingImage, setReadingImage] = useState(false);
  const filePicker = useRef<HTMLInputElement>(null);
  const studentId = user?.studentId ?? "";
  const recorded = courses.flatMap(course => course.lessons.flatMap(lesson => {
    const status = lesson.records[studentId];
    return status ? [{ course, lesson, status }] : [];
  }));
  const recent = [...recorded].sort((a, b) => (b.lesson.attendanceUpdatedAt ?? 0) - (a.lesson.attendanceUpdatedAt ?? 0)
    || b.lesson.date.localeCompare(a.lesson.date)).slice(0, 3);
  const today = getLocalDateKey();
  const date = selectedDate || recent[0]?.lesson.date || today;
  const filtered = courses.filter(course => (course.name + course.code).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const sessions = filtered.flatMap(course => course.lessons.filter(lesson => lesson.date === date).map(lesson => ({ course, lesson })));
  const history = recorded.filter(({ course }) => !historyCourse || course.id === historyCourse)
    .sort((a, b) => b.lesson.date.localeCompare(a.lesson.date) || b.lesson.shiftStart - a.lesson.shiftStart);
  const present = sessions.filter(({ lesson }) => ["present", "late"].includes(lesson.records[studentId])).length;

  async function submit(value = token) {
    if (busy) return;
    if (!attendanceCode.test(value.trim())) {
      setMessage({ text: "Nhập đủ mã 16 ký tự được hiển thị bởi giảng viên.", ok: false });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const position = await readAttendancePosition().catch((error: Error) => {
        setMessage({ text: error.message, ok: false });
        return null;
      });
      if (!position) return;
      const result = await markPresentWithQr(value, position);
      setMessage({ text: result.message, ok: true });
      setSelectedDate(result.date);
      setSearch("");
      toast(result.message, result.duplicate ? "info" : "success");
      await refresh();
    } catch (error) {
      setMessage({ text: portalError(error, "Không ghi nhận được điểm danh. Vui lòng thử lại."), ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function scanImage(file: File) {
    if (busy || readingImage) return;
    setReadingImage(true);
    setMessage(null);
    try {
      const value = (await readQrImage(file))?.trim().toUpperCase();
      if (!value || !attendanceCode.test(value)) {
        setMessage({
          text: value ? "QR trong ảnh không phải mã điểm danh của hệ thống." : "Không tìm thấy mã QR trong ảnh. Hãy chọn ảnh rõ nét hơn.",
          ok: false,
        });
        return;
      }
      setToken(value);
      await submit(value);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Không đọc được ảnh QR. Vui lòng thử lại.", ok: false });
    } finally {
      setReadingImage(false);
    }
  }

  return <PortalSubpage title="Điểm danh của tôi" description="Xác nhận tham gia buổi học và theo dõi chuyên cần theo từng học phần.">
    <div className="plt-stack">
      <section className="plt-qr-panel">
        <div>
          <h2>Điểm danh bằng mã QR</h2>
          <p>Quét bằng camera, tải ảnh QR hoặc nhập mã 16 ký tự từ giảng viên.</p>
          <p>Khi xác nhận, vị trí thiết bị sẽ được lưu cho buổi học này để giảng viên phụ trách đối chiếu.</p>
          <form className="mt-5 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); void submit(); }}>
            <input aria-label="Mã QR" className="plt-input min-w-0 flex-1 font-mono tracking-widest" style={{ width: 230 }} placeholder="Mã QR 16 ký tự" autoComplete="off" maxLength={16} value={token} disabled={busy || readingImage} onChange={e => { setToken(e.target.value.toUpperCase().replace(/\s/g, "")); setMessage(null); }} required />
            <ActionButton type="submit" busy={busy && !readingImage} disabled={readingImage} success={Boolean(message?.ok)}><ClipboardCheck size={15} />Xác nhận</ActionButton>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ActionButton type="button" variant="secondary" disabled={busy || readingImage} onClick={() => setCamera(true)}><Camera size={15} />Quét bằng camera</ActionButton>
            <ActionButton type="button" variant="secondary" busy={readingImage} disabled={busy} onClick={() => filePicker.current?.click()}><Upload size={15} />Tải ảnh QR</ActionButton>
            <input ref={filePicker} type="file" accept="image/*" aria-label="Ảnh mã QR" hidden onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void scanImage(file);
            }} />
          </div>
          {busy && <p role="status" className="mt-3">Đang lấy vị trí và xác nhận điểm danh…</p>}
          {message && <div role={message.ok ? "status" : "alert"} className={"mt-4 rounded-xl border p-3 text-xs leading-6 " + (message.ok ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-rose-100 bg-rose-50 text-rose-700")}>
            {message.ok && <CheckCircle2 size={14} className="mr-2 inline" />}{message.text}
          </div>}
        </div>
        <div className="plt-qr-placeholder hidden sm:block"><QrCode size={94} strokeWidth={1} /></div>
      </section>
      <section className="plt-panel">
        <div className="plt-panel-heading">
          <h2>Kết quả buổi học</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="plt-pill plt-pill-success">Có mặt {present}/{sessions.length}</span>
            <ActionButton type="button" variant="secondary" onClick={() => { setHistoryCourse(""); setHistoryOpen(true); }}><History size={15} />Lịch sử chuyên cần</ActionButton>
          </div>
        </div>
        {recent.length > 0 && <section className="mb-5" aria-label="Kết quả mới cập nhật">
          <h3 className="mb-2 text-sm font-semibold">Kết quả mới cập nhật</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {recent.map(({ course, lesson, status }) => <button type="button" key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left hover:bg-slate-50" onClick={() => { setSelectedDate(lesson.date); setSearch(course.code); }}>
              <span className="text-sm font-medium">{course.name}<span className="block text-xs text-slate-500">{course.code} · {formatDate(lesson.date)} · {getLessonTime(lesson)}</span></span>
              <span className={"plt-pill plt-pill-" + tones[status]}>{labels[status]}</span>
            </button>)}
          </div>
        </section>}
        <div className="plt-toolbar">
          <label className="plt-search"><Search size={16} /><input aria-label="Tìm học phần điểm danh" placeholder="Tìm học phần…" value={search} onChange={e => setSearch(e.target.value)} /></label>
          <label className="plt-field"><input type="date" aria-label="Ngày xem điểm danh" value={date} onChange={e => { if (e.target.value) setSelectedDate(e.target.value); }} /></label>
          <ActionButton type="button" variant="secondary" onClick={() => { setSelectedDate(today); setSearch(""); }}>Hôm nay</ActionButton>
        </div>
        <div className="space-y-3">
          {sessions.map(({ course, lesson }) => {
            const status = lesson.records[studentId], summary = getAbsenceSummary(course)[0];
            return <article key={lesson.id} className="plt-lesson" style={{ "--course-color": courseColor(course.id) } as React.CSSProperties}>
              <div className="flex items-start justify-between gap-3">
                <div><span className="plt-lesson-time">{course.code} · {getLessonTime(lesson)}</span><h3>{course.name}</h3><p className="mt-2 text-[10px] text-slate-400">{formatDate(date)} · Phòng {lesson.room}</p></div>
                <span className={"plt-pill plt-pill-" + (status ? tones[status] : "neutral")}>{status ? labels[status] : "Chưa điểm danh"}</span>
              </div>
              {summary?.warning && <p className="mt-3 text-xs text-rose-600">Cần chú ý: đã đạt {summary.percentage}% tiết vắng theo cấu hình học phần.</p>}
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <div className="min-w-[100px] flex-1"><Progress value={summary?.rate ?? 0} tone={summary?.warning ? "warning" : "brand"} /></div>
                <span className="text-[10px] text-slate-400">{summary?.present ?? 0}/{summary?.total ?? 0} tiết có mặt</span>
              </div>
            </article>;
          })}
        </div>
        {!sessions.length && <EmptyState title="Không có buổi học phù hợp trong ngày" description="Chọn một kết quả mới cập nhật, ngày khác hoặc thay đổi từ khóa tìm kiếm." kind="calendar" />}
      </section>
    </div>
    <CameraScanner open={camera} onClose={() => setCamera(false)} onRead={value => { setToken(value.toUpperCase()); setCamera(false); void submit(value); }} />
    <Drawer open={historyOpen} title="Lịch sử chuyên cần" description="Toàn bộ kết quả điểm danh đã lưu của bạn." onClose={() => setHistoryOpen(false)}>
      <div className="p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <label className="plt-field">Học phần
            <select aria-label="Lọc lịch sử theo học phần" value={historyCourse} onChange={e => setHistoryCourse(e.target.value)}>
              <option value="">Tất cả học phần</option>
              {courses.map(course => <option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}
            </select>
          </label>
          <span className="plt-count-label" aria-live="polite">{history.length} kết quả</span>
        </div>
        <div className="space-y-2">
          {history.map(({ course, lesson, status }) => <article key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <div>
              <h3 className="text-sm font-semibold">{course.code} · {course.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{formatDate(lesson.date)} · {getLessonTime(lesson)} · {lesson.periods} tiết</p>
            </div>
            <span className={"plt-pill plt-pill-" + tones[status]}>{labels[status]}</span>
          </article>)}
        </div>
        {!history.length && <EmptyState title="Chưa có kết quả điểm danh" description="Lịch sử sẽ cập nhật khi giảng viên lưu kết quả buổi học." kind="calendar" />}
      </div>
    </Drawer>
  </PortalSubpage>;
}

export function StudentAttendance() {
  return <RoleGate role="student"><Attendance /></RoleGate>;
}
