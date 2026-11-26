"""Che số điện thoại, số tài khoản, email trước khi gửi cho LLM hay lưu xuống DB.

Chỉ lưu mã băm có khóa (HMAC) và 4 số cuối để chuyên viên đối chiếu.
shortcut: chưa che tên người trong câu chữ; cần NER tiếng Việt nếu muốn che cả tên.
"""
import hashlib
import hmac
import re

from . import config

PHONE = re.compile(r"(?<!\d)(?:\+84[ ]?|0)[35789](?:[ .-]?\d){8}(?!\d)")
# 8-19 chữ số liền, không phải số tiền (không kèm dấu phân cách hay đơn vị tiền phía sau).
ACCOUNT = re.compile(r"(?<![\d.,])\d{8,19}(?!\d|[.,]\d)(?!\s?(?:đ|vnd|vnđ|đồng|k)\b)", re.IGNORECASE)
# Số tài khoản viết tách nhóm ("1029 3847 56") ngay sau chữ "STK" hoặc "số tài khoản".
ACCOUNT_CTX = re.compile(r"((?:stk|số tài khoản|so tai khoan|tài khoản|tai khoan)\s*:?\s*)(\d(?:[ -]?\d){7,18})(?!\d|[.,]\d)(?!\s?(?:đ|vnd|vnđ|đồng|k)\b)",
                         re.IGNORECASE)
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
DOMAIN = re.compile(r"(?:https?://)?((?:[a-z0-9-]+\.)+(?:com|net|org|vn|xyz|top|info|online|site|cc|app|io|me|shop|link|click))(?:/\S*)?", re.IGNORECASE)


def entity_hash(kind: str, value: str) -> str:
    return hmac.new(config.HASH_KEY.encode(), f"{kind}:{value}".encode(), hashlib.sha256).hexdigest()[:16]


def _digits(s: str) -> str:
    d = re.sub(r"\D", "", s)
    return "0" + d[2:] if s.strip().startswith("+84") else d


def entity(kind: str, value: str) -> dict:
    # SĐT và STK băm chung một loại: STK 10 số đầu 03/09 bị nhận là SĐT vẫn nối được với STK trong mã QR.
    hkind = "num" if kind in ("phone", "account") else kind
    if kind == "domain":
        display = value.lower()
    elif kind == "email":
        display = "***@" + value.split("@", 1)[1]
    else:
        display = "****" + value[-4:]
    return {"kind": kind, "hash": entity_hash(hkind, value), "display": display}


def mask(text: str):
    """Trả về (văn bản đã che, danh sách thực thể). Cùng một giá trị thì cùng một nhãn."""
    entities, labels = [], {}

    def label(kind, prefix, value):
        if (kind, value) not in labels:
            labels[(kind, value)] = f"[{prefix}_{sum(1 for k in labels if k[0] == kind) + 1}]"
            entities.append(entity(kind, value))
        return labels[(kind, value)]

    out = EMAIL.sub(lambda m: label("email", "EMAIL", m.group(0).lower()), text)
    out = ACCOUNT_CTX.sub(lambda m: m.group(1) + label("account", "STK", _digits(m.group(2))), out)
    out = PHONE.sub(lambda m: label("phone", "SĐT", _digits(m.group(0))), out)
    out = ACCOUNT.sub(lambda m: label("account", "STK", _digits(m.group(0))), out)
    for m in DOMAIN.finditer(out):
        e = entity("domain", m.group(1).lower())
        if e not in entities:
            entities.append(e)
    return out, entities
