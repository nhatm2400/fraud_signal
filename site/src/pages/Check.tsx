import { PageMeta } from "../components/PageMeta";
import { QuickCheck } from "../check/QuickCheck";
import { HistoryList } from "../check/HistoryList";

export default function Check() {
  return (
    <>
      <PageMeta
        title="Kiểm tra tin"
        description="Dán tin nhắn hoặc mã QR bạn nhận được. FraudSignal che số rồi kiểm tra, trả mức Đỏ, Vàng hoặc Trắng kèm việc nên làm."
      />
      <QuickCheck title="Bạn sắp chuyển tiền? Kiểm tra trước đã." />
      <HistoryList />
    </>
  );
}
