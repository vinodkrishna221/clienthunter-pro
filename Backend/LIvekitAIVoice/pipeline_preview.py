"""pipeline_preview.py — Preview generation & deployment.

Replaces:
  - frontend/src/preview/index.ts       (runPreview, fetchScoredLeads, processLead)
  - frontend/src/preview/templates.ts   (getTemplateForBusinessType)
  - frontend/src/preview/deployer.ts    (deployToVercel, createDeployment, pollDeploymentReady)

Exports:
  get_template_for_business_type(creds, business_type) → str   (async)
  fill_template(html_content, lead) → str                       (sync)
  deploy_to_vercel(creds, html, lead_id) → str                  (async)
  run_preview_stage(creds) → dict                               (async)
"""

import asyncio
import base64
import logging
from datetime import datetime

import aiohttp

from db import _adb, _creds_to_url_key

logger = logging.getLogger(__name__)

# ── Constants ─────────────────────────────────────────────

VERCEL_API_BASE = "https://api.vercel.com/v13"
DEFAULT_PREVIEW_SCORE_THRESHOLD = 60
POLL_MAX_ATTEMPTS = 30
POLL_DELAY_S = 2.0


# ── Function 1: get_template_for_business_type ────────────


async def get_template_for_business_type(creds: dict, business_type: str) -> str:
    """Look up an HTML template for a given business type with 3-tier fallback.

    Tier 1 — Exact match: queries Supabase using PostgreSQL ANY() operator.
    Tier 2 — Fuzzy match: fetches all templates and checks substring containment.
    Tier 3 — Default fallback: returns the row where is_default = true.

    Args:
        creds: Credentials dict containing Supabase keys.
        business_type: The business type string to look up.

    Returns:
        HTML content string of the matched template.

    Raises:
        RuntimeError: If no template is found (including no default).
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    search_term = (business_type or "").lower().strip()

    # ── Tier 1: Exact match via PostgreSQL ANY() ──────────
    if search_term:
        try:
            result = await (
                db.table("templates")
                .select("html_content")
                .filter("business_types", "cs", f'{{"{ search_term }"}}'.replace(" ", ""))
                .limit(1)
                .execute()
            )
            if result.data:
                logger.info(
                    "Template: exact match found for '%s'", search_term
                )
                return result.data[0]["html_content"]
        except Exception as exc:
            logger.warning(
                "Template exact-match query failed (%s), falling back to fuzzy", exc
            )

    # ── Tier 2: Fuzzy match — fetch all, iterate ──────────
    if search_term:
        try:
            all_result = await (
                db.table("templates")
                .select("html_content, business_types, is_default")
                .execute()
            )
            templates = all_result.data or []

            for tmpl in templates:
                if tmpl.get("is_default"):
                    # Skip default row — that's tier 3
                    continue
                bt_list = tmpl.get("business_types") or []
                for bt_entry in bt_list:
                    bt_lower = (bt_entry or "").lower()
                    # Contains the search term OR the search term contains this entry
                    if bt_lower in search_term or search_term in bt_lower:
                        logger.info(
                            "Template: fuzzy match '%s' → '%s'",
                            search_term, bt_entry,
                        )
                        return tmpl["html_content"]
        except Exception as exc:
            logger.warning(
                "Template fuzzy-match query failed (%s), falling back to default", exc
            )

    # ── Tier 3: Default fallback ──────────────────────────
    try:
        default_result = await (
            db.table("templates")
            .select("html_content")
            .eq("is_default", True)
            .limit(1)
            .execute()
        )
        if default_result.data:
            logger.info(
                "Template: using default fallback for '%s'", search_term
            )
            return default_result.data[0]["html_content"]
    except Exception as exc:
        raise RuntimeError(
            f"Failed to fetch default template: {exc}"
        ) from exc

    raise RuntimeError(
        f"No template found for business type '{business_type}' and no default template exists"
    )


# ── Function 2: fill_template ─────────────────────────────


def fill_template(html_content: str, lead: dict) -> str:
    """Fill HTML template placeholders with lead data.

    Placeholder table:
      {{BUSINESS_NAME}}  → lead["name"]
      {{BUSINESS_TYPE}}  → lead["business_type"] or "Business"
      {{CITY}}           → last comma-separated part of lead["address"], trimmed
      {{PHONE}}          → lead["phone"]
      {{RATING}}         → "{rating}★" if rating > 0, else ""
      {{REVIEWS_COUNT}}  → str(lead["reviews_count"])
      {{SOCIAL_PROOF}}   → "{rating} · {reviews_count} reviews" (non-empty parts only)

    Args:
        html_content: Raw HTML template string with double-brace placeholders.
        lead: Lead dict from the Supabase leads table.

    Returns:
        Filled HTML string ready for deployment.
    """
    # ── Derive city from address ──────────────────────────
    address = lead.get("address") or ""
    parts = address.split(",")
    city = parts[-1].strip() if parts else address

    # ── Rating / reviews display ──────────────────────────
    rating = lead.get("rating", 0) or 0
    reviews_count = lead.get("reviews_count", 0) or 0

    rating_display = f"{rating}★" if rating > 0 else ""
    reviews_display = f"{reviews_count} reviews" if reviews_count > 0 else ""
    social_proof = " · ".join(p for p in [rating_display, reviews_display] if p)

    # ── Perform replacements ──────────────────────────────
    result = html_content
    result = result.replace("{{BUSINESS_NAME}}", lead.get("name") or "")
    result = result.replace("{{BUSINESS_TYPE}}", lead.get("business_type") or "Business")
    result = result.replace("{{CITY}}", city)
    result = result.replace("{{PHONE}}", lead.get("phone") or "")
    result = result.replace("{{RATING}}", rating_display)
    result = result.replace("{{REVIEWS_COUNT}}", str(reviews_count))
    result = result.replace("{{SOCIAL_PROOF}}", social_proof)

    return result


# ── Function 3: deploy_to_vercel ──────────────────────────


async def deploy_to_vercel(creds: dict, html: str, lead_id: str) -> str:
    """Deploy a filled HTML template to Vercel as a static preview site.

    Step 1 — Create deployment via POST /v13/deployments with base64-encoded HTML.
    Step 2 — Poll GET /v13/deployments/{id} until readyState is READY or ERROR.

    Args:
        creds: Credentials dict. Required keys: VERCEL_TOKEN, VERCEL_PROJECT_ID.
               Optional: VERCEL_TEAM_ID.
        html: Filled HTML string to deploy as index.html.
        lead_id: Lead UUID. First 8 chars used as the deployment name suffix.

    Returns:
        Full HTTPS URL of the deployed preview (e.g. "https://xxx.vercel.app").

    Raises:
        RuntimeError: On missing credentials, HTTP errors, ERROR state, or timeout.
    """
    token = creds.get("VERCEL_TOKEN", "")
    project_id = creds.get("VERCEL_PROJECT_ID", "")
    team_id = creds.get("VERCEL_TEAM_ID", "") or None

    if not token:
        raise RuntimeError(
            "Missing VERCEL_TOKEN in credentials"
        )
    if not project_id:
        raise RuntimeError(
            "Missing VERCEL_PROJECT_ID in credentials"
        )

    short_id = lead_id[:8]
    base64_html = base64.b64encode(html.encode("utf-8")).decode("utf-8")

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    # ── Step 1: Create deployment ─────────────────────────
    payload: dict = {
        "name": f"clienthunter-preview-{short_id}",
        "files": [
            {
                "file": "index.html",
                "data": base64_html,
                "encoding": "base64",
            }
        ],
        "projectSettings": {
            "framework": None,
        },
    }
    if team_id:
        payload["teamId"] = team_id

    async with aiohttp.ClientSession() as session:
        async with session.post(
            f"{VERCEL_API_BASE}/deployments",
            json=payload,
            headers=headers,
        ) as resp:
            if not resp.ok:
                error_text = await resp.text()
                raise RuntimeError(
                    f"Vercel deployment creation failed ({resp.status}): {error_text}"
                )
            deploy_data = await resp.json()

    deployment_id = deploy_data.get("id")
    if not deployment_id:
        raise RuntimeError(
            f"Vercel API did not return a deployment ID. Response: {deploy_data}"
        )

    logger.info(
        "Vercel deployment created: id=%s for lead %s", deployment_id, lead_id
    )

    # ── Step 2: Poll for READY ────────────────────────────
    poll_url = f"{VERCEL_API_BASE}/deployments/{deployment_id}"
    if team_id:
        poll_url = f"{poll_url}?teamId={team_id}"

    poll_headers = {"Authorization": f"Bearer {token}"}

    async with aiohttp.ClientSession() as session:
        for attempt in range(1, POLL_MAX_ATTEMPTS + 1):
            async with session.get(poll_url, headers=poll_headers) as resp:
                if not resp.ok:
                    error_text = await resp.text()
                    raise RuntimeError(
                        f"Failed to poll deployment status ({resp.status}): {error_text}"
                    )
                status_data = await resp.json()

            ready_state = status_data.get("readyState", "")

            if ready_state == "READY":
                deployed_url = status_data.get("url", "")
                logger.info(
                    "✓ Vercel deployment READY: https://%s (attempt %d/%d)",
                    deployed_url, attempt, POLL_MAX_ATTEMPTS,
                )
                return f"https://{deployed_url}"

            if ready_state == "ERROR":
                raise RuntimeError(
                    f"Vercel deployment {deployment_id} failed with state: ERROR"
                )

            logger.debug(
                "Polling deployment %s: state=%s (attempt %d/%d)",
                deployment_id, ready_state, attempt, POLL_MAX_ATTEMPTS,
            )

            if attempt < POLL_MAX_ATTEMPTS:
                await asyncio.sleep(POLL_DELAY_S)

    raise RuntimeError(
        f"Vercel deployment {deployment_id} timed out after {POLL_MAX_ATTEMPTS} attempts"
    )


# ── Function 4: run_preview_stage ─────────────────────────


async def run_preview_stage(creds: dict) -> dict:
    """Generate and deploy preview sites for all qualifying scored leads.

    Filtering criteria:
      - status = 'scored'
      - score >= PREVIEW_SCORE_THRESHOLD (default 60, overridable via creds)
      - message IS NOT NULL AND message != ''

    For each qualifying lead:
      1. Look up HTML template via get_template_for_business_type()
      2. Fill template placeholders via fill_template()
      3. Deploy to Vercel via deploy_to_vercel()
      4. UPDATE lead: html_template, preview_url, status='ready_to_send'
      5. On any failure: log the error and continue to next lead

    Args:
        creds: Credentials dict with Supabase, Vercel keys, and optionally
               PREVIEW_SCORE_THRESHOLD.

    Returns:
        {"ready": int, "failed": int}
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    # ── Read score threshold ──────────────────────────────
    raw_threshold = creds.get("PREVIEW_SCORE_THRESHOLD", DEFAULT_PREVIEW_SCORE_THRESHOLD)
    try:
        threshold = int(raw_threshold)
    except (ValueError, TypeError):
        threshold = DEFAULT_PREVIEW_SCORE_THRESHOLD

    logger.info("Preview stage: score threshold = %d", threshold)

    # ── Fetch qualifying leads ────────────────────────────
    # status='scored', score >= threshold, message IS NOT NULL AND message != ''
    result = await (
        db.table("leads")
        .select("*")
        .eq("status", "scored")
        .gte("score", threshold)
        .not_.is_("message", "null")
        .neq("message", "")
        .execute()
    )
    leads = result.data or []
    logger.info(
        "Preview stage: found %d qualifying leads (score >= %d, with message)",
        len(leads), threshold,
    )

    if not leads:
        return {"ready": 0, "failed": 0}

    ready = 0
    failed = 0

    for lead in leads:
        lead_id = lead.get("id", "unknown")
        lead_name = lead.get("name", "unknown")

        try:
            # ── 1. Template lookup ────────────────────────
            business_type = lead.get("business_type") or ""
            html_template = await get_template_for_business_type(creds, business_type)

            # ── 2. Fill placeholders ──────────────────────
            filled_html = fill_template(html_template, lead)

            # ── 3. Deploy to Vercel ───────────────────────
            preview_url = await deploy_to_vercel(creds, filled_html, lead_id)

            # ── 4. Update lead record ─────────────────────
            await (
                db.table("leads")
                .update({
                    "html_template": filled_html,
                    "preview_url": preview_url,
                    "status": "ready_to_send",
                    "processed_at": datetime.now().isoformat(),
                })
                .eq("id", lead_id)
                .execute()
            )

            logger.info(
                "✓ %s — deployed to %s", lead_name, preview_url
            )
            ready += 1

        except Exception as exc:
            logger.error(
                "✗ %s (%s) — preview failed: %s", lead_name, lead_id, exc
            )
            failed += 1
            # Continue to next lead — do NOT halt the stage

    logger.info(
        "Preview stage done: %d ready_to_send, %d failed", ready, failed
    )
    return {"ready": ready, "failed": failed}
