import raw from "../data/analysis.json";
import type { Analysis, AnswerId, ScenarioId } from "../data/types";
export const analysis = raw as unknown as Analysis;
export const scenarioIds: ScenarioId[] = [
  "normal",
  "task",
  "notification",
  "deposit",
];
export const labels: Record<ScenarioId, string> = {
  normal: "Bình thường",
  task: "Làm nhiệm vụ",
  notification: "Lần sau, tự động",
  deposit: "Đặt cọc thật",
};
export const descriptions: Record<ScenarioId, string> = {
  normal: "Một giao dịch quen thuộc. Không có câu hỏi thừa.",
  task: "Tiền nạp tăng dần. Nhận ra rủi ro trước lần chuyển tiếp theo.",
  notification:
    "Chiến dịch đã duyệt giúp cảnh báo sớm — đầu vào chiến dịch là minh họa.",
  deposit:
    "Không phải mọi khoản đặt cọc đều là lừa đảo. Xác minh rồi quyết định.",
};
export const answers: [AnswerId, string][] = [
  ["buy", "Tôi tự mua hàng online"],
  ["deposit", "Người bán yêu cầu đặt cọc"],
  ["task", "Bên tuyển dụng, giao nhiệm vụ"],
  ["gov", "Người xưng công an, ngân hàng"],
  ["family", "Người thân nhắn từ số mới"],
  ["self", "Không ai yêu cầu, tôi tự chuyển"],
  ["skip", "Bỏ qua câu hỏi"],
];
export const money = (n: number) =>
  new Intl.NumberFormat("vi-VN").format(n) + "đ";
