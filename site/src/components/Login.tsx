import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { auth, login } from "../demo/live";
import "../pages/tools.css";

export const useSession = () => useSyncExternalStore(auth.subscribe, auth.get);

export function LoginForm({ onDone }: { onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await login(String(f.get("username")), String(f.get("password")));
      onDone?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="tool-card tool-login" onSubmit={submit}>
      <h2 className="tool-title">Đăng nhập</h2>
      <p className="muted">
        Dùng tài khoản thử trong hướng dẫn dự thi. Các trang chạy thật gọi AI
        nên cần đăng nhập để giữ hạn mức cho giám khảo.
      </p>
      <label className="tool-label">
        Tên đăng nhập
        <input name="username" autoComplete="username" required />
      </label>
      <label className="tool-label">
        Mật khẩu
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="button primary" type="submit" disabled={busy}>
        {busy ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
      {error && (
        <p className="tool-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Trang chạy thật: chưa đăng nhập thì hiện form ngay tại chỗ. */
export function LoginGate({ children }: { children: ReactNode }) {
  return useSession() ? (
    children
  ) : (
    <>
      <section className="container page-head tool-head">
        <p className="eyebrow">BẢN CHẠY THẬT</p>
        <h1>Đăng nhập để dùng bản chạy thật.</h1>
        <p>
          Chưa biết đăng nhập xong có gì?{" "}
          <Link className="inline-link" to="/bang-dieu-khien">
            Xem bảng điều khiển làm được gì
          </Link>
        </p>
      </section>
      <section className="container tool-gate">
        <LoginForm />
      </section>
    </>
  );
}
