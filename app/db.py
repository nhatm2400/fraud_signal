import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

from . import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS checks(
  id INTEGER PRIMARY KEY, ws TEXT NOT NULL, created_at TEXT NOT NULL, masked_text TEXT NOT NULL,
  scenario_id TEXT, strength TEXT, level TEXT, signals TEXT, claimed_type TEXT, recipient TEXT,
  engine TEXT, latency_ms INTEGER, tokens_in INTEGER, tokens_out INTEGER,
  campaign_id INTEGER, synthetic INTEGER DEFAULT 0, truth TEXT);
CREATE INDEX IF NOT EXISTS ix_checks_ws ON checks(ws, created_at);
CREATE TABLE IF NOT EXISTS check_entities(check_id INTEGER, ws TEXT, kind TEXT, hash TEXT, display TEXT);
CREATE INDEX IF NOT EXISTS ix_ent ON check_entities(ws, hash);
CREATE TABLE IF NOT EXISTS campaigns(
  id INTEGER PRIMARY KEY, ws TEXT NOT NULL, scenario_id TEXT, status TEXT, created_at TEXT, last_seen TEXT,
  detected_at_count INTEGER, summary TEXT, warning TEXT, draft_engine TEXT, approved_by TEXT, approved_at TEXT);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, ws TEXT, at TEXT, actor TEXT, action TEXT, campaign_id INTEGER, note TEXT);
CREATE TABLE IF NOT EXISTS usage(day TEXT, ws TEXT, calls INTEGER, PRIMARY KEY(day, ws));
CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS transfers(ws TEXT, at TEXT, acct_hash TEXT, amount INTEGER);
"""


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


@contextmanager
def connect(path: str = None):
    c = sqlite3.connect(path or config.DB_PATH, timeout=10)
    c.row_factory = sqlite3.Row
    try:
        yield c
        c.commit()
    finally:
        c.close()


def init(path: str = None):
    with connect(path) as c:
        c.execute("PRAGMA journal_mode=WAL")
        c.executescript(SCHEMA)


def wipe_workspace(c, ws: str):
    for t in ("checks", "check_entities", "campaigns", "audit", "transfers"):
        c.execute(f"DELETE FROM {t} WHERE ws=?", (ws,))


def llm_quota_ok(c, ws: str) -> bool:
    day = now()[:10]
    mine = c.execute("SELECT calls FROM usage WHERE day=? AND ws=?", (day, ws)).fetchone()
    total = c.execute("SELECT COALESCE(SUM(calls),0) FROM usage WHERE day=?", (day,)).fetchone()[0]
    return (mine["calls"] if mine else 0) < config.LLM_DAILY_PER_ACCOUNT and total < config.LLM_DAILY_GLOBAL


def count_llm_call(c, ws: str):
    c.execute("INSERT INTO usage(day, ws, calls) VALUES(?,?,1) ON CONFLICT(day, ws) DO UPDATE SET calls=calls+1",
              (now()[:10], ws))


def cache_get(c, key: str):
    row = c.execute("SELECT value FROM cache WHERE key=?", (key,)).fetchone()
    return row["value"] if row else None


def cache_set(c, key: str, value: str):
    c.execute("INSERT OR REPLACE INTO cache(key, value) VALUES(?,?)", (key, value))
