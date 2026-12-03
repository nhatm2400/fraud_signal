"""Cấu hình đọc từ biến môi trường (hoặc file .env ở thư mục gốc dự án)."""
import os
import secrets
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
DATA = BASE / "data"
RESULTS_DIR = ROOT / "eval" / "results"

# Đọc .env đơn giản (KEY=VALUE mỗi dòng), không ghi đè biến đã có.
_env_file = ROOT / ".env"
if _env_file.exists():
    for _line in _env_file.read_text(encoding="utf-8-sig").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip())


def _env(name, default=None):
    v = os.getenv(name)
    return v if v not in (None, "") else default


DB_PATH = _env("DB_PATH", str(ROOT / "fraudsignal.db"))
# shortcut: không đặt SECRET_KEY thì sinh ngẫu nhiên mỗi lần chạy, phiên đăng nhập mất khi restart; production phải đặt.
SECRET_KEY_SET = bool(_env("SECRET_KEY"))
SECRET_KEY = _env("SECRET_KEY") or secrets.token_hex(32)
HASH_KEY = _env("HASH_KEY", "dev-only-hash-key")
HTTPS_ONLY = _env("HTTPS_ONLY", "0") == "1"

# "user1:pass1,user2:pass2". Mỗi tài khoản có không gian dữ liệu riêng.
DEMO_ACCOUNTS = dict(
    p.split(":", 1) for p in _env("DEMO_ACCOUNTS", "demo:demo").split(",") if ":" in p
)

# Web trên Amplify (và máy dev) gọi API từ tên miền khác, đăng nhập bằng mã ký số gửi qua header Authorization.
CORS_ORIGIN_REGEX = _env("CORS_ORIGIN_REGEX", r"https://[a-z0-9-]+\.[a-z0-9]+\.amplifyapp\.com|http://(localhost|127\.0\.0\.1):\d+")

LLM_PROVIDER = _env("LLM_PROVIDER", "offline")  # offline | gemini | bedrock
# Gemini qua key Google AI Studio. Đổi model thì kiểm thinkingLevel model đó nhận (Gemini 2.5 không nhận).
GEMINI_API_KEY = _env("GEMINI_API_KEY", "")
GEMINI_MODEL = _env("GEMINI_MODEL", "gemini-3.1-flash-lite")
GEMINI_THINKING = _env("GEMINI_THINKING", "minimal")
# Model dự phòng, cách nhau dấu phẩy, thử theo thứ tự khi model chính quá tải. Chỉ dùng model Gemini 3 (nhận thinkingLevel).
GEMINI_FALLBACK_MODELS = [m.strip() for m in _env("GEMINI_FALLBACK_MODELS", "").split(",") if m.strip()]
BEDROCK_MODEL_ID = _env("BEDROCK_MODEL_ID", "")
AWS_REGION = _env("AWS_REGION", "ap-southeast-1")
LLM_DAILY_PER_ACCOUNT = int(_env("LLM_DAILY_PER_ACCOUNT", "150"))
LLM_DAILY_GLOBAL = int(_env("LLM_DAILY_GLOBAL", "300"))
# Giá USD cho 1.000 token. Mặc định là giá trả phí của gemini-3.1-flash-lite (0,25 / 1,50 USD mỗi 1 triệu token,
# tra ngày 28/11/2026); đổi model thì điền lại.
PRICE_IN_PER_1K = float(_env("PRICE_IN_PER_1K", "0.00025"))
PRICE_OUT_PER_1K = float(_env("PRICE_OUT_PER_1K", "0.0015"))
USD_VND = float(_env("USD_VND", "26000"))  # chỉ để hiển thị ước tính

VIETQR_LOOKUP_URL = _env("VIETQR_LOOKUP_URL", "")
VIETQR_CLIENT_ID = _env("VIETQR_CLIENT_ID", "")
VIETQR_API_KEY = _env("VIETQR_API_KEY", "")

RESEED_AFTER_DAYS = 3     # dữ liệu tổng hợp cũ hơn thì tự nạp lại khi đăng nhập
CAMPAIGN_MIN = 3          # số lượt để một cụm thành "cần duyệt"
CAMPAIGN_WINDOW_DAYS = 14  # chỉ gom với lượt hỏi trong khoảng này
SCRIPT_SIMILARITY = 0.3    # Jaccard trên cặp từ để coi là cùng kịch bản viết sẵn


def model_id() -> str:
    return GEMINI_MODEL if LLM_PROVIDER == "gemini" else BEDROCK_MODEL_ID


def llm_enabled() -> bool:
    if LLM_PROVIDER == "gemini":
        return bool(GEMINI_API_KEY)
    return LLM_PROVIDER == "bedrock" and bool(BEDROCK_MODEL_ID)
