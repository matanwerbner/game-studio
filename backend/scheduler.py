"""APScheduler background scheduler for periodic pipeline runs."""
import logging

from apscheduler.schedulers.background import BackgroundScheduler

from backend.config import SCHEDULE_INTERVAL_HOURS

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()


def start_scheduler(trigger_fn) -> None:
    """Start the scheduler with the pipeline trigger function."""
    scheduler.add_job(
        trigger_fn,
        "interval",
        hours=SCHEDULE_INTERVAL_HOURS,
        id="pipeline_job",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started — pipeline fires every %d hour(s)", SCHEDULE_INTERVAL_HOURS
    )


def reschedule(hours: int, trigger_fn) -> None:
    """Update the pipeline job interval live."""
    scheduler.reschedule_job(
        "pipeline_job",
        trigger="interval",
        hours=hours,
    )
    logger.info("Scheduler rescheduled to every %d hour(s)", hours)


def get_next_run_time() -> str | None:
    """Return ISO string of next scheduled run, or None."""
    job = scheduler.get_job("pipeline_job")
    if job and job.next_run_time:
        return job.next_run_time.isoformat()
    return None
