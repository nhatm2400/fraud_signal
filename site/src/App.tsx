import { useEffect, useState } from "react";
import {
  BrowserRouter,
  MemoryRouter,
  NavLink,
  Route,
  Routes,
  Link,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Icon } from "./components/Icon";
import { Glass } from "./glass/Glass";
import Home from "./pages/Home";
import Demo from "./pages/Demo";
import HowItWorks from "./pages/HowItWorks";
import Check from "./pages/Check";
import Campaigns from "./pages/Campaigns";
import Accuracy from "./pages/Accuracy";
import Overview from "./pages/Overview";
import DashboardIntro from "./pages/DashboardIntro";
import { AppShell } from "./shell/AppShell";
import { MotionLayer } from "./components/MotionLayer";
import { LoginGate, useSession } from "./components/Login";

const links = [
  ["/", "Trang chủ"],
  ["/demo", "Demo ví"],
  ["/bang-dieu-khien", "Bảng điều khiển"],
  ["/cach-hoat-dong", "Cách hoạt động"],
];
// Các trang công cụ gộp dưới một mục "Bảng điều khiển" trên thanh điều hướng.
const DASH_PATHS = ["/bang-dieu-khien", "/tong-quan", "/kiem-tra", "/chien-dich", "/do-chinh-xac", "/dang-nhap"];
function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const session = useSession();
  useEffect(() => {
    setOpen(false);
    window.scrollTo?.(0, 0);
  }, [location.pathname]);
  return (
    <>
      <a className="skip-link" href="#main">
        Bỏ qua tới nội dung
      </a>
      <header className="site-header">
        <Glass className="nav-glass" refract>
          <nav aria-label="Điều hướng chính">
            <Link to="/" className="brand" aria-label="FraudSignal · Trang chủ">
              <span className="brand-icon">
                <Icon size={23} />
              </span>
              Fraud<span>Signal</span>
              <span className="brand-dot" />
            </Link>
            <button
              className="menu-toggle"
              aria-expanded={open}
              aria-controls="nav-links"
              onClick={() => setOpen(!open)}
            >
              Menu <span aria-hidden="true">{open ? "−" : "+"}</span>
            </button>
            <div
              id="nav-links"
              className={"nav-links " + (open ? "is-open" : "")}
            >
              {links.map(([path, label]) =>
                path === "/bang-dieu-khien" ? (
                  // Đã đăng nhập thì nút "Vào bảng điều khiển" bên phải thay cho mục này.
                  !session && (
                    <Link
                      key={path}
                      to={path}
                      aria-current={DASH_PATHS.includes(location.pathname) ? "page" : undefined}
                    >
                      {label}
                    </Link>
                  )
                ) : (
                  <NavLink key={path} to={path} end={path === "/"}>
                    {label}
                  </NavLink>
                ),
              )}
              {session ? (
                <Link className="nav-auth nav-user" to="/tong-quan">
                  <span className="nav-avatar" aria-hidden="true">
                    {session.user.slice(0, 2).toUpperCase()}
                  </span>
                  Vào bảng điều khiển
                </Link>
              ) : (
                <NavLink className="nav-auth" to="/dang-nhap">
                  Đăng nhập
                </NavLink>
              )}
            </div>
          </nav>
        </Glass>
      </header>
      <MotionLayer />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/cach-hoat-dong" element={<HowItWorks />} />
          <Route path="/bang-dieu-khien" element={<DashboardIntro />} />
          <Route
            path="/tong-quan"
            element={
              <LoginGate>
                <Overview />
              </LoginGate>
            }
          />
          <Route
            path="/kiem-tra"
            element={
              <LoginGate>
                <Check />
              </LoginGate>
            }
          />
          <Route
            path="/chien-dich"
            element={
              <LoginGate>
                <Campaigns />
              </LoginGate>
            }
          />
          <Route
            path="/do-chinh-xac"
            element={
              <LoginGate>
                <Accuracy />
              </LoginGate>
            }
          />
          <Route
            path="/dang-nhap"
            element={
              <LoginGate>
                <Navigate to="/tong-quan" replace />
              </LoginGate>
            }
          />
          <Route
            path="*"
            element={
              <section className="container page-head">
                <p className="eyebrow">404 / Không có tín hiệu ở đây</p>
                <h1>Không tìm thấy trang</h1>
                <Link className="button primary" to="/">
                  Về trang chủ <Icon name="arrow" />
                </Link>
              </section>
            }
          />
        </Routes>
      </main>
      <footer className="container footer">
        <div>
          <Link className="brand" to="/">
            <Icon size={21} /> FraudSignal
          </Link>
          <p>Dừng một nhịp. Giữ an tâm.</p>
        </div>
        <p>Ví trong demo là mô phỏng · Không thực hiện giao dịch thật</p>
      </footer>
    </>
  );
}
// Đã đăng nhập: bốn trang công cụ nằm trong khung bảng điều khiển. Chưa đăng nhập: vẫn là trang giới thiệu + ô đăng nhập.
function Root() {
  const session = useSession();
  return (
    <Routes>
      {session && (
        <Route element={<AppShell user={session.user} />}>
          <Route path="/tong-quan" element={<Overview />} />
          <Route path="/kiem-tra" element={<Check />} />
          <Route path="/chien-dich" element={<Campaigns />} />
          <Route path="/do-chinh-xac" element={<Accuracy />} />
        </Route>
      )}
      <Route path="*" element={<Layout />} />
    </Routes>
  );
}
export default function App({
  router = "browser",
  initialPath = "/",
}: {
  router?: "browser" | "memory";
  initialPath?: string;
}) {
  return router === "memory" ? (
    <MemoryRouter initialEntries={[initialPath]}>
      <Root />
    </MemoryRouter>
  ) : (
    <BrowserRouter>
      <Root />
    </BrowserRouter>
  );
}
