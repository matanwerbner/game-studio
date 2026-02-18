"""Pydantic response models."""
from __future__ import annotations
from typing import Any
from pydantic import BaseModel


class GameSummary(BaseModel):
    game_id: str
    title: str
    description: str
    genre: str
    theme: str
    created_at: str
    overall_score: float | None = None
    likes_count: int = 0


class EvaluationDetail(BaseModel):
    fun_score: float
    code_quality: float
    originality: float
    adherence_to_spec: float
    playability: float
    overall_score: float
    review: str
    evaluated_at: str


class GameDetail(BaseModel):
    game_id: str
    title: str
    description: str
    genre: str
    theme: str
    created_at: str
    status: str
    spec: dict[str, Any] | None = None
    evaluation: EvaluationDetail | None = None
    likes_count: int = 0


class LikeResponse(BaseModel):
    likes_count: int
    liked: bool


class LeaderboardResponse(BaseModel):
    by_likes: list[GameSummary]
    by_rating: list[GameSummary]


class JobStatus(BaseModel):
    job_id: str
    status: str
    created_at: str
    updated_at: str
    game_id: str | None = None
    steps: list[str] = []
    error: str | None = None


class TriggerResponse(BaseModel):
    job_id: str


class ScheduleStatus(BaseModel):
    interval_hours: int
    next_run_time: str | None = None
    running: bool
