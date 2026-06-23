"""pipeline_ai.py — AI message generation for leads using OpenRouter.

Replaces:
  - frontend/src/ai/client.ts   (callOpenRouter)
  - frontend/src/ai/prompts.ts  (systemPrompt, buildUserPrompt)
  - frontend/src/ai/index.ts    (runAI / batch processing with delays)

Exports:
  build_user_prompt(lead) → str            (sync)
  call_openrouter(creds, lead, retries=2) → str  (async)
  run_ai_stage(creds) → dict               (async)
"""

import asyncio
import json
import logging
from datetime import datetime

import aiohttp

from db import _adb, _creds_to_url_key

logger = logging.getLogger(__name__)

# ── Constants ─────────────────────────────────────────────

OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"
DEFAULT_MODEL = "google/learnlm-2.0-flash-experimental"
DEFAULT_AI_REQUEST_DELAY_MS = 2000

SYSTEM_PROMPT = """You are an outreach specialist for a web design agency.
Your job is to write a concise, personalized cold outreach message for a business that does NOT have a website.

Rules:
- Maximum 80 words
- Sound human and conversational, not salesy
- Mention one specific detail about the business (name, category, or location)
- Explain the specific value a website would bring THEM
- End with a soft call-to-action
- Do NOT use hollow phrases like "in today's digital age" or "take your business to the next level"

Respond with a JSON object only, no markdown or extra text. Schema:
{"message": "<personalized outreach message under 80 words>"}"""


# ── Function 1: build_user_prompt ─────────────────────────


def build_user_prompt(lead: dict) -> str:
    """Build a context-rich prompt for the LLM from lead data.

    Args:
        lead: Lead dict from Supabase leads table.

    Returns:
        Formatted prompt string for the user message.
    """
    email_status = "✅ Email available" if (
        lead.get("email")
        or (isinstance(lead.get("emails"), list) and len(lead["emails"]) > 0)
    ) else "No email"

    phone_status = "✅ Phone available" if (
        (lead.get("phone") or "").strip()
    ) else "No phone"

    social_parts = []
    if lead.get("instagram_url"):
        social_parts.append("Instagram")
    if lead.get("facebook_url"):
        social_parts.append("Facebook")
    social_status = f"Has social: {', '.join(social_parts)}" if social_parts else "No social media found"

    category = lead.get("category") or ""
    category_line = f"\nCategory: {category}" if category else ""

    business_type = lead.get("business_type") or "Unknown"
    rating = lead.get("rating", 0) or 0
    reviews_count = lead.get("reviews_count", 0) or 0

    return f"""Business: {lead['name']}
Type: {business_type}{category_line}
Rating: {rating} ({reviews_count} reviews)
Contact: {email_status} | {phone_status}
Social: {social_status}
Address: {lead['address']}

Write a personalized outreach message for this business (they have NO website)."""


# ── Function 2: call_openrouter ───────────────────────────


async def call_openrouter(creds: dict, lead: dict, retries: int = 2, system_prompt: str = SYSTEM_PROMPT) -> str:
    """Call the OpenRouter chat completions API to generate an outreach message.

    Args:
        creds: Credentials dict containing OPENROUTER_API_KEY and optionally
               OPENROUTER_MODEL.
        lead: Lead dict passed to build_user_prompt().
        retries: Max number of retry attempts (default 2).
        system_prompt: System prompt instructions for OpenRouter (default: SYSTEM_PROMPT).

    Returns:
        The generated message string (≤100 words).

    Raises:
        RuntimeError: On auth errors (401/403) or exhausted retries.
    """
    api_key = creds.get("OPENROUTER_API_KEY", "")
    if not api_key:
        raise RuntimeError(
            "Missing OPENROUTER_API_KEY in credentials"
        )

    model = creds.get("OPENROUTER_MODEL", "") or DEFAULT_MODEL
    user_prompt = build_user_prompt(lead)

    body = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "response_format": {"type": "json_object"},
        "max_tokens": 300,
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://clienthunter-pro.local",
        "X-Title": "ClientHunter Pro",
    }

    last_error: Exception | None = None

    for attempt in range(retries + 1):
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    OPENROUTER_API_URL,
                    json=body,
                    headers=headers,
                ) as resp:
                    if not resp.ok:
                        text = await resp.text()
                        # 401/403: auth errors — throw immediately, no retry
                        if resp.status in (401, 403):
                            raise RuntimeError(
                                f"Auth error {resp.status}: {text}"
                            )
                        raise RuntimeError(
                            f"API error {resp.status}: {text}"
                        )

                    data = await resp.json()

            # ── Parse response ────────────────────────────
            content = (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content")
            )
            if not isinstance(content, str):
                raise RuntimeError(
                    "Missing or invalid content in response"
                )

            parsed = json.loads(content)
            if not isinstance(parsed, dict):
                raise RuntimeError("Response is not a JSON object")

            message = parsed.get("message")
            if not isinstance(message, str) or not message.strip():
                raise RuntimeError(
                    f"Invalid message field in response: {message!r}"
                )

            # Validate ≤100 words
            word_count = len(message.strip().split())
            if word_count > 100:
                raise RuntimeError(
                    f"Message exceeds 100 words: {word_count} words"
                )

            return message.strip()

        except RuntimeError as exc:
            # Re-raise auth errors immediately — no retry
            if "Auth error" in str(exc):
                raise
            last_error = exc
            if attempt < retries:
                is_rate_limit = "429" in str(exc)
                wait_ms = 5000 * (attempt + 1) if is_rate_limit else 1000 * (attempt + 1)
                logger.warning(
                    "OpenRouter attempt %d/%d failed: %s — retrying in %dms",
                    attempt + 1, retries + 1, exc, wait_ms,
                )
                await asyncio.sleep(wait_ms / 1000)

        except (aiohttp.ClientError, json.JSONDecodeError) as exc:
            last_error = exc
            if attempt < retries:
                wait_ms = 1000 * (attempt + 1)
                logger.warning(
                    "OpenRouter attempt %d/%d network/parse error: %s — retrying in %dms",
                    attempt + 1, retries + 1, exc, wait_ms,
                )
                await asyncio.sleep(wait_ms / 1000)

    raise RuntimeError(
        f"OpenRouter failed after {retries + 1} attempts: {last_error}"
    )


