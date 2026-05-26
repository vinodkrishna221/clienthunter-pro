"""pipeline_scorer.py — Programmatic lead scoring.

Replaces:
  - frontend/src/ai/scorer.ts  (calculateLocalScore, runProgrammaticScoring)

Exports:
  calculate_local_score(lead) → int          (sync)
  run_programmatic_scoring(creds) → dict     (async)
"""

import logging
from datetime import datetime

from db import _adb, _creds_to_url_key

logger = logging.getLogger(__name__)

# ── Constants ─────────────────────────────────────────────

SCORE_THRESHOLD = 60


# ── Function 1: calculate_local_score ─────────────────────


def calculate_local_score(lead: dict) -> int:
    """Score a lead 0-100 using only local data (no API calls).

    Weights:
      +30  No website (core opportunity signal)
      +20  Contactable (has email OR phone)
      +15  Established (50+ reviews)  [+7 partial for 10+ reviews]
      +10  Good rating (4.0+)
      +10  Social media presence (Instagram or Facebook)
      +10  Unclaimed Google listing
      + 5  High price level ($$$ or $$$$)
    """
    score = 0

    # +30: No website
    website = (lead.get("website") or "").strip()
    if not website:
        score += 30

    # +20: Contactable (email OR phone)
    has_email = bool(
        lead.get("email")
        or (isinstance(lead.get("emails"), list) and len(lead["emails"]) > 0)
    )
    has_phone = bool((lead.get("phone") or "").strip())
    if has_email or has_phone:
        score += 20

    # +15: Established (50+ reviews), +7 partial (10+ reviews)
    reviews_count = lead.get("reviews_count", 0) or 0
    if reviews_count >= 50:
        score += 15
    elif reviews_count >= 10:
        score += 7

    # +10: Good rating (4.0+)
    rating = lead.get("rating", 0) or 0
    if rating >= 4.0:
        score += 10

    # +10: Social media presence
    if lead.get("instagram_url") or lead.get("facebook_url"):
        score += 10

    # +10: Unclaimed listing
    if lead.get("is_claimed") is False:  # Must be explicitly False, not None
        score += 10

    # +5: High price level
    price_level = lead.get("price_level") or ""
    if price_level in ("$$$", "$$$$"):
        score += 5

    return min(score, 100)


# ── Function 2: run_programmatic_scoring ──────────────────


async def run_programmatic_scoring(creds: dict) -> dict:
    """Score all new leads and delete those below the threshold.

    - Fetches leads with status='new' and permanently_closed=false
    - Leads scoring >= 60: UPDATE with score, status='scored', processed_at
    - Leads scoring < 60: DELETE from Supabase

    Args:
        creds: Credentials dict containing Supabase keys.

    Returns:
        {"scored": int, "deleted": int, "failed": int}
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    # ── Fetch eligible leads ──────────────────────────────
    result = await (
        db.table("leads")
        .select("*")
        .eq("status", "new")
        .eq("permanently_closed", False)
        .execute()
    )
    leads = result.data or []
    logger.info("Programmatic scoring %d leads...", len(leads))

    scored = 0
    deleted = 0
    failed = 0

    for lead in leads:
        lead_id = lead.get("id")
        lead_name = lead.get("name", "unknown")

        try:
            score = calculate_local_score(lead)

            if score < SCORE_THRESHOLD:
                # Low quality — delete immediately
                try:
                    await db.table("leads").delete().eq("id", lead_id).execute()
                    logger.info("✗ %s — score %d, deleted", lead_name, score)
                    deleted += 1
                except Exception as exc:
                    logger.error(
                        "Failed to delete lead %s: %s", lead_id, exc
                    )
                    failed += 1
            else:
                # High quality — save score and mark as scored
                try:
                    await (
                        db.table("leads")
                        .update({
                            "score": score,
                            "status": "scored",
                            "processed_at": datetime.now().isoformat(),
                        })
                        .eq("id", lead_id)
                        .execute()
                    )
                    logger.info("✓ %s — score %d", lead_name, score)
                    scored += 1
                except Exception as exc:
                    logger.error(
                        "Failed to score lead %s: %s", lead_id, exc
                    )
                    failed += 1
        except Exception as exc:
            logger.error("Error on lead %s: %s", lead_id, exc)
            failed += 1

    logger.info(
        "Scoring done: %d scored, %d deleted, %d failed",
        scored, deleted, failed,
    )
    return {"scored": scored, "deleted": deleted, "failed": failed}
