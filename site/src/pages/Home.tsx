import { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { APP_URL } from "../content/app";
import { Icon } from "../components/Icon";
import { PageMeta } from "../components/PageMeta";
import { Glass } from "../glass/Glass";
import { sources } from "../content/sources";
import { analysis, money } from "../demo/scenarios";
import "./home.css";

// Remotion is only needed once the visitor reaches the story section.
const StoryPlayer = lazy(() => import("../story/StoryPlayer"));

const task = analysis.scenarios.task;

const people = [
  {
    src: "/photos/grandmother.webp",
    alt: "Một bà cụ đội nón lá mỉm cười",
    who: "Cha mẹ, ông bà",
    risk: "Tin nhắn từ “người thân” dùng số mới, cần tiền gấp.",
    className: "person person--tall",
  },
  {
    src: "/photos/seller.webp",
    alt: "Một người phụ nữ nấu ăn trong gian bếp nhỏ",
    who: "Người buôn bán nhỏ",
    risk: "Người xưng công an, ngân hàng yêu cầu chuyển tiền “xác minh”.",
    className: "person person--mid",
  },
  {
    src: "/photos/tet-table.webp",
    alt: "Bàn trà ngày Tết với bao lì xì và điện thoại",
    who: "Mùa mua sắm, lễ Tết",
    risk: "Người bán online đòi đặt cọc trước khi giao hàng.",
    className: "person person--wide",
  },
  {
    src: "/photos/young-people.webp",
    alt: "Nhóm bạn trẻ trò chuyện trên ban công, một người cầm điện thoại",
    who: "Sinh viên, người đi làm",
    risk: "Việc nhẹ lương cao: nạp tiền làm nhiệm vụ, hứa hoàn hoa hồng.",
    className: "person person--wide",
  },
];

function HeroMedia() {
  const reason =
    task.tier0.signals.find((r) => r.startsWith("Lần thứ")) ??
    task.tier0.signals[0];
  return (
    <figure className="hero-media" data-enter-media>
      <img
        className="hero-photo"
        src="/photos/hero-pause-1200.webp"
        srcSet="/photos/hero-pause-720.webp 720w, /photos/hero-pause-1200.webp 1200w"
        sizes="(max-width: 900px) 92vw, 46vw"
        width={1200}
        height={1800}
        alt="Một người phụ nữ đọc kỹ tin nhắn trên điện thoại"
        fetchPriority="high"
      />
      <div className="hero-card hero-card--transfer" aria-hidden="true">
        <span>Đang chờ xác nhận</span>
        <strong>{money(task.input.amount)}</strong>
      </div>
      <div className="hero-card hero-card--warning">
        <Icon size={26} />
        <div>
          <strong>Dừng lại trước khi nạp thêm</strong>
          <p>{reason}</p>
          <span className="hero-card-meta">
            <Icon name="check" size={15} /> Luật thật trên ví mô phỏng
          </span>
        </div>
      </div>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <PageMeta
        title="Trang chủ"
        description="FraudSignal nhận ra dấu hiệu lừa đảo ngay trong luồng chuyển tiền. Dừng một nhịp, giữ an tâm."
      />
      <section className="container hero hero--people" data-enter>
        <div className="hero-copy">
          <p className="eyebrow">Bảo vệ trước giao dịch</p>
          <h1>
            Nhận diện lừa đảo
            <br />
            <span>trước khi chuyển.</span>
          </h1>
          <p className="hero-description">
            FraudSignal xem dấu hiệu trong giao dịch và tin nhắn, giúp bạn dừng
            lại để xác minh người nhận.
          </p>
          <Glass className="hero-actions" refract>
            <Link to="/demo" className="button primary">
              Xem demo <Icon name="arrow" size={19} />
            </Link>
            <Link to="/cach-hoat-dong" className="button text-button">
              Cách hoạt động <Icon name="chevron" size={16} />
            </Link>
            <a
              href={APP_URL}
              className="button text-button"
              target="_blank"
              rel="noreferrer"
            >
              Dùng thử bản thật <Icon name="chevron" size={16} />
            </a>
          </Glass>
        </div>
        <HeroMedia />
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
      <section
        className="container section problem"
        data-moment="counter-rolls"
      >
        <div className="section-intro">
          <h2>Rủi ro từ tài khoản chưa bị báo cáo</h2>
          <p>
            Danh sách tài khoản nghi vấn rất cần thiết. Nhưng với một tài khoản
            mới, dấu hiệu lừa đảo có thể nằm ở câu chuyện phía sau giao dịch.
          </p>
        </div>
        <div className="statistics">
          <article className="stat">
            <span className="stat-index">Tài khoản bị đánh dấu</span>
            <strong>
              <span className="proof-number" data-count>
                592.000
              </span>
              <span> tài khoản</span>
            </strong>
            <p>được đánh dấu nghi gian lận, tính đến 11/12/2025.</p>
            <a href={sources.flagged592k.url} target="_blank" rel="noreferrer">
              Nguồn: {sources.flagged592k.label} <span>↗</span>
            </a>
          </article>
          <article className="stat">
            <span className="stat-index">Can thiệp kịp thời</span>
            <strong>
              <span className="proof-number" data-count>
                1,1 triệu
              </span>
              <span> khách hàng</span>
            </strong>
            <p>dừng giao dịch sau 3,5 triệu lượt cảnh báo từ SIMO.</p>
            <a href={sources.simo.url} target="_blank" rel="noreferrer">
              Nguồn: {sources.simo.label} <span>↗</span>
            </a>
          </article>
        </div>
      </section>
      <section
        className="container section people"
        aria-labelledby="people-title"
      >
        <h2 id="people-title">
          Mỗi người một kịch bản lừa.
          <br />
          <span>Cảnh báo theo đúng tình huống của họ.</span>
        </h2>
        <div className="people-grid">
          {people.map((p) => (
            <figure key={p.src} className={p.className} data-reveal>
              <div className="person-photo">
                <img src={p.src} alt={p.alt} loading="lazy" decoding="async" />
              </div>
              <figcaption>
                <strong>{p.who}</strong>
                <span>{p.risk}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section
        className="container section approach"
        aria-labelledby="story-title"
      >
        <div className="story-head">
          <h2 id="story-title">
            Không chỉ nhìn số tài khoản.
            <br />
            <span>Hiểu cả lý do bạn chuyển.</span>
          </h2>
          <Link to="/cach-hoat-dong" className="inline-link">
            Khám phá 3 tầng <Icon name="arrow" size={18} />
          </Link>
        </div>
        <Suspense
          fallback={<div className="story story--loading" aria-hidden="true" />}
        >
          <StoryPlayer />
        </Suspense>
        <p className="quiet-note">
          Website minh họa bằng kết quả bộ luật chạy sẵn. Luồng xin quyền và tín
          hiệu cộng đồng được ghi nhãn mô phỏng.
        </p>
      </section>
      <section className="container closing closing--photo">
        <div className="closing-photo">
          <img
            src="/photos/check-hands.webp"
            alt="Hai tay cầm điện thoại, màn hình hiện dấu xác nhận"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="closing-copy">
          <p className="closing-kicker">Dừng một nhịp. Giữ an tâm.</p>
          <h2>Xem lý do cảnh báo trước khi chuyển</h2>
          <Link className="button primary" to="/demo">
            Xem demo <Icon name="arrow" size={20} />
          </Link>
        </div>
      </section>
    </>
  );
}
