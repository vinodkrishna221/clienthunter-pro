"""FastAPI backend for the OutboundAI dashboard."""

import asyncio
import base64
import json
import logging
import os
import random
import ssl
import time
import certifi
import aiohttp
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel

_orig_ssl = ssl.create_default_context
def _certifi_ssl(purpose=ssl.Purpose.SERVER_AUTH, **kwargs):
    if not kwargs.get("cafile") and not kwargs.get("capath") and not kwargs.get("cadata"):
        kwargs["cafile"] = certifi.where()
    return _orig_ssl(purpose, **kwargs)
ssl.create_default_context = _certifi_ssl

from db import (
    SENSITIVE_KEYS, _adb, _creds_to_url_key,
    cancel_appointment, clear_errors, create_campaign, delete_campaign,
    get_all_appointments, get_all_calls, get_all_campaigns, get_all_settings,
    get_all_agent_profiles, get_agent_profile, create_agent_profile, update_agent_profile,
    delete_agent_profile, set_default_agent_profile, get_calls_by_phone, get_campaign,
    get_contacts, get_errors, get_logs, get_setting, get_stats, init_db, log_error,
    save_settings, set_setting, update_call_notes, update_campaign_run_stats,
    update_campaign_status,
)
from prompts import DEFAULT_SYSTEM_PROMPT
from agent_launcher import launch_agent_for_call, get_active_agent_count, get_active_agents, MAX_CONCURRENT_AGENTS
from pipeline_scraper import start_apify_run, fetch_and_save_leads, check_existing_leads
from pipeline_orchestrator import run_full_pipeline

load_dotenv(".env", override=True)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("server")

init_db()

app = FastAPI(title="OutboundAI Dashboard", version="1.0.0")

# Enable CORS to allow the frontend to connect securely
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Per-request credentials model ─────────────────────────

class UserCredentials(BaseModel):
    """User-provided credentials passed per-request.
    In SaaS mode every request carries its own credentials —
    no shared global state via os.environ."""
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_KEY: str = ""
    LIVEKIT_URL: str = ""
    LIVEKIT_API_KEY: str = ""
    LIVEKIT_API_SECRET: str = ""
    GOOGLE_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.1-flash-live-preview"
    GEMINI_TTS_VOICE: str = "Aoede"
    VOBIZ_SIP_DOMAIN: str = ""
    VOBIZ_USERNAME: str = ""
    VOBIZ_PASSWORD: str = ""
    VOBIZ_OUTBOUND_NUMBER: str = ""
    OUTBOUND_TRUNK_ID: str = ""
    DEFAULT_TRANSFER_NUMBER: str = ""
    DEEPGRAM_API_KEY: str = ""
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""
    CALCOM_API_KEY: str = ""
    CALCOM_EVENT_TYPE_ID: str = ""
    CALCOM_TIMEZONE: str = "Asia/Kolkata"

    class Config:
        extra = "allow"  # Accept any additional credential keys

    def get(self, key: str, default: str = "") -> str:
        """Dict-like access to credentials."""
        return getattr(self, key, default) or default


def eff_from_creds(creds: UserCredentials, key: str) -> str:
    """Read a credential value from the per-request UserCredentials object.
    Replaces the old eff() which fell back to os.environ — the SaaS bug."""
    return creds.get(key, "")


def _creds_dict(creds: UserCredentials) -> dict:
    """Convert UserCredentials to a plain dict for passing to db functions."""
    return creds.dict()


async def enrich_creds(creds_d: dict) -> None:
    """Fetch settings from Supabase and inject them into creds_d."""
    from db import get_all_settings
    db_settings = await get_all_settings(creds_d)
    for k, v in db_settings.items():
        val = v.get("value")
        if val:
            creds_d[k] = val


def _extract_creds_from_header(request: Request) -> dict:
    """Extract credentials from X-Credentials header (base64-encoded JSON).
    Used by GET/DELETE endpoints that cannot accept a request body."""
    header = request.headers.get("x-credentials", "")
    if not header:
        return {}
    try:
        decoded = base64.b64decode(header).decode("utf-8")
        return json.loads(decoded)
    except Exception:
        return {}


# ── Request models ────────────────────────────────────────

class CallRequest(BaseModel):
    phone: str
    lead_name: str = "there"
    business_name: str = "our company"
    service_type: str = "our service"
    system_prompt: Optional[str] = None
    agent_profile_id: Optional[str] = None
    credentials: dict = {}

