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
import re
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


class APIKeyPool:
    """Manages parsing, rotation, and health/validation state of OpenRouter API keys.

    Note: This class is not thread-safe or safe for concurrent asyncio tasks
    calling get_next_key() simultaneously, as current_index incrementing and
    unhealthy list updates are not protected by locks. Since the current lead
    processing pipeline runs sequentially (one lead at a time), this is safe
    for current usage.
    """

    def __init__(self, raw_keys: str):
        # Support both comma and semicolon split, trim whitespace
        self.keys = [k.strip() for k in raw_keys.replace(";", ",").split(",") if k.strip()]
        if not self.keys:
            raise RuntimeError("Missing or empty OPENROUTER_API_KEY in credentials. Please add at least one API key.")
        self.unhealthy_keys = set()  # Keys temporarily rate-limited (429/402)
        self.invalid_keys = set()    # Keys permanently invalid (401/403)
        self.current_index = 0

    def get_next_key(self) -> str | None:
        """Get the next healthy, valid API key in a round-robin manner."""
        active_keys = [k for k in self.keys if k not in self.unhealthy_keys and k not in self.invalid_keys]
        if not active_keys:
            # If all are marked unhealthy, fallback to trying them again as a last resort,
            # but keep invalid ones excluded.
            active_keys = [k for k in self.keys if k not in self.invalid_keys]
            if not active_keys:
                return None
            self.unhealthy_keys.clear()
            logger.info("All API keys were marked unhealthy. Resetting unhealthy key pool to try again.")

        key = active_keys[self.current_index % len(active_keys)]
        self.current_index += 1
        return key

    def mark_unhealthy(self, key: str):
        """Temporarily mark a key as unhealthy (rate limited or quota limit)."""
        if key in self.keys and key not in self.unhealthy_keys:
            self.unhealthy_keys.add(key)
            masked = f"{key[:8]}...{key[-4:]}" if len(key) > 12 else "..."
            logger.warning("API key %s marked UNHEALTHY (rate limited/quota limit).", masked)

    def mark_invalid(self, key: str):
        """Permanently mark a key as invalid/revoked."""
        if key in self.keys and key not in self.invalid_keys:
            self.invalid_keys.add(key)
            masked = f"{key[:8]}...{key[-4:]}" if len(key) > 12 else "..."
            logger.error("API key %s marked INVALID (auth error/revoked).", masked)


def _robust_extract_message(content: str) -> str:
    """Robustly extract the outreach message from the model response content.

    Handles:
    - Clean JSON objects
    - JSON enclosed in markdown fences (```json ... ```)
    - Incomplete/cut-off JSON objects due to max_tokens limits (e.g., missing closing quotes/braces)
    - Raw plain text outreach messages (not wrapped in JSON at all)
    """
    if not isinstance(content, str):
        raise RuntimeError("Missing or invalid content in response")

    cleaned = content.strip()

    # 1. Strip markdown code block wrapper if present
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
        cleaned = cleaned.strip()

    # 2. Try parsing as standard JSON
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            # Check for standard keys
            for key in ["message", "text", "outreach", "content"]:
                if key in parsed and isinstance(parsed[key], str) and parsed[key].strip():
                    return parsed[key].strip()
            # If it's a dict with a single string value, use it
            string_vals = [v for v in parsed.values() if isinstance(v, str) and v.strip()]
            if len(string_vals) == 1:
                return string_vals[0].strip()
    except json.JSONDecodeError:
        pass

    # 3. Try rescuing from incomplete/cut-off JSON (e.g. if cut off by max_tokens)
    # Search for "message" key pattern
    message_pattern = r'"message"\s*:\s*"(.*?)(?:"\s*\}?\s*$|\s*$)'
    match = re.search(message_pattern, cleaned, re.DOTALL)
    if match:
        extracted = match.group(1).strip()
        try:
            # Wrap in double quotes and load as JSON to handle escapes correctly
            return json.loads(f'"{extracted}"')
        except Exception:
            # Fallback to cleaning up manually
            # Unescape single quotes, double quotes, newlines, etc.
            extracted = extracted.replace('\\"', '"').replace('\\\'', "'").replace('\\n', '\n').replace('\\t', '\t')
            return extracted

    # 4. If it doesn't look like JSON at all (doesn't start with { or contain "message"),
    # and has a reasonable length, assume it is the raw message text.
    if not cleaned.startswith("{") and len(cleaned) > 10:
        return cleaned

    raise RuntimeError("Could not extract a valid outreach message from the response content")


