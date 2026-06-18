# 📊 Technical Specification: Usage Telemetry & Metering System

## 1. Executive Summary

This document details the architectural design and technical specification for the **Usage Telemetry & Metering System** in ClientHunter Pro. The system measures, tracks, aggregates, and persists real-time user usage metrics across the application's three core resource types: **Scraping Operations**, **Voice Calls**, and **Message/Email Sending**.

### Business Objectives
*   **Accurate Billing & Quota Control**: Ensure users are charged precisely for the resources they consume and enforce hard subscription limits in real time.
*   **Usage Analytics & Dashboards**: Provide users and administrators with transparent, detailed insights into usage trends, conversion rates, and operational costs.
*   **Resource Monetization**: Enable credit-based pricing models where different actions consume varying levels of account credits.

### Core Architecture Goals
*   **Accuracy & Reliability**: Telemetry must achieve a 99.999% audit accuracy rate. Double-counting or losing track of usage is unacceptable.
*   **Low Latency Ingestion**: Usage events must be captured asynchronously, imposing sub-millisecond overhead on the critical path of user-facing APIs.
*   **High Availability & Partition Tolerance**: The telemetry ingestion pipeline must remain operational even during database outages or API gateway spikes, using local queuing and dead-letter queue (DLQ) fallbacks.

---

## 2. High-Level Architecture

### Overview
The system employs an **event-driven, decoupled telemetry pipeline**. Client-facing applications and background services generate telemetry events during resource consumption. Instead of writing directly to the primary database, these events are published to a fast, in-memory **Event Queue (Redis)**. A set of dedicated **Telemetry Workers** consume these events, deduct user quotas, update real-time billing counters in **Supabase (PostgreSQL)**, and log audit entries to a partitioned time-series event table.

### System Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Client / User
    participant App as Application Service (Next.js/FastAPI)
    participant Queue as Event Queue (Redis Streams/BullMQ)
    participant Worker as Telemetry Worker (Python/FastAPI Task)
    participant DB as Supabase DB (PostgreSQL)

    User->>App: 1. Trigger Resource Operation (e.g., Start Call/Scrape)
    activate App
    App->>App: 2. Validate Quota (Check billing_counters)
    App->>User: 3. Respond immediately (Operation started asynchronously)
    
    Note over App, Queue: Out-of-band Ingestion (Non-blocking)
    App-->>Queue: 4. Push Telemetry Event (JSON Payload + Idempotency Key)
    deactivate App
    
    activate Queue
    Queue->>Worker: 5. Dequeue Event
    deactivate Queue
    
    activate Worker
    Worker->>DB: 6. Deduct Quota & Log Event (Atomic SQL Upsert)
    activate DB
    DB-->>Worker: 7. Success (Commit transaction)
    deactivate DB
    
    alt If Transaction Fails (Database Offline / Conflict)
        Worker->>Queue: 8. Retry with Exponential Backoff
    else If Retries Exhausted
        Worker->>Queue: 9. Route to Dead-Letter Queue (DLQ) & Alert
    end
    deactivate Worker
