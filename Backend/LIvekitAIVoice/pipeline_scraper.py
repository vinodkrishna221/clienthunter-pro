"""pipeline_scraper.py — Apify Google Maps scraper integration.

Replaces:
  - frontend/src/scraper/client.ts   (fetchLeads)
  - frontend/src/scraper/index.ts    (runScrape / batch upsert)
  - frontend/src/app/api/pipeline/start/route.ts  (Apify trigger)
  - frontend/src/app/api/webhooks/apify/route.ts   (webhook handler)

Exports:
  start_apify_run(creds, location, business_type, webhook_url) → dict
  fetch_and_save_leads(creds, dataset_id, business_type) → int
  check_existing_leads(creds, location, business_type) → dict
"""

import base64
import json
import logging
from datetime import datetime, timezone

import aiohttp

from db import _adb, _creds_to_url_key

logger = logging.getLogger(__name__)

# ── Constants ─────────────────────────────────────────────

APIFY_ACTOR_ID = "nwua9Gu5YrADL7ZDj"
APIFY_BASE_URL = "https://api.apify.com/v2"
UPSERT_BATCH_SIZE = 100


# ── Function 1: start_apify_run ──────────────────────────


async def start_apify_run(
    creds: dict,
    location: str,
    business_type: str,
    webhook_url: str,
) -> dict:
    """Start the Apify Google Maps scraper actor asynchronously.

    Args:
        creds: Credentials dict containing APIFY_API_TOKEN and Supabase keys.
        location: Geographic query, e.g. "Hyderabad".
        business_type: Search term, e.g. "interior designer".
        webhook_url: URL that Apify will POST to on completion/failure.

    Returns:
        {"id": "<run_id>", "defaultDatasetId": "<dataset_id>"}
    """
    api_token = creds.get("APIFY_API_TOKEN", "")
    if not api_token:
        raise ValueError("Missing APIFY_API_TOKEN in credentials")

    # ── Build webhook payload template ────────────────────
    # Credentials are embedded so the webhook handler can access
    # Supabase without global state (SaaS multi-tenant pattern).
    credentials_json = json.dumps(creds)

    webhook_config = [
        {
            "eventTypes": ["ACTOR.RUN.SUCCEEDED"],
            "requestUrl": webhook_url,
            "shouldInterpolateStrings": True,
            "payloadTemplate": (
                '{"runId": "{{resource.id}}", '
                '"datasetId": "{{resource.defaultDatasetId}}", '
                '"status": "{{resource.status}}", '
                f'"businessType": "{business_type}", '
                f'"location": "{location}", '
                f'"variables": {credentials_json}'
                "}"
            ),
        },
        {
            "eventTypes": [
                "ACTOR.RUN.FAILED",
                "ACTOR.RUN.TIMED_OUT",
                "ACTOR.RUN.ABORTED",
            ],
            "requestUrl": webhook_url,
            "shouldInterpolateStrings": True,
            "payloadTemplate": (
                '{"runId": "{{resource.id}}", '
                '"datasetId": "{{resource.defaultDatasetId}}", '
                '"status": "{{resource.status}}", '
                f'"businessType": "{business_type}", '
                f'"location": "{location}", '
                f'"variables": {credentials_json}'
                "}"
            ),
        },
    ]

    # Base64-encode the webhook JSON for the query parameter
    webhook_json = json.dumps(webhook_config)
    webhook_b64 = base64.urlsafe_b64encode(webhook_json.encode()).decode()

    # ── Build Apify actor run URL ─────────────────────────
    url = (
        f"{APIFY_BASE_URL}/acts/{APIFY_ACTOR_ID}/runs"
        f"?token={api_token}&webhooks={webhook_b64}"
    )

    # ── Actor input ───────────────────────────────────────
    body = {
        "searchStringsArray": [business_type],
        "locationQuery": location,
        "maxCrawledPlacesPerSearch": 100,
        "scrapeContacts": True,
        "scrapeSocialMediaProfiles": {
            "facebooks": True,
            "instagrams": True,
            "youtubes": True,
            "tiktoks": True,
            "twitters": True,
        },
        "maximumLeadsEnrichmentRecords": 10,
        "skipClosedPlaces": True,
        "language": "en",
        "website": "withoutWebsite",
        "placeMinimumStars": "three",
    }

    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(
                url,
                json=body,
                headers={"Content-Type": "application/json"},
            ) as resp:
                if resp.status >= 400:
                    text = await resp.text()
                    logger.error(
                        "Apify start_run failed (%d): %s", resp.status, text
                    )
                    raise RuntimeError(
                        f"Apify API error {resp.status}: {text}"
                    )
                data = await resp.json()
    except aiohttp.ClientError as exc:
        logger.error("Network error starting Apify run: %s", exc)
        raise RuntimeError(f"Network error contacting Apify: {exc}") from exc

    run_data = data.get("data", data)
    return {
        "id": run_data.get("id", ""),
        "defaultDatasetId": run_data.get("defaultDatasetId", ""),
    }


