import { useEffect, useState } from "react";
import { PageMeta } from "../components/PageMeta";
import { Icon } from "../components/Icon";
import { sources } from "../content/sources";
import "./privacy.css";

interface Receipt {
  thirdParty: number;
  cookies: number;
  stored: number;
}

// Measured in the visitor's own browser, so the claim can be checked, not just read.
function readReceipt(): Receipt {
  const resources = performance.getEntriesByType?.("resource") ?? [];
  const thirdParty = resources.filter((r) => {
    try {
      return new URL(r.name).origin !== location.origin;
    } catch {
      return false;
    }
  }).length;
  const cookies = document.cookie ? document.cookie.split(";").length : 0;
  let stored = 0;
  try {
    stored = localStorage.length + sessionStorage.length;
  } catch {
    stored = 0;
  }
  return { thirdParty, cookies, stored };
}

function LiveReceipt() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setReceipt(readReceipt()), 600);
    return () => window.clearTimeout(t);
  }, []);
  const rows: [string, keyof Receipt][] = [
    ["Yêu cầu tới bên thứ ba", "thirdParty"],
    ["Cookie", "cookies"],
    ["Dữ liệu lưu trong trình duyệt", "stored"],
  ];
  return (
    <aside className="receipt" aria-live="polite">
      <p className="receipt-title">
        <Icon name="activity" size={18} /> Kiểm tra ngay trên trình duyệt của
        bạn
      </p>
      <dl>
        {rows.map(([label, key]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd className={receipt ? "is-ready" : undefined}>
              {receipt ? receipt[key] : "…"}
            </dd>
          </div>
        ))}
      </dl>
      <p className="receipt-note">
        Đếm từ trang bạn đang mở. Liên kết nguồn bạn tự bấm sẽ mở trang khác.
      </p>
    </aside>
  );
}

type Level = 0 | 1 | 2;

const items: { label: string; sentFrom?: Level }[] = [
  { label: "Mã nhóm kịch bản", sentFrom: 1 },
  { label: "Mã băm có khóa của đầu mối nhận tiền", sentFrom: 1 },
  { label: "Đoạn tin đã che số, sau khi bạn duyệt", sentFrom: 2 },
  { label: "Tin nhắn gốc chưa che" },
  { label: "Vector embedding của tin nhắn" },
  { label: "OTP, mật khẩu, dữ liệu đăng nhập ví" },
  { label: "Hộp thư, danh bạ, lịch sử thông báo" },
];

const levels: { title: string; tag: string; note: string }[] = [
  {
    title: "Không chia sẻ",
    tag: "Mặc định",
    note: "Không đóng góp dữ liệu cộng đồng. Bảo vệ vẫn chạy như bình thường.",
  },
  {
    title: "Tín hiệu tối thiểu",
    tag: "Tự nguyện",
    note: "Mã băm là dữ liệu đã giả danh hóa, không phải ẩn danh tuyệt đối.",
  },
  {
    title: "Gửi mẫu để duyệt",
    tag: "Đồng ý riêng",
    note: "Che số chưa che được mọi dữ liệu cá nhân. Tên người có thể vẫn còn trong nội dung.",
  },
];

function ConsentExplorer() {
  const [level, setLevel] = useState<Level>(0);
  const isSent = (i: (typeof items)[number]) =>
    i.sentFrom !== undefined && level >= i.sentFrom;
  const sent = items.filter(isSent);
  const kept = items.filter((i) => !isSent(i));
  return (
    <div className="consent-explorer">
      <fieldset className="level-picker">
        <legend className="sr-only">Chọn mức chia sẻ</legend>
        {levels.map((l, i) => (
          <label key={l.title} className={level === i ? "is-on" : undefined}>
            <input
              type="radio"
              name="consent-level"
              checked={level === i}
              onChange={() => setLevel(i as Level)}
            />
            <span className="level-num">Mức {i}</span>
            <strong>{l.title}</strong>
            <small>{l.tag}</small>
          </label>
        ))}
      </fieldset>
      <div className="data-split">
        <section className="data-col data-col--sent" aria-label="Gửi đi">
          <h3>
            <Icon name="arrow" size={18} /> Gửi đi
          </h3>
          {sent.length === 0 ? (
            <p className="data-empty">Không có gì rời khỏi máy.</p>
          ) : (
            <ul>
              {sent.map((i) => (
                <li key={i.label}>{i.label}</li>
              ))}
            </ul>
          )}
        </section>
        <section className="data-col data-col--kept" aria-label="Ở lại trên máy">
          <h3>
            <Icon name="lock" size={18} /> Ở lại trên máy
          </h3>
          <ul>
            {kept.map((i) => (
              <li key={i.label}>{i.label}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="level-note" key={level}>
        {levels[level].note}
      </p>
    </div>
  );
}

export default function Privacy() {
  return (
    <>
      <PageMeta
        title="Quyền riêng tư"
        description="Bạn chọn mức chia sẻ. Phân biệt dữ liệu trên website demo và thiết kế quyền riêng tư của FraudSignal."
      />
      <section className="container page-head privacy-head">
        <div>
          <h1>
            Bảo vệ tiền.
            <br />
            <span className="accent">Không đánh đổi riêng tư.</span>
          </h1>
          <p>
            Demo dùng dữ liệu mẫu và kết quả luật chạy sẵn. Không có ô nhập tin
            tự do, không gọi API phân tích, không đọc clipboard hay danh bạ.
            Font và ảnh được lưu cùng website, không có công cụ analytics.
          </p>
        </div>
        <LiveReceipt />
      </section>

      <section className="container section consent" aria-labelledby="consent-title">
        <h2 id="consent-title">
          Ba mức đồng ý.
          <br />
          <span>Không có lựa chọn ngầm.</span>
        </h2>
        <p className="consent-lead">
          Thiết kế sản phẩm, chưa hoạt động trên website. Chọn một mức để xem dữ
          liệu nào rời khỏi máy.
        </p>
        <ConsentExplorer />
        <p className="quiet-note">
          Luồng phân tích backend hiện tại nhận văn bản để che số trên máy chủ.
          Che số sẵn trên điện thoại là thiết kế đề xuất. Khi triển khai, nhà
          cung cấp hosting có thể xử lý log truy cập.
        </p>
      </section>

      <section className="container section privacy-why">
        <article>
          <Icon name="activity" />
          <h3>Vì sao không gửi vector?</h3>
          <p>
            Embedding không phải cách “ẩn danh” nội dung. Nghiên cứu Vec2Text
            cho thấy có thể khôi phục văn bản từ embedding trong những điều kiện
            nhất định, nên thiết kế không coi vector là dữ liệu an toàn để chia
            sẻ.
          </p>
          <a
            className="inline-link"
            href={sources.vec2text.url}
            target="_blank"
            rel="noreferrer"
          >
            Đọc nghiên cứu Vec2Text ↗
          </a>
        </article>
        <article>
          <Icon name="lock" />
          <h3>Giới hạn trên iOS</h3>
          <p>
            Ứng dụng iOS không được tùy ý đọc tin nhắn hay thông báo của ứng
            dụng khác, nên FraudSignal không hứa tự động quét toàn bộ tin. Dán
            hoặc chia sẻ chủ động là cách cần bạn tham gia.
          </p>
        </article>
      </section>
    </>
  );
}
