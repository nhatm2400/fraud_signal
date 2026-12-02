import { useEffect, useState } from "react";
import {
  BrowserRouter,
  MemoryRouter,
  NavLink,
  Route,
  Routes,
  Link,
  useLocation,
} from "react-router-dom";
import { Icon } from "./components/Icon";
import { Glass } from "./glass/Glass";
import Home from "./pages/Home";
import Demo from "./pages/Demo";
import HowItWorks from "./pages/HowItWorks";
import Privacy from "./pages/Privacy";
import { MotionLayer } from "./components/MotionLayer";
import { APP_URL } from "./content/app";

const links = [
  ["/", "Trang chủ"],
  ["/demo", "Demo"],
  ["/cach-hoat-dong", "Cách hoạt động"],
  ["/rieng-tu", "Quyền riêng tư"],
];
function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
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
              {links.map(([path, label]) => (
                <NavLink key={path} to={path} end={path === "/"}>
                  {label}
                </NavLink>
              ))}
              <a href={APP_URL} target="_blank" rel="noreferrer">
                Dùng thử bản thật
              </a>
            </div>
            <span className="nav-note">
              <span className="live-dot" /> Bảo vệ trước giao dịch
            </span>
          </nav>
        </Glass>
      </header>
      <MotionLayer />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/cach-hoat-dong" element={<HowItWorks />} />
          <Route path="/rieng-tu" element={<Privacy />} />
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
        <div>
          <p>Bài dự thi MoMo Tech Contest 2026</p>
          <p>Ví trong demo là mô phỏng · Không thực hiện giao dịch thật</p>
        </div>
        <Link to="/rieng-tu">
          Quyền riêng tư <Icon name="arrow" size={16} />
        </Link>
      </footer>
    </>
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
      <Layout />
    </MemoryRouter>
  ) : (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
