import hmac
import re
import json
import logging
import time
from typing import Literal, Optional
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.sessions import SessionMiddleware

from . import analyzer, config, db, radar, seed, transfer, vietqr

log = logging.getLogger("fraudsignal")


@asynccontextmanager
async def lifespan(_app):
    db.init()
    defaults = [n for n, bad in (("SECRET_KEY", not config.SECRET_KEY_SET),
                                 ("HASH_KEY", config.HASH_KEY == "dev-only-hash-key"),
                                 ("DEMO_ACCOUNTS", "demo" in config.DEMO_ACCOUNTS)) if bad]
    if defaults and config.HTTPS_ONLY:  # HTTPS_ONLY=1 nghĩa là đang deploy: không cho chạy với khóa mặc định
        raise RuntimeError(f"Đang deploy nhưng còn giá trị mặc định: {', '.join(defaults)}. Sửa trong .env.")
    if defaults:
        log.warning("Đang dùng giá trị mặc định cho %s. Chỉ chạy trên máy.", ", ".join(defaults))
    yield


app = FastAPI(title="FraudSignal", version="0.1.0", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None,
              description="Kiểm tra tin nhắn trước khi chuyển tiền và gom chiến dịch lừa đảo cho chuyên viên rủi ro.")
app.add_middleware(SessionMiddleware, secret_key=config.SECRET_KEY, same_site="lax",
                   https_only=config.HTTPS_ONLY, max_age=12 * 3600)
app.add_middleware(CORSMiddleware, allow_origin_regex=config.CORS_ORIGIN_REGEX, allow_methods=["GET", "POST"],
                   allow_headers=["Content-Type", "X-Guest"], max_age=600)


_GUEST = re.compile(r"g-[0-9a-f]{32}")


def current_user(request: Request, x_guest: str = Header("", max_length=40)) -> str:
    """Giám khảo đăng nhập bằng cookie; khách vào web thì trình duyệt tự sinh một mã khách (header X-Guest),
    mỗi mã có dữ liệu tổng hợp riêng. Chi phí AI vẫn bị chặn bởi LLM_DAILY_GLOBAL."""
    u = request.session.get("u")
    if u in config.DEMO_ACCOUNTS:
        return u
    if not _GUEST.fullmatch(x_guest):
        raise HTTPException(401, "Chưa đăng nhập")
    with db.connect() as c:
        seeded = c.execute("SELECT 1 FROM checks WHERE ws=? LIMIT 1", (x_guest,)).fetchone()
    if not seeded:
        _seed_guest(x_guest)
    return x_guest


def _seed_guest(ws: str):
    stale = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(timespec="seconds")
    with db.connect() as c:  # mỗi khách ~150 dòng: xóa khách bỏ đi quá 1 ngày, và giới hạn số khách để đĩa không đầy
        for (old,) in c.execute("SELECT ws FROM checks WHERE ws LIKE 'g-%' GROUP BY ws HAVING MAX(created_at)<?",
                                (stale,)).fetchall():
            db.wipe_workspace(c, old)
        n = c.execute("SELECT COUNT(DISTINCT ws) FROM checks WHERE ws LIKE 'g-%'").fetchone()[0]
    if n >= config.GUEST_MAX:
        raise HTTPException(503, "Đang có quá nhiều người dùng thử, bạn thử lại sau ít phút")
    seed.reset_workspace(ws)


class LoginIn(BaseModel):
    username: str = Field(max_length=64)
    password: str = Field(max_length=128)


class CheckIn(BaseModel):
    text: str = Field("", max_length=4000)
    qr: str = Field("", max_length=512)


class TransferIn(BaseModel):
    acct: str = Field(pattern=r"^\d{6,19}$")
    amount: int = Field(gt=0, le=500_000_000)
    note: str = Field("", max_length=70)
    answer: Optional[Literal[tuple(transfer.ANSWERS)]] = None
    message: str = Field("", max_length=4000)


class ScenarioIn(BaseModel):
    name: Literal[tuple(transfer.SCENARIOS)]


class ApproveIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    warning: str = Field(min_length=10, max_length=600)


@app.get("/api/health")
def health():
    return {"ok": True, "llm": config.llm_enabled()}


# shortcut: đếm lần sai trong bộ nhớ, chỉ đúng khi chạy 1 tiến trình; chạy nhiều worker thì chuyển sang DB hoặc proxy.
_FAILS = {}
MAX_FAILS, FAIL_WINDOW = 5, 60


@app.post("/api/login")
def login(body: LoginIn, request: Request):
    key = (request.client.host if request.client else "", body.username)
    t = time.monotonic()
    recent = [x for x in _FAILS.get(key, []) if t - x < FAIL_WINDOW]
    if len(recent) >= MAX_FAILS:
        raise HTTPException(429, "Sai quá nhiều lần, thử lại sau 1 phút")
    expected = config.DEMO_ACCOUNTS.get(body.username)
    if expected is None or not hmac.compare_digest(expected.encode(), body.password.encode()):
        if len(_FAILS) > 10_000:  # bị dò nhiều tên khác nhau: bỏ các khóa đã hết hạn để bộ nhớ không phình
            for k in [k for k, v in _FAILS.items() if t - v[-1] >= FAIL_WINDOW]:
                del _FAILS[k]
        _FAILS[key] = recent + [t]
        raise HTTPException(401, "Sai tên đăng nhập hoặc mật khẩu")
    _FAILS.pop(key, None)
    request.session["u"] = body.username
    with db.connect() as c:
        last = c.execute("SELECT MAX(created_at) FROM checks WHERE ws=?", (body.username,)).fetchone()[0]
    stale = datetime.now(timezone.utc) - timedelta(days=config.RESEED_AFTER_DAYS)
    if last is None or datetime.fromisoformat(last) < stale:  # dữ liệu mẫu cũ thì nạp lại để mốc thời gian còn mới
        seed.reset_workspace(body.username)
    return {"user": body.username}


