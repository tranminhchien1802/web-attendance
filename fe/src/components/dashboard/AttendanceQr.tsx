"use client";
import { useEffect, useState } from "react";
import { Copy, QrCode as QrIcon } from "lucide-react";
import { ActionButton, Drawer, useToast } from "@/components/ui/PortalUI";
import { readAttendancePosition } from "@/lib/attendanceLocation";
import { closeQrSession, createQrAttendanceSession, portalError, type Lesson } from "@/lib/portalData";
import { usePortalData } from "./PortalDataProvider";
import { QrCode } from "./QrCode";

export function AttendanceQr({ lesson, context, close }: { lesson: Lesson; context: string; close: () => void }) {
  const { refresh } = usePortalData(), toast = useToast();
  const [now, setNow] = useState(Date.now()), [duration, setDuration] = useState(10), [busy, setBusy] = useState(false);
  const [withReference, setWithReference] = useState(lesson.qr?.hasReference ?? false);
  const [locationError, setLocationError] = useState("");
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const qr = lesson.qr;
  const seconds = qr ? Math.max(0, Math.ceil((qr.expiresAt - now) / 1000)) : 0;
  const active = qr && !qr.closed && seconds > 0;
  async function update(open: boolean) {
    setBusy(true);
    setLocationError("");
    try {
      if (open) {
        const position = withReference ? await readAttendancePosition().catch((error: Error) => {
          setLocationError(error.message);
          return null;
        }) : undefined;
        if (position === null) return;
        const reference = position && { latitude: position.latitude, longitude: position.longitude };
        await createQrAttendanceSession(lesson.id, duration, reference);
      } else if (qr) await closeQrSession(lesson.id, qr.token);
      setNow(Date.now()); await refresh();
      toast(open ? "Đã mở phiên QR." : "Đã đóng phiên QR.");
    } catch (error) { toast(portalError(error, "Không cập nhật được phiên QR."), "error"); }
    finally { setBusy(false); }
  }
  return <Drawer open title="Điểm danh bằng QR" description={context} onClose={() => { if (!busy) close(); }}>
    <div className="sheet-import">
      <label className="plt-field">Thời hạn mã QR<select value={duration} disabled={busy} onChange={e => setDuration(Number(e.target.value))}>
        {[1, 5, 10, 15].map(n => <option key={n} value={n}>{n} phút</option>)}</select></label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={withReference} disabled={busy} onChange={e => { setWithReference(e.target.checked); setLocationError(""); }} />
        Dùng vị trí của tôi làm mốc lớp khi tạo mã
      </label>
      {locationError && <p role="alert" className="sheet-error">{locationError}</p>}
      <div className="work-actions"><ActionButton onClick={() => update(true)} busy={busy}><QrIcon size={16} />{qr ? "Tạo lại mã" : "Tạo mã QR"}</ActionButton>
        {active && <ActionButton variant="secondary" disabled={busy} onClick={() => update(false)}>Đóng phiên</ActionButton>}</div>
      {active ? <div className="work-qr"><QrCode value={qr.token} size={210} />
        <strong className="plt-qr-token">{qr.token}</strong><p>Còn {Math.floor(seconds / 60)} phút {seconds % 60} giây</p>
        {qr.hasReference && <p>Đang dùng mốc lớp để tính khoảng cách</p>}
        <ActionButton variant="secondary" onClick={() => navigator.clipboard.writeText(qr.token).then(() => toast("Đã sao chép mã QR.")).catch(() => toast("Hãy chọn và sao chép mã hiển thị.", "info"))}><Copy size={15} />Sao chép mã</ActionButton>
      </div> : <p className="sheet-caption">{!qr ? "Chưa mở phiên QR cho buổi học này." : qr.closed ? "Phiên QR đã đóng." : "Mã QR đã hết hạn."}</p>}
    </div>
  </Drawer>;
}
