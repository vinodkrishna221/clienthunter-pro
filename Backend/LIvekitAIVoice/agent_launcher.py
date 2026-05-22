"""
Agent subprocess launcher for SaaS multi-tenant isolation.

Each voice call gets its own isolated subprocess with the user's credentials
set as environment variables. This prevents credential collision between
concurrent calls from different users.
"""

import asyncio
import json
import logging
import os
from typing import Optional

logger = logging.getLogger("agent-launcher")

MAX_CONCURRENT_AGENTS = int(os.getenv("MAX_CONCURRENT_AGENTS", "5"))

# pid -> {"process": Process, "room_name": str, "phone_number": str, ...}
_active_agents: dict[int, dict] = {}


async def _cleanup_finished() -> None:
    """Remove finished processes from the active agents tracker."""
    finished = [pid for pid, info in _active_agents.items()
                if info["process"].returncode is not None]
    for pid in finished:
        info = _active_agents.pop(pid)
        logger.info(
            "Agent process %d finished (room=%s, phone=%s, exit=%s)",
            pid, info.get("room_name"), info.get("phone_number"),
            info["process"].returncode,
        )


async def get_active_agent_count() -> int:
    """Return the number of currently running agent subprocesses."""
    await _cleanup_finished()
    return len(_active_agents)


async def get_active_agents() -> list[dict]:
    """Return metadata for all currently running agent subprocesses."""
    await _cleanup_finished()
    return [
        {
            "pid": pid,
            "room_name": info.get("room_name"),
            "phone_number": info.get("phone_number"),
            "lead_name": info.get("lead_name"),
        }
        for pid, info in _active_agents.items()
    ]