```

### Core Components

1.  **Application Services (FastAPI Backend / Next.js Frontend)**:
    *   **FastAPI Pipeline Endpoints**: Coordinate Apify scraper, OpenRouter AI scoring, and Vercel preview deploys.
    *   **LiveKit Voice Worker (`agent.py`)**: Interacts with Gemini Live and Vobiz SIP to place calls.
    *   **Outbound Messengers**: Coordinate Mailgun (Email) and Meta Cloud APIs (WhatsApp).
2.  **API Gateway & Middleware Interceptors**:
    *   Intercepts HTTP requests, extracts user identifiers, and verifies current quota status against cached Redis billing counters before executing operations.
3.  **Event Queue (Redis Streams / BullMQ)**:
    *   Acts as a high-throughput, low-latency buffer. Stores serialized usage event payloads.
4.  **Telemetry Worker**:
    *   A background process running in the Python backend that processes messages from the queue. Ensures idempotency, maps raw resource units to credit costs, and writes updates to PostgreSQL.
5.  **Database (Supabase PostgreSQL)**:
    *   Stores core transactional states, current quotas, aggregated user counters, and raw telemetry logs for billing audit trails.

---

## 3. Data Collection Mechanics

### Trigger Points

Telemetry events are triggered immediately after a resource is successfully utilized or verified:

*   **Scraping Operations**: Triggered by the Apify webhook handler (`POST /api/pipeline/webhook/apify`) when the Google Maps scraper finishes a run. The event is fired *after* the dataset items are downloaded, verified, and successfully upserted to the `leads` table.
*   **Voice Calls**: Triggered in the LiveKit worker (`agent.py`) upon call termination. The LiveKit session end hook captures the duration, SIP termination code (from Vobiz trunk), and recording file metadata, triggering a voice telemetry event.
*   **Message/Email Sending**: Triggered by webhook success handlers from external providers (Mailgun delivery webhook or Meta WhatsApp status webhook). This avoids counting bounces or failures as successful usage.

### Ingestion Pipeline

```
[ Application Service ]
         │
         ▼ (Emit non-blocking event)
[ Redis Stream / Queue ]
         │
         ▼ (Consumed asynchronously by)
[ Python Telemetry Worker ]
         │
         ├─► [ Check Idempotency Key in Redis Cache ]
         │
         ├─► [ Calculate Credit Cost (Multiplier * Units) ]
         │
         ▼ (SQL Atomic Execution Block)
[ Supabase PostgreSQL ]
  ├── UPDATE billing_counters (Decrement / Increment)
  └── INSERT INTO telemetry_events (Append audit log)
```

### Reliability & Idempotency

To prevent data loss and double-counting (critical for financial and billing transactions), the system implements a strict multi-layer reliability protocol:

1.  **Idempotency Keys**:
    *   Every telemetry event must include a unique `idempotency_key` (typically a UUIDv4 generated at the trigger point, or a deterministic string such as `run_id:lead_id` or `call_session_id`).
    *   The Telemetry Worker stores processed keys in Redis with a 7-day Time-To-Live (TTL).
    *   PostgreSQL uses an `ON CONFLICT (idempotency_key) DO NOTHING` constraint on the `telemetry_events` table to prevent duplicate insertion at the database layer.
2.  **Distributed Locking**:
    *   To prevent race conditions during concurrent quota updates, the Telemetry Worker uses a Redis-based distributed lock (`Redlock` pattern) keyed by `user_id` before modifying quota tables.
3.  **Atomic Database Transactions**:
    *   Database writes utilize a single transaction block that updates the aggregated counters and inserts the raw event log. If either fails, the transaction is rolled back.

---

## 4. Telemetry Schema & Payloads

### Database Schema (DDL)

The database schema is designed for PostgreSQL/Supabase and optimized for fast counter updates and structured log storage.

```sql
-- DDL for ClientHunter Pro Usage Telemetry & Metering System

CREATE TYPE resource_type AS ENUM ('scraping', 'voice_call', 'messaging');
CREATE TYPE message_channel AS ENUM ('email', 'whatsapp');

-- 1. User Quotas: Defines allocations based on plan tier
CREATE TABLE IF NOT EXISTS usage_quotas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    plan_tier TEXT NOT NULL DEFAULT 'free',
    scraping_limit INTEGER NOT NULL DEFAULT 100,
    voice_limit_seconds INTEGER NOT NULL DEFAULT 600,
    messaging_limit INTEGER NOT NULL DEFAULT 100,
    billing_cycle_start TIMESTAMPTZ NOT NULL DEFAULT now(),
    billing_cycle_end TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '1 month'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for user limits lookup
