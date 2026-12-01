import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import { PageMeta } from "../components/PageMeta";
import { Glass } from "../glass/Glass";
import { sources } from "../content/sources";

function SignalVisual() {
  return (
    <div
      className="signal-visual"
      aria-label="Minh họa FraudSignal cảnh báo trước khi chuyển tiền"
      role="img"
    >
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="orbit orbit-three" />
      <span className="orbit-point p-one" />
      <span className="orbit-point p-two" />
      <span className="visual-coordinate coordinate-top">
        TÍN HIỆU → NGỮ CẢNH → QUYẾT ĐỊNH
      </span>
      <div className="signal-core">
        <Icon size={80} />
      </div>
      <div className="visual-tag tag-top">
        <span className="live-dot" /> Phát hiện chuỗi chuyển tiền
      </div>
      <div className="visual-warning">
        <span className="warning-symbol">!</span>
        <div>
          <small>FRAUDSIGNAL · MINH HỌA</small>
          <strong>Dừng lại một nhịp.</strong>
          <p>Việc làm thật không bắt bạn nạp tiền.</p>
        </div>
        <span className="warning-corner">↗</span>
      </div>
      <div className="visual-tag tag-bottom">
        <Icon name="lock" size={14} /> Bạn luôn có quyền quyết định.
      </div>
      <span className="visual-coordinate coordinate-bottom">
        LỚP BẢO VỆ TRƯỚC NÚT CHUYỂN TIỀN
      </span>
    </div>
  );
}
export default function Home() {
  return (
    <>
      <PageMeta
        title="Trang chủ"
        description="FraudSignal nhận ra dấu hiệu lừa đảo ngay trong luồng chuyển tiền. Dừng một nhịp, giữ an tâm."
      />
      <section className="container hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="live-dot" /> FRAUDSIGNAL / PRE-TRANSFER PROTECTION
          </p>
          <h1>
            Dừng một nhịp.
            <br />
            <span>Giữ an tâm.</span>
          </h1>
          <p className="hero-description">
            Một tài khoản chưa bị báo cáo
            <br className="desktop-break" /> không có nghĩa là một giao dịch an
            toàn.
          </p>
          <p className="hero-detail">
            FraudSignal nhận ra dấu hiệu lừa đảo ngay trong luồng chuyển tiền —
            trước khi tiền rời khỏi ví bạn.
          </p>
          <Glass className="hero-actions" refract>
            <Link to="/demo" className="button primary">
              Xem demo <Icon name="arrow" size={19} />
            </Link>
            <Link to="/cach-hoat-dong" className="button text-button">
              Cách hoạt động <Icon name="chevron" size={16} />
            </Link>
          </Glass>
          <div className="hero-footnote">
            <Icon name="check" size={15} /> Không đăng nhập <span>·</span> Demo
            chạy trên trình duyệt
          </div>
        </div>
        <SignalVisual />
      </section>
      <div className="container trust-strip">
        <span>
          <Icon name="activity" size={17} /> Phát hiện bằng ngữ cảnh
        </span>
        <span>
          <Icon name="shield" size={17} /> Bộ luật quyết mức cảnh báo
        </span>
        <span>
          <Icon name="lock" size={17} /> Minh bạch về dữ liệu
        </span>
        <span className="contest-label">
          MoMo Tech Contest <b>2026</b>
        </span>
      </div>
      <section className="container section problem">
        <div className="section-intro">
          <p className="eyebrow">01 / KHOẢNG TRỐNG CẦN LẤP</p>
          <h2>
            Chưa có báo cáo.
            <br />
            Chưa chắc an toàn.
          </h2>
          <p>
            Danh sách tài khoản nghi vấn rất cần thiết. Nhưng với một tài khoản
            mới, dấu hiệu lừa đảo có thể nằm ở câu chuyện phía sau giao dịch.
          </p>
        </div>
        <div className="statistics">
          <article className="stat">
            <span className="stat-index">A / TÀI KHOẢN</span>
            <strong>
              592.000<span> tài khoản</span>
            </strong>
            <p>được đánh dấu nghi gian lận, tính đến 11/12/2025.</p>
            <a href={sources.flagged592k.url} target="_blank" rel="noreferrer">
              Nguồn: {sources.flagged592k.label} <span>↗</span>
            </a>
          </article>
          <article className="stat">
            <span className="stat-index">B / CAN THIỆP KỊP THỜI</span>
            <strong>
              1,1 triệu<span> khách hàng</span>
            </strong>
            <p>dừng giao dịch sau 3,5 triệu lượt cảnh báo từ SIMO.</p>
            <a href={sources.simo.url} target="_blank" rel="noreferrer">
              Nguồn: {sources.simo.label} <span>↗</span>
            </a>
          </article>
        </div>
      </section>
      <section className="container section approach">
        <div className="section-heading">
          <div>
            <p className="eyebrow">02 / MỘT LỚP BẢO VỆ ĐÚNG LÚC</p>
            <h2>
              Không chỉ nhìn số tài khoản.
              <br />
              <span>Hiểu cả lý do bạn chuyển.</span>
            </h2>
          </div>
          <Link to="/cach-hoat-dong" className="inline-link">
            Khám phá 3 tầng <Icon name="arrow" size={18} />
          </Link>
        </div>
        <div className="tier-preview">
          {[
            [
              "00",
              "Nhìn giao dịch",
              "Người nhận mới? Số tiền khác thói quen? Nhiều lần nạp liên tiếp?",
            ],
            [
              "01",
              "Hỏi đúng một câu",
              "Ai đang yêu cầu bạn chuyển tiền? Một câu trả lời để hiểu ngữ cảnh.",
            ],
            [
              "02",
              "Đọc dấu hiệu trong tin",
              "Khi bạn chọn dán tin, bộ phân tích trích đúng câu đáng ngờ.",
            ],
          ].map(([n, t, d]) => (
            <article key={n}>
              <span className="tier-number">{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
        <p className="quiet-note">
          Website minh họa bằng kết quả bộ luật chạy sẵn. Luồng xin quyền và tín
          hiệu cộng đồng được ghi nhãn mô phỏng.
        </p>
      </section>
      <section className="container closing">
        <p className="eyebrow">TỰ MÌNH TRẢI NGHIỆM</p>
        <h2>
          Một lần chạm.
          <br />
          Một góc nhìn khác.
        </h2>
        <Link className="button primary" to="/demo">
          Thử một giao dịch mô phỏng <Icon name="arrow" size={20} />
        </Link>
        <span className="closing-watermark" aria-hidden="true">
          fs.
        </span>
      </section>
    </>
  );
}
