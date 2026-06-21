"""pipeline_outbound.py — Email & WhatsApp outbound sending.

Replaces:
  - frontend/src/outbound/index.ts  (sendEmail, sendWhatsApp, processLead, runOutbound)

Exports:
  normalise_phone_e164(raw) → str                  (sync)
  send_email(creds, lead) → None                   (async)
  send_whatsapp(creds, lead) → None                (async)
  process_outbound_lead(creds, lead) → str         (async)
  run_outbound_stage(creds) → dict                 (async)
"""

import asyncio
import base64
import logging
import re
from datetime import datetime

import aiohttp

from db import _adb, _creds_to_url_key

logger = logging.getLogger(__name__)

# ── Constants ─────────────────────────────────────────────

MAILGUN_API_BASE = "https://api.mailgun.net/v3"
WHATSAPP_API_BASE = "https://graph.facebook.com/v18.0"
DEFAULT_OUTBOUND_DELAY_MS = 30_000  # 30 seconds

# WhatsApp mode: "click_to_chat" (default) skips auto-send,
# "api" uses the official Meta Cloud API (existing code path).
DEFAULT_WHATSAPP_MODE = "click_to_chat"


# ── Function 1: normalise_phone_e164 ──────────────────────


def normalise_phone_e164(raw: str) -> str:
    """Normalise phone to E.164 format for WhatsApp API.

    Rules (exact port from TypeScript normalisePhoneE164):
      - 10 digits       → assume India: +91<digits>
      - 12 digits, starts with '91' → +<digits>
      - > 10 digits     → +<digits>  (international best-effort)
      - anything else   → return raw unchanged

    Args:
        raw: Raw phone string from the leads table.

    Returns:
        E.164-formatted phone string, or raw if normalisation is not possible.
    """
    digits = re.sub(r"\D", "", raw)

    if len(digits) == 10:
        return f"+91{digits}"                          # Indian local

    if len(digits) == 12 and digits.startswith("91"):
        return f"+{digits}"                            # Indian with country code

    if len(digits) > 10:
        return f"+{digits}"                            # International best-effort

    return raw  # return original if can't normalise


# ── Helpers ───────────────────────────────────────────────


def _build_email_body(lead: dict) -> str:
    """Build the plain-text email body from lead data.

    Format (mirrors TypeScript buildEmailContent):
        {message}

        [{rating} · {reviews_count} reviews · Location: {address}]

        View your website preview: {preview_url}

    Context line parts are joined only when non-empty/non-zero.
    """
    message = lead.get("message") or "No message generated."

    # ── Context line (rating, reviews, address) ───────────
    context_parts = []
    rating = lead.get("rating", 0) or 0
    reviews_count = lead.get("reviews_count", 0) or 0
    address = lead.get("address") or ""

    if rating > 0:
        context_parts.append(f"Rating: {rating}★")
    if reviews_count > 0:
        context_parts.append(f"{reviews_count} reviews")
    if address:
        context_parts.append(f"Location: {address}")

    context_line = f"\n\n[{' · '.join(context_parts)}]" if context_parts else ""

    # ── Preview link ──────────────────────────────────────
    preview_url = lead.get("preview_url") or ""
    preview_line = f"\n\nView your website preview: {preview_url}" if preview_url else ""

    return f"{message}{context_line}{preview_line}"


def _build_whatsapp_body(lead: dict) -> str:
    """Build the WhatsApp message body from lead data.

    Format (mirrors TypeScript buildWhatsAppContent):
        {message}

        View your website preview: {preview_url}
    """
    message = lead.get("message") or "No message generated."
    preview_url = lead.get("preview_url") or ""
    preview_line = f"\n\nView your website preview: {preview_url}" if preview_url else ""
    return f"{message}{preview_line}"


# ── Function 2: send_email ────────────────────────────────


