"""Admin router: trigger pipeline, poll jobs, manage schedule."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend import scheduler as sched
from backend.agents.pipeline import get_job, trigger_pipeline
from backend.config import SCHEDULE_INTERVAL_HOURS
from backend.models import JobStatus, ScheduleStatus, TriggerResponse

router = APIRouter(prefix="/api/admin", tags=["admin"])

# Track current interval (mutable at runtime)
_current_interval_hours = SCHEDULE_INTERVAL_HOURS


class ScheduleUpdate(BaseModel):
    hours: int


@router.post("/generate", response_model=TriggerResponse)
def generate_game():
    """Trigger the AI pipeline to generate a new game."""
    job_id = trigger_pipeline()
    return TriggerResponse(job_id=job_id)


@router.get("/jobs/{job_id}", response_model=JobStatus)
def get_job_status(job_id: str):
    """Poll job status."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobStatus(**job)


@router.get("/schedule", response_model=ScheduleStatus)
def get_schedule():
    return ScheduleStatus(
        interval_hours=_current_interval_hours,
        next_run_time=sched.get_next_run_time(),
        running=sched.scheduler.running,
    )


@router.post("/schedule", response_model=ScheduleStatus)
def update_schedule(body: ScheduleUpdate):
    global _current_interval_hours
    if body.hours < 1:
        raise HTTPException(status_code=400, detail="hours must be >= 1")
    _current_interval_hours = body.hours
    sched.reschedule(body.hours, trigger_pipeline)
    return ScheduleStatus(
        interval_hours=_current_interval_hours,
        next_run_time=sched.get_next_run_time(),
        running=sched.scheduler.running,
    )


@router.get("/logs", response_model=list[str])
def get_logs(n: int = 100):
    """Return the last n log lines from the in-memory buffer."""
    from backend.main import log_buffer
    lines = list(log_buffer)
    return lines[-n:]
