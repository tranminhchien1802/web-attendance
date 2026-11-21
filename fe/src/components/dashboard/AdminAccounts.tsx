"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Copy, Download, KeyRound, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { createManagedUser, deleteManagedUser, fetchUsers, resetManagedUserPassword, updateManagedUser, type AppUser, type ManagedUserPayload } from "@/lib/auth";
import { ActionButton, AnimatedNumber, ConfirmDialog, Drawer, EmptyState, useToast } from "@/components/ui/PortalUI";
import { portalError } from "@/lib/portalData";
import { roleLabels } from "./PortalFrame";
const blank = (): ManagedUserPayload => ({ userCode: "", fullName: "", email: "", password: "", role: "student", phone: "", gender: "male", avatar: "", isActive: true, faculty: "", department: "", major: "" });
function PasswordResetDrawer({ account, onClose }: { account: AppUser; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyHint, setCopyHint] = useState("");
  const passwordInput = useRef<HTMLInputElement>(null);
  const close = () => { if (!busy) onClose(); };

  useEffect(() => {
    if (password) passwordInput.current?.focus();
  }, [password]);

  const reset = async () => {
    setBusy(true);
    setError("");
    try {
      setPassword(await resetManagedUserPassword(account.id));
    } catch (error) {
      setError(portalError(error, "Chưa thể xác nhận kết quả cấp lại mật khẩu. Vui lòng thử lại."));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopyHint("Đã sao chép mật khẩu.");
    } catch {
      passwordInput.current?.focus();
      passwordInput.current?.select();
      setCopyHint("Mật khẩu đã được chọn để bạn sao chép.");
    }
  };

  return (
    <Drawer open title={password ? "Mật khẩu mới" : "Cấp lại mật khẩu"} description={`${account.fullName} · ${account.userCode}`} onClose={close}>
      <div className="plt-form-section">
        {password ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">Sao chép mật khẩu mới trước khi đóng hộp thoại.</p>
            <label className="plt-field">
              Mật khẩu mới
              <input ref={passwordInput} value={password} readOnly className="font-mono" />
            </label>
            {copyHint && <p role="status" className="text-sm text-slate-600">{copyHint}</p>}
          </div>
        ) : (
          <p className="text-sm text-slate-600">Hệ thống sẽ tạo mật khẩu mới và thu hồi các phiên đăng nhập của tài khoản này.</p>
        )}
        {error && <div role="alert" className="plt-inline-error mt-4">{error}</div>}
      </div>
      <div className="plt-form-footer">
        <ActionButton variant="secondary" onClick={close} disabled={busy}>{password ? "Đã xong" : "Hủy"}</ActionButton>
        {password ? (
          <ActionButton onClick={copy}><Copy size={15} />Sao chép mật khẩu</ActionButton>
        ) : (
          <ActionButton onClick={reset} busy={busy}>{busy ? "Đang cấp lại…" : "Xác nhận cấp lại"}</ActionButton>
        )}
      </div>
    </Drawer>
  );
}

