"""Danh mục dùng chung: loại tín hiệu, loại danh tính tự xưng, thư viện kịch bản."""
import json

from . import config

SIGNALS = {
    "urgency": "Hối thúc, đặt hạn chót",
    "authority_claim": "Xưng cơ quan, tổ chức",
    "threat": "Đe dọa bắt, phạt, khóa tài khoản",
    "secrecy": "Bắt giữ bí mật, không cho nói với ai",
    "transfer_request": "Yêu cầu chuyển tiền, nộp phí",
    "safe_account": "Nhắc tới tài khoản 'an toàn', 'tạm giữ'",
    "credential_request": "Xin mã OTP, mật khẩu",
    "install_or_link": "Bảo cài ứng dụng hoặc bấm link",
    "remote_access": "Bảo cấp quyền, cài app lạ để điều khiển máy",
    "too_good": "Hứa lợi ích bất thường",
    "advance_fee": "Đòi phí trước khi nhận",
    "channel_switch": "Kéo sang kênh nhắn riêng",
    "new_number_relative": "Người quen đổi số, mượn tiền gấp",
    "checker_manipulation": "Câu chữ nhắm vào công cụ kiểm tra",
}

CLAIM_TYPES = ["police", "government", "bank", "utility", "company", "shop", "relative", "individual", "unknown"]

SCENARIOS = json.loads((config.DATA / "scenarios.json").read_text(encoding="utf-8"))
BY_ID = {s["id"]: s for s in SCENARIOS}

LEVELS = {
    "red": "Dừng lại",
    "yellow": "Cẩn thận",
    "white": "Chưa thấy dấu hiệu",
}
