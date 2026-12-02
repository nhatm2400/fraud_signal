import { useEffect, useReducer, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Icon } from "../components/Icon";
import { PageMeta } from "../components/PageMeta";
import { Glass } from "../glass/Glass";
import {
  analysis,
  labels,
  descriptions,
  scenarioIds,
  answers,
  money,
} from "../demo/scenarios";
import {
  currentDecision,
  initial,
  reduce,
  type State,
  type Action,
} from "../demo/flow";
import type { Dispatch } from "react";
import type { ScenarioId } from "../data/types";
import { JourneyTracker } from "../demo/JourneyTracker";
import "./demo.css";
import { APP_URL } from "../content/app";
import { LIVE, assessLive, liveKey } from "../demo/live";
import { Link } from "react-router-dom";
import { useSession } from "../components/Login";

// A face for each situation; captions name the situation, not the person pictured.
const scenarioMedia: Record<ScenarioId, { src: string; who: string }> = {
  normal: { src: "/photos/check-hands.webp", who: "Chuyển cho người quen" },
  task: { src: "/photos/young-people.webp", who: "Việc nhẹ lương cao" },
  notification: {
    src: "/photos/hero-pause-720.webp",
    who: "Cảnh báo ngay trên thông báo",
  },
  deposit: { src: "/photos/tet-table.webp", who: "Mua hàng online" },
};