async def launch_agent_for_call(
    credentials: dict,
    room_name: str,
    phone_number: str,
    lead_name: str = "there",
    business_name: str = "our company",
    service_type: str = "our service",
    system_prompt: Optional[str] = None,
    agent_profile: Optional[dict] = None,
) -> dict:
    """
    Spawn an isolated agent subprocess for a single call.

    The subprocess gets its own copy of environment variables with the
    user's credentials. It connects to the user's LiveKit project,
    handles exactly one call, then exits.

    Raises HTTPException-compatible errors if the agent limit is reached.
    """
    # ── Enforce concurrency limit ────────────────────────────────────────
    await _cleanup_finished()
    if len(_active_agents) >= MAX_CONCURRENT_AGENTS:
        raise RuntimeError(
            f"Maximum concurrent agents ({MAX_CONCURRENT_AGENTS}) reached. "
            "Please wait for an active call to finish."
        )

    # ── Build subprocess environment with user's credentials ─────────────
    env = os.environ.copy()
    env.update({
        # LiveKit
        "LIVEKIT_URL":              credentials.get("LIVEKIT_URL", ""),
        "LIVEKIT_API_KEY":          credentials.get("LIVEKIT_API_KEY", ""),
        "LIVEKIT_API_SECRET":       credentials.get("LIVEKIT_API_SECRET", ""),
        # Supabase
        "SUPABASE_URL":             credentials.get("SUPABASE_URL", ""),
        "SUPABASE_SERVICE_KEY":     credentials.get("SUPABASE_SERVICE_KEY", ""),
        # Google / Gemini
        "GOOGLE_API_KEY":           credentials.get("GOOGLE_API_KEY", ""),
        "GEMINI_MODEL":             credentials.get("GEMINI_MODEL", "gemini-3.1-flash-live-preview"),
        "GEMINI_TTS_VOICE":         credentials.get("GEMINI_TTS_VOICE", "Aoede"),
        # SIP / VoBiz
        "VOBIZ_SIP_DOMAIN":         credentials.get("VOBIZ_SIP_DOMAIN", ""),
        "VOBIZ_USERNAME":           credentials.get("VOBIZ_USERNAME", ""),
        "VOBIZ_PASSWORD":           credentials.get("VOBIZ_PASSWORD", ""),
        "VOBIZ_OUTBOUND_NUMBER":    credentials.get("VOBIZ_OUTBOUND_NUMBER", ""),
        "OUTBOUND_TRUNK_ID":        credentials.get("OUTBOUND_TRUNK_ID", ""),
        "DEFAULT_TRANSFER_NUMBER":  credentials.get("DEFAULT_TRANSFER_NUMBER", ""),
        # Deepgram
        "DEEPGRAM_API_KEY":         credentials.get("DEEPGRAM_API_KEY", ""),
        # Twilio
        "TWILIO_ACCOUNT_SID":       credentials.get("TWILIO_ACCOUNT_SID", ""),
        "TWILIO_AUTH_TOKEN":         credentials.get("TWILIO_AUTH_TOKEN", ""),
        "TWILIO_FROM_NUMBER":        credentials.get("TWILIO_FROM_NUMBER", ""),
        # Cal.com
        "CALCOM_API_KEY":           credentials.get("CALCOM_API_KEY", ""),
        "CALCOM_EVENT_TYPE_ID":     credentials.get("CALCOM_EVENT_TYPE_ID", ""),
        "CALCOM_TIMEZONE":          credentials.get("CALCOM_TIMEZONE", "Asia/Kolkata"),
        # S3 (recording uploads)
        "S3_ACCESS_KEY_ID":         credentials.get("S3_ACCESS_KEY_ID", ""),
        "S3_SECRET_ACCESS_KEY":     credentials.get("S3_SECRET_ACCESS_KEY", ""),
        "S3_ENDPOINT_URL":          credentials.get("S3_ENDPOINT_URL", ""),
        "S3_REGION":                credentials.get("S3_REGION", ""),
        "S3_BUCKET":                credentials.get("S3_BUCKET", ""),
        # ── Call metadata (read by agent.py at startup) ──────────────────
        "AGENT_ROOM_NAME":          room_name,
        "AGENT_PHONE_NUMBER":       phone_number,
        "AGENT_LEAD_NAME":          lead_name,
        "AGENT_BUSINESS_NAME":      business_name,
        "AGENT_SERVICE_TYPE":       service_type,
    })

    if system_prompt:
        env["AGENT_SYSTEM_PROMPT"] = system_prompt
    if agent_profile:
        env["AGENT_PROFILE_JSON"] = json.dumps(agent_profile)

    # ── Spawn agent subprocess ───────────────────────────────────────────
    agent_dir = os.path.dirname(os.path.abspath(__file__))
    process = await asyncio.create_subprocess_exec(
        "python", "agent.py",
        env=env,
        cwd=agent_dir,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )

    metadata = {
        "process": process,
        "pid": process.pid,
        "room_name": room_name,
        "phone_number": phone_number,
        "lead_name": lead_name,
    }
    _active_agents[process.pid] = metadata

    logger.info(
        "Agent process %d launched (room=%s, phone=%s, active=%d/%d)",
        process.pid, room_name, phone_number,
        len(_active_agents), MAX_CONCURRENT_AGENTS,
    )

    # Fire-and-forget: log when the process finishes
    asyncio.create_task(_wait_and_log(process, room_name, phone_number))

    return {
        "pid": process.pid,
        "room_name": room_name,
        "phone_number": phone_number,
    }


async def _wait_and_log(process: asyncio.subprocess.Process,
                        room_name: str, phone_number: str) -> None:
    """Wait for a subprocess to finish and log its exit."""
    try:
        stdout, stderr = await process.communicate()
        exit_code = process.returncode
        if exit_code != 0:
            logger.warning(
                "Agent process %d exited with code %d (room=%s)\nstderr: %s",
                process.pid, exit_code, room_name,
                (stderr or b"").decode("utf-8", errors="replace")[-2000:],
            )
        else:
            logger.info("Agent process %d completed successfully (room=%s)", process.pid, room_name)
    except Exception as exc:
        logger.error("Error waiting for agent process %d: %s", process.pid, exc)
    finally:
        # Ensure cleanup even if _wait_and_log is the only reference
        _active_agents.pop(process.pid, None)


async def kill_agent(pid: int) -> bool:
    """Force-kill an agent subprocess by PID. Returns True if found and killed."""
    info = _active_agents.get(pid)
    if not info:
        return False
    try:
        info["process"].kill()
        await info["process"].wait()
        logger.info("Agent process %d killed", pid)
    except Exception as exc:
        logger.error("Failed to kill agent %d: %s", pid, exc)
    finally:
        _active_agents.pop(pid, None)
    return True
