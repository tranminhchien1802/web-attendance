import type { AppUser } from "./auth";

type BrowserSession = { token: string; user: AppUser };
const KEY = "plt:auth";

export function readSession(): BrowserSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as BrowserSession;
    return session?.token && session.user?.role ? session : null;
  } catch {
    window.sessionStorage.removeItem(KEY);
    return null;
  }
}

export function writeSession(session: BrowserSession | null) {
  if (typeof window === "undefined") return;
  if (session) window.sessionStorage.setItem(KEY, JSON.stringify(session));
  else window.sessionStorage.removeItem(KEY);
  window.localStorage.removeItem("access_token");
  window.localStorage.removeItem("hcmute_current_user");
  window.dispatchEvent(new Event("plt:session"));
}
