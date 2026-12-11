"use client";
import { useRef, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { ActionButton, Drawer, useToast } from "@/components/ui/PortalUI";
import { dataRows, type PreviewRow, type SheetForm, type SheetRow } from "@/lib/classSheets";
import { downloadClassForm, readClassFile } from "@/lib/classWorkbook";
import { portalError } from "@/lib/portalData";

type Props<T> = {
  title: string; context: string; template: SheetForm; submitLabel: string; onClose: () => void;
  inline?: boolean;
  validate: (rows: SheetRow[]) => PreviewRow<T>[]; onApply: (values: T[]) => Promise<void> | void;
};

export function ClassImport<T>({ title, context, template, submitLabel, onClose, inline, validate, onApply }: Props<T>) {
  const [rows, setRows] = useState<PreviewRow<T>[]>([]);
  const [error, setError] = useState(""), [reading, setReading] = useState(false), [saving, setSaving] = useState(false);
  const [picked, setPicked] = useState(false);
  const latest = useRef(0), toast = useToast();
  const failures = rows.filter(row => row.error);
  const valid = rows.flatMap(row => row.value === undefined || row.error ? [] : [row.value]);
  async function select(file?: File) {
    const version = ++latest.current;
    setRows([]); setError(""); setPicked(Boolean(file)); setReading(Boolean(file));
    if (!file) return;
    try {
      const preview = validate(dataRows(await readClassFile(file), template));
      if (version === latest.current) setRows(preview);
    } catch (cause) {
      if (version === latest.current) setError(cause instanceof Error ? cause.message : "Không đọc được tệp.");
    } finally {
      if (version === latest.current) setReading(false);
    }
  }
  async function apply() {
    if (!valid.length || failures.length || saving || reading) return;
    setSaving(true); setError("");
    try { await onApply(valid); onClose(); }
    catch (cause) { setError(portalError(cause, "Không lưu được dữ liệu. Vui lòng thử lại.")); }
    finally { setSaving(false); }
  }
  const content = <>
    <div className="sheet-import">
      <ActionButton variant="secondary" onClick={() => downloadClassForm(template).catch(() => toast("Không tải được biểu mẫu.", "error"))}>
        <Download size={16} />Tải tệp mẫu
      </ActionButton>
      <label className="plt-field">Chọn tệp Excel hoặc CSV
        <input type="file" accept=".xlsx,.csv" disabled={saving} onChange={event => void select(event.target.files?.[0])} />
      </label>
      {reading && <p role="status">Đang đọc tệp…</p>}
      {error && <p role="alert" className="sheet-error">{error}</p>}
      {!!rows.length && <section aria-label="Bản xem trước">
        <h3><FileSpreadsheet size={17} />Bản xem trước</h3>
        <p className="sheet-caption">{valid.length} dòng sẽ nhập · {failures.length} dòng lỗi · {rows.length - valid.length - failures.length} dòng bỏ qua</p>
        {!!failures.length && <ul className="sheet-errors" role="alert">{failures.map(row => <li key={row.line}>Dòng {row.line} — {row.error}</li>)}</ul>}
        <div className="sheet-preview-scroll"><table className="work-table"><thead><tr><th>Dòng tệp</th><th>Thao tác</th>{template.columns.map(name => <th key={name}>{name}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.line}><td>{row.line}</td><td>{row.action}</td>{template.columns.map((name, i) => <td key={name}>{row.cells[i]}</td>)}</tr>)}</tbody>
        </table></div>
      </section>}
      {picked && !reading && !error && !valid.length && !failures.length && <p role="status">Chưa có dòng cần nhập. Điền dữ liệu vào tệp mẫu rồi chọn lại tệp.</p>}
    </div>
    <div className="plt-form-footer"><ActionButton variant="secondary" onClick={onClose} disabled={saving}>Hủy</ActionButton>
      <ActionButton busy={saving} disabled={reading || !valid.length || !!failures.length} onClick={apply}>{submitLabel}</ActionButton></div>
  </>;
  return inline
    ? <section className="journal-import" aria-label={title}><h2>{title}</h2>{content}</section>
    : <Drawer open title={title} description={context} onClose={() => { if (!saving) onClose(); }}>{content}</Drawer>;
}
