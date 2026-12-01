import { Link } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { Icon } from "../components/Icon";
export default function HowItWorks() {
  return (
    <>
      <PageMeta
        title="Cách hoạt động"
        description="Ba tầng phát hiện rủi ro, một bộ luật quyết mức. Hiểu cách FraudSignal đưa ra cảnh báo và duyệt chiến dịch."
      />
      <section className="container page-head">
        <p className="eyebrow">CÁCH HOẠT ĐỘNG / CÓ LÝ DO CHO MỖI CẢNH BÁO</p>
        <h1>
          Ba tầng tín hiệu.
          <br />
          <span className="muted">Một quyết định rõ ràng.</span>
        </h1>
        <p>
          Không chỉ hỏi “tài khoản này có xấu không?”. FraudSignal xem giao
          dịch, ngữ cảnh và dấu hiệu trong tin nhắn.
        </p>
      </section>
      <section className="container architecture" aria-label="Sơ đồ ba tầng">
        {[
          [
            "00",
            "Luật giao dịch",
            "Không dùng AI",
            "Xem lịch sử người nhận, số tiền so với thói quen, chuỗi chuyển tiền và chiến dịch đã duyệt. Chỉ hỏi thêm khi có lý do.",
          ],
          [
            "01",
            "Hỏi đúng một câu",
            "Bạn cung cấp ngữ cảnh",
            "“Ai yêu cầu bạn chuyển tiền?” Câu trả lời ánh xạ sang nhóm kịch bản bằng bảng cố định. Không hỏi ở mọi giao dịch.",
          ],
          [
            "02",
            "Đọc tin bạn chọn",
            "Phân tích tùy chọn",
            "Bạn có thể dán tin của người yêu cầu chuyển. Bộ phân tích trích dấu hiệu và kiểm câu trích thực sự có trong tin đã che số.",
          ],
        ].map(([n, t, sub, p]) => (
          <article className="architecture-tier" key={n}>
            <span className="arch-number">{n}</span>
            <div>
              <p className="eyebrow">{sub}</p>
              <h2>{t}</h2>
              <p>{p}</p>
            </div>
            <Icon name="arrow" size={27} />
          </article>
        ))}
        <div className="rule-decision">
          <Icon size={34} />
          <div>
            <p className="eyebrow">ĐIỂM QUYẾT ĐỊNH</p>
            <h2>Bộ luật cố định quyết mức.</h2>
            <p>
              AI và embedding không tự quyết cảnh báo. Kết quả phân tích chỉ bổ
              sung bằng chứng; không hạ mức rủi ro đã có từ luật giao dịch.
            </p>
          </div>
        </div>
      </section>
      <section className="container section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CON NGƯỜI TRONG VÒNG DUYỆT</p>
            <h2>
              Tín hiệu đông.
              <br />
              Không có nghĩa là đúng.
            </h2>
          </div>
          <p className="section-aside">
            Lượt báo cáo chưa được duyệt không làm tăng mức cảnh báo. Chuyên
            viên kiểm bằng chứng trước khi xác nhận chiến dịch.
          </p>
        </div>
        <div
          className="campaign-desk"
          aria-label="Bàn chiến dịch — giao diện minh họa tĩnh"
        >
          <div className="desk-header">
            <div>
              <span className="eyebrow">FRAUDSIGNAL / REVIEW DESK</span>
              <h3>Bàn chiến dịch</h3>
            </div>
            <span className="tiny-badge">MINH HỌA · KHÔNG TƯƠNG TÁC</span>
          </div>
          <div className="desk-body">
            <aside>
              <span className="desk-active">
                Chiến dịch <b>03</b>
              </span>
              <span>Chờ duyệt</span>
              <span>Đã xác nhận</span>
              <span>Nhật ký quyết định</span>
            </aside>
            <div className="desk-table">
              <div className="desk-table-head">
                <span>NHÓM KỊCH BẢN</span>
                <span>TRẠNG THÁI</span>
              </div>
              {[
                ["Làm nhiệm vụ, nạp tiền để rút", "Đã xác nhận", "approved"],
                ["Mạo danh cơ quan chức năng", "Đang xem xét", "pending"],
                ["Đặt cọc mua hàng", "Chưa đủ bằng chứng", "neutral"],
              ].map(([name, status, css], i) => (
                <div className="desk-row" key={name}>
                  <div>
                    <small>C-0{i + 1} / DỮ LIỆU MINH HỌA</small>
                    <strong>{name}</strong>
                  </div>
                  <span className={"desk-status " + css}>{status}</span>
                </div>
              ))}
              <div className="desk-evidence">
                <Icon name="check" size={20} />
                <p>
                  Chỉ chiến dịch đã được chuyên viên xác nhận mới tham gia nâng
                  mức cảnh báo.
                </p>
              </div>
            </div>
          </div>
        </div>
        <p className="quiet-note">
          Mock dựng bằng HTML/CSS. Các nhóm và trạng thái ở trên là minh họa,
          không phải dữ liệu vận hành.
        </p>
      </section>
      <section className="container section boundaries">
        <p className="eyebrow">THỰC TẾ VÀ MÔ PHỎNG</p>
        <h2>Biết rõ điều bạn đang xem.</h2>
        <div className="two-columns">
          <article>
            <h3>
              <Icon name="check" /> Đã có trong code
            </h3>
            <p>
              Luật giao dịch tầng 0, bảng câu trả lời tầng 1, phân tích tin nhắn
              offline, cơ chế gộp mức và vòng duyệt chiến dịch. Demo xuất kết
              quả luật sẵn sang JSON.
            </p>
          </article>
          <article>
            <h3>
              <Icon name="activity" /> Đang là thiết kế mô phỏng
            </h3>
            <p>
              Nhận thông báo tự động, embedding trên thiết bị, xin quyền và nhờ
              người thân. Website không đọc thông báo, không chạy AI và không
              gửi dữ liệu cộng đồng.
            </p>
          </article>
        </div>
        <Link className="button primary" to="/demo">
          Xem các tầng trong demo <Icon name="arrow" size={18} />
        </Link>
      </section>
    </>
  );
}