class AgentProfileRequest(BaseModel):
    name: str
    voice: str = "Aoede"
    model: str = "gemini-3.1-flash-live-preview"
    system_prompt: Optional[str] = None
    enabled_tools: str = "[]"
    is_default: bool = False
    credentials: dict = {}

class PromptRequest(BaseModel):
    prompt: str
    credentials: dict = {}

class SettingsRequest(BaseModel):
    settings: dict
    credentials: dict = {}

class NotesRequest(BaseModel):
    notes: str
    credentials: dict = {}

class CampaignRequest(BaseModel):
    name: str
    contacts: list
    schedule_type: str = "once"
    schedule_time: str = "09:00"
    call_delay_seconds: int = 3
    system_prompt: Optional[str] = None
    agent_profile_id: Optional[str] = None
    credentials: dict = {}

class RunCampaignRequest(BaseModel):
    credentials: dict = {}

class TrunkRequest(BaseModel):
    credentials: dict = {}

class StatusRequest(BaseModel):
    status: str
    credentials: dict = {}

class PipelineStartRequest(BaseModel):
    location: str
    businessType: str
    skipScrape: bool = False
    variables: dict = {}

class PipelineCheckRequest(BaseModel):
    location: str
    businessType: str
    variables: dict = {}

class PipelineWebhookPayload(BaseModel):
    runId: str = ""
    datasetId: str = ""
    status: str = ""
    businessType: str = ""
    location: str = ""
    variables: dict = {}

class PipelineStatusRequest(BaseModel):
    variables: dict = {}


# ── Dashboard ─────────────────────────────────────────────

@app.get("/", response_class=HTMLResponse)
async def serve_dashboard():
    html_path = Path(__file__).parent / "ui" / "index.html"
    if html_path.exists():
        return HTMLResponse(content=html_path.read_text(encoding="utf-8"))
    return HTMLResponse("<h1>Dashboard not found</h1>", status_code=404)


# ── Call dispatch ─────────────────────────────────────────

@app.post("/api/call")
async def api_dispatch_call(req: CallRequest):
    creds = UserCredentials(**req.credentials)
    creds_d = _creds_dict(creds)
    await enrich_creds(creds_d)
    
    url    = creds_d.get("LIVEKIT_URL")
    key    = creds_d.get("LIVEKIT_API_KEY")
    secret = creds_d.get("LIVEKIT_API_SECRET")

    if not all([url, key, secret]):
        raise HTTPException(400, "LiveKit credentials not configured.")

    # ── Check agent capacity ─────────────────────────────
    active = await get_active_agent_count()
    if active >= MAX_CONCURRENT_AGENTS:
        raise HTTPException(
            503,
            f"Server at capacity ({active}/{MAX_CONCURRENT_AGENTS} calls). Try again shortly.",
        )

    phone = req.phone.strip()
    if not phone.startswith("+"):
        raise HTTPException(400, "Phone must be in E.164 format: +919876543210")

    # ── Resolve agent profile and prompt ──────────────────
    effective_prompt = req.system_prompt
    agent_profile = None

    if req.agent_profile_id:
        profile = await get_agent_profile(creds_d, req.agent_profile_id)
        if profile:
            agent_profile = profile
            if not effective_prompt and profile.get("system_prompt"):
                effective_prompt = profile["system_prompt"]

    if not effective_prompt:
        effective_prompt = await get_setting(creds_d, "system_prompt", "") or None

    # ── Create room on USER's LiveKit ─────────────────────
    room_name = f"call-{phone.replace('+', '')}-{random.randint(1000, 9999)}"
    try:
        from livekit import api as lk_api
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        session = aiohttp.ClientSession(connector=aiohttp.TCPConnector(ssl=ctx))
        lk = lk_api.LiveKitAPI(url=url, api_key=key, api_secret=secret, session=session)
        await lk.room.create_room(lk_api.CreateRoomRequest(
            name=room_name, empty_timeout=300, max_participants=5))
        await lk.aclose()
        await session.close()
    except Exception as exc:
        logger.error("Room creation error: %s", exc)
        raise HTTPException(500, f"Failed to create LiveKit room: {exc}")

    # ── Spawn isolated agent subprocess ──────────────────
    try:
        result = await launch_agent_for_call(
            credentials=creds_d,
            room_name=room_name,
            phone_number=phone,
            lead_name=req.lead_name,
            business_name=req.business_name,
            service_type=req.service_type,
            system_prompt=effective_prompt,
            agent_profile=agent_profile,
        )
        await log_error(creds_d, "server", f"Call dispatched to {phone}", f"room={room_name}, pid={result['pid']}", "info")
        return {"status": "dispatched", "room": room_name, "phone": phone, "agent_pid": result["pid"]}
    except RuntimeError as exc:
        raise HTTPException(503, str(exc))
    except Exception as exc:
        logger.error("Agent launch error: %s", exc)
        raise HTTPException(500, f"Dispatch failed: {exc}")


