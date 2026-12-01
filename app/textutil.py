import re
import unicodedata


def _fold_char(c: str) -> str:
    if c in "đĐ":
        return "d"
    return unicodedata.normalize("NFD", c)[0].lower()[0]


def fold(s: str) -> str:
    """Bỏ dấu, viết thường, giữ đúng độ dài để vị trí khớp regex trùng với văn bản gốc."""
    return "".join(_fold_char(c) for c in s)


def squash(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


_BOUNDARY = re.compile(r"[.!?;](?=\s|$)|\n")


def clause_at(text: str, start: int, end: int, limit: int = 220) -> str:
    """Cắt nguyên văn câu chứa đoạn [start, end) để làm câu trích. Dấu chấm trong số tiền không tính là hết câu."""
    ends = [m.end() for m in _BOUNDARY.finditer(text)]
    left = max([e for e in ends if e <= start], default=0)
    right = min([e for e in ends if e >= end], default=len(text))
    left = max(left, start - limit // 2)
    right = min(right, end + limit // 2)
    return text[left:right].strip(" ,;:\n")


def shingles(s: str) -> set:
    words = re.findall(r"[a-z0-9_]+", fold(s))
    return {f"{a} {b}" for a, b in zip(words, words[1:])}


def jaccard(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a and b else 0.0


# Viết tắt, teencode hay gặp trong tin lừa đảo, trên chữ đã bỏ dấu. Chỉ dùng để dò luật; câu trích vẫn lấy từ văn bản gốc.
_TEEN = {
    "ck": "chuyen khoan", "ckhoan": "chuyen khoan", "stk": "so tai khoan", "tk": "tai khoan", "sdt": "so dien thoai",
    "nv": "nhiem vu", "ctv": "cong tac vien", "cty": "cong ty", "mk": "mat khau", "hh": "hoa hong",
    "ko": "khong", "kh": "khong", "hok": "khong", "khum": "khong", "hem": "khong",
    "dc": "duoc", "j": "gi", "lm": "lam", "ms": "moi", "ng": "nguoi", "ngta": "nguoi ta", "bn": "bao nhieu",
    "vs": "voi", "trc": "truoc", "bh": "bay gio", "bjo": "bay gio", "hnay": "hom nay", "dt": "dien thoai",
    "zo": "vao", "dzo": "vao", "wa": "qua", "nhiu": "nhieu", "bik": "biet", "bit": "biet",
    "ib": "nhan rieng", "ad": "admin", "cskh": "cham soc khach hang",
}
_NUM_UNIT = {"k": "nghin", "tr": "trieu", "cu": "trieu", "p": "phut", "ph": "phut", "h": "gio"}
_NUM_RE = re.compile(r"(\d[\d.,]*)(k|tr|cu|ph|p|h)")


def teen_normalize(folded: str):
    """Trả (chuỗi đã chuẩn hóa, vị trí gốc của từng ký tự) để luật chạy trên chữ đầy đủ mà câu trích vẫn đúng chỗ."""
    out, pos = [], []
    for m in re.finditer(r"\w+|\W+", folded):
        tok, start = m.group(), m.start()
        rep = _TEEN.get(tok)
        if rep is None and (n := _NUM_RE.fullmatch(tok)):
            rep = f"{n.group(1)} {_NUM_UNIT[n.group(2)]}"
        if rep is None:
            out.append(tok)
            pos.extend(range(start, start + len(tok)))
        else:
            out.append(rep)
            pos.extend(start + min(i, len(tok) - 1) for i in range(len(rep)))
    return "".join(out), pos
