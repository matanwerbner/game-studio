"""Centralized disk I/O with atomic writes and thread-safe index updates."""
import json
import os
import threading
from pathlib import Path
from typing import Any

from backend.config import GAMES_DIR, GAMES_INDEX_PATH, JOBS_DIR

_index_lock = threading.Lock()


# ---------------------------------------------------------------------------
# Low-level helpers
# ---------------------------------------------------------------------------

def _atomic_write_json(path: Path, data: Any) -> None:
    """Write JSON atomically using a temp file + rename."""
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, default=str)
    os.replace(tmp, path)


def _read_json(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default if default is not None else {}
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------------------
# Games index
# ---------------------------------------------------------------------------

def read_games_index() -> list[dict]:
    """Return the list of game summaries; empty list if index doesn't exist."""
    if not GAMES_INDEX_PATH.exists():
        return []
    with open(GAMES_INDEX_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def upsert_game_in_index(summary: dict) -> None:
    """Thread-safe upsert of a game summary in games_index.json."""
    with _index_lock:
        games = read_games_index()
        games = [g for g in games if g["game_id"] != summary["game_id"]]
        games.append(summary)
        _atomic_write_json(GAMES_INDEX_PATH, games)


def remove_game_from_index(game_id: str) -> None:
    with _index_lock:
        games = read_games_index()
        games = [g for g in games if g["game_id"] != game_id]
        _atomic_write_json(GAMES_INDEX_PATH, games)


# ---------------------------------------------------------------------------
# Individual game files
# ---------------------------------------------------------------------------

def game_dir(game_id: str) -> Path:
    return GAMES_DIR / game_id


def ensure_game_dir(game_id: str) -> Path:
    d = game_dir(game_id)
    d.mkdir(parents=True, exist_ok=True)
    return d


def write_game_html(game_id: str, html: str) -> None:
    d = ensure_game_dir(game_id)
    (d / "index.html").write_text(html, encoding="utf-8")


def read_game_html(game_id: str) -> str | None:
    p = game_dir(game_id) / "index.html"
    if not p.exists():
        return None
    return p.read_text(encoding="utf-8")


def write_metadata(game_id: str, metadata: dict) -> None:
    d = ensure_game_dir(game_id)
    _atomic_write_json(d / "metadata.json", metadata)


def read_metadata(game_id: str) -> dict | None:
    p = game_dir(game_id) / "metadata.json"
    if not p.exists():
        return None
    return _read_json(p)


def write_evaluation(game_id: str, evaluation: dict) -> None:
    d = ensure_game_dir(game_id)
    _atomic_write_json(d / "evaluation.json", evaluation)


def read_evaluation(game_id: str) -> dict | None:
    p = game_dir(game_id) / "evaluation.json"
    if not p.exists():
        return None
    return _read_json(p)


def read_likes(game_id: str) -> list[str]:
    p = game_dir(game_id) / "likes.json"
    if not p.exists():
        return []
    return _read_json(p, default=[])


def write_likes(game_id: str, session_ids: list[str]) -> None:
    d = ensure_game_dir(game_id)
    _atomic_write_json(d / "likes.json", session_ids)


def toggle_like(game_id: str, session_id: str) -> tuple[int, bool]:
    """Toggle like for session_id. Returns (new_count, is_liked)."""
    likes = read_likes(game_id)
    if session_id in likes:
        likes.remove(session_id)
        liked = False
    else:
        likes.append(session_id)
        liked = True
    write_likes(game_id, likes)
    return len(likes), liked


# ---------------------------------------------------------------------------
# Jobs
# ---------------------------------------------------------------------------

def write_job(job: dict) -> None:
    _atomic_write_json(JOBS_DIR / f"{job['job_id']}.json", job)


def read_job(job_id: str) -> dict | None:
    p = JOBS_DIR / f"{job_id}.json"
    if not p.exists():
        return None
    return _read_json(p)
