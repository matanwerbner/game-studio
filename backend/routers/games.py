"""Games router: list, detail, play, like, genres, themes."""
from typing import Literal

from fastapi import APIRouter, Header, HTTPException, Query
from fastapi.responses import HTMLResponse

from backend import filesystem as fs
from backend.models import GameDetail, GameSummary, LikeResponse

router = APIRouter(prefix="/api/games", tags=["games"])


# ---------------------------------------------------------------------------
# List / filter / paginate
# ---------------------------------------------------------------------------

@router.get("", response_model=dict)
def list_games(
    genre: str | None = Query(None),
    theme: str | None = Query(None),
    sort: Literal["likes", "rating", "created_at"] = Query("created_at"),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=100),
):
    games = fs.read_games_index()

    # Filter
    if genre:
        games = [g for g in games if g.get("genre", "").lower() == genre.lower()]
    if theme:
        games = [g for g in games if g.get("theme", "").lower() == theme.lower()]

    # Sort
    if sort == "likes":
        games.sort(key=lambda g: g.get("likes_count", 0), reverse=True)
    elif sort == "rating":
        games.sort(key=lambda g: g.get("overall_score") or 0, reverse=True)
    else:  # created_at
        games.sort(key=lambda g: g.get("created_at", ""), reverse=True)

    total = len(games)
    start = (page - 1) * page_size
    page_games = games[start : start + page_size]

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, (total + page_size - 1) // page_size),
        "games": [GameSummary(**g).model_dump() for g in page_games],
    }


# ---------------------------------------------------------------------------
# Genres & Themes
# ---------------------------------------------------------------------------

@router.get("/genres", response_model=list[str])
def list_genres():
    games = fs.read_games_index()
    return sorted({g.get("genre", "") for g in games if g.get("genre")})


@router.get("/themes", response_model=list[str])
def list_themes():
    games = fs.read_games_index()
    return sorted({g.get("theme", "") for g in games if g.get("theme")})


# ---------------------------------------------------------------------------
# Game detail
# ---------------------------------------------------------------------------

@router.get("/{game_id}", response_model=GameDetail)
def get_game(game_id: str):
    metadata = fs.read_metadata(game_id)
    if not metadata:
        raise HTTPException(status_code=404, detail="Game not found")

    evaluation_raw = fs.read_evaluation(game_id)
    likes = fs.read_likes(game_id)

    from backend.models import EvaluationDetail
    evaluation = EvaluationDetail(**evaluation_raw) if evaluation_raw else None

    return GameDetail(
        game_id=game_id,
        title=metadata.get("title", ""),
        description=metadata.get("description", ""),
        genre=metadata.get("genre", ""),
        theme=metadata.get("theme", ""),
        created_at=metadata.get("created_at", ""),
        status=metadata.get("status", ""),
        spec=metadata.get("spec"),
        evaluation=evaluation,
        likes_count=len(likes),
    )


# ---------------------------------------------------------------------------
# Play (serve HTML)
# ---------------------------------------------------------------------------

@router.get("/{game_id}/play", response_class=HTMLResponse)
def play_game(game_id: str):
    html = fs.read_game_html(game_id)
    if html is None:
        raise HTTPException(status_code=404, detail="Game HTML not found")
    return HTMLResponse(content=html)


# ---------------------------------------------------------------------------
# Like (toggle)
# ---------------------------------------------------------------------------

@router.post("/{game_id}/like", response_model=LikeResponse)
def toggle_like(
    game_id: str,
    x_session_id: str = Header(..., alias="X-Session-ID"),
):
    metadata = fs.read_metadata(game_id)
    if not metadata:
        raise HTTPException(status_code=404, detail="Game not found")

    count, liked = fs.toggle_like(game_id, x_session_id)

    # Update likes_count in the games index
    with fs._index_lock:
        index = fs.read_games_index()
        for g in index:
            if g["game_id"] == game_id:
                g["likes_count"] = count
                break
        fs._atomic_write_json(fs.GAMES_INDEX_PATH, index)

    return LikeResponse(likes_count=count, liked=liked)
