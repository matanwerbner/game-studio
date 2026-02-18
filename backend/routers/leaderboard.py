"""Leaderboard router."""
from fastapi import APIRouter, Query

from backend import filesystem as fs
from backend.models import GameSummary, LeaderboardResponse

router = APIRouter(prefix="/api/leaderboard", tags=["leaderboard"])


@router.get("", response_model=LeaderboardResponse)
def get_leaderboard(top: int = Query(10, ge=1, le=50)):
    games = fs.read_games_index()

    by_likes = sorted(games, key=lambda g: g.get("likes_count", 0), reverse=True)[:top]
    by_rating = sorted(
        games, key=lambda g: g.get("overall_score") or 0, reverse=True
    )[:top]

    return LeaderboardResponse(
        by_likes=[GameSummary(**g) for g in by_likes],
        by_rating=[GameSummary(**g) for g in by_rating],
    )