# ── Calls ─────────────────────────────────────────────────

@app.get("/api/calls")
async def api_get_calls(request: Request, page: int = 1, limit: int = 20):
    creds_d = _extract_creds_from_header(request)
    return await get_all_calls(creds_d, page=page, limit=limit)

@app.patch("/api/calls/{call_id}/notes")
async def api_update_notes(call_id: str, req: NotesRequest):
    creds_d = req.credentials
    ok = await update_call_notes(creds_d, call_id, req.notes)
    if not ok:
        raise HTTPException(404, "Call not found")
    return {"status": "updated"}


# ── Stats ─────────────────────────────────────────────────

@app.get("/api/stats")
async def api_get_stats(request: Request):
    creds_d = _extract_creds_from_header(request)
    return await get_stats(creds_d)


# ── Appointments ──────────────────────────────────────────

@app.get("/api/appointments")
async def api_get_appointments(request: Request, date: Optional[str] = None):
    creds_d = _extract_creds_from_header(request)
    return await get_all_appointments(creds_d, date_filter=date)

@app.delete("/api/appointments/{appointment_id}")
async def api_cancel_appointment(request: Request, appointment_id: str):
    creds_d = _extract_creds_from_header(request)
    ok = await cancel_appointment(creds_d, appointment_id)
    if not ok:
        raise HTTPException(404, "Appointment not found or already cancelled")
    return {"status": "cancelled"}


# ── Prompt ────────────────────────────────────────────────

@app.get("/api/prompt")
async def api_get_prompt(request: Request):
    creds_d = _extract_creds_from_header(request)
    saved = await get_setting(creds_d, "system_prompt", "")
    return {"prompt": saved or DEFAULT_SYSTEM_PROMPT, "is_custom": bool(saved)}

@app.post("/api/prompt")
async def api_save_prompt(req: PromptRequest):
    creds_d = req.credentials
    await set_setting(creds_d, "system_prompt", req.prompt)
    return {"status": "saved"}

@app.delete("/api/prompt")
async def api_reset_prompt(request: Request):
    creds_d = _extract_creds_from_header(request)
    await set_setting(creds_d, "system_prompt", "")
    return {"status": "reset", "prompt": DEFAULT_SYSTEM_PROMPT}


# ── Settings ──────────────────────────────────────────────

@app.get("/api/settings")
async def api_get_settings(request: Request):
    creds_d = _extract_creds_from_header(request)
    return await get_all_settings(creds_d)

@app.post("/api/settings")
async def api_save_settings(req: SettingsRequest):
    creds_d = req.credentials
    filtered = {k: v for k, v in req.settings.items() if v is not None and v != ""}
    await save_settings(creds_d, filtered)
    # NO MORE os.environ injection — settings are persisted to DB only
    return {"status": "saved", "count": len(filtered)}


# ── SIP trunk setup ──────────────────────────────────────

@app.post("/api/setup/trunk")
async def api_setup_trunk(req: TrunkRequest):
    creds = UserCredentials(**req.credentials)
    creds_d = _creds_dict(creds)
    await enrich_creds(creds_d)
    
    url        = creds_d.get("LIVEKIT_URL")
    key        = creds_d.get("LIVEKIT_API_KEY")
    secret     = creds_d.get("LIVEKIT_API_SECRET")
    sip_domain = creds_d.get("VOBIZ_SIP_DOMAIN")
    username   = creds_d.get("VOBIZ_USERNAME")
    password   = creds_d.get("VOBIZ_PASSWORD")
    phone      = creds_d.get("VOBIZ_OUTBOUND_NUMBER")

    if not all([url, key, secret, sip_domain, username, password, phone]):
        raise HTTPException(400, "Configure LiveKit and Vobiz credentials first.")

    try:
        from livekit import api as lk_api
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        session = aiohttp.ClientSession(connector=aiohttp.TCPConnector(ssl=ctx))
        lk = lk_api.LiveKitAPI(url=url, api_key=key, api_secret=secret, session=session)
        trunk = await lk.sip.create_sip_outbound_trunk(
            lk_api.CreateSIPOutboundTrunkRequest(
                trunk=lk_api.SIPOutboundTrunkInfo(
                    name="Vobiz Outbound Trunk",
                    address=sip_domain,
                    auth_username=username,
                    auth_password=password,
                    numbers=[phone],
                )
            )
        )
        trunk_id = trunk.sip_trunk_id
        await set_setting(creds_d, "OUTBOUND_TRUNK_ID", trunk_id)
        await lk.aclose()
        await session.close()
        return {"status": "created", "trunk_id": trunk_id}
    except Exception as exc:
        raise HTTPException(500, f"Trunk creation failed: {exc}")