const levelNames = {
  white: "Không thấy dấu hiệu",
  yellow: "Cẩn thận",
  red: "Dừng lại",
};
const stepNames = {
  notif: "Thông báo",
  bank: "Đến ngân hàng",
  ask: "Ai yêu cầu?",
  stop: "Dừng lại",
  pay: "Thanh toán an toàn",
  otp: "Xác nhận OTP",
  success: "Thành công",
  consent: "Quyền của bạn",
  family: "Nhờ người thân",
  end: "Đã dừng giao dịch",
};
function Evidence({ state }: { state: State }) {
  const id = analysis.scenarios[state.scenario].messageId;
  if (!id || !state.evidence) return null;
  const offline = analysis.items[id];
  const live = state.live?.masked_text ? state.live : null;
  const msg = {
    masked_text: live?.masked_text ?? offline.masked_text,
    quotes: live ? (live.quotes ?? []) : offline.signals.map((s) => s.quote),
  };
  const quotes = [...msg.quotes].sort((a, b) => b.length - a.length);
  let parts: { text: string; mark: boolean }[] = [
    { text: msg.masked_text, mark: false },
  ];
  for (const quote of quotes)
    parts = parts.flatMap((part) =>
      part.mark
        ? [part]
        : part.text.split(quote).flatMap((text, i) =>
            i
              ? [
                  { text: quote, mark: true },
                  { text, mark: false },
                ]
              : [{ text, mark: false }],
          ),
    );
  return (
    <div className="message-evidence">
      <small>
        TIN MẪU ĐÃ CHE SỐ ·{" "}
        {live ? "PHÂN TÍCH TRỰC TIẾP" : "PHÂN TÍCH CHẠY SẴN"}
      </small>
      <p>
        {parts.map((p, i) => (p.mark ? <mark key={i}>{p.text}</mark> : p.text))}
      </p>
      {msg.quotes.length === 0 && (
        <p className="muted">
          Bộ luật không trích được dấu hiệu trong tin này. Không đồng nghĩa giao
          dịch chắc chắn an toàn.
        </p>
      )}
    </div>
  );
}
function PhoneScreen({
  state: s,
  dispatch: d,
}: {
  state: State;
  dispatch: Dispatch<Action>;
}) {
  const fixture = analysis.scenarios[s.scenario],
    tx = fixture.input,
    decision = currentDecision(s);
  const paste = fixture.messageId && !s.evidence && (
    <button
      className="phone-button secondary"
      onClick={() => d({ type: "paste" })}
    >
      Dán tin mẫu để xem dấu hiệu
    </button>
  );
  const recipient = (
    <div className="recipient">
      <span className="avatar">
        {tx.name.split(" ").slice(-1)[0].slice(0, 1)}
      </span>
      <strong>{tx.name}</strong>
      <span>
        {tx.bank} · {tx.account}
      </span>
    </div>
  );
  if (s.step === "notif")
    return (
      <div className="lock-screen">
        <span className="lock-time">09:41</span>
        <p>Thứ Bảy, 28 tháng 11</p>
        <div className="notification-card">
          <small>TIN NHẮN MẪU · MINH HỌA</small>
          <h3>Hương tuyển CTV</h3>
          <p>
            Em ơi còn nhiệm vụ VIP cuối nè, nạp 8.000.000 để rút toàn bộ. 10
            phút nữa hệ thống khóa…
          </p>
        </div>
        <div className="phone-alert red">
          <Icon />
          <h3>Đã có cảnh báo về chiến dịch này</h3>
          <p>
            Thiết kế mô phỏng: thông báo và chiến dịch đã duyệt là giả lập,
            không đọc thông báo trên máy bạn.
          </p>
        </div>
        <button className="phone-button" onClick={() => d({ type: "next" })}>
          Mở ví mô phỏng
        </button>
      </div>
    );
  if (s.step === "bank")
    return (
      <>
        <div className="phone-title">
          <span className="step-badge">4</span>
          <div>
            <small>CHUYỂN TIỀN</small>
            <h2>Đến ngân hàng</h2>
          </div>
        </div>
        {recipient}
        <dl className="transaction">
          <div>
            <dt>Số tiền</dt>
            <dd className="amount">{money(tx.amount)}</dd>
          </div>
          <div>
            <dt>Lời nhắn</dt>
            <dd>{tx.note}</dd>
          </div>
          <div>
            <dt>Phí giao dịch</dt>
            <dd>Miễn phí</dd>
          </div>
        </dl>
        <div className="phone-info">
          <Icon name="shield" size={18} />
          <span>
            Chưa có báo cáo không có nghĩa là an toàn. FraudSignal xem thêm ngữ
            cảnh giao dịch.
          </span>
        </div>
        <div className="phone-bottom">
          <button className="phone-button" onClick={() => d({ type: "next" })}>
            Tiếp tục <Icon name="arrow" size={18} />
          </button>
        </div>
      </>
    );
  if (s.step === "ask")
    return (
      <>
        <p className="phone-kicker">
          <Icon size={17} /> FRAUDSIGNAL · MỘT CÂU HỎI
        </p>
        <h2 className="phone-heading">
          Ai yêu cầu bạn
          <br />
          chuyển khoản này?
        </h2>
        <p className="phone-description">
          Giao dịch có điểm khác thói quen. Chọn câu gần với tình huống của bạn
          nhất.
        </p>
        <div className="answer-list">
          {answers.map(([id, label]) => (
            <button key={id} onClick={() => d({ type: "answer", value: id })}>
              {label}
              <Icon name="chevron" size={15} />
            </button>
          ))}
        </div>
        <p className="phone-fine">
          Ánh xạ câu trả lời bằng luật thật, chạy sẵn trên dữ liệu ví mô phỏng.
        </p>
      </>
    );
  if (s.step === "stop")
    return (
      <>
        <div className="stop-banner">
          <span className="stop-icon">
            <Icon size={22} />
          </span>
          <small>FRAUDSIGNAL</small>
          <h2>Dừng lại</h2>
          <p>
            {s.scenario === "notification"
              ? "Tài khoản nằm trong chiến dịch giả đã duyệt."
              : "Có dấu hiệu rủi ro trong giao dịch này."}
          </p>
        </div>
        <div className="reason-list">
          {decision.reasons.slice(0, 3).map(([tag, text], i) => (
            <div key={i}>
              <span className="reason-tag">
                {tag === "tx"
                  ? "Giao dịch"
                  : tag === "ans"
                    ? "Bạn trả lời"
                    : "Tin nhắn"}
              </span>
              <p>{text}</p>
            </div>
          ))}
        </div>
        <Evidence state={s} />
        {paste}
        <button className="phone-button" onClick={() => d({ type: "cancel" })}>
          Dừng chuyển tiền
        </button>
        <button
          className="phone-button secondary"
          onClick={() => d({ type: "family" })}
        >
          Nhờ người thân xem giúp
        </button>
        <button
          className="phone-button ghost"
          disabled={s.countdown > 0}
          onClick={() => d({ type: "proceed" })}
        >
          Vẫn chuyển{s.countdown > 0 ? ` · chờ ${s.countdown}s` : ""}
        </button>
      </>
    );
  if (s.step === "pay")
    return (
      <>
        <div className="phone-title">
          <span className="step-badge">3</span>
          <h2>Thanh toán an toàn</h2>
        </div>
        {recipient}
        <div className="payment-amount">
          {money(tx.amount)}
          <small>{tx.note}</small>
        </div>
        {s.caution && (
          <div className="phone-alert yellow">
            <strong>Cẩn thận</strong>
            <p>
              Người nhận mới và số tiền khác thói quen không đủ để kết luận lừa
              đảo. Hãy xác minh trước khi chuyển.
            </p>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={s.verified}
                onChange={(e) => d({ type: "verify", value: e.target.checked })}
              />
              Tôi đã xem trang bán hàng và chỉ cọc một phần
            </label>
          </div>
        )}
        {s.warned && (
          <div className="phone-alert yellow">
            <strong>Bạn đang tiếp tục sau cảnh báo</strong>
            <p>Hãy tự xác minh qua một kênh khác trước khi chuyển.</p>
          </div>
        )}
        <Evidence state={s} />
        {paste}
        <div className="phone-bottom">
          <button
            className="phone-button"
            disabled={s.caution && !s.verified}
            onClick={() => d({ type: "confirm" })}
          >
            Xác nhận thanh toán
          </button>
          <button
            className="phone-button ghost"
            onClick={() => d({ type: "cancel" })}
          >
            Hủy giao dịch
          </button>
        </div>
      </>
    );
  if (s.step === "otp")
    return (
      <>
        <div className="phone-title">
          <span className="step-badge">2</span>
          <h2>Xác nhận OTP</h2>
        </div>
        <div className="center-screen">
          <span className="large-icon">
            <Icon name="lock" size={34} />
          </span>
          <h3>Một bước cuối cùng</h3>
          <p>Đây là OTP mô phỏng. Không nhập mã OTP thật vào website này.</p>
          <div className="otp-code" aria-label="Mã mẫu 123456">
            1 2 3 4 5 6
          </div>
          <button className="phone-button" onClick={() => d({ type: "otp" })}>
            Dùng mã mẫu để xác nhận
          </button>
        </div>
      </>
    );
  if (s.step === "success" || s.step === "end")
    return (
      <div className="center-screen">
        <span className="success-icon">
          <Icon name={s.step === "success" ? "check" : "shield"} size={42} />
        </span>
        <small>
          {s.step === "success"
            ? "BƯỚC 1 · HOÀN TẤT"
            : "BẠN ĐÃ CHỦ ĐỘNG DỪNG LẠI"}
        </small>
        <h2>{s.step === "success" ? "Thành công" : "Đã dừng giao dịch"}</h2>
        <p>
          {s.step === "success"
            ? "Giao dịch mô phỏng đã hoàn tất. Không có tiền thật được chuyển."
            : "Không có khoản tiền nào rời khỏi ví. Bạn có thể xác minh người nhận qua kênh chính thức."}
        </p>
        <button
          className="phone-button"
          onClick={() => d({ type: "start", scenario: s.scenario })}
        >
          Thử lại kịch bản
        </button>
      </div>
    );
  if (s.step === "family")
    return (
      <>
        <p className="phone-kicker">THIẾT KẾ MÔ PHỎNG</p>
        <h2 className="phone-heading">
          Thêm một người.
          <br />
          Thêm một góc nhìn.
        </h2>
        <p className="phone-description">
          Mẫu nội dung để nhờ người thân kiểm tra. Demo không gửi tin hay truy
          cập danh bạ.
        </p>
        <div className="message-evidence">
          <p>
            Mình vừa được cảnh báo khi định chuyển {money(tx.amount)} cho tài
            khoản ****{tx.account.slice(-4)}. Gọi cho mình trước khi mình chuyển
            nhé.
          </p>
        </div>
        <button className="phone-button" onClick={() => d({ type: "back" })}>
          Quay lại cảnh báo
        </button>
      </>
    );
  return (
    <>
      <p className="phone-kicker">THIẾT KẾ MÔ PHỎNG · XIN QUYỀN</p>
      <h2 className="phone-heading">
        Bạn chọn mức
        <br />
        chia sẻ dữ liệu.
      </h2>
      <p className="phone-description">
        Các lựa chọn chỉ nằm trong bộ nhớ của demo, mất khi tải lại. Không có dữ
        liệu nào được gửi.
      </p>
      <div className="consent-option">
        <strong>Mức 0 · Không chia sẻ</strong>
        <p>Mặc định. Không gửi dữ liệu cộng đồng.</p>
      </div>
      <label className="consent-option checkbox">
        <input
          type="checkbox"
          checked={s.m1}
          onChange={() => d({ type: "toggle", level: 1 })}
        />
        <span>
          <strong>Mức 1 · Tín hiệu tối thiểu</strong>
          <small>
            Thiết kế mô phỏng: mã nhóm và mã băm có khóa. Không gửi văn bản hay
            vector.
          </small>
        </span>
      </label>
      <label className="consent-option checkbox">
        <input
          type="checkbox"
          checked={s.m2}
          onChange={() => d({ type: "toggle", level: 2 })}
        />
        <span>
          <strong>Mức 2 · Gửi mẫu để duyệt</strong>
          <small>Thiết kế mô phỏng: chỉ gửi đoạn đã che số mà bạn duyệt.</small>
        </span>
      </label>
      <button className="phone-button" onClick={() => d({ type: "confirm" })}>
        Hoàn tất lựa chọn
      </button>
    </>
  );
}
function LiveTiers({ state }: { state: State }) {
  const decision = currentDecision(state);
  const evaluated = state.live?.stage === "result";
  return (
    <section className="real-results">
      <h3>Kết quả trực tiếp từ máy chủ FraudSignal</h3>
      {state.live!.tiers.map((t, i) => (
        <div className="pipeline-row" key={t.n}>
          <span className="pipeline-number">{String(i).padStart(2, "0")}</span>
          <div>
            <h4>
              {t.n} <span className="tiny-badge">{t.s}</span>
            </h4>
            <p>{t.d}</p>
            <small className="muted">{t.w}</small>
          </div>
        </div>
      ))}
      {evaluated && (
        <div className={"decision-result " + decision.level}>
          <Icon name="shield" size={21} />
          <div>
            <small>BỘ LUẬT QUYẾT MỨC</small>
            <strong>{levelNames[decision.level]}</strong>
          </div>
          <span>✓</span>
        </div>
      )}
      <p className="data-caption">
        Vừa gọi API thật tại{" "}
        <code>{APP_URL.replace("https://", "") || location.host}</code> trên
        lịch sử ví mô phỏng. Tin nhắn được che số trước khi AI đọc.
      </p>
    </section>
  );
}
function Backstage({ state, failed }: { state: State; failed: boolean }) {
  const signedIn = !!useSession();
  const fixture = analysis.scenarios[state.scenario],
    decision = currentDecision(state);
  const evaluated = !["bank", "notif", "ask"].includes(state.step);
  const live = !!state.live;
  return (
    <aside className="backstage" aria-label="Bảng hậu trường">
      <div className="backstage-heading">
        <span className="eyebrow">BÊN TRONG FRAUDSIGNAL</span>
        <span className="offline-badge">
          <span className="live-dot" /> {live ? "TRỰC TIẾP" : "OFFLINE"}
        </span>
      </div>
      <h2>Không phải hộp đen.</h2>
      <p className="backstage-lead">
        Bạn thấy cảnh báo. Đây là những gì tạo nên nó.
      </p>
      {LIVE[state.scenario] && evaluated && !live && (
        <p className="data-caption" role="status">
          {!signedIn ? (
            <>
              Đang hiện kết quả chạy sẵn của cùng bộ luật.{" "}
              <Link className="inline-link" to="/dang-nhap">
                Đăng nhập
              </Link>{" "}
              để xem kết quả trực tiếp từ máy chủ.
            </>
          ) : failed ? (
            "Không gọi được máy chủ. Đang hiện kết quả chạy sẵn của cùng bộ luật."
          ) : (
            "Đang gọi máy chủ FraudSignal…"
          )}
        </p>
      )}
      {live ? (
        <LiveTiers state={state} />
      ) : (
        <section className="real-results">
          <h3>Kết quả thật của bộ luật (chạy sẵn, chế độ offline)</h3>
          <div className="pipeline-row">
            <span className="pipeline-number">00</span>
            <div>
              <h4>
                Luật giao dịch <span className="tiny-badge">LUẬT THẬT</span>
              </h4>
              <p>
                {fixture.tier0.severity === "none"
                  ? "Không vượt ngưỡng. Tiếp tục mà không hỏi."
                  : fixture.tier0.severity === "strong"
                    ? "Vượt ngưỡng mạnh."
                    : "Vượt ngưỡng cần xác minh."}
              </p>
              <ul>
                {fixture.tier0.signals.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pipeline-row">
            <span className="pipeline-number">01</span>
            <div>
              <h4>Một câu hỏi</h4>
              <p>
                {fixture.initialStage === "pass"
                  ? "Không cần hỏi ở giao dịch này."
                  : fixture.initialStage === "result"
                    ? "Bỏ qua: tài khoản thuộc chiến dịch giả đã duyệt."
                    : state.answer
                      ? answers.find(([id]) => id === state.answer)?.[1]
                      : "Chờ câu trả lời của bạn."}
              </p>
            </div>
          </div>
          <div className="pipeline-row">
            <span className="pipeline-number">02</span>
            <div>
              <h4>Dấu hiệu trong tin nhắn</h4>
              <p>
                {state.evidence
                  ? "Đã nạp kết quả phân tích tin mẫu. Câu trích được lấy từ JSON thật."
                  : "Chưa dán tin. Không dùng kết quả phân tích tin nhắn để quyết mức."}
              </p>
              {state.evidence && fixture.messageId && (
                <ul>
                  {analysis.items[fixture.messageId].signals.map((sig) => (
                    <li key={sig.type}>
                      {sig.label}: “{sig.quote}”
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div
            className={
              "decision-result " + (evaluated ? decision.level : "waiting")
            }
          >
            <Icon name="shield" size={21} />
            <div>
              <small>BỘ LUẬT QUYẾT MỨC</small>
              <strong>
                {evaluated ? levelNames[decision.level] : "Chờ bước đánh giá"}
              </strong>
            </div>
            <span>{evaluated ? "✓" : "…"}</span>
          </div>
          <p className="data-caption">
            Luật chạy thật trên lịch sử ví mô phỏng{" "}
            <code>SCENARIOS.{fixture.historySource}</code>, mốc 28/11/2026.
            Không phải đánh giá một giao dịch đang diễn ra.
          </p>
        </section>
      )}
      <section className="simulated-results">
        <h3>
          <span className="simulation-dot" /> Thiết kế mô phỏng
        </h3>
        <p>
          Điện thoại, xin quyền, thông báo và luồng nhờ người thân chỉ là minh
          họa. Không đọc clipboard, thông báo hay danh bạ.
        </p>
        {fixture.mockCampaign && (
          <p>
            <strong>Chiến dịch giả đã duyệt:</strong> đầu vào minh họa được
            truyền cho luật thật, không phải chiến dịch cộng đồng thực tế.
          </p>
        )}
        <p>
          {LIVE[state.scenario]
            ? "Ví, số dư và giao dịch là giả. Đánh giá thì chạy thật trên máy chủ: luật, AI đọc tin và Bàn chiến dịch. Không có tiền thật được chuyển."
            : "Kịch bản này cần một chiến dịch đã được chuyên viên duyệt nên dùng kết quả chạy sẵn. Không gọi API, không gửi giao dịch."}
        </p>
      </section>
    </aside>
  );
}
export default function Demo() {
  const [state, dispatch] = useReducer(reduce, initial("normal"));
  const [failedKey, setFailedKey] = useState("");
  const key = liveKey(state);
  const evaluated = state.step === "stop" || state.step === "pay";
  const session = useSession();
  useEffect(() => {
    if (!session || !LIVE[state.scenario] || !evaluated || state.live) return;
    let gone = false;
    assessLive(state).then(
      (result) => !gone && dispatch({ type: "live", key, result }),
      () => !gone && setFailedKey(key),
    );
    return () => {
      gone = true;
    };
    // state.live đổi khi kết quả về; chỉ gọi lại khi đổi lượt (key) hoặc vừa tới bước đánh giá.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, evaluated, session]);
  const screenRef = useRef<HTMLDivElement>(null);
  const previous = useRef(state.step);
  useEffect(() => {
    if (state.step !== "stop") return;
    const timer = window.setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => window.clearInterval(timer);
  }, [state.step, state.scenario]);
  useEffect(() => {
    if (previous.current !== state.step) {
      screenRef.current?.focus();
      screenRef.current?.scrollTo(0, 0);
    }
    previous.current = state.step;
  }, [state.step]);
  function keyTab(e: KeyboardEvent<HTMLButtonElement>, id: ScenarioId) {
    const i = scenarioIds.indexOf(id);
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % 4
        : e.key === "ArrowLeft"
          ? (i + 3) % 4
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? 3
              : -1;
    if (next >= 0) {
      e.preventDefault();
      dispatch({ type: "start", scenario: scenarioIds[next] });
      document.getElementById("tab-" + scenarioIds[next])?.focus();
    }
  }
  return (
    <>
      <PageMeta
        title="Demo"
        description="Thử 4 kịch bản chuyển tiền mô phỏng. Mỗi lượt được đánh giá thật trên máy chủ FraudSignal: luật, AI đọc tin, bảng Hậu trường."
      />
      <section className="container page-head demo-head" data-enter>
        <div className="page-title-row">
          <h1>Demo chuyển tiền an toàn</h1>
          <span className="demo-safe">
            <Icon name="lock" size={16} /> Không có giao dịch thật
          </span>
        </div>
        <p>
          Chọn một tình huống rồi thao tác trong ví. Bạn luôn là người quyết
          định bước tiếp theo.
        </p>
      </section>
      <section className="container demo-workspace">
        <Glass className="scenario-tabs">
          <div role="tablist" aria-label="Kịch bản demo">
            {scenarioIds.map((id) => (
              <button
                role="tab"
                id={"tab-" + id}
                aria-label={labels[id]}
                aria-describedby={"tab-who-" + id}
                aria-selected={state.scenario === id}
                aria-controls="demo-panel"
                tabIndex={state.scenario === id ? 0 : -1}
                key={id}
                onKeyDown={(e) => keyTab(e, id)}
                onClick={() => dispatch({ type: "start", scenario: id })}
              >
                <img
                  className="tab-photo"
                  src={scenarioMedia[id].src}
                  alt=""
                  width={44}
                  height={44}
                  loading="lazy"
                  decoding="async"
                />
                <span className="tab-copy">
                  <strong>{labels[id]}</strong>
                  <small id={"tab-who-" + id}>{scenarioMedia[id].who}</small>
                </span>
              </button>
            ))}
          </div>
        </Glass>
        <div
          role="tabpanel"
          id="demo-panel"
          aria-labelledby={"tab-" + state.scenario}
        >
          <div className="scenario-summary">
            <p>{descriptions[state.scenario]}</p>
            <button
              className="reset-button"
              onClick={() =>
                dispatch({ type: "start", scenario: state.scenario })
              }
            >
              <span aria-hidden="true">↻</span> Bắt đầu lại
            </button>
          </div>
          <div className="demo-columns">
            <div className="phone-stage">
              <p className="phone-label">Ví mô phỏng, bấm trực tiếp</p>
              <div className="phone-frame">
                <div className="phone-status" aria-hidden="true">
                  <b>9:41</b>
                  <span className="camera-island" />
                  <span>▮▮▮ ▰</span>
                </div>
                <div className="phone-app-bar">
                  <span className="mini-brand">
                    <Icon size={16} /> FraudSignal
                  </span>
                  <span>Ví mô phỏng</span>
                </div>
                <div
                  className="phone-screen"
                  ref={screenRef}
                  tabIndex={-1}
                  aria-label={"Màn " + stepNames[state.step]}
                >
                  <div
                    className="phone-screen-content"
                    key={state.scenario + "-" + state.step}
                  >
                    <PhoneScreen state={state} dispatch={dispatch} />
                  </div>
                </div>
                <div className="phone-home" aria-hidden="true">
                  <span />
                </div>
              </div>
            </div>
            <div className="demo-companion">
              <section
                className="user-guide"
                aria-label="Hướng dẫn trải nghiệm"
              >
                <p className="guide-step">
                  {labels[state.scenario]} · {stepNames[state.step]}
                </p>
                <h2>
                  {state.step === "stop"
                    ? "Bạn có thể dừng để xác minh."
                    : state.step === "ask"
                      ? "Một câu trả lời giúp hiểu tình huống."
                      : state.step === "pay"
                        ? "Kiểm tra người nhận trước khi xác nhận."
                        : state.step === "success"
                          ? "Bạn đã hoàn tất giao dịch mẫu."
                          : state.step === "end"
                            ? "Bạn đã dừng trước khi chuyển."
                            : "Thao tác như một lần chuyển tiền."}
                </h2>
                <p>
                  {state.step === "stop"
                    ? "Đọc lý do trong ví. Bạn có thể dừng chuyển, nhờ người thân hoặc xem thêm dấu hiệu trong tin mẫu."
                    : state.step === "ask"
                      ? "Chọn câu gần với tình huống của bạn. Bộ luật dùng ngữ cảnh này cùng lịch sử giao dịch để quyết mức."
                      : "Bấm các nút trong điện thoại để tiếp tục. Không cần tài khoản, tin nhắn hay mã OTP thật."}
                </p>
                <JourneyTracker scenario={state.scenario} step={state.step} />
                <div className="guide-assurance">
                  <Icon name="lock" size={20} />
                  <span>
                    {LIVE[state.scenario]
                      ? "Ví và tiền là giả. Đánh giá chạy thật trên máy chủ, tin nhắn được che số trước khi AI đọc."
                      : "Dữ liệu mẫu ở trong trình duyệt. Không gọi API phân tích."}
                  </span>
                </div>
              </section>
              <details className="technical-details" open>
                <summary>
                  Xem cách bộ luật đánh giá <Icon name="chevron" size={18} />
                </summary>
                <Backstage state={state} failed={failedKey === key} />
              </details>
            </div>
          </div>
        </div>
      </section>
      <section className="container demo-disclaimer">
        <Icon name="shield" size={23} />
        <div>
          <h2>Minh bạch ngay từ bản demo.</h2>
          <p>
            Mức cảnh báo được sinh từ code thật trên dữ liệu giả lập. Đây không
            phải dịch vụ kiểm tra tin nhắn trực tiếp, không thay thế tư vấn từ
            ngân hàng hay cơ quan chức năng.
          </p>
          <small>
            Tin đặt cọc là mẫu biên soạn riêng cho demo; tin nhiệm vụ đổi tài
            khoản để khớp lịch sử ví. Nội dung có thể tiếp tục chỉnh trên bản
            local.
          </small>
        </div>
      </section>
    </>
  );
}