export function AdminAccounts() {
  const [accounts, setAccounts] = useState<AppUser[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [search, setSearch] = useState(""), [role, setRole] = useState("all"), [status, setStatus] = useState("all"), [page, setPage] = useState(1);
  const [open, setOpen] = useState(false), [editing, setEditing] = useState<AppUser | null>(null), [form, setForm] = useState<ManagedUserPayload>(blank), [saving, setSaving] = useState(false), [formError, setFormError] = useState(""), [errors, setErrors] = useState<Record<string, string[]>>({});
  const [deleting, setDeleting] = useState<AppUser | null>(null), [deleteBusy, setDeleteBusy] = useState(false), [highlight, setHighlight] = useState("");
  const [resetting, setResetting] = useState<AppUser | null>(null);
  const initial = useRef(""), highlightTimer = useRef<ReturnType<typeof setTimeout>>(), toast = useToast();
  const load = useCallback(async () => { setLoading(true); setError(""); try { setAccounts(await fetchUsers()); } catch { setError("Không tải được danh sách tài khoản. Hãy kiểm tra kết nối rồi thử lại."); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); return () => clearTimeout(highlightTimer.current); }, [load]);
  const filtered = accounts.filter(item => `${item.fullName} ${item.email} ${item.userCode} ${item.faculty ?? ""} ${item.department ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) && (role === "all" || item.role === role) && (status === "all" || item.isActive === (status === "active")));
  const pages = Math.max(1, Math.ceil(filtered.length / 8)), current = Math.min(page, pages), rows = filtered.slice((current - 1) * 8, current * 8);
  useEffect(() => { setPage(1); }, [search, role, status]);
  const openForm = (account?: AppUser) => { const next: ManagedUserPayload = account ? { userCode: account.userCode, fullName: account.fullName, email: account.email, role: account.role === "teacher" ? "teacher" : "student", password: "", phone: account.phone ?? "", gender: account.gender ?? "male", avatar: account.avatar ?? "", isActive: account.isActive, faculty: account.faculty ?? "", department: account.department ?? "", major: account.major ?? "" } : blank(); setForm(next); initial.current = JSON.stringify(next); setEditing(account ?? null); setFormError(""); setErrors({}); setOpen(true); };
  const closeForm = () => { if (saving) return; if (initial.current !== JSON.stringify(form) && !window.confirm("Bạn có thay đổi chưa lưu. Đóng biểu mẫu?")) return; setOpen(false); };
  const field = (key: keyof ManagedUserPayload, value: string | boolean) => { setForm(old => ({ ...old, [key]: value })); setErrors(old => ({ ...old, [key]: [] })); };
  const save = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setFormError(""); setErrors({});
    try {
      const payload = { ...form, userCode: form.userCode.trim(), fullName: form.fullName.trim(), email: form.email.trim(), password: form.password || undefined };
      const account = editing ? await updateManagedUser(editing.id, payload) : await createManagedUser(payload);
      setAccounts(old => editing ? old.map(item => item.id === account.id ? account : item) : [...old, account]);
      setOpen(false); setHighlight(account.id); clearTimeout(highlightTimer.current); highlightTimer.current = setTimeout(() => setHighlight(""), 2300);
      setSearch(""); setRole("all"); setStatus("all"); setPage(editing ? current : Math.ceil((accounts.length + 1) / 8));
      toast(editing ? "Đã cập nhật tài khoản trong cơ sở dữ liệu." : "Đã tạo tài khoản mới trong cơ sở dữ liệu.");
    } catch (err) {
      const data = (err as { response?: { data?: { errors?: Record<string, string[]> } } }).response?.data;
      const aliases: Record<string, string> = { user_code: "userCode", name: "fullName", is_active: "isActive" };
      setErrors(Object.fromEntries(Object.entries(data?.errors ?? {}).map(([key, messages]) => [aliases[key] ?? key, messages])));
      setFormError(portalError(err, "Không lưu được tài khoản. Vui lòng thử lại."));
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => { if (!deleting) return; setDeleteBusy(true); try { await deleteManagedUser(deleting.id); setAccounts(old => old.filter(item => item.id !== deleting.id)); setDeleting(null); toast("Đã xóa tài khoản."); } catch (error) { toast(portalError(error, "Không xóa được tài khoản. Vui lòng thử lại."), "error"); } finally { setDeleteBusy(false); } };
  const control = (key: keyof ManagedUserPayload, label: string, type = "text", required = false, maxLength = 100) => <label className="plt-field">{label}<input type={type} value={String(form[key] ?? "")} onChange={event => field(key, event.target.value)} required={required} maxLength={maxLength} minLength={key === "password" ? 8 : undefined} autoComplete={key === "password" ? "new-password" : undefined} aria-invalid={Boolean(errors[key]?.length)} />{errors[key]?.[0] && <small className="plt-field-error">{errors[key][0]}</small>}</label>;
  const rowActions = (account: AppUser) => account.role === "admin" ? <span className="plt-pill plt-pill-neutral"><ShieldCheck size={11} />Quản trị viên</span> : (
    <>
      <ActionButton variant="secondary" aria-label={`Sửa ${account.fullName}`} onClick={() => openForm(account)}><Pencil size={13} />Sửa</ActionButton>
      <ActionButton variant="secondary" aria-label={`Cấp lại mật khẩu cho ${account.fullName}`} onClick={() => setResetting(account)}><KeyRound size={13} />Cấp lại mật khẩu</ActionButton>
      <ActionButton variant="danger" aria-label={`Xóa ${account.fullName}`} onClick={() => setDeleting(account)}><Trash2 size={13} />Xóa</ActionButton>
    </>
  );
  return <div className="plt-stack"><section className="plt-hero plt-hero-admin" id="overview"><div className="plt-hero-copy"><span className="plt-eyebrow">QUẢN TRỊ KHÔNG GIAN ĐÀO TẠO</span><h1>Tài khoản & thành viên</h1><p>Quản lý hồ sơ, vai trò và quyền truy cập trong một không gian.</p></div><ShieldCheck /></section><section className="plt-stats">{[{ label: "Tổng tài khoản", value: accounts.length, note: "Thành viên trong hệ thống" }, { label: "Sinh viên", value: accounts.filter(a => a.role === "student").length, note: "Tài khoản học tập" }, { label: "Giảng viên", value: accounts.filter(a => a.role === "teacher").length, note: "Tài khoản giảng dạy" }, { label: "Đang hoạt động", value: accounts.filter(a => a.isActive).length, note: "Được phép đăng nhập" }].map(item => <article className="plt-stat" key={item.label}><div><p className="plt-stat-title">{item.label}</p><p className="plt-stat-value"><AnimatedNumber value={item.value} /></p><p className="plt-stat-note">{item.note}</p></div><span className="plt-stat-icon"><Users size={18} /></span></article>)}</section><section id="accounts" className="plt-panel"><div className="plt-panel-heading"><div><span className="plt-eyebrow">THÀNH VIÊN</span><h2>Danh sách tài khoản</h2></div><ActionButton onClick={() => openForm()}><Plus size={16} />Thêm tài khoản</ActionButton></div><div className="plt-toolbar"><label className="plt-search"><Search size={17} /><input aria-label="Tìm tài khoản" placeholder="Tìm theo tên, mã, email hoặc khoa…" value={search} onChange={e => setSearch(e.target.value)} /></label><select className="plt-input" style={{ width: 160 }} aria-label="Lọc vai trò" value={role} onChange={e => setRole(e.target.value)}><option value="all">Tất cả vai trò</option><option value="student">Sinh viên</option><option value="teacher">Giảng viên</option><option value="admin">Quản trị viên</option></select><select className="plt-input" style={{ width: 165 }} aria-label="Lọc trạng thái" value={status} onChange={e => setStatus(e.target.value)}><option value="all">Mọi trạng thái</option><option value="active">Đang hoạt động</option><option value="inactive">Đã khóa</option></select><ActionButton variant="secondary" aria-label="Tải lại tài khoản" onClick={() => void load()} busy={loading}><RefreshCw size={15} /></ActionButton></div>{(search || role !== "all" || status !== "all") && <div className="plt-chip-list">{search && <span className="plt-chip">{search}<button aria-label="Xóa tìm kiếm" onClick={() => setSearch("")}><X size={12} /></button></span>}{role !== "all" && <span className="plt-chip">{roleLabels[role as AppUser["role"]]}<button aria-label="Bỏ lọc vai trò" onClick={() => setRole("all")}><X size={12} /></button></span>}{status !== "all" && <span className="plt-chip">{status === "active" ? "Hoạt động" : "Đã khóa"}<button aria-label="Bỏ lọc trạng thái" onClick={() => setStatus("all")}><X size={12} /></button></span>}</div>}{error && <div className="plt-inline-error mb-4" role="alert">{error}<button className="ml-3 font-semibold underline" onClick={() => void load()}>Thử lại</button></div>}{loading ? <div aria-label="Đang tải tài khoản" role="status" className="space-y-3">{[0, 1, 2, 3].map(i => <div key={i} className="plt-skeleton h-14" />)}</div> : <><div className="plt-table-scroll plt-account-desktop"><table className="plt-table"><thead><tr><th>Họ và tên / mã</th><th>Khoa / Bộ môn</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th className="text-right">Thao tác</th></tr></thead><tbody>{rows.map(account => <tr key={account.id} className={highlight === account.id ? "is-updated" : ""}><td><strong>{account.fullName}</strong><small>{account.userCode}</small></td><td>{account.faculty || "—"}<small>{account.department}</small><small>{account.major}</small></td><td>{account.email}<small>{account.phone}</small></td><td><span className="plt-pill">{roleLabels[account.role]}</span></td><td><span className={`plt-pill ${account.isActive ? "plt-pill-success" : "plt-pill-danger"}`}>{account.isActive ? "Hoạt động" : "Đã khóa"}</span></td><td><div className="plt-table-actions">{rowActions(account)}</div></td></tr>)}</tbody></table></div><div className="plt-account-mobile">{rows.map(account => <article className={`plt-account-card ${highlight === account.id ? "is-updated" : ""}`} key={account.id}><header><div><h3>{account.fullName}</h3><p>{account.userCode} · {roleLabels[account.role]}</p></div><span className={`plt-pill ${account.isActive ? "plt-pill-success" : "plt-pill-danger"}`}>{account.isActive ? "Hoạt động" : "Đã khóa"}</span></header><p>{account.email}</p><p>{account.faculty || account.department || "Chưa cập nhật khoa / bộ môn"}</p><footer>{rowActions(account)}</footer></article>)}</div>{!filtered.length && !error && <EmptyState title="Không tìm thấy tài khoản" description="Thử thay đổi từ khóa hoặc bỏ bộ lọc đang chọn." kind="search" />}<div className="plt-pagination"><span>{filtered.length} tài khoản · Trang {current}/{pages}</span><div><ActionButton variant="secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}><ChevronLeft size={14} />Trước</ActionButton><ActionButton variant="secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Sau<ChevronRight size={14} /></ActionButton></div></div></>}</section><Drawer open={open} title={editing ? "Sửa tài khoản" : "Thêm tài khoản"} description="Thông tin được lưu trực tiếp vào hệ thống tài khoản." onClose={closeForm}><form onSubmit={save}><div className="plt-form-section"><h3>01 / Thông tin tài khoản</h3><div className="plt-form-grid"><label className="plt-field">Loại tài khoản<select value={form.role} onChange={e => field("role", e.target.value)}><option value="student">Sinh viên</option><option value="teacher">Giảng viên</option></select></label>{control("userCode", form.role === "student" ? "Mã sinh viên" : "Mã giảng viên", "text", true, 20)}{control("fullName", "Họ và tên", "text", true)}{control("email", "Email", "email", true)}<div className="plt-form-span">{control("password", editing ? "Mật khẩu mới (để trống nếu giữ nguyên)" : "Mật khẩu", "password", !editing)}<p className="mt-2 text-[10px] text-slate-400">Mật khẩu tối thiểu 8 ký tự.</p></div></div></div><div className="plt-form-section"><h3>02 / Hồ sơ cá nhân</h3><div className="plt-form-grid">{control("phone", "Số điện thoại", "tel", false, 15)}<label className="plt-field">Giới tính<select value={form.gender} onChange={e => field("gender", e.target.value)}><option value="male">Nam</option><option value="female">Nữ</option></select></label>{control("faculty", "Khoa")}{control("department", "Bộ môn / phòng")}{control("major", "Ngành / chuyên môn")}{control("avatar", "Ảnh đại diện (đường dẫn)", "text", false, 255)}</div><label className="mt-5 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={form.isActive} onChange={e => field("isActive", e.target.checked)} className="accent-[#49439c]" />Tài khoản đang hoạt động</label></div>{formError && <div role="alert" className="plt-inline-error m-5">{formError}</div>}<div className="plt-form-footer"><ActionButton variant="secondary" onClick={closeForm} type="button" disabled={saving}>Hủy</ActionButton><ActionButton type="submit" busy={saving}>{saving ? "Đang lưu…" : "Lưu tài khoản"}</ActionButton></div></form></Drawer><ConfirmDialog open={Boolean(deleting)} title="Xóa tài khoản?" description={`Tài khoản ${deleting?.fullName ?? ""} (${deleting?.userCode ?? ""}) sẽ được xóa khỏi hệ thống.`} busy={deleteBusy} onCancel={() => setDeleting(null)} onConfirm={() => void remove()} confirmLabel="Xóa tài khoản" />
    {resetting && <PasswordResetDrawer account={resetting} onClose={() => setResetting(null)} />}
  </div>;
}