@app.post("/api/logout")
def logout(request: Request):
    request.session.clear()
    return {"ok": True}


@app.get("/api/me")
def me(user: str = Depends(current_user)):
    return {"user": user, "llm": config.llm_enabled()}


@app.get("/api/samples")
def samples(user: str = Depends(current_user)):
    return seed.SAMPLES


@app.post("/api/check")
def check(body: CheckIn, user: str = Depends(current_user)):
    if not body.text.strip() and not body.qr.strip():
        raise HTTPException(422, "Hãy dán tin nhắn hoặc mã QR cần kiểm tra")
    if not body.text.strip():
        try:
            vietqr.parse(body.qr)
        except ValueError as err:
            raise HTTPException(422, f"Không đọc được mã QR: {err}") from err
    return analyzer.check_and_store(user, body.text, body.qr)


@app.post("/api/transfer/scenario")
def transfer_scenario(body: ScenarioIn, user: str = Depends(current_user)):
    with db.connect() as c:
        transfer.reset_wallet(c, user, body.name)
    return {"ok": True, "llm": config.llm_enabled()}


@app.post("/api/transfer/assess")
def transfer_assess(body: TransferIn, user: str = Depends(current_user)):
    with db.connect() as c:
        return transfer.assess(c, user, body.acct, body.amount, body.note, body.answer, body.message)


@app.post("/api/transfer/complete")
def transfer_complete(body: TransferIn, user: str = Depends(current_user)):
    with db.connect() as c:
        transfer.record(c, user, body.acct, body.amount)
    return {"ok": True}


@app.post("/api/reset")
def reset(user: str = Depends(current_user)):
    seed.reset_workspace(user)
    return {"ok": True}


@app.get("/api/campaigns")
def campaigns(user: str = Depends(current_user)):
    with db.connect() as c:
        return radar.list_campaigns(c, user)


@app.get("/api/campaigns/{cid}")
def campaign(cid: int, user: str = Depends(current_user)):
    with db.connect() as c:
        d = radar.detail(c, user, cid)
    if not d:
        raise HTTPException(404, "Không tìm thấy chiến dịch")
    return d


def _act(cid: int, user: str, action: str, warning: str = None):
    with db.connect() as c:
        res = radar.set_status(c, user, cid, user, action, warning)
        if res == "not_found":
            raise HTTPException(404, "Không tìm thấy chiến dịch")
        if res == "bad_state":
            raise HTTPException(409, "Chiến dịch không ở trạng thái cho phép thao tác này")
        return radar.detail(c, user, cid)


@app.post("/api/campaigns/{cid}/approve")
def approve(cid: int, body: ApproveIn, user: str = Depends(current_user)):
    return _act(cid, user, "approve", body.warning)


@app.post("/api/campaigns/{cid}/dismiss")
def dismiss(cid: int, user: str = Depends(current_user)):
    return _act(cid, user, "dismiss")


@app.post("/api/campaigns/{cid}/revoke")
def revoke(cid: int, user: str = Depends(current_user)):
    return _act(cid, user, "revoke")


@app.get("/api/accuracy")
def accuracy(user: str = Depends(current_user)):
    """Kết quả đo mới nhất cho mỗi (bộ dữ liệu, chế độ). Chưa đo thì trả rỗng, không có số mặc định."""
    latest = {}
    for f in sorted(config.RESULTS_DIR.glob("*.json")):
        try:
            r = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        latest[(r.get("kind"), r.get("dataset"), r.get("engine"))] = r
    return list(latest.values())


@app.get("/api/cost")
def cost(user: str = Depends(current_user)):
    """Chi phí thật của các lượt kiểm tra trong workspace này (không tính dữ liệu tổng hợp)."""
    with db.connect() as c:
        rows = c.execute("SELECT engine, COUNT(*) n, COALESCE(SUM(tokens_in),0) tin, COALESCE(SUM(tokens_out),0) tout, "
                         "AVG(latency_ms) ms FROM checks WHERE ws=? AND synthetic=0 GROUP BY engine", (user,)).fetchall()
    by = {r["engine"]: dict(r) for r in rows}
    n = sum(r["n"] for r in by.values())
    usd = sum(analyzer._cost(r["tin"], r["tout"]) for r in by.values())
    calls = by.get("llm", {}).get("n", 0)
    return {
        "checks": n, "ai_calls": calls, "cache_hits": by.get("llm-cache", {}).get("n", 0),
        "rules_only": n - calls - by.get("llm-cache", {}).get("n", 0),
        "usd": round(usd, 6), "vnd": round(usd * config.USD_VND),
        "usd_per_1000": round(usd / n * 1000, 4) if n else None,
        "avg_ms": {k: round(v["ms"] or 0) for k, v in by.items()},
        "model": config.model_id() if config.llm_enabled() else None,
        "price_per_1m": [config.PRICE_IN_PER_1K * 1000, config.PRICE_OUT_PER_1K * 1000], "usd_vnd": config.USD_VND,
    }
