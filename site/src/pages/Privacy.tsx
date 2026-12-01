import { PageMeta } from "../components/PageMeta";
import { Icon } from "../components/Icon";
import { sources } from "../content/sources";
export default function Privacy() {
  return (
    <>
      <PageMeta
        title="Quyền riêng tư"
        description="Bạn chọn mức chia sẻ. Phân biệt dữ liệu trên website demo và thiết kế quyền riêng tư của FraudSignal."
      />
      <section className="container page-head">
        <p className="eyebrow">QUYỀN RIÊNG TƯ / QUYỀN CHỌN THUỘC VỀ BẠN</p>
        <h1>
          Bảo vệ tiền.
          <br />
          <span className="accent">Không đánh đổi riêng tư.</span>
        </h1>
        <p>
          Phân biệt rõ những gì website này đang làm và những gì sản phẩm đang
          được thiết kế để làm.
        </p>
      </section>
      <section className="container privacy-now">
        <Icon name="lock" size={30} />
        <div>
          <p className="eyebrow">TRÊN WEBSITE BẠN ĐANG XEM</p>
          <h2>Không cần tin nhắn thật của bạn.</h2>
          <p>
            Demo dùng dữ liệu mẫu và kết quả luật chạy sẵn. Không có ô nhập tin
            tự do, không gọi API phân tích, không truy cập clipboard hay danh
            bạ. Lựa chọn trong demo chỉ nằm trong bộ nhớ, mất khi tải lại.
          </p>
          <p className="muted">
            Website tải font Inter từ Google Fonts; trình duyệt có thể gửi thông
            tin kết nối thông thường đến nhà cung cấp font. Khi triển khai, nhà
            cung cấp hosting cũng có thể xử lý log truy cập. Không cài công cụ
            analytics trong bản này.
          </p>
        </div>
      </section>
      <section className="container section">
        <p className="eyebrow">
          THIẾT KẾ SẢN PHẨM / CHƯA HOẠT ĐỘNG TRÊN WEBSITE
        </p>
        <h2>
          Ba mức đồng ý.
          <br />
          Không có lựa chọn ngầm.
        </h2>
        <div className="consent-levels">
          {[
            [
              "0",
              "Không chia sẻ",
              "MẶC ĐỊNH",
              "Không đóng góp dữ liệu cộng đồng. Đây là mức của luồng bảo vệ trên thiết bị được đề xuất, không có nghĩa backend hiện tại đã chạy trên điện thoại.",
            ],
            [
              "1",
              "Tín hiệu tối thiểu",
              "TỰ NGUYỆN",
              "Thiết kế đề xuất: mã nhóm và mã băm có khóa của đầu mối nhận tiền. Không gửi văn bản hay vector embedding. Mã băm là dữ liệu đã giả danh hóa, không phải ẩn danh tuyệt đối.",
            ],
            [
              "2",
              "Gửi mẫu để duyệt",
              "ĐỒNG Ý RIÊNG",
              "Thiết kế đề xuất: chỉ gửi đoạn tin đã che số sau khi bạn xem và đồng ý. Che số chưa che được mọi dữ liệu cá nhân; tên người có thể vẫn còn trong nội dung.",
            ],
          ].map(([n, t, b, p]) => (
            <article key={n}>
              <span className="consent-level-number">{n}</span>
              <span className="tiny-badge">{b}</span>
              <h3>{t}</h3>
              <p>{p}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="container section privacy-details">
        <div>
          <p className="eyebrow">RANH GIỚI DỮ LIỆU</p>
          <h2>Không bao giờ rời máy</h2>
          <p className="muted">
            Trong thiết kế luồng trên thiết bị, không phải cam kết rằng backend
            hiện tại đã xử lý cục bộ.
          </p>
          <ul className="check-list">
            <li>
              <Icon name="check" /> Vector embedding của tin nhắn
            </li>
            <li>
              <Icon name="check" /> Mã OTP, mật khẩu và dữ liệu đăng nhập ví
            </li>
            <li>
              <Icon name="check" /> Toàn bộ hộp thư, danh bạ hoặc lịch sử thông
              báo
            </li>
          </ul>
          <h3>Những gì rời khỏi máy bạn</h3>
          <p>
            Website: yêu cầu tải trang và font. Sản phẩm đề xuất: tín hiệu Mức 1
            khi bật, đoạn tin đã duyệt ở Mức 2 khi đồng ý. Luồng phân tích
            backend hiện tại nhận văn bản để che số trên máy chủ; không được mô
            tả nó như che số sẵn trên điện thoại.
          </p>
        </div>
        <div className="privacy-explain">
          <article>
            <Icon name="activity" />
            <h3>Vì sao không gửi vector?</h3>
            <p>
              Embedding không phải cách “ẩn danh” nội dung. Nghiên cứu Vec2Text
              cho thấy có thể khôi phục văn bản từ embedding trong những điều
              kiện nhất định. Vì thế thiết kế không dùng vector như một dạng dữ
              liệu an toàn để chia sẻ.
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
              dụng khác. Không hứa tự động quét toàn bộ tin. Dán/chia sẻ chủ
              động là phương án cần người dùng tham gia; website này không kích
              hoạt quyền đọc thông báo.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
