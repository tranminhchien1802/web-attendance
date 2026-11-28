"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Bell, CalendarPlus, Pencil, Plus, X } from "lucide-react";
import { RoleGate } from "@/components/RoleGate";
import { ActionButton, ConfirmDialog, Drawer, EmptyState, useToast } from "@/components/ui/PortalUI";
import {
  audienceLabels, cancelTimetableLesson, listAnnouncements, listFaculties, listTimetableClasses, listTimetableLessons,
  publicationDate, saveAnnouncement, saveTimetableLesson, type Announcement, type AnnouncementForm,
  type Audience, type LessonForm, type TimetableLesson,
} from "@/lib/administration";
import { getLocalDateKey, portalError } from "@/lib/portalData";
import { formatDate } from "@/lib/presentation";
import { PortalSubpage } from "./PortalSubpage";

function useQuery<T>(load: (signal: AbortSignal) => Promise<T>, enabled = true, interval = 0) {
  const [result, setResult] = useState<{ load: typeof load; data: T | null; error: string } | null>(null);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const request = new AbortController();
    let pending = false;
    async function fetchData() {
      if (pending) return;
      pending = true;
      try {
        const data = await load(request.signal);
        if (!request.signal.aborted) setResult({ load, data, error: "" });
      } catch (error) {
        if (!request.signal.aborted) setResult(old => ({
          load, data: old?.load === load ? old.data : null, error: portalError(error, "Chưa tải được dữ liệu."),
        }));
      } finally {
        pending = false;
      }
    }
    void fetchData();
    const timer = interval ? window.setInterval(() => {
      if (document.visibilityState === "visible") void fetchData();
    }, interval) : undefined;
    const onVisible = () => { if (document.visibilityState === "visible") void fetchData(); };
    if (interval) document.addEventListener("visibilitychange", onVisible);
    return () => {
      request.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, enabled, revision, interval]);
  const current = enabled && result?.load === load ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? "", loading: enabled && !current, refresh: () => refresh(n => n + 1) };
}

function QueryError({ message, retry }: { message: string; retry: () => void }) {
  if (!message) return null;
  return <div role="alert" className="plt-inline-error mb-4">{message} <button type="button" className="underline" onClick={retry}>Thử lại</button></div>;
}

const emptyAnnouncement: AnnouncementForm = { title: "", content: "", audience: "all", facultyId: null, publish: true };