async def send_email(creds: dict, lead: dict) -> None:
    """Send an outreach email via Mailgun API.

    Uses HTTP Basic auth: base64("api:" + MAILGUN_API_KEY).
    Sends as multipart/form-data (Mailgun requirement).

    Args:
        creds: Credentials dict. Required: MAILGUN_API_KEY, MAILGUN_DOMAIN.
        lead: Lead dict. Required field: email. Also uses name, message,
              rating, reviews_count, address, preview_url.

    Raises:
        RuntimeError: On missing credentials, missing email, or API error.
    """
    api_key = creds.get("MAILGUN_API_KEY", "")
    domain = creds.get("MAILGUN_DOMAIN", "")

    if not api_key or not domain:
        raise RuntimeError(
            "Missing MAILGUN_API_KEY or MAILGUN_DOMAIN in credentials"
        )

    email_to = lead.get("email") or ""
    if not email_to:
        raise RuntimeError("No email address available for lead")

    lead_name = lead.get("name") or "Unknown"

    # Mailgun expects Basic auth: base64("api:<key>")
    raw_auth = f"api:{api_key}"
    auth_b64 = base64.b64encode(raw_auth.encode("utf-8")).decode("utf-8")

    headers = {"Authorization": f"Basic {auth_b64}"}

    form_data = aiohttp.FormData()
    form_data.add_field("from", f"ClientHunter <mailgun@{domain}>")
    form_data.add_field("to", email_to)
    form_data.add_field("subject", f"Website proposal for {lead_name}")
    form_data.add_field("text", _build_email_body(lead))

    url = f"{MAILGUN_API_BASE}/{domain}/messages"

    async with aiohttp.ClientSession() as session:
        async with session.post(url, data=form_data, headers=headers) as resp:
            if not resp.ok:
                error_text = await resp.text()
                raise RuntimeError(
                    f"Mailgun API error ({resp.status}): {error_text}"
                )

    logger.info("✉ Email sent to %s (%s)", email_to, lead_name)


# ── Function 3: send_whatsapp ─────────────────────────────


async def send_whatsapp(creds: dict, lead: dict) -> None:
    """Send an outreach message via Meta WhatsApp Cloud API v18.0.

    Normalises the phone number to E.164 before sending.

    Args:
        creds: Credentials dict. Required: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID.
        lead: Lead dict. Required field: phone. Also uses message, preview_url.

    Raises:
        RuntimeError: On missing credentials, missing phone, or API error.
    """
    token = creds.get("WHATSAPP_TOKEN", "")
    phone_id = creds.get("WHATSAPP_PHONE_ID", "")

    if not token or not phone_id:
        raise RuntimeError(
            "Missing WHATSAPP_TOKEN or WHATSAPP_PHONE_ID in credentials"
        )

    raw_phone = lead.get("phone") or ""
    if not raw_phone:
        raise RuntimeError("No phone number available for lead")

    e164_phone = normalise_phone_e164(raw_phone)
    lead_name = lead.get("name") or "Unknown"

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    payload = {
        "messaging_product": "whatsapp",
        "to": e164_phone,
        "type": "text",
        "text": {
            "body": _build_whatsapp_body(lead),
        },
    }

    url = f"{WHATSAPP_API_BASE}/{phone_id}/messages"

    async with aiohttp.ClientSession() as session:
        async with session.post(url, json=payload, headers=headers) as resp:
            if not resp.ok:
                error_text = await resp.text()
                raise RuntimeError(
                    f"WhatsApp API error ({resp.status}): {error_text}"
                )

    logger.info("💬 WhatsApp sent to %s (%s)", e164_phone, lead_name)


# ── Function 4: process_outbound_lead ─────────────────────


