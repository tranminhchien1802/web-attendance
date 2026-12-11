"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Download, Save, Search, Trash2, Upload } from "lucide-react";
import { ActionButton, useToast } from "@/components/ui/PortalUI";
import { fold, journalForm, previewJournals } from "@/lib/classSheets";
import { downloadClassForm } from "@/lib/classWorkbook";
import { formatDate } from "@/lib/presentation";
import { deleteTeachingLog, getLessonTime, getTeachingLogs, importTeachingLogs, portalError, type JournalEntry, type Lesson, type PortalClass } from "@/lib/portalData";
import { useUnsavedChanges } from "@/lib/usePortalData";
import { ClassImport } from "./ClassImport";
import { usePortalData } from "./PortalDataProvider";

function valuesFor(lesson: Lesson) {
  const log = lesson.journal;
  return {
    theory: log?.theoryPeriods?.toString() ?? "",
    practice: log?.practicePeriods?.toString() ?? "",
    topic: log?.topic ?? "",
    content: log?.content ?? "",
    notes: log?.notes ?? "",
    homework: log?.homework ?? "",
    headcount: log?.headcount?.toString() ?? "",
  };
}
type Draft = ReturnType<typeof valuesFor>;
type JournalRow = { lesson: Lesson; number: number; draft: Draft; edited: boolean };
export type JournalState = "idle" | "unsaved" | "busy";

function toEntry(lesson: Lesson, draft: Draft, confirmed: boolean | null): JournalEntry {
  const hasSplit = draft.theory !== "" || draft.practice !== "";
  const content = draft.content.trim();
  return {
    lessonId: lesson.id,
    theoryPeriods: hasSplit ? Number(draft.theory) : null,
    practicePeriods: hasSplit ? Number(draft.practice) : null,
    periods: hasSplit ? Number(draft.theory) + Number(draft.practice) : lesson.journal?.periods ?? lesson.periods,
    topic: draft.topic.trim() || Array.from(content.split("\n")[0]).slice(0, 255).join(""),
    content,
    notes: draft.notes.trim(),
    homework: draft.homework.trim(),
    headcount: draft.headcount === "" ? null : Number(draft.headcount),
    confirmed: confirmed ?? lesson.journal?.confirmed ?? false,
  };
}

function entryError(entry: JournalEntry, draft: Draft) {
  if (!entry.content) return "Nhập nội dung giảng dạy.";
  if (![draft.theory, draft.practice].every(value => value === "" || /^\d+$/.test(value)) || entry.periods < 1 || entry.periods > 20) {
    return "ST LT và ST TH phải là số nguyên không âm, tổng từ 1 đến 20 tiết.";
  }
  if (draft.headcount !== "" && (!/^\d+$/.test(draft.headcount) || Number(draft.headcount) > 99999)) {
    return "Sĩ số thực tế phải là số nguyên từ 0 đến 99.999.";
  }
  return "";
}

const weekdays = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const columns = ["STT", "Thứ", "Ngày", "Số tiết", "ST LT", "ST TH", "Nội dung", "Ghi chú"];
const semesterLabel = (value: string) => /^(hk\s*)?\d+$/i.test(value) ? "Học kỳ " + value.replace(/^hk\s*/i, "") : value;

function JournalGridRow({ row, error, disabled, onChange, onDelete }: {
  row: JournalRow; error?: string; disabled: boolean; onChange: (values: Partial<Draft>) => void; onDelete: () => void;
}) {
  const { lesson, number, draft, edited } = row;
  const day = weekdays[new Date(lesson.date + "T00:00:00Z").getUTCDay()];
  const rowLabel = "buổi " + number;
  return <tr id={"journal-row-" + lesson.id} className={error ? "journal-row-error" : undefined}>
    <th scope="row">{number}</th>
    <td>{day}</td>
    <td className="journal-date">
      <time dateTime={lesson.date}>{formatDate(lesson.date)}</time>
      <small>{getLessonTime(lesson)}{lesson.room && " · " + lesson.room}</small>
      {lesson.journal && <small>{lesson.journal.confirmed ? "Đã xác nhận" : "Chưa xác nhận"}</small>}
    </td>
    <td>{toEntry(lesson, draft, null).periods}</td>
    {(["theory", "practice"] as const).map(key => <td key={key}>
      <input type="number" min="0" max="20" step="1" inputMode="numeric" aria-label={(key === "theory" ? "ST LT " : "ST TH ") + rowLabel}
        value={draft[key]} disabled={disabled} onChange={event => onChange({ [key]: event.target.value })} />
    </td>)}
    <td>
      {draft.topic && <p className="journal-topic">{draft.topic}</p>}
      <textarea rows={3} maxLength={15000} aria-label={"Nội dung " + rowLabel} placeholder="Nhập nội dung bài giảng"
        disabled={disabled} value={draft.content} onChange={event => onChange({ content: event.target.value })} />
      {error && <p className="journal-error" role="alert">{error}</p>}
    </td>
    <td>
      <textarea rows={3} maxLength={5000} aria-label={"Ghi chú " + rowLabel} placeholder="Nhập ghi chú"
        disabled={disabled} value={draft.notes} onChange={event => onChange({ notes: event.target.value })} />
      <details className="journal-row-details">
        <summary>Chi tiết buổi dạy</summary>
        <label>Chủ đề<input maxLength={255} disabled={disabled} value={draft.topic} onChange={event => onChange({ topic: event.target.value })} /></label>
        <label>Sĩ số thực tế<input type="number" min="0" max="99999" disabled={disabled} value={draft.headcount} onChange={event => onChange({ headcount: event.target.value })} /></label>
        <label>Bài tập<textarea rows={2} maxLength={5000} disabled={disabled} value={draft.homework} onChange={event => onChange({ homework: event.target.value })} /></label>
        {lesson.journal && <ActionButton type="button" variant="ghost" disabled={disabled || edited} onClick={onDelete}><Trash2 size={14} />Xóa nhật ký</ActionButton>}
      </details>
    </td>
  </tr>;
}