# ── Function 2: fetch_and_save_leads ─────────────────────


def _map_lead(item: dict, business_type: str, now_iso: str) -> dict | None:
    """Map a single Apify dataset item to a Supabase leads row.

    Returns None if the item should be skipped (missing required fields
    or permanently closed).
    """
    # ── Filtering ─────────────────────────────────────────
    title = item.get("title")
    address = item.get("address")
    if not title or not address:
        return None
    if item.get("permanentlyClosed") is True:
        return None
    if item.get("businessStatus") == "PERMANENTLY_CLOSED":
        return None

    # ── Email extraction ──────────────────────────────────
    raw_emails: list[str] = []
    if isinstance(item.get("emails"), list):
        for e in item["emails"]:
            if isinstance(e, str):
                raw_emails.append(e)
            elif isinstance(e, dict) and isinstance(e.get("email"), str):
                raw_emails.append(e["email"])

    primary_email = raw_emails[0] if raw_emails else None
    emails_array = raw_emails if raw_emails else None

    # ── Social media extraction ───────────────────────────
    social = item.get("socialMedia") or {}
    instagram_url = (
        social.get("instagram")
        if isinstance(social.get("instagram"), str)
        else None
    ) or (
        item.get("instagramUrl")
        if isinstance(item.get("instagramUrl"), str)
        else None
    )
    facebook_url = (
        social.get("facebook")
        if isinstance(social.get("facebook"), str)
        else None
    ) or (
        item.get("facebookUrl")
        if isinstance(item.get("facebookUrl"), str)
        else None
    )
    linkedin_url = (
        social.get("linkedin")
        if isinstance(social.get("linkedin"), str)
        else None
    ) or (
        item.get("linkedinUrl")
        if isinstance(item.get("linkedinUrl"), str)
        else None
    )

    # ── Phone ─────────────────────────────────────────────
    raw_phone = item.get("phone", "")
    phone = raw_phone if isinstance(raw_phone, str) else ""

    # ── Review tags ───────────────────────────────────────
    review_tags = None
    if isinstance(item.get("reviewTags"), list):
        review_tags = [
            t for t in item["reviewTags"] if isinstance(t, str)
        ]

    # ── Build row ─────────────────────────────────────────
    try:
        rating = float(item.get("totalScore") or 0)
    except (TypeError, ValueError):
        rating = 0

    try:
        reviews_count = int(item.get("reviewsCount") or 0)
    except (TypeError, ValueError):
        reviews_count = 0

    return {
        "name": title,
        "address": address,
        "phone": phone,
        "email": primary_email,
        "emails": emails_array,
        "instagram_url": instagram_url,
        "facebook_url": facebook_url,
        "linkedin_url": linkedin_url,
        "website": item.get("website") if isinstance(item.get("website"), str) else None,
        "rating": rating,
        "maps_url": item.get("url") if isinstance(item.get("url"), str) else None,
        "business_type": business_type,
        "category": (
            item.get("category")
            if isinstance(item.get("category"), str)
            else (
                item.get("categoryName")
                if isinstance(item.get("categoryName"), str)
                else None
            )
        ),
        "reviews_count": reviews_count,
        "permanently_closed": False,
        "is_claimed": item.get("claimed") if isinstance(item.get("claimed"), bool) else None,
        "price_level": item.get("priceLevel") if isinstance(item.get("priceLevel"), str) else None,
        "opening_hours": item.get("openingHours") if isinstance(item.get("openingHours"), (dict, list)) else None,
        "review_tags": review_tags,
        "last_scraped_at": now_iso,
        "status": "new",
    }


