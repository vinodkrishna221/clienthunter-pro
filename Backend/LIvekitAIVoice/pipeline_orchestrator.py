"""pipeline_orchestrator.py — Pipeline coordinator.

Replaces:
  - frontend/src/app/api/pipeline/process/route.ts  (pipeline trigger logic)
  - frontend/src/pipeline/index.ts                  (runFullPipeline)

Exports:
  run_full_pipeline(creds, dataset_id, skip_scrape=False) → None  (async)

Resumability design
-------------------
Each downstream stage function reads leads by *status*, not by run ID:
  - Scoring     reads  status='new'
  - AI          reads  status='scored'  AND  message IS NULL/empty
  - Preview     reads  status='scored'  AND  score >= threshold  AND  message present
  - Outbound    reads  status='ready_to_send'

This means re-triggering the pipeline after a mid-run server restart is always
safe — completed leads are never re-processed and the run continues from
exactly where it left off.

Stage isolation
---------------
Every `pipeline_runs` table update is wrapped in try/except: pass so that:
  - A missing table or row never crashes the pipeline
  - Each stage's own error handling (delete / fail / skip) is self-contained
  - The orchestrator only propagates truly unexpected import/runtime errors
"""

import logging
from datetime import datetime

from pipeline_scorer import run_programmatic_scoring
from pipeline_ai import run_ai_stage
from pipeline_preview import run_preview_stage
from pipeline_outbound import run_outbound_stage

logger = logging.getLogger(__name__)


# ── run_full_pipeline ─────────────────────────────────────


async def run_full_pipeline(
    creds: dict,
    dataset_id: str,
    skip_scrape: bool = False,
) -> None:
    """Run all pipeline stages sequentially for a given dataset / run.

    Stages executed (in order):
      1a. Programmatic scoring  (pipeline_scorer.run_programmatic_scoring)
      1b. AI message generation (pipeline_ai.run_ai_stage)
       2. Preview deployment    (pipeline_preview.run_preview_stage)
       3. Outbound sending      (pipeline_outbound.run_outbound_stage)

    The `pipeline_runs` table is updated at each stage transition so the
    frontend can show real-time progress. All table updates are fire-and-forget
    (try/except: pass) — a missing row or network blip never aborts the run.

    Args:
        creds: Credentials dict containing all required API keys (Supabase,
               OpenRouter, Vercel, Mailgun / WhatsApp, etc.).
        dataset_id: Apify dataset ID (or synthetic skip-scrape run ID) used
                    to identify the matching pipeline_runs row.
        skip_scrape: Reserved for future use. When True the scrape stage was
                     already bypassed by the caller; this function's behaviour
                     is identical regardless of the flag value.

    Returns:
        None. Results are persisted directly to Supabase.
    """
    # Lazy imports to avoid any circular-import risk at module load time.
    from db import _adb, _creds_to_url_key

    url, key = _creds_to_url_key(creds)

    # ── Stage 1a: Programmatic Scoring ────────────────────
    # Signal to the frontend that we have entered the AI/scoring phase.
    try:
        db = await _adb(url, key)
        await (
            db.table("pipeline_runs")
            .update({"stage": "ai"})
            .eq("dataset_id", dataset_id)
            .execute()
        )
    except Exception:
        pass  # Non-fatal — pipeline continues

    scoring_result = await run_programmatic_scoring(creds)
    logger.info("Scoring: %s", scoring_result)

    # ── Stage 1b: AI Message Generation ───────────────────
    ai_result = await run_ai_stage(creds)
    logger.info("AI: %s", ai_result)

    # Update pipeline_runs after scoring + AI are both done.
    try:
        db = await _adb(url, key)
        await (
            db.table("pipeline_runs")
            .update({
                "stage": "preview",
                "scored_count": scoring_result["scored"],
            })
            .eq("dataset_id", dataset_id)
            .execute()
        )
    except Exception:
        pass  # Non-fatal — pipeline continues

    # ── Stage 2: Preview Generation & Deployment ──────────
    preview_result = await run_preview_stage(creds)
    logger.info("Preview: %s", preview_result)

    # Update pipeline_runs before entering outbound.
    try:
        db = await _adb(url, key)
        await (
            db.table("pipeline_runs")
            .update({
                "stage": "outbound",
                "preview_count": preview_result["ready"],
            })
            .eq("dataset_id", dataset_id)
            .execute()
        )
    except Exception:
        pass  # Non-fatal — pipeline continues

    # ── Stage 3: Outbound Sending ─────────────────────────
    outbound_result = await run_outbound_stage(creds)
    logger.info("Outbound: %s", outbound_result)

    # ── Final update — mark the run as complete ───────────
    try:
        db = await _adb(url, key)
        await (
            db.table("pipeline_runs")
            .update({
                "stage": "complete",
                "status": "done",
                "sent_count": outbound_result["sent"],
                "failed_count": (
                    ai_result["failed"]
                    + preview_result["failed"]
                    + outbound_result["failed"]
                ),
                "completed_at": datetime.now().isoformat(),
            })
            .eq("dataset_id", dataset_id)
            .execute()
        )
    except Exception:
        pass  # Non-fatal — result is already persisted on each lead row

    logger.info("✅ Pipeline complete")