def _gracefully_truncate_message(message: str, max_words: int = 95) -> str:
    """Gracefully truncate outreach message to complete sentences under max_words."""
    words = message.strip().split()
    if len(words) <= max_words:
        return message.strip()

    # Try to split by sentence boundaries (. ! ?) followed by whitespace
    sentences = re.split(r'(?<=[.!?])\s+', message.strip())

    current_words = []
    current_sentences = []
    for sentence in sentences:
        s_words = sentence.split()
        if len(current_words) + len(s_words) <= max_words:
            current_words.extend(s_words)
            current_sentences.append(sentence)
        else:
            break

    if current_sentences:
        truncated = " ".join(current_sentences)
        logger.warning(
            "Message was too long (%d words), gracefully truncated to complete sentences under %d words (%d words).",
            len(words), max_words, len(truncated.split())
        )
        return truncated

    # Fallback to hard word truncation if even the first sentence is too long
    hard_truncated = " ".join(words[:max_words])
    if not hard_truncated.endswith(('.', '!', '?')):
        hard_truncated += "..."
    logger.warning(
        "Message was too long and first sentence exceeded limit. Hard truncated to %d words.",
        max_words
    )
    return hard_truncated


async def call_openrouter(
    creds: dict,
    lead: dict,
    retries: int = 2,
    system_prompt: str = SYSTEM_PROMPT,
    session: aiohttp.ClientSession | None = None,
    key_pool: APIKeyPool | None = None
) -> str:
    """Call the OpenRouter chat completions API to generate an outreach message.

    Args:
        creds: Credentials dict containing OPENROUTER_API_KEY and optionally
               OPENROUTER_MODEL.
        lead: Lead dict passed to build_user_prompt().
        retries: Max number of retry attempts (default 2).
        system_prompt: System prompt instructions for OpenRouter (default: SYSTEM_PROMPT).
        session: Shared aiohttp.ClientSession for connection pooling.
        key_pool: Shared APIKeyPool instance for key rotation.

    Returns:
        The generated message string (≤100 words).

    Raises:
        RuntimeError: On auth errors (401/403) or exhausted retries.
    """
    if key_pool is None:
        raw_keys = creds.get("OPENROUTER_API_KEY", "")
        key_pool = APIKeyPool(raw_keys)

    # Scale retries based on pool size to ensure all healthy keys can be tried
    active_key_count = len([k for k in key_pool.keys if k not in key_pool.invalid_keys])
    retries = max(retries, active_key_count - 1)

    model = creds.get("OPENROUTER_MODEL", "") or DEFAULT_MODEL
    user_prompt = build_user_prompt(lead)

    # Append a strict length constraint reminder to the end of the system prompt
    formatted_system_prompt = system_prompt.rstrip() + (
        "\n\nCRITICAL: The outreach message inside 'message' must be strictly under 80 words. "
        "Keep it concise, punchy, and conversational."
    )

    body = {
        "model": model,
        "messages": [
            {"role": "system", "content": formatted_system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "response_format": {"type": "json_object"},
        "max_tokens": 300,
    }

    headers = {
        "Content-Type": "application/json",
        "HTTP-Referer": "https://clienthunter-pro.local",
        "X-Title": "ClientHunter Pro",
    }

    last_error: Exception | None = None

    for attempt in range(retries + 1):
        api_key = key_pool.get_next_key()
        if not api_key:
            raise RuntimeError(
                "No valid or active OpenRouter API keys available in the pool."
            )

        masked_key = f"{api_key[:8]}...{api_key[-4:]}" if len(api_key) > 12 else "..."
        headers["Authorization"] = f"Bearer {api_key}"

        try:
            local_session = session is None
            current_session = session if not local_session else aiohttp.ClientSession()

            try:
                async with current_session.post(
                    OPENROUTER_API_URL,
                    json=body,
                    headers=headers,
                ) as resp:
                    if resp.status in (401, 403):
                        key_pool.mark_invalid(api_key)
                        text = await resp.text()
                        raise RuntimeError(f"Auth error {resp.status}: {text}")

                    if resp.status in (429, 402):
                        key_pool.mark_unhealthy(api_key)
                        text = await resp.text()
                        raise RuntimeError(f"Rate/Quota limit error {resp.status}: {text}")

                    if not resp.ok:
                        text = await resp.text()
                        raise RuntimeError(f"API error {resp.status}: {text}")

                    data = await resp.json()
                    if isinstance(data, dict) and "error" in data:
                        err = data["error"]
                        err_msg = err.get("message") if isinstance(err, dict) else str(err)
                        err_msg_lower = err_msg.lower()
                        if "rate limit" in err_msg_lower or "quota" in err_msg_lower or "credits" in err_msg_lower:
                            key_pool.mark_unhealthy(api_key)
                        raise RuntimeError(f"OpenRouter API error: {err_msg}")
            finally:
                if local_session:
                    await current_session.close()

            # ── Parse response ────────────────────────────
            content = (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content")
            )

            message = _robust_extract_message(content)

            # Gracefully truncate if message exceeds 100 words (spec limit)
            message = _gracefully_truncate_message(message, max_words=95)
            return message

        except json.JSONDecodeError as exc:
            last_error = exc
            if attempt < retries:
                wait_ms = 1000 * (attempt + 1)
                logger.warning(
                    "OpenRouter attempt %d/%d network/parse error on key %s: %s — retrying in %dms",
                    attempt + 1, retries + 1, masked_key, exc, wait_ms,
                )
                await asyncio.sleep(wait_ms / 1000)

        except aiohttp.ClientError as exc:
            last_error = exc
            if attempt < retries:
                wait_ms = 1000 * (attempt + 1)
                logger.warning(
                    "OpenRouter attempt %d/%d network/parse error on key %s: %s — retrying in %dms",
                    attempt + 1, retries + 1, masked_key, exc, wait_ms,
                )
                await asyncio.sleep(wait_ms / 1000)

        except RuntimeError as exc:
            last_error = exc
            if "Auth error" in str(exc):
                if attempt < retries:
                    logger.warning(
                        "OpenRouter attempt %d/%d auth failure on key %s: %s — trying next key immediately",
                        attempt + 1, retries + 1, masked_key, exc,
                    )
                    continue
                raise

            if attempt < retries:
                is_rate_limit = "429" in str(exc) or "402" in str(exc)
                wait_ms = 5000 * (attempt + 1) if is_rate_limit else 1000 * (attempt + 1)
                logger.warning(
                    "OpenRouter attempt %d/%d failed on key %s: %s — retrying in %dms",
                    attempt + 1, retries + 1, masked_key, exc, wait_ms,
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

    # Initialize API key pool
    raw_keys = creds.get("OPENROUTER_API_KEY", "")
    key_pool = APIKeyPool(raw_keys)

    # ── Pace delay ────────────────────────────────────────
    delay_ms = int(creds.get("AI_REQUEST_DELAY_MS", DEFAULT_AI_REQUEST_DELAY_MS) or DEFAULT_AI_REQUEST_DELAY_MS)
    delay_s = delay_ms / 1000

    messaged = 0
    failed = 0

    async with aiohttp.ClientSession() as session:
        for i, lead in enumerate(leads):
            lead_id = lead.get("id")
            lead_name = lead.get("name", "unknown")

            try:
                message = await call_openrouter(
                    creds,
                    lead,
                    system_prompt=system_prompt,
                    session=session,
                    key_pool=key_pool
                )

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
