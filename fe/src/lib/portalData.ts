import axiosClient from "./axiosClient";

export type AttendanceStatus = "present" | "absent" | "excused" | "late";
export type TeachingLog = {
  id: string;
  lessonId: string;
  classId: string;
  date: string;
  topic: string;
  content: string;
  homework: string;
  periods: number;
  notes: string;
};
export type QrAttendanceSession = { token: string; expiresAt: number; createdAt: number; closed: boolean };
export type GradeRecord = { process?: number; exam?: number };
export type AttendanceSettings = { totalPeriods: number; threshold: number; includeExcused: boolean };
export type RosterStudent = { id: string; studentId: string; fullName: string; email: string; faculty: string; major: string };
export type Lesson = {
  id: string;
  date: string;
  room: string;
  periods: number;
  shiftStart: number;
  shiftEnd: number;
  startTime: string | null;
  endTime: string | null;
  type: "regular" | "makeup";
  records: Record<string, AttendanceStatus>;
  attendanceUpdatedAt: number | null;
  qr: QrAttendanceSession | null;
  journal: Omit<TeachingLog, "lessonId" | "classId" | "date"> | null;
};
export type PortalClass = {
  id: string;
  name: string;
  code: string;
  room: string | null;
  faculty: string;
  studentCount: number;
  roster: RosterStudent[];
  grades: Record<string, GradeRecord>;
  settings: AttendanceSettings;
  lessons: Lesson[];
};

export async function fetchPortalClasses(signal: AbortSignal) {
  const response = await axiosClient.get<{ data: PortalClass[] }>("/portal", { signal });
  return response.data.data;
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

export function getNextLesson(course: PortalClass) {
  const today = getLocalDateKey();
  return course.lessons.find(lesson => lesson.date >= today) ?? course.lessons.at(-1);
}

export function getLessonTime(lesson: Lesson) {
  return lesson.startTime && lesson.endTime
    ? lesson.startTime + "–" + lesson.endTime
    : "Tiết " + lesson.shiftStart + "–" + lesson.shiftEnd;
}

export function getAttendanceDays(course?: PortalClass) {
  return course?.lessons.filter(lesson => Object.keys(lesson.records).length > 0) ?? [];
}

export function getTeachingLogs(course?: PortalClass) {
  if (!course) return [];
  return course.lessons.flatMap(lesson => lesson.journal ? [{
    ...lesson.journal, lessonId: lesson.id, classId: course.id, date: lesson.date,
  }] : []).reverse();
}

export function getAbsenceSummary(course?: PortalClass, from = "", to = "") {
  if (!course) return [];
  const days = getAttendanceDays(course).filter(day => (!from || day.date >= from) && (!to || day.date <= to));
  const { totalPeriods, threshold, includeExcused } = course.settings;
  return course.roster.map(student => {
    let present = 0, absent = 0, excused = 0, total = 0;
    for (const day of days) {
      const status = day.records[student.id];
      if (!status) continue;
      total += day.periods;
      if (status === "present" || status === "late") present += day.periods;
      if (status === "absent") absent += day.periods;
      if (status === "excused") excused += day.periods;
    }
    const counted = absent + (includeExcused ? excused : 0);
    const percentage = Math.round(counted * 1000 / totalPeriods) / 10;
    return { ...student, present, absent, excused, total, counted, percentage, warning: percentage >= threshold, rate: total ? Math.round(present * 100 / total) : 0 };
  });
}

const lessonPath = (id: string) => "/portal/lessons/" + encodeURIComponent(id);
const classPath = (id: string) => "/portal/classes/" + encodeURIComponent(id);

export async function saveClassAttendance(lessonId: string, records: Record<string, AttendanceStatus>, periods: number) {
  await axiosClient.post("/attendance-live", { operation: "manual", lessonId, periods, records });
}

export async function createQrAttendanceSession(lessonId: string, duration: number) {
  await axiosClient.post(lessonPath(lessonId) + "/qr", { duration });
}

export async function closeQrSession(lessonId: string, token: string) {
  await axiosClient.delete(lessonPath(lessonId) + "/qr", { data: { token } });
}

export async function markPresentWithQr(token: string) {
  const response = await axiosClient.post<{ date: string; message: string; duplicate: boolean }>("/attendance-live", { operation: "qr", token: token.trim() });
  return response.data;
}

export async function saveTeachingLog(entry: Omit<TeachingLog, "id" | "date" | "classId">, editingId?: string) {
  const response = editingId
    ? await axiosClient.patch<{ id: string }>("/portal/journals/" + encodeURIComponent(editingId), entry)
    : await axiosClient.post<{ id: string }>("/portal/journals", entry);
  return response.data;
}

export async function deleteTeachingLog(id: string) {
  await axiosClient.delete("/portal/journals/" + encodeURIComponent(id));
}

export async function saveClassGrade(classId: string, studentId: string, kind: "process" | "exam", value: number | undefined) {
  await axiosClient.patch(classPath(classId) + "/grades/" + encodeURIComponent(studentId), { kind, value: value ?? null });
}

export async function saveAttendanceSettings(classId: string, settings: AttendanceSettings) {
  await axiosClient.patch(classPath(classId) + "/attendance-settings", settings);
}

export function portalError(error: unknown, fallback: string) {
  const data = (error as { response?: { data?: { message?: string } } })?.response?.data;
  return data?.message || fallback;
}
