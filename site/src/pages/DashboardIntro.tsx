import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { Icon, type IconName } from "../components/Icon";
import { LoginForm, useSession } from "../components/Login";
import "./intro.css";

type Feature = { icon: IconName; title: string; text: string; where: string; demo: ReactNode; wide?: boolean };

const LEVELS = [
  ["red", "Đỏ", "Dừng lại, gần như chắc chắn lừa đảo"],
  ["yellow", "Vàng", "Cẩn thận, có dấu hiệu đáng ngờ"],
  ["white", "Trắng", "Chưa thấy dấu hiệu lừa đảo"],
] as const;

const FEATURES: Feature[] = [
  {
    icon: "message",
    title: "Kiểm tra tin nhắn và mã QR",
    text: "Dán tin bạn nhận được hoặc tải ảnh mã QR chuyển khoản. Bạn nhận một trong ba mức, kèm lý do và việc nên làm ngay.",
    where: "Kiểm tra tin",
    wide: true,
    demo: (
      <ul className="intro-levels">
        {LEVELS.map(([k, short, text]) => (
          <li key={k}>
            <span className={"intro-lv " + k}>{short}</span>
            {text}
          </li>
        ))}
      </ul>
    ),
  },
  {
    icon: "rows",
    title: "Xem lại các lần đã kiểm tra",
    text: "Lọc theo mức, theo ngày, mở lại một lần kiểm tra cũ. Chỉ lưu bản tóm tắt đã che số, ngay trên máy bạn.",
    where: "Tổng quan · Kiểm tra tin",
    demo: (
      <p className="intro-row">
        <span className="intro-lv red">Đỏ</span>
        <span>“Tôi là cán bộ điều tra… gọi [số đã che]”</span>
      </p>
    ),
  },
  {
    icon: "campaign",
    title: "Biết chiêu lừa nào đang lan truyền",
    text: "Khi nhiều người báo cùng một kiểu tin, chiêu đó được gom lại và theo dõi, rồi gắn nhãn đã xác nhận khi đủ bằng chứng. Bạn thấy kẻ gian hay nói gì và nên làm gì.",
    where: "Tổng quan · Chiến dịch",
    demo: (
      <p className="intro-camp">
        <span className="intro-tag">Đã xác nhận</span>
        <b>Giả shipper, đòi phí giao lại</b>
      </p>
    ),
  },
  {
    icon: "target",
    title: "Biết FraudSignal đúng đến đâu",
    text: "Xem kết quả đo trên bộ tin thử nghiệm bằng con số cụ thể, không có số nào chưa đo.",
    where: "Độ chính xác",
    demo: (
      <span className="intro-meter" aria-hidden="true">
        <i />
      </span>
    ),
  },
];

/** Ảnh minh họa bảng điều khiển, dựng bằng HTML để luôn khớp hai giao diện sáng/tối. */
function Preview() {
  return (
    <figure className="intro-preview">
      <div className="intro-frame" aria-hidden="true">
        <div className="intro-side">
          <b>FraudSignal</b>
          {(["overview", "message", "campaign", "target"] as IconName[]).map((n, i) => (
            <span key={n} className={i === 1 ? "is-on" : undefined}>
              <Icon name={n} size={14} />
            </span>
          ))}
        </div>
        <div className="intro-main">
          <p className="intro-q">Tin này có đáng tin không?</p>
          <span className="intro-input">Tôi là cán bộ điều tra, tài khoản của anh…</span>
          <div className="intro-verdict">
            <small>MỨC ĐỎ</small>
            <strong>Dừng lại</strong>
          </div>
          <div className="intro-cards">
            <span>
              <b>3</b> tin Đỏ tuần này
            </span>
            <span>
              <b>5</b> lần kiểm tra gần đây
            </span>
          </div>
        </div>
      </div>
      <figcaption>Hình minh họa bảng điều khiển, không phải dữ liệu thật.</figcaption>
    </figure>
  );
}

function SignIn() {
  const session = useSession();
  const navigate = useNavigate();
  if (session)
    return (
      <div className="intro-signed">
        <p>
          Bạn đang đăng nhập với tên <b>{session.user}</b>.
        </p>
        <Link className="button primary" to="/tong-quan">
          Vào bảng điều khiển <Icon name="arrow" size={18} />
        </Link>
      </div>
    );
  return <LoginForm onDone={() => navigate("/tong-quan")} />;
}

export default function DashboardIntro() {
  const session = useSession();
  return (
    <>
      <PageMeta
        title="Bảng điều khiển"
        description="Đăng nhập để kiểm tra tin nhắn và mã QR, xem lại lịch sử, biết chiêu lừa đang lan truyền và độ chính xác đã đo."
      />
      <section className="container page-head intro-head">
        <div>
          <p className="eyebrow">BẢNG ĐIỀU KHIỂN · KHI BẠN ĐĂNG NHẬP</p>
          <h1>
            Hỏi trước khi chuyển tiền.
            <br />
            <span className="muted">Mọi thứ ở một chỗ.</span>
          </h1>
          <p>
            Sau khi đăng nhập, bạn có một bảng điều khiển riêng: kiểm tra tin nhắn, xem lại các lần đã hỏi và theo dõi
            những chiêu lừa đang lan truyền.
          </p>
          <div className="intro-cta">
            {session ? (
              <Link className="button primary" to="/tong-quan">
                Vào bảng điều khiển <Icon name="arrow" size={18} />
              </Link>
            ) : (
              <a className="button primary" href="#dang-nhap">
                Đăng nhập để bắt đầu <Icon name="arrow" size={18} />
              </a>
            )}
            <Link className="inline-link" to="/demo">
              Chưa có tài khoản? Xem demo ví
            </Link>
          </div>
        </div>
        <Preview />
      </section>

      <section className="container section intro-features" aria-labelledby="intro-can">
        <h2 id="intro-can">Bạn làm được gì</h2>
        <div className="intro-grid">
          {FEATURES.map((f) => (
            <article key={f.title} className={"intro-card" + (f.wide ? " is-wide" : "")}>
              <span className="intro-ic">
                <Icon name={f.icon} size={22} />
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              {f.demo}
              <small>Trong bảng điều khiển: {f.where}</small>
            </article>
          ))}
        </div>
        <p className="intro-privacy">
          <Icon name="shield" size={20} />
          Số điện thoại, số tài khoản và đường dẫn được che trước khi kiểm tra. Không lưu nguyên tin nhắn hay ảnh mã QR.
        </p>
      </section>

      <section className="container section intro-login" id="dang-nhap" aria-label="Đăng nhập">
        <SignIn />
      </section>
    </>
  );
}
