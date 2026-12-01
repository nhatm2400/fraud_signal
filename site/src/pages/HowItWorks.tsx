import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { Icon } from "../components/Icon";
import { analysis, answers } from "../demo/scenarios";
import "./how.css";

// Every example below is real rule output for the "Làm nhiệm vụ" scenario.
const task = analysis.scenarios.task;
const txSignals = task.tier0.signals.filter(
  (s) => s.startsWith("Số tiền") || s.startsWith("Lần thứ"),
);
const pickedAnswer = answers.find(([id]) => id === "task")?.[1] ?? "";
const answerReason = task.answers.task.beforePaste.reasons.find(
  ([tag]) => tag === "ans",
)?.[1];
const msgSignals = task.messageId
  ? analysis.items[task.messageId].signals.slice(0, 2)
  : [];

const tiers = [
  {
    node: "Luật giao dịch",
    title: "Nhìn giao dịch",
    tag: "Không dùng AI",
    text: "Lịch sử người nhận, số tiền so với thói quen, chuỗi chuyển tiền và chiến dịch đã duyệt. Chỉ hỏi thêm khi có lý do.",
    example: (
      <ul className="example-list">
        {txSignals.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    ),
  },
  {
    node: "Một câu hỏi",
    title: "Hỏi đúng một câu",
    tag: "Bạn cho biết ngữ cảnh",
    text: "Câu trả lời được ánh xạ sang nhóm kịch bản bằng bảng cố định. Giao dịch quen thuộc không bị hỏi.",
    example: (
      <div className="example-ask">
        <p>Ai đang yêu cầu bạn chuyển tiền?</p>
        <span className="example-chip">
          {pickedAnswer} <Icon name="check" size={16} />
        </span>
        <p className="example-result">{answerReason}</p>
      </div>
    ),
  },
  {
    node: "Tin bạn dán",
    title: "Đọc tin bạn chọn",
    tag: "Tùy chọn",
    text: "Bộ phân tích trích dấu hiệu và kiểm tra câu trích thực sự có trong tin đã che số.",
    example: (
      <ul className="example-quotes">
        {msgSignals.map((s) => (
          <li key={s.type}>
            <strong>{s.label}</strong>
            <q>{s.quote}</q>
          </li>
        ))}
      </ul>
    ),
  },
];

const review = [
  ["Cộng đồng báo cáo", "Chưa duyệt, không làm tăng mức cảnh báo."],
  ["Chuyên viên kiểm bằng chứng", "Đang xem xét, vẫn chưa được dùng."],
  ["Chiến dịch được xác nhận", "Từ lúc này mới được dùng để nâng mức."],
];

const inCode = [
  "Luật giao dịch",
  "Bảng câu trả lời",
  "Phân tích tin nhắn offline",
  "Cơ chế gộp mức",
  "Vòng duyệt chiến dịch",
];
const simulated = [
  "Nhận thông báo tự động",
  "Embedding trên thiết bị",
  "Xin quyền chia sẻ",
  "Nhờ người thân xem giúp",
];

function useActiveTier(count: number) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    // The tier crossing the middle band of the viewport is the active one.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const i = refs.current.indexOf(e.target as HTMLElement);
          if (e.isIntersecting) setActive(i);
          // Scrolling back above the first tier resets the diagram.
          else if (i === 0 && e.boundingClientRect.top > 0) setActive(0);
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.slice(0, count).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);
  return { refs, active };
}

