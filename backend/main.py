"""FastAPI application entry point."""
import collections
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend import scheduler as sched
from backend.agents.pipeline import trigger_pipeline
from backend.config import GAMES_DIR
from backend.routers import admin, games, leaderboard

# In-memory log ring buffer (last 200 lines)
log_buffer: collections.deque[str] = collections.deque(maxlen=200)

class _BufferHandler(logging.Handler):
    def emit(self, record: logging.LogRecord) -> None:
        log_buffer.append(self.format(record))

_fmt = logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
_buf_handler = _BufferHandler()
_buf_handler.setFormatter(_fmt)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logging.getLogger().addHandler(_buf_handler)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting up — launching scheduler...")
    sched.start_scheduler(trigger_pipeline)
    yield
    # Shutdown
    logger.info("Shutting down scheduler...")
    if sched.scheduler.running:
        sched.scheduler.shutdown(wait=False)


app = FastAPI(
    title="Game Studio API",
    description="AI-powered browser game marketplace",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow all origins for local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve generated game files
app.mount("/games", StaticFiles(directory=str(GAMES_DIR)), name="games")

# API routers
app.include_router(games.router)
app.include_router(leaderboard.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
