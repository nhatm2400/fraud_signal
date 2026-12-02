import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon, type IconName } from "../components/Icon";
import { logout } from "../demo/live";
import { useDrawer } from "./useDrawer";
import "./shell.css";

export const SHELL_NAV: [string, string, IconName][] = [
  ["/tong-quan", "Tổng quan", "overview"],
  ["/kiem-tra", "Kiểm tra tin", "message"],
  ["/chien-dich", "Chiến dịch", "campaign"],
  ["/do-chinh-xac", "Độ chính xác", "target"],
];

function Sidebar({ user, onClose }: { user: string; onClose: () => void }) {
  return (
    <div className="shell-side-in">
      <div className="shell-side-top">
        <Link to="/tong-quan" className="brand" aria-label="FraudSignal · Tổng quan">
          <span className="brand-icon">
            <Icon size={23} />
          </span>
          Fraud<span>Signal</span>
          <span className="brand-dot" />
        </Link>
        <button type="button" className="shell-icon-btn shell-close" aria-label="Đóng menu" onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <p className="shell-nav-label">Bảng điều khiển</p>
      <nav className="shell-nav" aria-label="Bảng điều khiển">
        {SHELL_NAV.map(([to, label, icon]) => (
          <NavLink key={to} to={to} className="shell-nav-item" onClick={() => onClose()}>
            <Icon name={icon} size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
      <hr className="shell-hr" />
      <Link to="/" className="shell-nav-item">
        <Icon name="back" size={20} />
        Về trang chủ
      </Link>
      <div className="shell-foot">
        <span className="shell-avatar" aria-hidden="true">
          {user.slice(0, 2).toUpperCase()}
        </span>
        <span className="shell-who">
          <b>{user}</b>
          <small>Đã đăng nhập</small>
        </span>
        <button type="button" className="shell-btn ghost sm" onClick={logout}>
          <Icon name="signout" size={18} />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

export function AppShell({ user }: { user: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { open, openDrawer, close, menuRef, panelRef } = useDrawer();
  const title = SHELL_NAV.find(([to]) => to === pathname)?.[1] ?? "";

  useEffect(() => {
    close(false);
    if (!window.location.hash) window.scrollTo?.(0, 0); // có #neo thì trang con tự cuộn tới
  }, [pathname, close]);

  const newCheck = () => navigate("/kiem-tra#check");

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Bỏ qua tới nội dung
      </a>
      {open && <div className="shell-scrim" aria-hidden="true" onClick={() => close()} />}
      <aside
        id="shell-nav"
        ref={panelRef}
        className={"shell-side" + (open ? " is-open" : "")}
        aria-label="Thanh bên"
      >
        <Sidebar user={user} onClose={() => close()} />
      </aside>
      <div className="shell-body" inert={open || undefined}>
        <header className="shell-top glass">
          <button
            ref={menuRef}
            type="button"
            className="shell-icon-btn shell-menu"
            aria-label="Mở menu"
            aria-expanded={open}
            aria-controls="shell-nav"
            onClick={openDrawer}
          >
            <Icon name="menu" size={20} />
          </button>
          <h1>{title}</h1>
          {/* Tổng quan đã có nút này ngay đầu trang, không lặp lại trên thanh trên cùng. */}
          {pathname !== "/tong-quan" && (
            <button type="button" className="shell-btn primary" onClick={newCheck}>
              <Icon name="plus" size={18} />
              <span className="shell-long">Kiểm tra tin mới</span>
              <span className="shell-short">Kiểm tra</span>
            </button>
          )}
        </header>
        <main id="main" tabIndex={-1} className="shell-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
