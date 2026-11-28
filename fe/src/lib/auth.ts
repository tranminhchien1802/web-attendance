import axiosClient from "./axiosClient";
import { readSession, writeSession } from "./sessionStorage";

export type UserRole = "student" | "teacher" | "admin";
export type ManagedUserRole = Exclude<UserRole, "admin">;
export type UserGender = "male" | "female";

export type AppUser = {
  id: string;
  userCode: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentId?: string;
  phone?: string | null;
  gender?: UserGender;
  avatar?: string | null;
  department?: string | null;
  faculty?: string | null;
  major?: string | null;
  isActive: boolean;
};

export type ManagedUserPayload = {
  userCode: string;
  fullName: string;
  email: string;
  password?: string;
  role: ManagedUserRole;
  phone?: string;
  gender: UserGender;
  avatar?: string;
  isActive: boolean;
  department?: string;
  faculty?: string;
  major?: string;
};

type BackendUser = {
  id: number | string;
  userCode?: string;
  user_code?: string;
  fullName?: string;
  name?: string;
  email: string;
  role: "admin" | "lecturer" | "teacher" | "student";
  phone?: string | null;
  gender?: UserGender;
  avatar?: string | null;
  isActive?: boolean;
  is_active?: boolean;
  department?: string | null;
  faculty?: string | null;
  major?: string | null;
};

function mapBackendUserToAppUser(beUser: BackendUser): AppUser {
  const userCode = beUser.userCode ?? beUser.user_code ?? "";

  return {
    id: String(beUser.id),
    userCode,
    fullName: beUser.fullName ?? beUser.name ?? "",
    email: beUser.email,
    role: beUser.role === "lecturer" ? "teacher" : beUser.role,
    studentId: userCode,
    phone: beUser.phone ?? null,
    gender: beUser.gender,
    avatar: beUser.avatar ?? null,
    department: beUser.department ?? null,
    faculty: beUser.faculty ?? null,
    major: beUser.major ?? null,
    isActive: beUser.isActive ?? beUser.is_active ?? true,
  };
}

export function getCurrentUser(): AppUser | null {
  return readSession()?.user ?? null;
}

export async function loginWithCredentials(
  account: string,
  password: string
): Promise<AppUser> {
  const response = await axiosClient.post("/login", {
    account: account.trim(),
    password,
  });

  const { access_token, user } = response.data;
  const appUser = mapBackendUserToAppUser(user);

  writeSession({ token: access_token, user: appUser });

  return appUser;
}

export async function fetchMe(): Promise<AppUser | null> {
  const session = readSession();
  if (!session) return null;
  try {
    const response = await axiosClient.get("/me", { headers: { Authorization: "Bearer " + session.token } });
    if (readSession()?.token !== session.token) return getCurrentUser();
    const appUser = mapBackendUserToAppUser(response.data.user);
    writeSession({ token: session.token, user: appUser });
    return appUser;
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 401) {
      return getCurrentUser();
    }
    throw error;
  }
}

export async function fetchUsers(): Promise<AppUser[]> {
  const response = await axiosClient.get<{ data: BackendUser[] }>("/admin/users");
  return response.data.data.map(mapBackendUserToAppUser);
}

function managedUserBody(payload: ManagedUserPayload) {
  const { userCode, fullName, role, isActive, ...rest } = payload;
  return {
    ...rest,
    user_code: userCode,
    name: fullName,
    role: role === "teacher" ? "lecturer" : role,
    is_active: isActive,
  };
}

export async function createManagedUser(payload: ManagedUserPayload): Promise<AppUser> {
  const response = await axiosClient.post<{ data: BackendUser }>("/admin/users", managedUserBody(payload));
  return mapBackendUserToAppUser(response.data.data);
}

export async function updateManagedUser(
  userId: string,
  payload: ManagedUserPayload
): Promise<AppUser> {
  const response = await axiosClient.put<{ data: BackendUser }>("/admin/users/" + encodeURIComponent(userId), managedUserBody(payload));
  return mapBackendUserToAppUser(response.data.data);
}

export async function deleteManagedUser(userId: string): Promise<void> {
  await axiosClient.delete("/admin/users/" + encodeURIComponent(userId));
}

export async function resetManagedUserPassword(userId: string): Promise<string> {
  const response = await axiosClient.post<{ password: string }>("/admin/users/" + encodeURIComponent(userId) + "/reset-password");
  return response.data.password;
}

export async function logoutUser() {
  const token = readSession()?.token;
  writeSession(null);

  if (token) {
    try {
      await axiosClient.post(
        "/logout",
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      console.error("Lỗi thu hồi token khi đăng xuất:", error);
    }
  }
}

export function isAuthenticated(): boolean {
  return Boolean(readSession());
}

export function registerUser(_payload: {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  department?: string;
  faculty?: string;
  major?: string;
}): AppUser {
  throw new Error("Chức năng tự đăng ký đang khóa. Vui lòng liên hệ Admin.");
}