# ── Logs ──────────────────────────────────────────────────

@app.get("/api/logs")
async def api_get_logs(request: Request, limit: int = 200, level: Optional[str] = None, source: Optional[str] = None):
    creds_d = _extract_creds_from_header(request)
    return await get_logs(creds_d, level=level, source=source, limit=limit)

@app.delete("/api/logs")
async def api_clear_logs(request: Request):
    creds_d = _extract_creds_from_header(request)
    await clear_errors(creds_d)
    return {"status": "cleared"}


# ── CRM ───────────────────────────────────────────────────

@app.get("/api/crm")
async def api_get_contacts(request: Request):
    creds_d = _extract_creds_from_header(request)
    return {"data": await get_contacts(creds_d)}

@app.get("/api/crm/calls")
async def api_get_contact_calls(request: Request, phone: str = Query(...)):
    creds_d = _extract_creds_from_header(request)
    return {"data": await get_calls_by_phone(creds_d, phone)}


# ── Agent Profiles ────────────────────────────────────────

@app.get("/api/agent-profiles")
async def api_list_agent_profiles(request: Request):
    creds_d = _extract_creds_from_header(request)
    try:
        return await get_all_agent_profiles(creds_d)
    except Exception as exc:
        raise HTTPException(500, str(exc))

@app.post("/api/agent-profiles")
async def api_create_agent_profile(req: AgentProfileRequest):
    creds_d = req.credentials
    try:
        profile_id = await create_agent_profile(
            creds_d, name=req.name, voice=req.voice, model=req.model,
            system_prompt=req.system_prompt, enabled_tools=req.enabled_tools,
            is_default=req.is_default,
        )
        return {"status": "created", "id": profile_id}
    except Exception as exc:
        raise HTTPException(500, str(exc))

