export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const backend = (process.env.API_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3001").replace(/\/+$/, "");
type Subscriber = { id: string; role: "teacher" | "student"; notify: () => void };
const server = globalThis as typeof globalThis & { pltAttendanceSubscribers?: Set<Subscriber> };
const subscribers = server.pltAttendanceSubscribers ??= new Set<Subscriber>();

function bearer(request: Request) {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value : null;
}

async function laravel(path: string, token: string, request: Request, body?: unknown, method = "GET") {
  return fetch(backend + "/api" + path, {
    method,
    headers: { Authorization: token, Accept: "application/json", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)]),
  });
}

export async function GET(request: Request) {
  const token = bearer(request);
  if (!token) return new Response(null, { status: 401 });
  let user: { id: string; role: "teacher" | "student"; isActive: boolean };
  try {
    const profile = await laravel("/me", token, request);
    if (!profile.ok) return new Response(null, { status: profile.status });
    user = (await profile.json()).user;
  } catch {
    return new Response(null, { status: 503 });
  }
  if (!user.isActive || !["student", "teacher"].includes(user.role)) return new Response(null, { status: 403 });

  const encoder = new TextEncoder();
  let cleanup: (() => void) | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (message: string) => {
        try { controller.enqueue(encoder.encode(message)); } catch { cleanup?.(); }
      };
      const subscriber: Subscriber = { id: String(user.id), role: user.role, notify: () => send("data: refresh\n\n") };
      subscribers.add(subscriber);
      const heartbeat = setInterval(() => send(": keepalive\n\n"), 15000);
      const abort = () => {
        cleanup?.();
        try { controller.close(); } catch { /* Stream already closed. */ }
      };
      cleanup = () => {
        subscribers.delete(subscriber);
        clearInterval(heartbeat);
        request.signal.removeEventListener("abort", abort);
      };
      request.signal.addEventListener("abort", abort, { once: true });
      if (request.signal.aborted) abort();
      else send("data: ready\n\n");
    },
    cancel() { cleanup?.(); },
  });
  return new Response(stream, { headers: {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  } });
}

export async function POST(request: Request) {
  const token = bearer(request);
  if (!token) return Response.json({ message: "Vui lòng đăng nhập." }, { status: 401 });
  const input = await request.json().catch(() => null);
  const manual = input?.operation === "manual" && typeof input.lessonId === "string" && /^\d+$/.test(input.lessonId);
  const qr = input?.operation === "qr";
  if (!manual && !qr) return Response.json({ message: "Yêu cầu điểm danh không hợp lệ." }, { status: 422 });

  try {
    const path = manual ? "/portal/lessons/" + input.lessonId + "/attendance" : "/portal/attendance/check-in";
    const body = manual
      ? { records: input.records, notes: input.notes, periods: input.periods }
      : { token: input.token, location: input.location };
    const result = await laravel(path, token, request, body, manual ? "PATCH" : "POST");
    if (result.ok) {
      const teacherId = result.headers.get("x-attendance-teacher");
      const studentIds = new Set(result.headers.get("x-attendance-students")?.split(","));
      subscribers.forEach(subscriber => {
        if (subscriber.role === "teacher" ? subscriber.id === teacherId : studentIds.has(subscriber.id)) subscriber.notify();
      });
    }
    return new Response(result.body, {
      status: result.status,
      headers: { "Content-Type": result.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return Response.json({ message: "Không kết nối được với máy chủ điểm danh." }, { status: 503 });
  }
}
