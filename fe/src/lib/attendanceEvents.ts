import { readSession } from "./sessionStorage";

export async function receiveAttendanceEvents(signal: AbortSignal, onMessage: (message: string) => void) {
  const token = readSession()?.token;
  if (!token) return;
  const response = await fetch("/api/attendance-live", { headers: { Authorization: "Bearer " + token }, signal });
  if (!response.ok || !response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let split = buffer.indexOf("\n\n");
      while (split !== -1) {
        const event = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        if (event.startsWith("data: ")) onMessage(event.slice(6));
        split = buffer.indexOf("\n\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}
