"""Product Agent: web search → Claude → GameSpec JSON."""
import json
import logging
import re
from typing import Any

import anthropic
from duckduckgo_search import DDGS

from backend.config import ANTHROPIC_API_KEY, MODEL_NAME

logger = logging.getLogger(__name__)

SEARCH_QUERIES = [
    "popular browser mini-game ideas 2025",
    "trending indie game themes 2025",
    "unique HTML5 game concepts casual games",
]

SYSTEM_PROMPT = """You are a creative game product manager specializing in browser mini-games.
Your task is to propose a novel, engaging game concept that fills a gap in the existing catalog.
You will be given:
1. Web search snippets about trending game ideas
2. The existing game catalog

Analyze the catalog to find underrepresented genres/themes, then synthesize web search insights
to propose a fresh, fun concept.

Respond ONLY with a JSON object wrapped in <json> tags like this:
<json>
{
  "title": "Game Title",
  "description": "Brief description of the game",
  "genre": "puzzle|platformer|shooter|strategy|arcade|rpg|simulation|other",
  "theme": "theme string",
  "gameplay_mechanics": ["mechanic1", "mechanic2"],
  "art_style_hints": "description of visual style",
  "target_fun_factor": 8,
  "inspiration_source": "brief note on what suggested this idea"
}
</json>"""


def _web_search(query: str, max_results: int = 5) -> list[str]:
    """Run a DuckDuckGo text search and return snippet strings."""
    try:
        results = []
        with DDGS() as ddgs:
            for r in ddgs.text(query, max_results=max_results):
                snippet = r.get("body") or r.get("title") or ""
                if snippet:
                    results.append(snippet[:300])
        return results
    except Exception as exc:
        logger.warning("DuckDuckGo search failed for '%s': %s", query, exc)
        return []


def _gather_web_context() -> str:
    """Run all search queries and return combined context string."""
    sections = []
    for query in SEARCH_QUERIES:
        snippets = _web_search(query, max_results=5)
        if snippets:
            block = f"Search: {query}\n" + "\n".join(f"- {s}" for s in snippets)
            sections.append(block)
        else:
            logger.warning("No results for query: %s", query)
    if not sections:
        return "No web search results available."
    return "\n\n".join(sections)


def _extract_json(text: str) -> dict:
    """Extract JSON from <json>…</json> tags."""
    match = re.search(r"<json>(.*?)</json>", text, re.DOTALL)
    if not match:
        raise ValueError("No <json>...</json> block found in response")
    return json.loads(match.group(1).strip())


def run(existing_games: list[dict]) -> dict[str, Any]:
    """
    Run the product agent.

    Args:
        existing_games: List of game summary dicts from games_index.json

    Returns:
        GameSpec dict
    """
    logger.info("Product agent: gathering web search context...")
    web_context = _gather_web_context()

    catalog_lines = []
    for g in existing_games:
        catalog_lines.append(
            f"- {g['title']} (genre: {g.get('genre', '?')}, theme: {g.get('theme', '?')})"
        )
    catalog_text = "\n".join(catalog_lines) if catalog_lines else "No games yet — catalog is empty."

    user_message = f"""## Web Search Results
{web_context}

## Existing Game Catalog
{catalog_text}

Based on the search results and catalog gaps, propose a novel browser mini-game concept.
Remember to wrap your response in <json></json> tags."""

    logger.info("Product agent: calling Claude...")
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=MODEL_NAME,
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw_text = response.content[0].text
    logger.debug("Product agent raw response: %s", raw_text[:500])

    spec = _extract_json(raw_text)
    logger.info("Product agent: spec created — '%s'", spec.get("title", "?"))
    return spec
