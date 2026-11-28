import axiosClient from "./axiosClient";

export type FacultyOption = { id: number; name: string; faculty_code: string; is_active: boolean };
export type Audience = "all" | "student" | "lecturer";
export const audienceLabels: Record<Audience, string> = { all: "Sinh viên và giảng viên", student: "Sinh viên", lecturer: "Giảng viên" };

export type Announcement = {
  id: number;
  title: string;
  content: string;
  audience: Audience;
  facultyId: number | null;
  faculty: string | null;
  publishedAt: string | null;
};
export type AnnouncementForm = Pick<Announcement, "title" | "content" | "audience" | "facultyId"> & { publish: boolean };
export type AnnouncementPage = { data: Announcement[]; page: number; lastPage: number };

export type TimetableClass = { id: number; code: string; name: string; teacher: string; room: string | null; studentCount: number };
export type LessonForm = {
  date: string; room: string; startTime: string; endTime: string;
  shiftStart: number; periods: number; type: "regular" | "makeup";
};
export type TimetableLesson = LessonForm & {
  id: number; editable: boolean; status: "scheduled" | "in_progress" | "completed" | "cancelled";
};

export async function listFaculties(signal?: AbortSignal) {
  return (await axiosClient.get<{ data: FacultyOption[] }>("/admin/faculties", { signal })).data.data;
}

export async function listAnnouncements(admin: boolean, page: number, perPage: number, signal?: AbortSignal) {
  const path = admin ? "/admin/announcements" : "/portal/announcements";
  return (await axiosClient.get<AnnouncementPage>(path, { params: { page, perPage }, signal })).data;
}

export async function saveAnnouncement(form: AnnouncementForm, id?: number) {
  const path = "/admin/announcements";
  if (id) await axiosClient.put(path + "/" + id, form);
  else await axiosClient.post(path, form);
}

const timetable = "/admin/timetable";
export async function listTimetableClasses(facultyId: number, signal?: AbortSignal) {
  return (await axiosClient.get<{ data: TimetableClass[] }>(timetable + "/classes", { params: { facultyId }, signal })).data.data;
}

export async function listTimetableLessons(classId: number, signal?: AbortSignal) {
  return (await axiosClient.get<{ data: TimetableLesson[] }>(timetable + "/classes/" + classId + "/lessons", { signal })).data.data;
}

export async function saveTimetableLesson(classId: number, form: LessonForm, id?: number) {
  if (id) await axiosClient.put(timetable + "/lessons/" + id, form);
  else await axiosClient.post(timetable + "/classes/" + classId + "/lessons", form);
}

export async function cancelTimetableLesson(id: number) {
  await axiosClient.patch(timetable + "/lessons/" + id + "/cancel");
}

export function publicationDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}
