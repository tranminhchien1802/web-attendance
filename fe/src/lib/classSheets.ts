import { getLessonTime, type AttendanceStatus, type JournalImportRow, type Lesson, type PortalClass, type TeachingLog } from "./portalData";
import { formatDate } from "./presentation";

export const statusLabels: Record<AttendanceStatus, string> = {
  present: "Có mặt", excused: "Vắng có phép", absent: "Vắng không phép", late: "Trễ",
};
export const attendanceColumns = ["STT", "MSSV", "Họ và tên", "Trạng thái", "Ghi chú"];
const legacyJournalColumns = ["Buổi", "Ngày dạy", "Phòng học", "Số tiết", "Chủ đề", "Nội dung giảng dạy", "Sĩ số thực tế", "Thiết bị / Ghi chú", "Bài tập", "Xác nhận"];
export const journalColumns = [...legacyJournalColumns, "ST LT", "ST TH"];
export type SheetRow = { line: number; cells: string[] };
export type SheetForm = {
  title: string; filename: string; metadata: (string | number)[][]; columns: string[];
  widths: number[]; data: (string | number)[][]; choices: { column: number; values: string[] }[];
  legacyColumns?: string[];
};
export type PreviewRow<T> = SheetRow & { error?: string; value?: T; action: string };
export type AttendanceEntry = { id: string; status: AttendanceStatus; note: string };
export const fold = (s: string) => s.trim().toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

function metadata(course: PortalClass) {
  return [
    ["Lớp học phần", course.code, "Môn học", course.name],
    ["Giảng viên", course.lecturer ?? "", "Học kỳ", course.semester + " · " + course.academicYear],
  ];
}

export function attendanceForm(course: PortalClass, lesson: Lesson, marks: Record<string, AttendanceStatus>, notes: Record<string, string>, template = false): SheetForm {
  const slot = course.lessons.findIndex(item => item.id === lesson.id) + 1;
  return {
    title: "BẢNG ĐIỂM DANH", filename: (template ? "Mau-" : "") + "Diem-danh-" + course.code + "-" + lesson.date + "-B" + slot,
    metadata: [...metadata(course), ["Buổi", slot, "Ngày / Ca dạy", formatDate(lesson.date) + " · " + getLessonTime(lesson)]],
    columns: attendanceColumns, widths: [16, 24, 32, 28, 42], choices: [{ column: 4, values: Object.values(statusLabels) }],
    data: course.roster.map((student, index) => [index + 1, student.studentId, student.fullName,
      template ? "" : statusLabels[marks[student.id]] ?? "", template ? "" : notes[student.id] ?? ""]),
  };
}

export function journalForm(course: PortalClass, logs: TeachingLog[], template = false): SheetForm {
  const selected = new Set(logs.map(log => log.lessonId));
  const confirmations = ["Chưa xác nhận", "Đã xác nhận"];
  return {
    title: "NHẬT KÝ GIẢNG DẠY", filename: (template ? "Mau-" : "") + "Nhat-ky-" + course.code,
    metadata: [...metadata(course), ["Phòng mặc định", course.room ?? "—"]],
    columns: journalColumns, legacyColumns: legacyJournalColumns, widths: [16, 24, 17, 11, 25, 44, 14, 27, 22, 20, 10, 10],
    choices: [{ column: 10, values: confirmations }],
    data: course.lessons.flatMap((lesson, index) => {
      if (!template && !selected.has(lesson.id)) return [];
      const log = template ? null : lesson.journal;
      return [[index + 1, formatDate(lesson.date), lesson.room, log?.periods ?? lesson.periods, log?.topic ?? "",
        log?.content ?? "", log?.headcount ?? "", log?.notes ?? "", log?.homework ?? "", log ? confirmations[Number(log.confirmed)] : "",
        log?.theoryPeriods ?? "", log?.practicePeriods ?? ""]];
    }),
  };
}

export function dataRows(rows: SheetRow[], form: SheetForm) {
  const headerIndex = rows.findIndex(row => fold(row.cells[0] ?? "") === fold(form.columns[0]) &&
    fold(row.cells[1] ?? "") === fold(form.columns[1]));
  if (headerIndex < 0) throw new Error("Thiếu tiêu đề bảng. Hãy dùng tệp mẫu có các cột " + form.columns.join(", ") + ".");
  const header = rows[headerIndex];
  const matches = (columns: string[]) => columns.every((name, i) => fold(header.cells[i] ?? "") === fold(name)) &&
    !header.cells.slice(columns.length).some(Boolean);
  const columns = matches(form.columns) ? form.columns : form.legacyColumns;
  if (!columns || !matches(columns)) {
    throw new Error("Dòng " + header.line + " sai thứ tự hoặc tên cột. Thứ tự đúng là " + form.columns.join(", ") + ".");
  }
  const preamble = rows.slice(0, headerIndex);
  for (const key of ["Lớp học phần", "Buổi"]) {
    const expected = form.metadata.find(row => row[0] === key);
    const actual = preamble.find(row => fold(row.cells[0] ?? "") === fold(key));
    if (expected && actual && (String(expected[1]) !== actual.cells[1] || (key === "Buổi" && expected[3] !== actual.cells[3]))) {
      throw new Error("Dòng " + actual.line + " thuộc lớp hoặc buổi khác với lựa chọn hiện tại.");
    }
  }
  return rows.slice(headerIndex + 1).filter(row => row.cells.some(Boolean)).map(row => {
    if (columns !== form.columns && row.cells.slice(columns.length).some(Boolean)) {
      throw new Error("Dòng " + row.line + " có dữ liệu trong cột chưa có tiêu đề.");
    }
    return row;
  });
}