@app.get("/api/agent-profiles/{profile_id}")
async def api_get_agent_profile(request: Request, profile_id: str):
    creds_d = _extract_creds_from_header(request)
    profile = await get_agent_profile(creds_d, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    return profile

@app.put("/api/agent-profiles/{profile_id}")
async def api_update_agent_profile(profile_id: str, req: AgentProfileRequest):
    creds_d = req.credentials
    ok = await update_agent_profile(creds_d, profile_id, {
        "name": req.name, "voice": req.voice, "model": req.model,
        "system_prompt": req.system_prompt, "enabled_tools": req.enabled_tools,
        "is_default": 1 if req.is_default else 0,
    })
    if not ok:
        raise HTTPException(404, "Profile not found")
    return {"status": "updated"}

@app.delete("/api/agent-profiles/{profile_id}")
async def api_delete_agent_profile(request: Request, profile_id: str):
    creds_d = _extract_creds_from_header(request)
    ok = await delete_agent_profile(creds_d, profile_id)
    if not ok:
        raise HTTPException(404, "Profile not found")
    return {"status": "deleted"}

@app.post("/api/agent-profiles/{profile_id}/set-default")
async def api_set_default_profile(request: Request, profile_id: str):
    creds_d = _extract_creds_from_header(request)
    try:
        await set_default_agent_profile(creds_d, profile_id)
        return {"status": "default set"}
    except Exception as exc:
        raise HTTPException(500, str(exc))


# ── Campaigns ─────────────────────────────────────────────

async def _run_campaign(campaign_id: str, creds: UserCredentials) -> None:
    """Run a campaign by spawning one agent subprocess per contact."""
    creds_d = _creds_dict(creds)
    await enrich_creds(creds_d)
    campaign = await get_campaign(creds_d, campaign_id)
    if not campaign:
        return
    contacts = json.loads(campaign.get("contacts_json") or "[]")
    if not contacts:
        return
    delay = int(campaign.get("call_delay_seconds") or 3)
    prompt = campaign.get("system_prompt")
    agent_profile_id = campaign.get("agent_profile_id")
    profile = None
    if agent_profile_id:
        profile = await get_agent_profile(creds_d, agent_profile_id)

    # Resolve effective prompt
    if not prompt:
        prompt = await get_setting(creds_d, "system_prompt", "") or None

    ok_count = fail_count = 0
    for i, contact in enumerate(contacts):
        phone = contact.get("phone", "")
        if not phone.startswith("+"):
            fail_count += 1
            continue

        try:
            await launch_agent_for_call(
                credentials=creds_d,
                room_name=f"camp-{campaign_id[:8]}-{phone.replace('+','')}-{random.randint(100,999)}",
                phone_number=phone,
                lead_name=contact.get("lead_name", "there"),
                business_name=contact.get("business_name", "our company"),
                service_type=contact.get("service_type", "our service"),
                system_prompt=prompt,
                agent_profile=profile,
            )
            ok_count += 1
        except RuntimeError:
            # Max concurrent agents reached — stop dispatching further
            logger.warning("Campaign %s: agent capacity reached after %d calls", campaign_id, ok_count)
            fail_count += len(contacts) - i - (0 if ok_count == i else 1)
            break
        except Exception as exc:
            logger.error("Campaign dispatch error for %s: %s", phone, exc)
            fail_count += 1

        if i < len(contacts) - 1:
            await asyncio.sleep(delay)

    await update_campaign_run_stats(creds_d, campaign_id, ok_count, fail_count)
    logger.info("Campaign %s done -- %d dispatched, %d failed", campaign_id, ok_count, fail_count)


@app.post("/api/campaigns")
async def api_create_campaign(req: CampaignRequest):
    if not req.contacts:
        raise HTTPException(400, "contacts list cannot be empty")
    if req.schedule_type != "once":
        raise HTTPException(400, "Only schedule_type 'once' is supported in SaaS mode. Recurring schedules (daily/weekdays) are disabled.")

    creds = UserCredentials(**req.credentials)
    creds_d = _creds_dict(creds)

    campaign_id = await create_campaign(
        creds_d, name=req.name, contacts_json=json.dumps(req.contacts),
        schedule_type=req.schedule_type, schedule_time=req.schedule_time,
        call_delay_seconds=req.call_delay_seconds, system_prompt=req.system_prompt,
        agent_profile_id=req.agent_profile_id,
    )
    campaign = await get_campaign(creds_d, campaign_id)

    asyncio.create_task(_run_campaign(campaign_id, creds))

    return {"status": "created", "campaign_id": campaign_id, "campaign": campaign}

@app.get("/api/campaigns")
async def api_list_campaigns(request: Request):
    creds_d = _extract_creds_from_header(request)
    return await get_all_campaigns(creds_d)

@app.delete("/api/campaigns/{campaign_id}")
async def api_delete_campaign(request: Request, campaign_id: str):
    creds_d = _extract_creds_from_header(request)
    ok = await delete_campaign(creds_d, campaign_id)
    if not ok:
        raise HTTPException(404, "Campaign not found")
    return {"status": "deleted"}

@app.post("/api/campaigns/{campaign_id}/run")
async def api_run_campaign_now(campaign_id: str, req: RunCampaignRequest):
    creds = UserCredentials(**req.credentials)
    creds_d = _creds_dict(creds)
    campaign = await get_campaign(creds_d, campaign_id)
    if not campaign:
        raise HTTPException(404, "Campaign not found")
    asyncio.create_task(_run_campaign(campaign_id, creds))
    return {"status": "dispatching", "campaign_id": campaign_id}

@app.patch("/api/campaigns/{campaign_id}/status")
async def api_update_campaign_status(campaign_id: str, req: StatusRequest):
    creds_d = req.credentials
    if req.status not in ("active", "paused", "completed"):
        raise HTTPException(400, "status must be: active | paused | completed")
    ok = await update_campaign_status(creds_d, campaign_id, req.status)
    if not ok:
        raise HTTPException(404, "Campaign not found")
    return {"status": req.status}


# ── Capacity ──────────────────────────────────────────────

@app.get("/api/capacity")
async def api_get_capacity():
    active = await get_active_agent_count()
    return {
        "active_calls": active,
        "max_calls": MAX_CONCURRENT_AGENTS,
        "available": MAX_CONCURRENT_AGENTS - active,
    }

@app.get("/api/capacity/agents")
async def api_get_active_agents():
    agents = await get_active_agents()
    return {"active": agents, "count": len(agents), "max": MAX_CONCURRENT_AGENTS}


# ── Pipeline ──────────────────────────────────────────────

@app.post("/api/pipeline/start")
async def api_pipeline_start(req: PipelineStartRequest):
    creds = req.variables

    if req.skipScrape:
        # ── Skip-scrape mode: reuse existing leads ────────────
        fake_run_id = f"skip-{int(time.time() * 1000)}"

        url, key = _creds_to_url_key(creds)
        db = await _adb(url, key)

        # Insert pipeline_runs row
        await db.table("pipeline_runs").insert({
            "apify_run_id": fake_run_id,
            "dataset_id": fake_run_id,
            "location": req.location,
            "business_type": req.businessType,
            "stage": "ai",
            "status": "running",
        }).execute()

        # Reset 'scored' leads back to 'new' for this business type
        await db.table("leads").update(
            {"status": "new"}
        ).eq("status", "scored").ilike(
            "business_type", f"%{req.businessType}%"
        ).execute()

        # Fire and forget — run pipeline in background
        asyncio.create_task(
            run_full_pipeline(creds, fake_run_id, skip_scrape=True)
        )

        return {"success": True, "runId": fake_run_id, "skipScrape": True}

    else:
        # ── Normal mode: start Apify scraper ──────────────────
        webhook_url = os.getenv(
            "PIPELINE_WEBHOOK_URL",
            "https://YOUR_RENDER_URL/api/pipeline/webhook/apify"
        )

        result = await start_apify_run(
            creds, req.location, req.businessType, webhook_url
        )

        url, key = _creds_to_url_key(creds)
        db = await _adb(url, key)
        await db.table("pipeline_runs").insert({
            "apify_run_id": result["id"],
            "dataset_id": result["defaultDatasetId"],
            "location": req.location,
            "business_type": req.businessType,
            "stage": "scraping",
            "status": "running",
        }).execute()

        return {
            "success": True,
            "runId": result["id"],
            "datasetId": result["defaultDatasetId"],
        }


@app.post("/api/pipeline/check")
async def api_pipeline_check(req: PipelineCheckRequest):
    creds = req.variables
    result = await check_existing_leads(
        creds,
        req.location.strip().lower(),
        req.businessType.strip().lower()
    )
    return result


@app.post("/api/pipeline/webhook/apify")
async def api_pipeline_webhook_apify(req: PipelineWebhookPayload):
    creds = req.variables

    # Update pipeline_runs
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)
    await db.table("pipeline_runs").update({
        "stage": "processing_webhook",
        "status": "running" if req.status == "SUCCEEDED" else "failed"
    }).eq("dataset_id", req.datasetId).execute()

    if req.status != "SUCCEEDED":
        return {"received": True, "status": "run_failed"}

    # Fetch and save leads from Apify dataset
    leads_count = await fetch_and_save_leads(
        creds, req.datasetId, req.businessType
    )

    # Update pipeline_runs
    await db.table("pipeline_runs").update({
        "stage": "ai", "scraped_count": leads_count
    }).eq("dataset_id", req.datasetId).execute()

    # Run full pipeline in background
    asyncio.create_task(
        run_full_pipeline(creds, req.datasetId)
    )

    return {"received": True, "leads": leads_count}


@app.post("/api/pipeline/status/{run_id}")
async def api_pipeline_status(run_id: str, req: PipelineStatusRequest):
    creds = req.variables
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    # Try matching by apify_run_id first, then dataset_id
    result = await db.table("pipeline_runs").select("*").or_(
        f"apify_run_id.eq.{run_id},dataset_id.eq.{run_id}"
    ).maybe_single().execute()

    if not result or not result.data:
        raise HTTPException(404, "Pipeline run not found")

    run = result.data
    return {
        "stage": run.get("stage"),
        "status": run.get("status"),
        "scraped_count": run.get("scraped_count", 0),
        "scored_count": run.get("scored_count", 0),
        "preview_count": run.get("preview_count", 0),
        "sent_count": run.get("sent_count", 0),
        "failed_count": run.get("failed_count", 0),
        "created_at": run.get("created_at"),
        "completed_at": run.get("completed_at"),
    }