async def process_outbound_lead(creds: dict, lead: dict) -> str:
    """Send outreach to a single lead via email-first, WhatsApp fallback.

    Flow:
      1. If lead has email → try send_email()
         - On failure: log warning and fall through to WhatsApp
      2. If email not sent → try send_whatsapp() (requires phone)
      3. On any success: UPDATE lead status='sent', sent_date=now()
      4. On total failure: UPDATE lead status='failed'

    Args:
        creds: Credentials dict with Supabase, Mailgun, and/or WhatsApp keys.
        lead: Lead dict from the leads table (status='ready_to_send').

    Returns:
        "sent" if at least one channel succeeded, otherwise "failed".
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    lead_id = lead.get("id", "unknown")
    lead_name = lead.get("name", "unknown")

    try:
        sent_via_email = False

        # ── Channel 1: Email ──────────────────────────────
        if lead.get("email"):
            try:
                await send_email(creds, lead)
                sent_via_email = True
            except Exception as email_exc:
                logger.warning(
                    "Email failed for %s (%s): %s — trying WhatsApp...",
                    lead_name, lead_id, email_exc,
                )

        # ── Channel 2: WhatsApp (fallback or only option) ─
        if not sent_via_email:
            whatsapp_mode = creds.get(
                "WHATSAPP_MODE", DEFAULT_WHATSAPP_MODE
            ) or DEFAULT_WHATSAPP_MODE

            if whatsapp_mode == "click_to_chat":
                # Skip automated WhatsApp — leave lead as ready_to_send
                # so the user can send manually via the dashboard.
                logger.info(
                    "⏭ WhatsApp skipped for %s (click_to_chat mode) "
                    "— use dashboard for manual send",
                    lead_name,
                )
                # Don't mark as sent; leave status unchanged so it
                # shows up in the dashboard for manual action.
                return "skipped"
            else:
                # Official Meta API path (existing code)
                # Will raise if no phone or credentials are missing
                await send_whatsapp(creds, lead)

        # ── Mark as sent ──────────────────────────────────
        await (
            db.table("leads")
            .update({
                "status": "sent",
                "sent_date": datetime.now().isoformat(),
            })
            .eq("id", lead_id)
            .execute()
        )

        logger.info("✓ %s — sent", lead_name)
        return "sent"

    except Exception as exc:
        logger.error(
            "✗ %s (%s) — outbound failed: %s", lead_name, lead_id, exc
        )

        # ── Mark as failed ────────────────────────────────
        try:
            await (
                db.table("leads")
                .update({"status": "failed"})
                .eq("id", lead_id)
                .execute()
            )
        except Exception as update_exc:
            logger.error(
                "Failed to mark lead %s as failed: %s", lead_id, update_exc
            )

        return "failed"


# ── Function 5: run_outbound_stage ────────────────────────


async def run_outbound_stage(creds: dict) -> dict:
    """Process all ready-to-send leads through the outbound channel.

    - Fetches leads with status='ready_to_send'
    - Sends each via email or WhatsApp (email-first)
    - Waits OUTBOUND_DELAY_MS between sends (default 30 000 ms = 30 s)
    - Delay is skipped after the last lead

    Args:
        creds: Credentials dict with Supabase, Mailgun, and/or WhatsApp keys.
               Optional key: OUTBOUND_DELAY_MS (int ms, default 30000).

    Returns:
        {"sent": int, "failed": int}
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    # ── Read pacing delay ─────────────────────────────────
    try:
        delay_ms = int(
            creds.get("OUTBOUND_DELAY_MS", DEFAULT_OUTBOUND_DELAY_MS)
            or DEFAULT_OUTBOUND_DELAY_MS
        )
    except (ValueError, TypeError):
        delay_ms = DEFAULT_OUTBOUND_DELAY_MS
    delay_s = delay_ms / 1000

    # ── Fetch qualifying leads ────────────────────────────
    result = await (
        db.table("leads")
        .select("*")
        .eq("status", "ready_to_send")
        .execute()
    )
    leads = result.data or []
    logger.info(
        "Outbound stage: found %d leads with status='ready_to_send'", len(leads)
    )

    if not leads:
        return {"sent": 0, "failed": 0}

    sent = 0
    failed = 0

    for i, lead in enumerate(leads):
        result_str = await process_outbound_lead(creds, lead)

        if result_str == "sent":
            sent += 1
        elif result_str == "skipped":
            # WhatsApp skipped in click_to_chat mode — not a failure
            pass
        else:
            failed += 1

        # ── Pacing delay — skip after the last lead ───────
        if i < len(leads) - 1:
            logger.info(
                "Waiting %.1fs before next send (%d/%d)...",
                delay_s, i + 1, len(leads),
            )
            await asyncio.sleep(delay_s)

    logger.info(
        "Outbound stage done: %d sent, %d failed", sent, failed
    )
    return {"sent": sent, "failed": failed}