# ── Function 3: run_ai_stage ──────────────────────────────


def _sort_key_no_website_first(lead: dict):
    """Sort key: no-website first, then has-email, then rating desc, reviews desc."""
    no_website = 0 if lead.get("website") else 1
    has_email = 1 if lead.get("email") else 0
    rating = lead.get("rating", 0) or 0
    reviews_count = lead.get("reviews_count", 0) or 0
    # Negate numeric fields for descending sort
    return (-no_website, -has_email, -rating, -reviews_count)


async def run_ai_stage(creds: dict) -> dict:
    """Generate AI outreach messages for all scored leads without a message.

    - Fetches leads with status='scored' AND (message IS NULL OR message = '')
    - Prioritizes: no-website → has-email → rating desc → reviews_count desc
    - Updates each lead with the generated message (status stays 'scored')
    - Failed leads get status='failed'
    - Waits AI_REQUEST_DELAY_MS between requests (default 2000ms)

    Args:
        creds: Credentials dict with Supabase keys and OPENROUTER_API_KEY.

    Returns:
        {"messaged": int, "failed": int}
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    # ── Fetch eligible leads ──────────────────────────────
    # Leads that are scored but don't yet have an outreach message
    result = await (
        db.table("leads")
        .select("*")
        .eq("status", "scored")
        .or_("message.is.null,message.eq.")
        .execute()
    )
    leads = result.data or []
    logger.info(
        "AI stage: found %d scored leads without messages", len(leads)
    )

    if not leads:
        return {"messaged": 0, "failed": 0}

    # Fetch the dynamic outreach system prompt
    system_prompt = SYSTEM_PROMPT
    try:
        result_prompt = await db.table("outreach_settings").select("value").eq("key", "system_prompt").maybe_single().execute()
        if result_prompt and result_prompt.data:
            system_prompt = result_prompt.data["value"]
            logger.info("Outreach dynamic system prompt resolved from database.")
    except Exception as exc:
        logger.error("Failed to fetch custom outreach system prompt, falling back to default: %s", exc)

    # ── Prioritise leads ──────────────────────────────────
    leads.sort(key=_sort_key_no_website_first)

    # ── Pace delay ────────────────────────────────────────
    delay_ms = int(creds.get("AI_REQUEST_DELAY_MS", DEFAULT_AI_REQUEST_DELAY_MS) or DEFAULT_AI_REQUEST_DELAY_MS)
    delay_s = delay_ms / 1000

    messaged = 0
    failed = 0

    for i, lead in enumerate(leads):
        lead_id = lead.get("id")
        lead_name = lead.get("name", "unknown")

        try:
            message = await call_openrouter(creds, lead, system_prompt=system_prompt)

            # ── Success: save message, keep status='scored' ───
            await (
                db.table("leads")
                .update({
                    "message": message,
                    "processed_at": datetime.now().isoformat(),
                })
                .eq("id", lead_id)
                .execute()
            )
            logger.info("✓ %s — message generated", lead_name)
            messaged += 1

        except Exception as exc:
            logger.error(
                "✗ %s (%s) — message generation failed: %s",
                lead_name, lead_id, exc,
            )
            try:
                await (
                    db.table("leads")
                    .update({
                        "status": "failed",
                        "processed_at": datetime.now().isoformat(),
                    })
                    .eq("id", lead_id)
                    .execute()
                )
            except Exception as update_exc:
                logger.error(
                    "Failed to mark lead %s as failed: %s", lead_id, update_exc
                )
            failed += 1

        # ── Pace delay between requests (skip after last) ──
        if i < len(leads) - 1:
            await asyncio.sleep(delay_s)

    logger.info(
        "AI stage done: %d messaged, %d failed", messaged, failed
    )
    return {"messaged": messaged, "failed": failed}
