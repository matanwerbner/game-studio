"""Builder Agent: GameSpec → self-contained HTML game."""
import logging
import re
from typing import Any

import anthropic

from backend.config import ANTHROPIC_API_KEY, MODEL_NAME

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert HTML5 game developer. Your task is to create a fully
self-contained browser game based on a game specification.

CRITICAL REQUIREMENTS:
- Output ONLY the complete HTML file — no explanation, no markdown, just the HTML
- The game must be 100% self-contained: no external CDN links, no external images, no external scripts
- All assets (sprites, sounds if any, fonts) must be embedded or generated via canvas/SVG/CSS
- The game must be immediately playable in a browser iframe (no server-side code)
- Include clear on-screen instructions for the player
- Use HTML5 Canvas or DOM elements with CSS animations
- The game must have: a start state, active gameplay, win/lose conditions, and a restart button
- Code must be clean, well-structured JavaScript"""


def _strip_markdown_fences(text: str) -> str:
    """Remove leading ```html and trailing ``` fences if present."""
    text = text.strip()
    # Remove opening fence (```html or ```)
    text = re.sub(r"^```(?:html)?\s*\n?", "", text, flags=re.IGNORECASE)
    # Remove closing fence
    text = re.sub(r"\n?```\s*$", "", text)
    return text.strip()


def _validate_html(html: str, game_id: str) -> None:
    """Log warnings for missing required HTML components."""
    checks = [
        ("<!DOCTYPE html>", "Missing <!DOCTYPE html>"),
        ("<script", "Missing <script> tag — game may not work"),
        ("</html>", "Missing </html> closing tag"),
    ]
    for marker, warning in checks:
        if marker.lower() not in html.lower():
            logger.warning("Builder [%s]: %s", game_id, warning)


def run(spec: dict[str, Any], game_id: str) -> str:
    """
    Generate a self-contained HTML game from a GameSpec.

    Args:
        spec: GameSpec dict from product agent
        game_id: The game's unique ID (for logging)

    Returns:
        HTML string
    """
    mechanics = ", ".join(spec.get("gameplay_mechanics", []))
    user_message = f"""Create a complete, self-contained HTML5 browser game with these specifications:

Title: {spec.get('title', 'Untitled')}
Description: {spec.get('description', '')}
Genre: {spec.get('genre', '')}
Theme: {spec.get('theme', '')}
Gameplay Mechanics: {mechanics}
Art Style: {spec.get('art_style_hints', '')}
Target Fun Factor: {spec.get('target_fun_factor', 7)}/10

Create the full HTML file now. Output ONLY the HTML — starting with <!DOCTYPE html>"""

    logger.info("Builder agent [%s]: calling Claude (max_tokens=8192)...", game_id)
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=MODEL_NAME,
        max_tokens=8192,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw_text = response.content[0].text
    html = _strip_markdown_fences(raw_text)
    _validate_html(html, game_id)

    logger.info(
        "Builder agent [%s]: generated %d chars of HTML", game_id, len(html)
    )
    return html