function rowResult<T>(row: SheetRow, errors: string[], value?: T, action = "Cập nhật"): PreviewRow<T> {
  return { ...row, error: errors.join(" · "), value, action: errors.length ? "Cần sửa" : value ? action : "Bỏ qua" };
}

export function previewAttendance(rows: SheetRow[], course: PortalClass): PreviewRow<AttendanceEntry>[] {
  const roster = new Map(course.roster.map(student => [student.studentId, student]));
  const seen = new Set<string>();
  return rows.map(row => {
    const [stt, id, name, label = "", note = ""] = row.cells;
    const errors: string[] = [];
    if (row.cells.slice(attendanceColumns.length).some(Boolean)) errors.push("Thừa cột sau Ghi chú");
    if (stt && !/^[1-9]\d*$/.test(stt)) errors.push("STT phải là số nguyên dương");
    const student = roster.get(id);
    if (!student) errors.push("MSSV không thuộc lớp");
    if (student && fold(name ?? "") !== fold(student.fullName)) errors.push("Họ và tên không khớp MSSV");
    if (id && seen.has(id)) errors.push("MSSV lặp lại trong tệp");
    seen.add(id);
    const status = (Object.keys(statusLabels) as AttendanceStatus[]).find(key => fold(statusLabels[key]) === fold(label));
    if (!status && (label || note)) errors.push("Chọn " + Object.values(statusLabels).join(" / "));
    if (note.length > 255) errors.push("Ghi chú tối đa 255 ký tự");
    return rowResult(row, errors, status && student ? { id: student.id, status, note } : undefined);
  });
}

function isoDate(text: string) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  return match ? [match[3], match[2].padStart(2, "0"), match[1].padStart(2, "0")].join("-") : text;
}

export function previewJournals(rows: SheetRow[], course: PortalClass): PreviewRow<JournalImportRow>[] {
  const seen = new Set<string>();
  return rows.map(row => {
    const [slot, date = "", room, periods, topic = "", content = "", count = "", notes = "", homework = "", confirmation = "", theory = "", practice = ""] = row.cells;
    const lesson = course.lessons[Number(slot) - 1];
    const errors: string[] = [];
    if (row.cells.slice(journalColumns.length).some(Boolean)) errors.push("Thừa cột sau ST TH");
    if (!/^[1-9]\d*$/.test(slot) || !lesson) errors.push("Buổi không có trong lịch lớp");
    if (!date || !lesson || isoDate(date) !== lesson.date) errors.push("Ngày dạy không khớp lịch (dd/mm/yyyy)");
    if (lesson && fold(room ?? "") !== fold(lesson.room)) errors.push("Phòng học không khớp lịch");
    if (seen.has(slot)) errors.push("Buổi dạy lặp lại trong tệp");
    seen.add(slot);
    if (!/^\d+$/.test(periods) || Number(periods) < 1 || Number(periods) > 20) errors.push("Số tiết phải từ 1 đến 20");
    if (![topic, content, count, notes, homework, confirmation, theory, practice].some(Boolean)) return rowResult<JournalImportRow>(row, errors);
    const hasSplit = Boolean(theory || practice);
    if (hasSplit && (![theory, practice].every(value => /^\d+$/.test(value)) || Number(theory) + Number(practice) !== Number(periods))) {
      errors.push("Điền ST LT và ST TH bằng số nguyên không âm, tổng bằng Số tiết");
    }
    if (!topic || topic.length > 255) errors.push("Nhập chủ đề, tối đa 255 ký tự");
    if (!content || content.length > 15000) errors.push("Nhập nội dung, tối đa 15.000 ký tự");
    if (count && (!/^\d+$/.test(count) || Number(count) > 99999)) errors.push("Sĩ số phải là số nguyên từ 0 đến 99.999");
    if (notes.length > 5000 || homework.length > 5000) errors.push("Ghi chú và bài tập tối đa 5.000 ký tự mỗi ô");
    if (confirmation && !["chua xac nhan", "da xac nhan"].includes(fold(confirmation))) errors.push("Xác nhận phải là Đã xác nhận hoặc Chưa xác nhận");
    return rowResult(row, errors, lesson ? { row: row.line, lessonId: lesson.id, journalId: lesson.journal?.id ?? null,
      periods: Number(periods), topic, content, notes, homework, headcount: count ? Number(count) : null, confirmed: fold(confirmation) === "da xac nhan",
      ...(hasSplit ? { theoryPeriods: Number(theory), practicePeriods: Number(practice) } : {}) } : undefined,
      lesson?.journal ? "Cập nhật" : "Thêm mới");
  });
}