function AnnouncementManager() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<AnnouncementForm | null>(null);
  const [editing, setEditing] = useState<number>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const faculties = useQuery(listFaculties);
  const posts = useQuery(useCallback(signal => listAnnouncements(true, page, 15, signal), [page]));

  function open(item?: Announcement) {
    setMessage("");
    setEditing(item?.id);
    setForm(item ? { title: item.title, content: item.content, audience: item.audience, facultyId: item.facultyId, publish: Boolean(item.publishedAt) } : emptyAnnouncement);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    setMessage("");
    setSaving(true);
    try {
      await saveAnnouncement(form, editing);
      setForm(null);
      setPage(1);
      posts.refresh();
      toast(form.publish ? "Đã lưu thông báo và hiển thị cho người nhận." : "Đã lưu bản nháp.");
    } catch (error) {
      setMessage(portalError(error, "Không lưu được thông báo."));
    } finally {
      setSaving(false);
    }
  }

  return <PortalSubpage title="Thông báo" description="Viết bài và chọn vai trò, khoa được xem." actions={<ActionButton onClick={() => open()}><Plus size={16} />Tạo thông báo</ActionButton>}>
    <section className="plt-panel">
      <QueryError message={posts.error} retry={posts.refresh} />
      {posts.loading && <p role="status">Đang tải thông báo…</p>}
      {posts.data?.data.length === 0 && <EmptyState title="Chưa có thông báo" description="Chọn Tạo thông báo để viết bài đầu tiên." />}
      <div className="space-y-3">
        {posts.data?.data.map(post => <article key={post.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
          <div className="min-w-0 break-words">
            <h2 className="font-semibold">{post.title}</h2>
            <p className="mt-1 text-xs text-slate-500">{audienceLabels[post.audience]} · {post.faculty ?? "Tất cả các khoa"} · {post.publishedAt ? publicationDate(post.publishedAt) : "Bản nháp"}</p>
          </div>
          <ActionButton variant="secondary" onClick={() => open(post)} aria-label={"Sửa thông báo " + post.title}><Pencil size={14} />Sửa</ActionButton>
        </article>)}
      </div>
      <PageControls page={page} lastPage={posts.data?.lastPage ?? 1} onChange={setPage} />
    </section>
    <Drawer open={Boolean(form)} title={editing ? "Sửa thông báo" : "Tạo thông báo"} onClose={() => { if (!saving) setForm(null); }}>
      {form && <form onSubmit={save}>
        <div className="plt-form-section space-y-4">
          {message && <div className="plt-inline-error" role="alert">{message}</div>}
          <label className="plt-field">Tiêu đề<input required value={form.title} maxLength={200} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
          <label className="plt-field">Nội dung<textarea required value={form.content} maxLength={10000} rows={8} onChange={e => setForm({ ...form, content: e.target.value })} /></label>
          <div className="plt-form-grid">
            <label className="plt-field">Đối tượng<select aria-label="Đối tượng" value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value as Audience })}>
              {Object.entries(audienceLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label className="plt-field">Khoa nhận<select aria-label="Khoa nhận" value={form.facultyId ?? ""} onChange={e => setForm({ ...form, facultyId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Tất cả các khoa</option>
              {faculties.data?.map(faculty => <option key={faculty.id} value={faculty.id}>{faculty.name}</option>)}
            </select></label>
            <label className="plt-field">Trạng thái<select aria-label="Trạng thái" value={form.publish ? "published" : "draft"} onChange={e => setForm({ ...form, publish: e.target.value === "published" })}>
              <option value="published">Đăng công khai cho người nhận</option><option value="draft">Bản nháp</option>
            </select></label>
          </div>
          <QueryError message={faculties.error} retry={faculties.refresh} />
        </div>
        <div className="plt-form-footer"><ActionButton type="submit" busy={saving}>{form.publish ? "Đăng thông báo" : "Lưu bản nháp"}</ActionButton></div>
      </form>}
    </Drawer>
  </PortalSubpage>;
}

function PageControls({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (page: number) => void }) {
  if (page === 1 && lastPage <= 1) return null;
  return <div className="plt-pagination mt-4">
    <ActionButton variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trang trước</ActionButton>
    <span>Trang {page}/{lastPage}</span>
    <ActionButton variant="secondary" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>Trang sau</ActionButton>
  </div>;
}

export function AnnouncementFeed({ preview = false }: { preview?: boolean }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Announcement>();
  const feed = useQuery(useCallback(signal => listAnnouncements(false, page, preview ? 3 : 15, signal), [page, preview]), true, 8000);
  const post = selected && feed.data?.data.find(item => item.id === selected.id);
  return <>
    <QueryError message={feed.error} retry={feed.refresh} />
    {feed.loading && <p role="status">Đang tải thông báo…</p>}
    {feed.data?.data.length === 0 && <EmptyState title="Chưa có thông báo" description="Thông báo được gửi tới bạn sẽ hiện ở đây." />}
    <div className="plt-activity-list">
      {feed.data?.data.map(item => <button key={item.id} type="button" className="plt-activity w-full text-left" onClick={() => setSelected(item)}>
        <span className="plt-activity-icon"><Bell size={16} /></span>
        <span className="min-w-0 break-words"><strong>{item.title}</strong><p>{item.faculty ?? "Tất cả các khoa"} · {item.publishedAt && publicationDate(item.publishedAt)}</p></span>
      </button>)}
    </div>
    {!preview && <PageControls page={page} lastPage={feed.data?.lastPage ?? 1} onChange={setPage} />}
    <Drawer open={Boolean(post)} title={post?.title ?? ""} description={post?.publishedAt ? publicationDate(post.publishedAt) : undefined} onClose={() => setSelected(undefined)}>
      <p className="whitespace-pre-wrap break-words p-6">{post?.content}</p>
    </Drawer>
  </>;
}

const statusLabels: Record<TimetableLesson["status"], string> = { scheduled: "Đã lên lịch", in_progress: "Đang học", completed: "Đã học", cancelled: "Đã hủy" };

function TimetableManager() {
  const toast = useToast();
  const [faculty, setFaculty] = useState(0);
  const [classId, setClassId] = useState(0);
  const [form, setForm] = useState<LessonForm | null>(null);
  const [editing, setEditing] = useState<number>();
  const [cancelling, setCancelling] = useState<TimetableLesson | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const faculties = useQuery(listFaculties);
  const classes = useQuery(useCallback(signal => listTimetableClasses(faculty, signal), [faculty]), Boolean(faculty));
  const lessons = useQuery(useCallback(signal => listTimetableLessons(classId, signal), [classId]), Boolean(classId));
  const course = classes.data?.find(item => item.id === classId);

  function open(lesson?: TimetableLesson) {
    setEditing(lesson?.id);
    setMessage("");
    setForm(lesson ? {
      date: lesson.date, room: lesson.room, startTime: lesson.startTime, endTime: lesson.endTime,
      shiftStart: lesson.shiftStart, periods: lesson.periods, type: lesson.type,
    } : { date: getLocalDateKey(), room: course?.room ?? "", startTime: "08:00", endTime: "09:30", shiftStart: 1, periods: 2, type: "regular" });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || !classId || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await saveTimetableLesson(classId, form, editing);
      setForm(null);
      lessons.refresh();
      toast("Đã cập nhật thời khóa biểu.");
    } catch (error) {
      setMessage(portalError(error, "Không lưu được buổi học."));
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!cancelling || busy) return;
    setBusy(true);
    try {
      await cancelTimetableLesson(cancelling.id);
      setCancelling(null);
      lessons.refresh();
      toast("Đã hủy buổi học.");
    } catch (error) {
      toast(portalError(error, "Không hủy được buổi học."), "error");
    } finally {
      setBusy(false);
    }
  }

  return <PortalSubpage title="Quản lý thời khóa biểu" description="Chọn khoa và lớp. Buổi học đã lưu hiện cho giảng viên phụ trách và sinh viên đăng ký lớp." actions={<ActionButton disabled={!course} onClick={() => open()}><CalendarPlus size={16} />Thêm buổi học</ActionButton>}>
    <div className="plt-panel">
      <div className="plt-form-grid mb-4">
        <label className="plt-field">Khoa<select aria-label="Khoa" value={faculty || ""} disabled={busy} onChange={e => { setFaculty(Number(e.target.value)); setClassId(0); }}>
          <option value="">Chọn khoa</option>{faculties.data?.map(item => <option key={item.id} value={item.id}>{item.faculty_code} · {item.name}</option>)}
        </select></label>
        <label className="plt-field">Lớp học phần<select aria-label="Lớp học phần" value={classId || ""} disabled={!classes.data?.length || busy} onChange={e => setClassId(Number(e.target.value))}>
          <option value="">{classes.loading ? "Đang tải lớp…" : "Chọn lớp"}</option>
          {classes.data?.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
        </select></label>
      </div>
      <QueryError message={faculties.error} retry={faculties.refresh} />
      <QueryError message={classes.error} retry={classes.refresh} />
      <QueryError message={lessons.error} retry={lessons.refresh} />
      {classes.data?.length === 0 && <EmptyState title="Khoa chưa có lớp" description="Chọn khoa có lớp học phần để tạo lịch." kind="calendar" />}
      {course && <h2 className="mb-4 font-semibold">{course.code} · {course.teacher} · {course.studentCount} sinh viên</h2>}
      {lessons.loading && <p role="status">Đang tải buổi học…</p>}
      {lessons.data?.length === 0 && <EmptyState title="Chưa có lịch" description="Thêm buổi học đầu tiên cho lớp." kind="calendar" />}
      {!!lessons.data?.length && <div className="plt-table-scroll"><table className="plt-table">
        <thead><tr><th>Ngày học</th><th>Thời gian</th><th>Phòng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody>{lessons.data.map(lesson => <tr key={lesson.id}>
          <td>{formatDate(lesson.date)}</td>
          <td>{lesson.startTime && lesson.endTime ? lesson.startTime + "–" + lesson.endTime : "Tiết " + lesson.shiftStart} · {lesson.periods} tiết{lesson.type === "makeup" && " · Học bù"}</td>
          <td>{lesson.room}</td><td>{statusLabels[lesson.status]}</td>
          <td>{lesson.editable ? <div className="flex flex-wrap gap-2">
            <ActionButton variant="secondary" onClick={() => open(lesson)}><Pencil size={13} />Sửa lịch</ActionButton>
            <ActionButton variant="danger" onClick={() => setCancelling(lesson)}><X size={13} />Hủy buổi</ActionButton>
          </div> : lesson.status === "scheduled" ? "Đã có dữ liệu" : "—"}</td>
        </tr>)}</tbody>
      </table></div>}
    </div>
    <Drawer open={Boolean(form)} title={editing ? "Sửa buổi học" : "Thêm buổi học"} description={course?.code + " · " + course?.name} onClose={() => { if (!busy) setForm(null); }}>
      {form && <form onSubmit={save}>
        <div className="plt-form-section">
          {message && <div className="plt-inline-error mb-4" role="alert">{message}</div>}
          <div className="plt-form-grid">
            <label className="plt-field">Ngày học<input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
            <label className="plt-field">Phòng học<input required maxLength={50} value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} /></label>
            <label className="plt-field">Giờ bắt đầu<input type="time" required value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} /></label>
            <label className="plt-field">Giờ kết thúc<input type="time" required value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} /></label>
            <label className="plt-field">Tiết bắt đầu<input type="number" min={1} max={20} required value={form.shiftStart || ""} onChange={e => setForm({ ...form, shiftStart: Number(e.target.value) })} /></label>
            <label className="plt-field">Số tiết<input type="number" min={1} max={20} required value={form.periods || ""} onChange={e => setForm({ ...form, periods: Number(e.target.value) })} /></label>
            <label className="plt-field">Loại buổi học<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as LessonForm["type"] })}><option value="regular">Chính khóa</option><option value="makeup">Học bù</option></select></label>
          </div>
        </div>
        <div className="plt-form-footer"><ActionButton type="submit" busy={busy}>Lưu buổi học</ActionButton></div>
      </form>}
    </Drawer>
    <ConfirmDialog open={Boolean(cancelling)} title="Hủy buổi học?" description="Buổi học sẽ không còn hiển thị trên lịch của giảng viên và sinh viên." onConfirm={cancel} onCancel={() => setCancelling(null)} busy={busy} confirmLabel="Xác nhận hủy buổi" />
  </PortalSubpage>;
}

export function AdminAnnouncements() {
  return <RoleGate role="admin"><AnnouncementManager /></RoleGate>;
}

export function AdminTimetable() {
  return <RoleGate role="admin"><TimetableManager /></RoleGate>;
}

export function PortalAnnouncements({ role }: { role: "teacher" | "student" }) {
  return <RoleGate role={role}><PortalSubpage title="Thông báo" description="Thông báo do quản trị viên gửi đến bạn."><section className="plt-panel"><AnnouncementFeed /></section></PortalSubpage></RoleGate>;
}
