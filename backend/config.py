import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Base directory (project root)
BASE_DIR = Path(__file__).resolve().parent.parent

# Runtime data directories
GAMES_DIR = BASE_DIR / "games"
JOBS_DIR = BASE_DIR / "jobs"
GAMES_INDEX_PATH = GAMES_DIR / "games_index.json"

# Ensure directories exist
GAMES_DIR.mkdir(exist_ok=True)
JOBS_DIR.mkdir(exist_ok=True)

# Anthropic
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
MODEL_NAME = "claude-sonnet-4-6"

# Scheduler
SCHEDULE_INTERVAL_HOURS = int(os.getenv("SCHEDULE_INTERVAL_HOURS", "6"))