export function TeachingJournal({ course, onCourse, onStateChange }: {
  course: PortalClass;
  onCourse: (id: string) => void;
  onStateChange: (state: JournalState) => void;
}) {
  const { courses, refresh } = usePortalData();
  const toast = useToast();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [confirmation, setConfirmation] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [from, setFrom] = useState(""), [to, setTo] = useState(""), [search, setSearch] = useState("");

  const years = Array.from(new Set(courses.map(item => item.academicYear))).sort().reverse();
  const yearCourses = courses.filter(item => item.academicYear === course.academicYear);
  const semesters = Array.from(new Set(yearCourses.map(item => item.semester))).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const termCourses = yearCourses.filter(item => item.semester === course.semester);
  const invalidRange = Boolean(from && to && from > to);
  const rows = course.lessons.map((lesson, index) => {
    const original = valuesFor(lesson);
    const draft = drafts[lesson.id] ?? original;
    return { lesson, number: index + 1, draft, edited: JSON.stringify(draft) !== JSON.stringify(original) };
  });
  const visibleRows = rows.filter(({ lesson, draft, edited }) => edited || (
    (!from || lesson.date >= from) && (!to || lesson.date <= to) &&
    fold([draft.topic, draft.content, draft.notes, draft.homework].join(" ")).includes(fold(search))
  ));
  const editedRows = rows.filter(row => row.edited);
  const confirmationRows = editedRows.length ? editedRows : visibleRows.filter(row => row.lesson.journal);
  const checked = confirmationRows.length > 0 && (confirmation ?? confirmationRows.every(row => row.lesson.journal?.confirmed));
  const pendingRows = confirmationRows.filter(({ lesson, edited }) => edited || (confirmation !== null && confirmation !== lesson.journal?.confirmed));
  const dirty = pendingRows.length > 0;
  const shownLessonIds = new Set(visibleRows.map(row => row.lesson.id));
  const logs = getTeachingLogs(course).filter(log => shownLessonIds.has(log.lessonId));

  useUnsavedChanges(dirty);
  useEffect(() => { onStateChange(busy || importing ? "busy" : dirty ? "unsaved" : "idle"); }, [dirty, busy, importing, onStateChange]);
  useEffect(() => () => onStateChange("idle"), [onStateChange]);

  function switchCourse(id: string) {
    if (id === course.id) return;
    if (dirty && !window.confirm("Bỏ các thay đổi chưa lưu để chuyển lớp học phần?")) return;
    onCourse(id);
  }

  function change(lesson: Lesson, values: Partial<Draft>) {
    setDrafts(current => ({ ...current, [lesson.id]: { ...(current[lesson.id] ?? valuesFor(lesson)), ...values } }));
    if (errors[lesson.id]) setErrors(current => ({ ...current, [lesson.id]: "" }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty || busy || importing) return;
    const invalid: Record<string, string> = {};
    const batch = pendingRows.map(({ lesson, number, draft }) => {
      const entry = toEntry(lesson, draft, confirmation);
      const error = entryError(entry, draft);
      if (error) invalid[lesson.id] = error;
      return { ...entry, row: number, journalId: lesson.journal?.id ?? null };
    });
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      document.getElementById("journal-row-" + Object.keys(invalid)[0])?.scrollIntoView({ block: "center" });
      return;
    }
    setBusy(true);
    try {
      await importTeachingLogs(course.id, batch);
      await refresh();
      setDrafts({});
      setConfirmation(null);
      toast("Đã lưu " + batch.length + " buổi dạy.");
    } catch (error) {
      toast(portalError(error, "Không lưu được nhật ký."), "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(lesson: Lesson) {
    if (busy || !lesson.journal || !window.confirm("Xóa nhật ký ngày " + formatDate(lesson.date) + "?")) return;
    setBusy(true);
    try {
      await deleteTeachingLog(lesson.journal.id);
      setDrafts(current => {
        const next = { ...current };
        delete next[lesson.id];
        return next;
      });
      await refresh();
      toast("Đã xóa nhật ký.");
    } catch (error) {
      toast(portalError(error, "Không xóa được nhật ký."), "error");
    } finally {
      setBusy(false);
    }
  }

  return <section className="work-panel journal-panel">
    <div className="work-toolbar journal-toolbar">
      <label className="plt-field">Năm học
        <select aria-label="Năm học" value={course.academicYear} disabled={busy || importing} onChange={event => {
          const choices = courses.filter(item => item.academicYear === event.target.value);
          const next = choices.find(item => item.semester === course.semester) ?? choices[0];
          if (next) switchCourse(next.id);
        }}>
          {years.map(year => <option key={year} value={year}>{year}</option>)}
        </select>
      </label>
      <label className="plt-field">Học kỳ
        <select aria-label="Học kỳ" value={course.semester} disabled={busy || importing} onChange={event => {
          const next = yearCourses.find(item => item.semester === event.target.value);
          if (next) switchCourse(next.id);
        }}>
          {semesters.map(term => <option key={term} value={term}>{semesterLabel(term)}</option>)}
        </select>
      </label>
      <label className="plt-field">Lớp học phần
        <select aria-label="Lớp học phần" value={course.id} disabled={busy || importing} onChange={event => switchCourse(event.target.value)}>
          {termCourses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
        </select>
      </label>
      <div className="work-actions">
        <ActionButton type="button" variant="secondary" disabled={busy || importing || !course.lessons.length} onClick={() => {
          if (dirty) toast("Lưu các thay đổi trên bảng trước khi nhập Excel.", "info");
          else setImporting(true);
        }}><Upload size={15} />Nhập Excel</ActionButton>
        <ActionButton type="button" variant="secondary" disabled={invalidRange || !logs.length}
          onClick={() => downloadClassForm(journalForm(course, logs)).catch(() => toast("Không xuất được Excel.", "error"))}>
          <Download size={15} />Xuất Excel
        </ActionButton>
      </div>
    </div>
    <div className="work-meta">
      {course.lecturer && <span>Giảng viên <b>{course.lecturer}</b></span>}
      <span>Sĩ số lớp <b>{course.studentCount}</b></span>
      {course.room && <span>Phòng mặc định <b>{course.room}</b></span>}
    </div>
    {importing && <ClassImport inline title="Nhập nhật ký giảng dạy" context={course.code + " · " + course.name}
      template={journalForm(course, [], true)} validate={data => previewJournals(data, course)}
      onApply={async values => { await importTeachingLogs(course.id, values); await refresh(); toast("Đã lưu " + values.length + " nhật ký buổi dạy."); }}
      submitLabel="Lưu nhật ký đã xem trước" onClose={() => setImporting(false)} />}
    <details className="journal-filters">
      <summary>Lọc theo ngày hoặc nội dung</summary>
      <div>
        <label className="plt-field">Từ ngày<input type="date" value={from} disabled={busy} onChange={event => setFrom(event.target.value)} /></label>
        <label className="plt-field">Đến ngày<input type="date" value={to} disabled={busy} onChange={event => setTo(event.target.value)} /></label>
        <label className="work-search"><Search size={15} /><input type="search" aria-label="Tìm nhật ký" placeholder="Tìm nội dung…" value={search} disabled={busy} onChange={event => setSearch(event.target.value)} /></label>
      </div>
      {invalidRange && <p role="alert" className="sheet-error">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}
    </details>
    <form noValidate onSubmit={save} onKeyDown={event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        event.currentTarget.requestSubmit();
      }
    }}>
      <div className="journal-scroll overflow-x-auto" role="region" tabIndex={0} aria-label="Bảng nhật ký giảng dạy">
        <table className="work-table journal-grid">
          <colgroup>{columns.map((name, index) => <col key={name} className={"journal-col-" + index} />)}</colgroup>
          <thead><tr>{columns.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
          <tbody>
            {visibleRows.map(row => <JournalGridRow key={row.lesson.id} row={row} disabled={busy || importing}
              error={errors[row.lesson.id]} onChange={values => change(row.lesson, values)} onDelete={() => remove(row.lesson)} />)}
            {!visibleRows.length && <tr><td colSpan={columns.length} className="journal-empty">
              {rows.length ? "Không tìm thấy buổi dạy phù hợp." : "Lớp chưa có lịch buổi dạy."}
            </td></tr>}
          </tbody>
        </table>
      </div>
      <div className="journal-footer">
        <div>
          <label className="journal-confirm"><input type="checkbox" checked={checked}
            ref={input => { if (input) input.indeterminate = confirmation === null && !checked && confirmationRows.some(row => row.lesson.journal?.confirmed); }}
            disabled={busy || importing || !confirmationRows.length} onChange={event => setConfirmation(event.target.checked)} />
            Giảng viên xác nhận buổi dạy
          </label>
          {confirmationRows.length > 0 && <small>Áp dụng cho {confirmationRows.length} {editedRows.length ? "buổi đang chỉnh sửa" : "buổi đã ghi đang hiển thị"}</small>}
        </div>
        <ActionButton type="submit" busy={busy} disabled={!dirty || importing}><Save size={16} />Lưu nhật ký</ActionButton>
      </div>
    </form>
  </section>;
}
