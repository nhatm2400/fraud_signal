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


# Chữ Kirin, Hy Lạp trông giống chữ Latin: kẻ gian dùng để né bộ lọc từ khóa.
_HOMOGLYPH = str.maketrans("аеорсхуіјѕԁАВЕКМНОРСТХУІЈЅαοτνκιΑΒΕΖΗΙΚΜΝΟΡΤΥΧ",
                           "aeopcxyijsdABEKMHOPCTXYIJSaotvkiABEZHIKMNOPTYX")
_LETTER = r"[^\W\d_]"
# "c.h.u.y.ể.n", "a-n", "O T P": chữ rời nối bằng một kiểu dấu. Cách bằng khoảng trắng thì cần từ 3 chữ.
_SPACED = re.compile(rf"(?<!\w){_LETTER}(?:([.\-*·|/]){_LETTER}(?:\1{_LETTER})*|( ){_LETTER}(?:\2{_LETTER})+)(?!\w)")
_REPEAT = re.compile(rf"({_LETTER})\1{{2,}}")  # tiếng Việt không có chữ nào lặp 3 lần liền
_LEET0 = re.compile(r"(?<![\d.,])0(?![\d.,%])")  # "0TP", "c0ng an"; số tiền như "500k", "0,5" giữ nguyên
_SPACES = re.compile(r"[ \t\r\f\v]+")
_WRAP = re.compile(r"(?<=\w)\s*\n\s*(?=[^\W_])")  # xuống dòng giữa câu (dòng sau viết thường) là ngắt từ, không phải hết câu


def _resub(text, pos, rx, repl):
    out, opos, last = [], [], 0
    for m in rx.finditer(text):
        out.append(text[last:m.start()])
        opos.extend(pos[last:m.start()])
        keep = repl(m)  # danh sách chỉ số (trong text) của các ký tự được giữ, hoặc (chuỗi thay, chỉ số gốc)
        if isinstance(keep, tuple):
            out.append(keep[0])
            opos.extend([pos[keep[1]]] * len(keep[0]))
        else:
            out.append("".join(text[i] for i in keep))
            opos.extend(pos[i] for i in keep)
        last = m.end()
    out.append(text[last:])
    opos.extend(pos[last:])
    return "".join(out), opos


def deobfuscate(s: str):
    """Gỡ các kiểu né luật hay gặp: ký tự ẩn, font lạ, chữ Kirin, emoji chen giữa, c.h.u.y.ể.n, gấppp, 0TP.
    Trả (chuỗi đã gỡ, vị trí gốc của từng ký tự) để câu trích vẫn lấy đúng văn bản gốc."""
    chars, pos = [], []
    for i, c in enumerate(s):
        cat = unicodedata.category(c)
        if cat == "Cf" or c in "︎️":
            continue
        if cat in ("So", "Sk", "Co", "Cs") or c == "_":
            n = " "
        else:
            n = unicodedata.normalize("NFKC", c).translate(_HOMOGLYPH)
        chars.append(n)
        pos.extend([i] * len(n))
    text = "".join(chars)
    text, pos = _resub(text, pos, _SPACED, lambda m: [i for i in range(m.start(), m.end()) if text[i].isalpha()])
    text, pos = _resub(text, pos, _REPEAT, lambda m: [m.start()])
    t3 = text
    text, pos = _resub(text, pos, _LEET0, lambda m: ("o" if t3[m.end():m.end() + 1].islower() else "O", m.start()))
    t4 = text
    text, pos = _resub(text, pos, _WRAP, lambda m: (" ", m.start()) if t4[m.end()].islower() or t4[m.end()].isdigit() else list(range(m.start(), m.end())))
    t4 = text
    text, pos = _resub(text, pos, _SPACES, lambda m: [m.start()] if t4[m.start()] == " " else (" ", m.start()))
    return text, pos


def rule_text(s: str):
    """Chuỗi để chạy luật: gỡ né luật, bỏ dấu, mở teencode. Trả kèm vị trí gốc trong s."""
    clean, p1 = deobfuscate(s)
    folded, p2 = teen_normalize(fold(clean))
    return folded, [p1[i] for i in p2]
