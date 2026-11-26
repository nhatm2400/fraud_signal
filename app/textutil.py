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
