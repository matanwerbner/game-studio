"""Pipeline: orchestrates Product → Builder → Evaluator agents."""
import logging
import threading
import uuid
from datetime import datetime, timezone

from backend import filesystem as fs
from backend.agents import builder_agent, evaluator_agent, product_agent

logger = logging.getLogger(__name__)

# In-memory job registry (also persisted to disk for crash recovery)
jobs: dict[str, dict] = {}
_jobs_lock = threading.Lock()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _update_job(job: dict, **kwargs) -> dict:
    """Merge kwargs into job dict, update updated_at, persist to disk."""
    job.update(kwargs)
    job["updated_at"] = _now()
    fs.write_job(job)
    return job


def _run_pipeline(job_id: str) -> None:
    """The actual pipeline logic, runs in a background thread."""
    with _jobs_lock:
        job = jobs[job_id]

    try:
        # ── Step 1: Product Agent ──────────────────────────────────────
        _update_job(job, status="running")
        logger.info("[%s] Running product agent...", job_id)

        existing_games = fs.read_games_index()
        spec = product_agent.run(existing_games)

        _update_job(job, steps=job["steps"] + ["product"])
        logger.info("[%s] Product agent done: %s", job_id, spec.get("title"))

        # ── Step 2: Builder Agent ──────────────────────────────────────
        game_id = str(uuid.uuid4())[:8]
        _update_job(job, game_id=game_id)
        logger.info("[%s] Running builder agent for game_id=%s...", job_id, game_id)

        # Write initial metadata so the game exists in the filesystem
        metadata = {
            "game_id": game_id,
            "title": spec.get("title", "Untitled"),
            "description": spec.get("description", ""),
            "genre": spec.get("genre", "other"),
            "theme": spec.get("theme", ""),
            "spec": spec,
            "status": "building",
            "created_at": _now(),
        }
        fs.write_metadata(game_id, metadata)

        html = builder_agent.run(spec, game_id)
        fs.write_game_html(game_id, html)

        metadata["status"] = "built"
        fs.write_metadata(game_id, metadata)

        _update_job(job, steps=job["steps"] + ["builder"])
        logger.info("[%s] Builder agent done, HTML size=%d", job_id, len(html))

        # ── Step 3: Evaluator Agent ────────────────────────────────────
        logger.info("[%s] Running evaluator agent...", job_id)
        evaluation = evaluator_agent.run(spec, html)
        fs.write_evaluation(game_id, evaluation)

        metadata["status"] = "complete"
        fs.write_metadata(game_id, metadata)

        _update_job(job, steps=job["steps"] + ["evaluator"])
        logger.info("[%s] Evaluator done: overall_score=%.2f", job_id, evaluation["overall_score"])

        # ── Update Games Index ─────────────────────────────────────────
        summary = {
            "game_id": game_id,
            "title": metadata["title"],
            "description": metadata["description"],
            "genre": metadata["genre"],
            "theme": metadata["theme"],
            "created_at": metadata["created_at"],
            "overall_score": evaluation["overall_score"],
            "likes_count": 0,
        }
        fs.upsert_game_in_index(summary)

        _update_job(job, status="completed")
        logger.info("[%s] Pipeline completed. game_id=%s", job_id, game_id)

    except Exception as exc:
        logger.exception("[%s] Pipeline failed: %s", job_id, exc)
        _update_job(job, status="failed", error=str(exc))


def trigger_pipeline() -> str:
    """
    Start a new pipeline run in a background thread.

    Returns:
        job_id string
    """
    job_id = str(uuid.uuid4())
    job = {
        "job_id": job_id,
        "status": "pending",
        "created_at": _now(),
        "updated_at": _now(),
        "game_id": None,
        "steps": [],
        "error": None,
    }
    with _jobs_lock:
        jobs[job_id] = job
    fs.write_job(job)

    thread = threading.Thread(target=_run_pipeline, args=(job_id,), daemon=True)
    thread.start()
    logger.info("Pipeline triggered: job_id=%s", job_id)
    return job_id


def get_job(job_id: str) -> dict | None:
    """Return job from memory, falling back to disk."""
    with _jobs_lock:
        if job_id in jobs:
            return dict(jobs[job_id])
    # Try disk (crash recovery)
    return fs.read_job(job_id)
