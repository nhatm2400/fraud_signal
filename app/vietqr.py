"""Giải mã và tạo payload VietQR (chuẩn EMVCo QR của NAPAS). Chạy offline, không gọi mạng."""

NAPAS_GUID = "A000000727"

BANKS = {
    "970436": "Vietcombank", "970418": "BIDV", "970415": "VietinBank", "970405": "Agribank",
    "970407": "Techcombank", "970422": "MB Bank", "970416": "ACB", "970432": "VPBank",
    "970423": "TPBank", "970403": "Sacombank", "970441": "VIB", "970448": "OCB",
    "970443": "SHB", "970431": "Eximbank", "970426": "MSB", "970437": "HDBank",
}


def crc16(data: str) -> str:
    crc = 0xFFFF
    for b in data.encode("utf-8"):
        crc ^= b << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) if crc & 0x8000 else crc << 1
            crc &= 0xFFFF
    return f"{crc:04X}"


def _tlv(s: str) -> dict:
    out, i = {}, 0
    while i < len(s):
        tag, size = s[i:i + 2], s[i + 2:i + 4]
        if len(tag) < 2 or not size.isdigit() or i + 4 + int(size) > len(s):
            raise ValueError("Mã QR không đúng định dạng EMVCo")
        out[tag] = s[i + 4:i + 4 + int(size)]
        i += 4 + int(size)
    return out


def parse(payload: str) -> dict:
    """Trả về ngân hàng, số tài khoản, số tiền, nội dung. Ném ValueError nếu không phải VietQR."""
    payload = payload.strip()
    top = _tlv(payload)
    if "38" not in top:
        raise ValueError("Không phải mã VietQR chuyển khoản (thiếu trường 38)")
    mai = _tlv(top["38"])
    if mai.get("00") != NAPAS_GUID or "01" not in mai:
        raise ValueError("Không phải mã VietQR của NAPAS")
    acct = _tlv(mai["01"])
    bin_, account = acct.get("00", ""), acct.get("01", "")
    if not bin_ or not account:
        raise ValueError("Mã QR thiếu mã ngân hàng hoặc số tài khoản")
    crc_ok = "63" in top and payload.endswith(top["63"]) and crc16(payload[:-4]) == top["63"].upper()
    extra = _tlv(top["62"]) if "62" in top else {}
    return {
        "bin": bin_,
        "bank": BANKS.get(bin_, f"Ngân hàng mã {bin_}"),
        "account": account,
        "amount": int(top["54"]) if top.get("54", "").isdigit() else None,
        "purpose": extra.get("08"),
        "crc_ok": crc_ok,
    }


def _f(tag: str, val: str) -> str:
    return f"{tag}{len(val):02d}{val}"


def build(bin_: str, account: str, amount: int = None, purpose: str = None) -> str:
    mai = _f("00", NAPAS_GUID) + _f("01", _f("00", bin_) + _f("01", account)) + _f("02", "QRIBFTTA")
    p = _f("00", "01") + _f("01", "12" if amount else "11") + _f("38", mai) + _f("53", "704")
    if amount:
        p += _f("54", str(amount))
    p += _f("58", "VN")
    if purpose:
        p += _f("62", _f("08", purpose))
    p += "6304"
    return p + crc16(p)
