"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ActionButton, EmptyState, PageSkeleton } from "@/components/ui/PortalUI";
import { fetchPortalClasses, type PortalClass } from "@/lib/portalData";
import { receiveAttendanceEvents } from "@/lib/attendanceEvents";

const PortalDataContext = createContext<{ courses: PortalClass[]; refresh: () => Promise<void> } | null>(null);

export function usePortalData() {
  const value = useContext(PortalDataContext);
  if (!value) throw new Error("PortalDataProvider is missing");
  return value;
}

export function PortalDataProvider({ children, refreshInterval }: { children: ReactNode; refreshInterval: number }) {
  const [courses, setCourses] = useState<PortalClass[] | null>(null);
  const [error, setError] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    try {
      const result = await fetchPortalClasses(request.signal);
      if (pending.current === request) {
        setCourses(result);
        setError(false);
      }
    } catch {
      if (pending.current === request && !request.signal.aborted) setError(true);
    } finally {
      if (pending.current === request) pending.current = null;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const whenVisible = () => {
      if (document.visibilityState === "visible" && !pending.current) void refresh();
    };
    const stream = new AbortController();
    let connected = false;
    let openedBefore = false;
    let reconnect: number | undefined;
    let nextFallback = 0;
    const connect = async () => {
      try {
        await receiveAttendanceEvents(stream.signal, message => {
          if (message === "ready") {
            connected = true;
            if (openedBefore) void refresh();
            openedBefore = true;
          }
          if (message === "refresh") void refresh();
        });
      } catch { /* Periodic refresh remains available while reconnecting. */ }
      connected = false;
      if (!stream.signal.aborted) reconnect = window.setTimeout(connect, 3000);
    };
    if (refreshInterval === 2000) void connect();
    const interval = refreshInterval ? window.setInterval(() => {
      if (connected && Date.now() < nextFallback) return;
      nextFallback = Date.now() + 15000;
      whenVisible();
    }, refreshInterval) : undefined;
    document.addEventListener("visibilitychange", whenVisible);
    return () => {
      pending.current?.abort();
      pending.current = null;
      window.clearInterval(interval);
      stream.abort();
      window.clearTimeout(reconnect);
      document.removeEventListener("visibilitychange", whenVisible);
    };
  }, [refreshInterval, refresh]);

  if (!courses) {
    return <main className="plt-session-screen">{error
      ? <EmptyState title="Chưa tải được dữ liệu học phần" description="Kiểm tra kết nối máy chủ rồi thử lại." action={<ActionButton onClick={refresh}>Thử lại</ActionButton>} />
      : <PageSkeleton />}
    </main>;
  }

  return <PortalDataContext.Provider value={{ courses, refresh }}>{children}</PortalDataContext.Provider>;
}
