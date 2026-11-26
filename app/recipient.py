"""Kiểm người nhận trong mã VietQR: tài khoản đứng tên cá nhân hay tổ chức, có khớp người đang xưng danh không.

Chỉ trả về khớp / không khớp / loại chủ tài khoản. Không trả, không lưu tên chủ tài khoản.
"""
import json
import re

import httpx

from . import config
from .textutil import fold

AUTHORITY = {"police", "government", "bank", "utility", "company"}
ORG_WORDS = re.compile(
    r"\b(cong ty|cty|tnhh|co phan|ubnd|cong an|ngan hang|benh vien|truong|hop tac xa|ho kinh doanh|hkd|"
    r"chi nhanh|tong cong ty|bao hiem|doanh nghiep|tap doan|dntn)\b"
)
_SAMPLE = json.loads((config.DATA / "demo_accounts.json").read_text(encoding="utf-8"))


def lookup_name(bin_: str, account: str):
    """Trả (tên, nguồn). Tài khoản mẫu không bao giờ gọi API thật."""
    key = f"{bin_}:{account}"
    if key in _SAMPLE:
        return _SAMPLE[key], "sample"
    if not (config.VIETQR_LOOKUP_URL and config.VIETQR_API_KEY):
        return None, "none"
    try:
        r = httpx.post(
            config.VIETQR_LOOKUP_URL,
            json={"bin": bin_, "accountNumber": account},
            headers={"x-client-id": config.VIETQR_CLIENT_ID, "x-api-key": config.VIETQR_API_KEY},
            timeout=5,
        )
        name = (r.json().get("data") or {}).get("accountName")
        return (name, "vietqr") if name else (None, "none")
    except (httpx.HTTPError, ValueError):
        return None, "error"


def holder_type(name):
    if not name:
        return "unknown"
    return "organization" if ORG_WORDS.search(fold(name)) else "individual"


def _same_person(claimed: str, holder: str) -> bool:
    """Tên gọi (từ cuối) phải trùng và mọi từ của tên tự xưng phải có trong tên chủ tài khoản."""
    a, b = fold(claimed).split(), set(fold(holder).split())
    return bool(a) and a[-1] in b and set(a) <= b


def check(qr: dict, claimed: dict) -> dict:
    name, source = lookup_name(qr["bin"], qr["account"])
    htype = holder_type(name)
    ctype, cname = claimed.get("type", "unknown"), claimed.get("name")
    out = {
        "bank": qr["bank"],
        "account_masked": "****" + qr["account"][-4:],
        "holder_type": htype,
        "source": source,
        "status": "unknown",
        "authority": ctype in AUTHORITY,
        "note": "Không tra được chủ tài khoản." if htype == "unknown" else "",
    }
    if htype == "unknown":
        return out
    if ctype in AUTHORITY:
        if htype == "individual":
            out["status"] = "mismatch"
            out["note"] = "Người gửi xưng là cơ quan, tổ chức nhưng tài khoản nhận đứng tên một cá nhân."
        else:
            out["status"] = "org"
            out["note"] = "Tài khoản đứng tên một tổ chức. Vẫn nên tự xác minh đúng tổ chức đó."
    elif cname:
        out["status"] = "match" if _same_person(cname, name) else "mismatch"
        out["note"] = ("Tên chủ tài khoản khớp với người đang xưng danh." if out["status"] == "match"
                       else "Tên chủ tài khoản khác người đang xưng danh.")
    else:
        out["note"] = f"Tài khoản đứng tên {'một tổ chức' if htype == 'organization' else 'một cá nhân'}."
    return out
