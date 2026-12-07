import type { AttendancePosition } from "./portalData";

export function readAttendancePosition(): Promise<AttendancePosition> {
  if (!window.isSecureContext || !navigator.geolocation) {
    return Promise.reject(new Error("Không lấy được vị trí. Hãy mở trang qua HTTPS trên trình duyệt có hỗ trợ định vị."));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude, accuracy } }) => resolve({ latitude, longitude, accuracy }),
      error => {
        const message = error.code === 1
          ? "Hãy bật quyền vị trí cho trang web trong cài đặt trình duyệt rồi thử lại."
          : "Chưa lấy được vị trí. Hãy bật định vị trên thiết bị rồi thử lại.";
        reject(new Error(message));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 },
    );
  });
}