CREATE INDEX IF NOT EXISTS idx_usage_quotas_user ON usage_quotas (user_id);

-- 2. Real-time Billing Counters: Keeps aggregated tallies for fast checks
CREATE TABLE IF NOT EXISTS billing_counters (
    user_id UUID PRIMARY KEY REFERENCES usage_quotas(user_id) ON DELETE CASCADE,
    scraping_used INTEGER NOT NULL DEFAULT 0,
    voice_seconds_used INTEGER NOT NULL DEFAULT 0,
    messaging_used INTEGER NOT NULL DEFAULT 0,
    credits_remaining NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_scraping_used CHECK (scraping_used >= 0),
    CONSTRAINT chk_voice_used CHECK (voice_seconds_used >= 0),
    CONSTRAINT chk_messaging_used CHECK (messaging_used >= 0),
    CONSTRAINT chk_credits_remaining CHECK (credits_remaining >= 0.00)
);

-- 3. Telemetry Events (Log Table): Partitioned by timestamp
CREATE TABLE IF NOT EXISTS telemetry_events (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES usage_quotas(user_id) ON DELETE CASCADE,
    resource resource_type NOT NULL,
    idempotency_key TEXT NOT NULL,
    credits_deducted NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    raw_units NUMERIC(10, 2) NOT NULL,
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (id, timestamp),
    CONSTRAINT uq_telemetry_idempotency UNIQUE (idempotency_key, timestamp)
) PARTITION BY RANGE (timestamp);

-- Daily/Weekly partitioning strategy
CREATE INDEX IF NOT EXISTS idx_telemetry_events_search 
ON telemetry_events (user_id, resource, timestamp DESC);
```

### Ingestion Payload

This JSON Schema represents the payload sent to the telemetry queue for worker processing:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "UsageTelemetryEvent",
  "type": "object",
  "properties": {
    "userId": {
      "type": "string",
      "format": "uuid"
    },
    "resourceType": {
      "type": "string",
      "enum": ["scraping", "voice_call", "messaging"]
    },
    "idempotencyKey": {
      "type": "string",
      "description": "Unique transaction key for deduplication"
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "payload": {
      "type": "object",
      "properties": {
        "rawUnits": {
          "type": "number",
          "description": "Pages scraped, seconds called, or messages sent"
        },
        "metadata": {
          "type": "object",
          "properties": {
            "provider": { "type": "string" },
            "status": { "type": "string" },
            "direction": { "type": "string" },
            "cost": { "type": "number" }
          },
          "required": ["provider", "status"]
        }
      },
      "required": ["rawUnits", "metadata"]
    }
  },
  "required": ["userId", "resourceType", "idempotencyKey", "timestamp", "payload"]
}
```

#### Example Payloads

> [!NOTE]
> Below are real-world payload examples representing events for each of the three core services.

```json
// Voice Call Payload Example
{
  "userId": "d7b42023-e1d2-43bb-a5a4-c2bb45ee5577",
  "resourceType": "voice_call",
  "idempotencyKey": "call_lk_sess_9023184afbc93",
  "timestamp": "2026-06-18T15:52:12Z",
  "payload": {
    "rawUnits": 47.00,
    "metadata": {
      "provider": "vobiz",
      "status": "completed",
      "duration_seconds": 47,
      "sip_hangup_cause": "normal_clearing",
      "lead_phone": "+919876543210",
      "recording_url": "https://s3.amazonaws.com/ch-recordings/call_lk_sess_9023184afbc93.mp3"
    }
  }
}
```

```json
// Scraping Payload Example
{
  "userId": "d7b42023-e1d2-43bb-a5a4-c2bb45ee5577",
  "resourceType": "scraping",
  "idempotencyKey": "scrape_apify_run_87f3b89091",
  "timestamp": "2026-06-18T15:52:30Z",
  "payload": {
    "rawUnits": 30.00,
    "metadata": {
      "provider": "apify",
      "status": "success",
      "location": "Mumbai",
      "business_type": "interior designer",
      "leads_discovered": 30,
      "apify_run_id": "nwua9Gu5YrADL7ZDj"
    }
  }
}
```

