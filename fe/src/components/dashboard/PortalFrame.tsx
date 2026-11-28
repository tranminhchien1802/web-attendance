"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Award, Bell, BookOpen, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, FileText, GraduationCap, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck, UserRound, Users, WalletCards } from "lucide-react";
import { useSession } from "@/components/auth/SessionProvider";
import { Drawer, useToast } from "@/components/ui/PortalUI";
import { logoutUser, type UserRole } from "@/lib/auth";
import { homeForRole } from "@/components/RoleGate";
export const roleLabels: Record<UserRole, string> = { admin: "Quản trị viên", teacher: "Giảng viên", student: "Sinh viên" };
function items(role: UserRole) {
  const home = homeForRole[role];
  if (role === "admin") return [
    { label: "Tổng quan", icon: LayoutDashboard, href: home + "#overview" },
    { label: "Tài khoản", icon: Users, href: home + "#accounts" },
    { label: "Thông báo", icon: Bell, href: "/admin/announcements" },
    { label: "Thời khóa biểu", icon: CalendarDays, href: "/admin/schedule" },
    { label: "Hồ sơ cá nhân", icon: UserRound, href: home + "#profile" },
  ];
  if (role === "teacher") return [
    { label: "Tổng quan", icon: LayoutDashboard, href: home },
    { label: "Thông báo", icon: Bell, href: "/teacher/announcements" },
    { label: "Lịch giảng dạy", icon: CalendarDays, href: "/teacher/schedule" },
    { label: "Lớp phụ trách", icon: BookOpen, href: "/teacher/classes" },
    { label: "Nhật ký & báo cáo", icon: FileText, href: "/teacher/tools" },
    { label: "Hồ sơ cá nhân", icon: UserRound, href: home + "#profile" },
  ];
  return [
    { label: "Tổng quan", icon: LayoutDashboard, href: home },
    { label: "Thông báo", icon: Bell, href: "/student/announcements" },
    { label: "Lịch học", icon: CalendarDays, href: "/student/schedule" },
    { label: "Điểm danh", icon: ClipboardCheck, href: "/student/attendance" },
    { label: "Kết quả học tập", icon: Award, href: home + "#results" },
    { label: "Học phí", icon: WalletCards, href: home + "#tuition" },
    { label: "Hồ sơ cá nhân", icon: UserRound, href: home + "#profile" },
  ];
}
export function PortalFrame({ children, title, description, actions }: { children: ReactNode; title?: string; description?: string; actions?: ReactNode }) {
  const { user } = useSession();
  const router = useRouter(), pathname = usePathname(), toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false), [collapsed, setCollapsed] = useState(false), [hash, setHash] = useState(""), [signingOut, setSigningOut] = useState(false);
  useEffect(() => { const update = () => setHash(window.location.hash); update(); window.addEventListener("hashchange", update); return () => window.removeEventListener("hashchange", update); }, [pathname]);
  useEffect(() => { setCollapsed(localStorage.getItem("plt:sidebar") === "compact"); }, []);
  if (!user) return null;
  const home = homeForRole[user.role], nav = items(user.role);
  const active = nav.findIndex(item => { const [path, anchor] = item.href.split("#"); return path === pathname && (anchor ? hash === "#" + anchor || (anchor === "overview" && !hash) : !hash || hash === "#overview"); });
  const signOut = async () => { setSigningOut(true); await logoutUser(); router.replace("/login"); };
  const navigation = (mobile = false) => <><div className="plt-sidebar-label">KHÔNG GIAN LÀM VIỆC</div><nav className="plt-navigation" aria-label="Điều hướng chính"><span className="plt-nav-indicator" style={{ transform: `translateY(${Math.max(0, active) * 52}px)`, opacity: active < 0 ? 0 : 1 }} />{nav.map(({ label, icon: Icon, href }, i) => <Link key={href} href={href} title={collapsed && !mobile ? label : undefined} aria-current={active === i ? "page" : undefined} className={active === i ? "is-active" : ""} onClick={() => { setHash(href.includes("#") ? "#" + href.split("#")[1] : ""); setMobileOpen(false); }}><Icon size={19} /><span>{label}</span>{!collapsed && <ChevronRight size={14} className="ml-auto" />}</Link>)}</nav><div className="plt-sidebar-bottom"><div className="plt-workspace-note"><ShieldCheck size={19} /><div><strong>PLT Learning Workspace</strong><p>Học tập. Kết nối. Phát triển.</p></div></div><button className="plt-signout" onClick={signOut} disabled={signingOut}><LogOut size={18} /><span>{signingOut ? "Đang đăng xuất…" : "Đăng xuất"}</span></button></div></>;
  return <div className={`plt-shell ${collapsed ? "plt-shell-compact" : ""}`}><header className="plt-header"><Link href={home} className="plt-brand"><span className="plt-brand-logo"><Image src="/images/logo.png" alt="PLT Solutions" width={110} height={65} priority /></span><span className="plt-brand-copy"><strong>PLT SOLUTIONS</strong><span>Learning Workspace</span></span></Link><div className="plt-header-divider" /><div className="plt-header-context"><span>Cổng thông tin đào tạo</span><strong>{roleLabels[user.role]}</strong></div><div className="plt-header-right"><span className="plt-term"><span /> Học kỳ 1 · 2026–2027</span><button className="plt-icon-button plt-header-notification" aria-label="Thông báo" onClick={() => { if (user.role === "student") router.push(home + "#announcements"); else if (user.role === "teacher") router.push("/teacher/tools"); else { router.push(home + "#accounts"); toast("Danh sách tài khoản đã được đồng bộ khi tải trang.", "info"); } }}><Bell size={19} /></button><Link href={home + "#profile"} className="plt-header-user"><span className="plt-avatar">{user.avatar ? <Image src={user.avatar} alt="" width={34} height={34} unoptimized onError={event => { event.currentTarget.style.display = "none"; }} /> : user.fullName.split(" ").slice(-2).map(p => p[0]).join("")}</span><span><strong>{user.fullName}</strong><small>{roleLabels[user.role]}</small></span></Link><button className="plt-icon-button plt-mobile-toggle" aria-label="Mở menu" onClick={() => setMobileOpen(true)}><Menu size={22} /></button></div></header><aside className="plt-sidebar"><button className="plt-collapse" aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"} onClick={() => setCollapsed(old => { localStorage.setItem("plt:sidebar", old ? "full" : "compact"); return !old; })}>{collapsed ? <PanelLeftOpen size={18} /> : <><span>Điều hướng</span><PanelLeftClose size={18} /></>}</button>{navigation()}</aside><Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="PLT SOLUTIONS" description={roleLabels[user.role]}><div className="plt-mobile-navigation">{navigation(true)}</div></Drawer><div className="plt-workspace"><div className="plt-breadcrumb"><Link href={home}><GraduationCap size={15} />{roleLabels[user.role]}</Link><ChevronRight size={13} /><span>{title || "Tổng quan"}</span></div><main key={pathname} className="plt-main">{title && <div className="plt-page-heading"><div><Link href={home} className="plt-back-link"><ChevronLeft size={14} />Tổng quan</Link><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="plt-page-actions">{actions}</div>}</div>}{children}</main><footer className="plt-footer"><span>© 2026 PLT SOLUTIONS</span><span>Cổng thông tin đào tạo nội bộ</span></footer></div></div>;
}