async def fetch_and_save_leads(
    creds: dict,
    dataset_id: str,
    business_type: str,
) -> int:
    """Fetch dataset items from Apify and upsert into Supabase leads table.

    Args:
        creds: Credentials dict containing APIFY_API_TOKEN and Supabase keys.
        dataset_id: Apify dataset ID returned by start_apify_run.
        business_type: Business type label to tag each lead with.

    Returns:
        Number of leads upserted.
    """
    api_token = creds.get("APIFY_API_TOKEN", "")
    if not api_token:
        raise ValueError("Missing APIFY_API_TOKEN in credentials")

    # ── Fetch dataset items ───────────────────────────────
    fetch_url = (
        f"{APIFY_BASE_URL}/datasets/{dataset_id}/items"
        f"?token={api_token}"
    )

    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(fetch_url) as resp:
                if resp.status >= 400:
                    text = await resp.text()
                    logger.error(
                        "Apify dataset fetch failed (%d): %s",
                        resp.status,
                        text,
                    )
                    raise RuntimeError(
                        f"Apify dataset API error {resp.status}: {text}"
                    )
                items = await resp.json()
    except aiohttp.ClientError as exc:
        logger.error("Network error fetching Apify dataset: %s", exc)
        raise RuntimeError(
            f"Network error fetching Apify dataset: {exc}"
        ) from exc

    if not isinstance(items, list):
        logger.warning("Unexpected dataset response type: %s", type(items))
        return 0

    # ── Map and filter ────────────────────────────────────
    now_iso = datetime.now(timezone.utc).isoformat()
    leads: list[dict] = []
    for item in items:
        mapped = _map_lead(item, business_type, now_iso)
        if mapped is not None:
            leads.append(mapped)

    logger.info(
        "Fetched %d items from Apify, %d passed filtering",
        len(items),
        len(leads),
    )

    if not leads:
        return 0

    # ── Batch upsert to Supabase ──────────────────────────
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)
    total_upserted = 0

    for i in range(0, len(leads), UPSERT_BATCH_SIZE):
        batch = leads[i : i + UPSERT_BATCH_SIZE]
        try:
            await db.table("leads").upsert(
                batch, on_conflict="name,address"
            ).execute()
            total_upserted += len(batch)
        except Exception as exc:
            logger.error(
                "Supabase upsert failed for batch %d–%d: %s",
                i,
                i + len(batch),
                exc,
            )
            # Continue with remaining batches rather than failing entirely

    logger.info("Upserted %d leads into Supabase", total_upserted)
    return total_upserted


# ── Function 3: check_existing_leads ─────────────────────


async def check_existing_leads(
    creds: dict,
    location: str,
    business_type: str,
) -> dict:
    """Check if leads already exist for a given location and business type.

    Uses ILIKE for case-insensitive partial matching.

    Args:
        creds: Credentials dict containing Supabase keys.
        location: Location substring to match against address.
        business_type: Business type substring to match.

    Returns:
        {"exists": bool, "count": int}
    """
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    try:
        result = await (
            db.table("leads")
            .select("*", count="exact")
            .ilike("address", f"%{location}%")
            .ilike("business_type", f"%{business_type}%")
            .execute()
        )
        count = result.count if result.count is not None else len(result.data or [])
    except Exception as exc:
        logger.error("check_existing_leads query failed: %s", exc)
        return {"exists": False, "count": 0}

    return {"exists": count > 0, "count": count}