---

## 5. Metrics Dictionary

| Resource Type | Billing Unit | Metric Capture Hook | Credit Cost Mapping | Critical Metadata Captured |
| :--- | :--- | :--- | :--- | :--- |
| **Scrapings** | Per successful lead upserted | Apify Webhook Handler / `fetch_and_save_leads` | **1 credit** per lead discovered | `apify_run_id`, `leads_discovered`, `location`, `business_type`, `api_token_cost` |
| **Voice Calls** | Per second (6s minimum increment) | LiveKit session ended event / `agent.py` | **10 credits** per minute ($0.10 equivalent) | `duration_seconds`, `sip_hangup_cause`, `recording_url`, `call_sid`, `provider_rate` |
| **Sending** | Per recipient per channel | Mailgun Webhook (delivered) / Meta Webhook | **1 credit** (Email), **5 credits** (WhatsApp) | `channel` (email/whatsapp), `recipient`, `provider_msg_id`, `status` (delivered/failed) |

---

## 6. Performance, Scalability & Failover

### Latency Impact

To maintain sub-millisecond overhead on user APIs, database updates must never happen synchronously within HTTP requests.

*   **Redis Quota Caching**: User quotas and billing limits are cached in Redis. The API Gateway queries Redis using a pipeline command:
    ```
    EXISTS user:quota:<user_id>
    HMGET user:quota:<user_id> credits_remaining block_limit
    ```
    This lookup takes `< 1.5ms`.
*   **Write Consolidation**: Instead of writing every single log immediately to Postgres, the Telemetry Worker consolidates fast counter updates in memory using Redis `INCRBY` / `DECRBY`. It flushes aggregates to Supabase in batches every **10 seconds** or when the buffer reaches **100 events**.

### Failover / Offline Mode

If the primary database (Supabase) or queue (Redis) goes offline:

```
                  [ API Gateway / Application Service ]
                                   │
                    (Is Redis/Supabase Online?)
                   /                           \
               (Yes)                           (No)
                 │                               │
        [ Normal Pipeline ]             [ Local Buffer Mode ]
                 │                               │
                 │                      Write to fallback logs:
                 │                      /var/log/telemetry/buffer.jsonl
                 │                               │
                 │                      [ Cron Replay Script ]
                 │                      (Poll database recovery)
                 │                               │
                 └───────────────┬───────────────┘
                                 ▼
                     [ Sync to PostgreSQL ]
```

1.  **Local Buffering**:
    *   If the primary datastore goes offline, the application catches the connection timeout and writes telemetry payloads to local disk (`/var/log/clienthunter/telemetry_buffer.log`).
2.  **Telemetry Replay (Self-Healing)**:
    *   A daemon process runs a cron task every 5 minutes. It checks the database health; once restored, it reads the offline buffer, replays the telemetry events through the worker pipeline, and clears the file.
3.  **Dead-Letter Queues (DLQ)**:
    *   Events that fail parsing or repeatedly error out during database transactions are routed to a separate queue: `telemetry:dlq`. Admin dashboards monitor this queue to trigger developer alerts.

### Aggregation & Archiving

To prevent database bloat and ensure fast query execution over time, historical event logs are managed via a data retention pipeline:

1.  **Database Partitioning**:
    *   The `telemetry_events` table is partitioned by month.
2.  **Cold Storage Migration**:
    *   At the end of every month, a scheduled pgCron job exports partitions older than 90 days as compressed Parquet files to cold storage (Supabase Storage / AWS S3).
3.  **Partition Pruning**:
    *   After the export is verified, the database partition is dropped (`DROP TABLE telemetry_events_y2026m03`), keeping the active Postgres database lightweight and fast.
