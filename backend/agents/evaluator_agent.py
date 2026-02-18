"""Evaluator Agent: scores a finished game on 5 criteria."""
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any

import anthropic

from backend.config import ANTHROPIC_API_KEY, MODEL_NAME

logger = logging.getLogger(__name__)

HTML_PREVIEW_LIMIT = 6000

SYSTEM_PROMPT = """You are an expert game critic and code reviewer evaluating browser mini-games.
Score the game on five criteria, each from 1 (terrible) to 10 (excellent).

Respond ONLY with a JSON object wrapped in <json> tags:
<json>
{
  "fun_score": <1-10>,
  "code_quality": <1-10>,
  "originality": <1-10>,
  "adherence_to_spec": <1-10>,
  "playability": <1-10>,
  "review": "2-3 sentence overall review"
}
</json>

Scoring guide:
- fun_score: How enjoyable and engaging is the gameplay concept?
- code_quality: Is the JavaScript clean, structured, and bug-free?
- originality: How creative and unique is the game concept?
- adherence_to_spec: Does the implementation match the specification?
- playability: Is it immediately understandable and playable?"""


def _compute_overall_score(scores: dict) -> float:
    """Weighted average per the plan formula."""
    return round(
        scores["fun_score"] * 0.30
        + scores["playability"] * 0.25
        + scores["code_quality"] * 0.20
        + scores["originality"] * 0.15
        + scores["adherence_to_spec"] * 0.10,
        2,
    )


def _extract_json(text: str) -> dict:
    match = re.search(r"<json>(.*?)</json>", text, re.DOTALL)
    if not match:
        raise ValueError("No <json>...</json> block in evaluator response")
    return json.loads(match.group(1).strip())


def run(spec: dict[str, Any], html: str) -> dict[str, Any]:
    """
    Evaluate a game.

    Args:
        spec: GameSpec dict
        html: The game's HTML content

    Returns:
        Evaluation dict with scores, overall_score, review, evaluated_at
    """
    # Truncate HTML for large games
    html_preview = html[:HTML_PREVIEW_LIMIT]
    if len(html) > HTML_PREVIEW_LIMIT:
        html_preview += f"\n... [truncated — full file is {len(html)} chars]"

    mechanics = ", ".join(spec.get("gameplay_mechanics", []))
    user_message = f"""Evaluate this browser game.

## Game Specification
Title: {spec.get('title', 'Untitled')}
Description: {spec.get('description', '')}
Genre: {spec.get('genre', '')}
Theme: {spec.get('theme', '')}
Mechanics: {mechanics}
Target Fun Factor: {spec.get('target_fun_factor', 7)}/10

## Game HTML (may be truncated)
```html
{html_preview}
```

Score this game and provide your review wrapped in <json> tags."""

    logger.info("Evaluator agent: calling Claude...")
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=MODEL_NAME,
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw_text = response.content[0].text
    scores = _extract_json(raw_text)

    # Clamp scores to 1-10
    score_keys = ["fun_score", "code_quality", "originality", "adherence_to_spec", "playability"]
    for key in score_keys:
        scores[key] = max(1.0, min(10.0, float(scores.get(key, 5.0))))

    overall = _compute_overall_score(scores)
    scores["overall_score"] = overall
    scores["evaluated_at"] = datetime.now(timezone.utc).isoformat()

    logger.info(
        "Evaluator agent: overall_score=%.2f for '%s'",
        overall,
        spec.get("title", "?"),
    )
    return scores