export default function HowItWorks() {
  const { refs, active } = useActiveTier(tiers.length);
  return (
    <>
      <PageMeta
        title="Cách hoạt động"
        description="Ba tầng phát hiện rủi ro, một bộ luật quyết mức. Hiểu cách FraudSignal đưa ra cảnh báo và duyệt chiến dịch."
      />
      <section className="container page-head how-head">
        <div>
          <h1>
            Ba tầng tín hiệu.
            <br />
            <span className="muted">Một quyết định rõ ràng.</span>
          </h1>
          <p>
            Không chỉ hỏi “tài khoản này có xấu không?”. FraudSignal xem giao
            dịch, ngữ cảnh và dấu hiệu trong tin nhắn, rồi nói rõ lý do.
          </p>
        </div>
        <figure className="how-photo">
          <img
            src="/photos/grandmother.webp"
            alt="Một bà cụ đội nón lá mỉm cười"
            width={900}
            height={600}
          />
          <figcaption>
            Mỗi cảnh báo phải giải thích được cho chính người nhận nó.
          </figcaption>
        </figure>
      </section>

      <section className="container pipeline" aria-label="Ba tầng tín hiệu">
        <div className="pipeline-diagram" aria-hidden="true">
          <div className="diagram-inputs">
            {tiers.map((t, i) => (
              <span
                key={t.node}
                className={
                  "diagram-node" +
                  (i === active ? " is-active" : i < active ? " is-done" : "")
                }
              >
                {i < active ? <Icon name="check" size={16} /> : <i />}
                {t.node}
              </span>
            ))}
          </div>
          <span className="diagram-flow" />
          <div className="diagram-decision">
            <Icon size={28} />
            <strong>Bộ luật cố định quyết mức</strong>
            <span>AI chỉ bổ sung bằng chứng, không tự hạ mức rủi ro.</span>
          </div>
          <span className="diagram-flow" />
          <div className="diagram-levels">
            <span>Không thấy dấu hiệu</span>
            <span>Cẩn thận</span>
            <span className="is-lit">Dừng lại</span>
          </div>
          <small className="diagram-caption">
            Kết quả của tình huống “Làm nhiệm vụ”
          </small>
        </div>
        <ol className="pipeline-tiers">
          {tiers.map((t, i) => (
            <li
              key={t.title}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={i === active ? "is-active" : undefined}
            >
              <span className="tier-tag">{t.tag}</span>
              <h2>{t.title}</h2>
              <p>{t.text}</p>
              <div className="tier-example">
                <small>Kết quả thật từ bộ luật</small>
                {t.example}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="container section review" aria-labelledby="review-title">
        <h2 id="review-title">
          Tín hiệu đông.
          <br />
          <span>Không có nghĩa là đúng.</span>
        </h2>
        <p className="review-lead">
          Lượt báo cáo chưa được duyệt không làm tăng mức cảnh báo. Chuyên viên
          kiểm bằng chứng trước khi xác nhận chiến dịch.
        </p>
        <ol className="review-flow">
          {review.map(([title, text], i) => (
            <li key={title} className={i === review.length - 1 ? "is-final" : undefined}>
              <span className="review-mark" aria-hidden="true">
                <Icon name={i === review.length - 1 ? "check" : "activity"} size={20} />
              </span>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <p className="quiet-note">
          Sơ đồ minh họa quy trình duyệt, không phải dữ liệu vận hành.
        </p>
      </section>

      <section className="container section boundaries" aria-labelledby="bound-title">
        <h2 id="bound-title">Biết rõ điều bạn đang xem.</h2>
        <div className="bound-panels">
          <article className="bound-panel bound-panel--real">
            <h3>
              <Icon name="check" /> Đã có trong code
            </h3>
            <ul>
              {inCode.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p>Demo xuất sẵn kết quả của bộ luật sang JSON.</p>
          </article>
          <article className="bound-panel bound-panel--sim">
            <h3>
              <Icon name="activity" /> Đang là thiết kế mô phỏng
            </h3>
            <ul>
              {simulated.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p>
              Website không đọc thông báo, không chạy AI và không gửi dữ liệu
              cộng đồng.
            </p>
          </article>
        </div>
        <Link className="button primary" to="/demo">
          Xem demo <Icon name="arrow" size={18} />
        </Link>
      </section>
    </>
  );
}
